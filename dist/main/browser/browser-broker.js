"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BrowserBroker = void 0;
const node_crypto_1 = require("node:crypto");
const node_http_1 = require("node:http");
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const browser_types_1 = require("./browser-types");
const browser_url_1 = require("./browser-url");
const browser_snapshot_1 = require("./browser-snapshot");
const browser_files_1 = require("./browser-files");
// Uploads carry up to 10 MB of base64 file content; every other request stays small.
const BODY_LIMIT = 16 * 1024 * 1024;
const MAX_WAIT_MS = 30_000;
const LEASE_TTL_MS = 60_000;
const STOP_TIMEOUT_MS = 2_000;
const MAX_NETWORK_READ = 200;
function asObject(value) {
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}
function requiredString(value, name) {
    const result = typeof value === 'string' ? value.trim() : '';
    if (!result || result.length > 4096)
        throw new Error(`${name} is required`);
    return result;
}
function boundedInteger(value, name, fallback, minimum, maximum) {
    if (value === undefined)
        return fallback;
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < minimum || value > maximum) {
        throw new Error(`${name} must be an integer between ${minimum} and ${maximum}`);
    }
    return value;
}
function safeEqual(left, right) {
    const a = Buffer.from(left);
    const b = Buffer.from(right);
    return a.length === b.length && (0, node_crypto_1.timingSafeEqual)(a, b);
}
class BrowserBroker {
    manager;
    brokerRoot;
    server = null;
    token = '';
    descriptor = null;
    leases = new Map();
    leaseTimers = new Map();
    clients = new Map();
    queues = new Map();
    tabGenerations = new Map();
    activeOperations = 0;
    capacityWaiters = [];
    constructor(manager, brokerRoot) {
        this.manager = manager;
        this.brokerRoot = brokerRoot;
    }
    async start() {
        if (this.descriptor)
            return this.descriptor;
        this.token = (0, node_crypto_1.randomBytes)(32).toString('base64url');
        const server = (0, node_http_1.createServer)((request, response) => { void this.handleHttp(request, response); });
        this.server = server;
        server.on('clientError', (_error, socket) => socket.destroy());
        try {
            await new Promise((resolve, reject) => {
                server.once('error', reject);
                server.listen(0, '127.0.0.1', () => resolve());
            });
            const address = server.address();
            if (!address || typeof address === 'string')
                throw new Error('Browser Broker did not bind a TCP port');
            this.descriptor = {
                schema: 1,
                desktopPid: process.pid,
                endpoint: `http://127.0.0.1:${address.port}/v1`,
                token: this.token,
                instanceId: (0, node_crypto_1.randomUUID)(),
                createdAt: new Date().toISOString(),
            };
            await this.writeDescriptor(this.descriptor);
            return this.descriptor;
        }
        catch (error) {
            this.server = null;
            this.descriptor = null;
            this.token = '';
            if (server.listening)
                await new Promise(resolve => server.close(() => resolve()));
            await (0, promises_1.rm)((0, node_path_1.join)(this.brokerRoot, 'broker.json'), { force: true }).catch(() => undefined);
            throw error;
        }
    }
    async stop(timeoutMs = STOP_TIMEOUT_MS) {
        this.revokeAll();
        for (const timer of this.leaseTimers.values())
            clearTimeout(timer);
        this.leaseTimers.clear();
        this.leases.clear();
        this.clients.clear();
        this.queues.clear();
        this.tabGenerations.clear();
        const server = this.server;
        this.server = null;
        this.descriptor = null;
        this.token = '';
        await new Promise((resolve) => {
            if (!server) {
                resolve();
                return;
            }
            let settled = false;
            const finish = () => {
                if (settled)
                    return;
                settled = true;
                clearTimeout(timeout);
                resolve();
            };
            const timeout = setTimeout(() => {
                server.closeAllConnections?.();
                finish();
            }, Math.max(0, timeoutMs));
            server.close(finish);
            server.closeIdleConnections?.();
        });
        await (0, promises_1.rm)((0, node_path_1.join)(this.brokerRoot, 'broker.json'), { force: true }).catch(() => undefined);
    }
    revokeTab(tabId) {
        this.tabGenerations.set(tabId, (this.tabGenerations.get(tabId) || 0) + 1);
        const timer = this.leaseTimers.get(tabId);
        if (timer)
            clearTimeout(timer);
        this.leaseTimers.delete(tabId);
        this.leases.delete(tabId);
        if (this.manager.state().tabs.some(tab => tab.id === tabId))
            this.manager.cancelAgentOperation(tabId);
    }
    revokeClient(clientId) {
        for (const [id, client] of this.clients)
            if (client.parentId === clientId)
                this.revokeClient(id);
        for (const [tabId, lease] of this.leases) {
            if (lease.clientId === clientId)
                this.revokeTab(tabId);
        }
        this.clients.delete(clientId);
    }
    revokeAll() {
        const tabIds = new Set([...this.leases.keys(), ...this.queues.keys()]);
        for (const tabId of tabIds)
            this.revokeTab(tabId);
        this.leases.clear();
    }
    async handleHttp(request, response) {
        response.setHeader('Content-Type', 'application/json; charset=utf-8');
        response.setHeader('Cache-Control', 'no-store');
        try {
            if (request.method !== 'POST' || (request.url !== '/v1' && request.url !== '/v1/session'))
                return this.send(response, 404, { error: 'Not found' });
            if (request.headers.origin)
                return this.send(response, 403, { error: 'Browser origins are not accepted' });
            this.cleanupExpiredLeases();
            const authorization = String(request.headers.authorization || '');
            const providedToken = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
            if (request.url === '/v1/session') {
                if (!providedToken || !safeEqual(providedToken, this.token))
                    return this.send(response, 401, { error: 'Unauthorized' });
                const registration = await this.readBody(request);
                const clientPid = registration.client_pid;
                if (clientPid !== undefined && (typeof clientPid !== 'number' || !Number.isSafeInteger(clientPid) || clientPid <= 0)) {
                    throw new Error('client_pid must be a positive integer');
                }
                const clientId = (0, node_crypto_1.randomUUID)();
                const clientToken = (0, node_crypto_1.randomBytes)(32).toString('base64url');
                this.clients.set(clientId, { token: clientToken, lastSeenAt: Date.now(), ...(clientPid === undefined ? {} : { pid: clientPid }) });
                return this.send(response, 200, { client_id: clientId, session_token: clientToken });
            }
            if (!providedToken)
                return this.send(response, 401, { error: 'Unauthorized' });
            const clientId = requiredString(request.headers['x-hermes-browser-client'], 'x-hermes-browser-client').slice(0, 200);
            const client = this.clients.get(clientId);
            if (!client || !providedToken || !safeEqual(providedToken, client.token))
                return this.send(response, 401, { error: 'Unauthorized' });
            client.lastSeenAt = Date.now();
            const body = await this.readBody(request);
            let effectiveClientId = clientId;
            if (body.client_scope !== undefined) {
                const scope = requiredString(body.client_scope, 'client_scope');
                if (scope.length > 200)
                    throw new Error('Browser client scope exceeds 200 characters');
                effectiveClientId = `${clientId}:${scope}`;
                if (!this.clients.has(effectiveClientId)) {
                    if ([...this.clients.values()].filter(item => item.parentId === clientId).length >= 256)
                        throw new Error('Browser client scope capacity reached');
                    this.clients.set(effectiveClientId, { ...client, parentId: clientId });
                }
                this.clients.get(effectiveClientId).lastSeenAt = Date.now();
            }
            const method = requiredString(body.method, 'method');
            const params = asObject(body.params);
            const operationId = typeof body.operation_id === 'string' && body.operation_id.trim()
                ? body.operation_id.trim().slice(0, 200)
                : (0, node_crypto_1.randomUUID)();
            const tabId = typeof params.tab_id === 'string' ? params.tab_id.trim() : '';
            const tabGeneration = tabId ? this.tabGenerations.get(tabId) || 0 : 0;
            const result = tabId
                ? await this.queued(tabId, () => this.execute(effectiveClientId, method, params, operationId, tabGeneration))
                : await this.withCapacity(() => this.execute(effectiveClientId, method, params, operationId, tabGeneration));
            this.send(response, 200, { operation_id: operationId, result });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            this.send(response, /lease|control|cancel|takeover/i.test(message) ? 409 : 400, { error: message });
        }
    }
    async execute(clientId, method, params, operationId, tabGeneration) {
        this.cleanupExpiredLeases();
        if (!this.clients.has(clientId))
            throw new Error('Browser client permission was revoked');
        const tabId = typeof params.tab_id === 'string' ? params.tab_id.trim() : '';
        if (tabId && (this.tabGenerations.get(tabId) || 0) !== tabGeneration) {
            throw new Error('Browser operation was cancelled by user takeover');
        }
        const mutating = !['state', 'tabs.list', 'console.read', 'network.read', 'download.read'].includes(method);
        if (tabId && mutating)
            this.claimLease(tabId, clientId, method);
        if (tabId && mutating && method !== 'lease.release') {
            this.manager.setAgentControl(tabId, 'active', clientId.slice(0, 24), method);
        }
        try {
            switch (method) {
                case 'state':
                case 'tabs.list':
                    return this.publicState();
                case 'tabs.create': {
                    const tab = await this.manager.createTab(typeof params.url === 'string' ? params.url : 'about:blank', params.activate !== false);
                    return this.publicTab(tab);
                }
                case 'tabs.activate':
                    this.manager.activateTab(requiredString(params.tab_id, 'tab_id'));
                    return this.publicState();
                case 'tabs.close': {
                    const closingTabId = requiredString(params.tab_id, 'tab_id');
                    const result = await this.manager.closeTab(closingTabId);
                    const timer = this.leaseTimers.get(closingTabId);
                    if (timer)
                        clearTimeout(timer);
                    this.leaseTimers.delete(closingTabId);
                    this.leases.delete(closingTabId);
                    void result;
                    return this.publicState();
                }
                case 'navigate': {
                    const tab = await this.manager.navigate(requiredString(params.tab_id, 'tab_id'), requiredString(params.url, 'url'));
                    return this.publicTab(tab);
                }
                case 'navigation.action': {
                    const action = requiredString(params.action, 'action');
                    if (action !== 'back' && action !== 'forward' && action !== 'reload' && action !== 'stop')
                        throw new Error('Invalid browser navigation action');
                    const tab = await this.manager.navigationAction(requiredString(params.tab_id, 'tab_id'), action);
                    return this.publicTab(tab);
                }
                case 'cdp.attach':
                    return await this.manager.attachPluginCdp(requiredString(params.tab_id, 'tab_id'));
                case 'cdp.send': {
                    if (params.params !== undefined && (!params.params || typeof params.params !== 'object' || Array.isArray(params.params)))
                        throw new Error('CDP params must be an object');
                    return await this.manager.sendPluginCdp(requiredString(params.tab_id, 'tab_id'), requiredString(params.method, 'method'), asObject(params.params), params.session_id === undefined ? undefined : requiredString(params.session_id, 'session_id'));
                }
                case 'cdp.events':
                    return await this.manager.pluginCdpEvents(requiredString(params.tab_id, 'tab_id'), boundedInteger(params.cursor, 'cursor', 0, 0, Number.MAX_SAFE_INTEGER), boundedInteger(params.limit, 'limit', 32, 1, 64));
                case 'snapshot':
                    return await this.manager.snapshot(requiredString(params.tab_id, 'tab_id'), (0, browser_snapshot_1.snapshotOptions)({
                        snapshotId: params.snapshot_id, selector: params.selector,
                        query: params.query, interactiveOnly: params.interactive_only,
                        offset: params.offset, limit: params.limit,
                    }));
                case 'text.read': {
                    const mode = params.mode === undefined ? 'innerText' : requiredString(params.mode, 'mode');
                    if (mode !== 'innerText' && mode !== 'textContent')
                        throw new Error('mode must be innerText or textContent');
                    return await this.manager.readText(requiredString(params.tab_id, 'tab_id'), {
                        snapshotId: requiredString(params.snapshot_id, 'snapshot_id'),
                        ref: requiredString(params.ref, 'ref'),
                        mode: mode,
                        offset: boundedInteger(params.offset, 'offset', 0, 0, Number.MAX_SAFE_INTEGER),
                        limit: boundedInteger(params.limit, 'limit', browser_types_1.DEFAULT_BROWSER_TEXT_READ_LIMIT, 1, browser_types_1.MAX_BROWSER_TEXT_READ_LIMIT),
                    });
                }
                case 'interact': {
                    const tab = await this.manager.interact(requiredString(params.tab_id, 'tab_id'), asObject(params.action));
                    return { ...this.publicTab(tab), snapshot: tab.snapshot, snapshotError: tab.snapshotError, observation: tab.observation };
                }
                case 'interact.batch':
                    return await this.manager.interactBatch(requiredString(params.tab_id, 'tab_id'), params.actions, params.snapshot_id, () => {
                        if (!this.server || this.leases.get(tabId)?.clientId !== clientId || (this.tabGenerations.get(tabId) || 0) !== tabGeneration) {
                            throw new Error('Browser batch was cancelled or its tab control was revoked');
                        }
                    });
                case 'upload': {
                    const uploadTabId = requiredString(params.tab_id, 'tab_id');
                    // Without a ref the files go to the file picker the page just tried to open.
                    const ref = params.ref === undefined ? undefined : requiredString(params.ref, 'ref');
                    const tab = await this.manager.upload(uploadTabId, ref ? requiredString(params.snapshot_id, 'snapshot_id') : undefined, ref, (0, browser_files_1.parseBrowserUploadFiles)(params.files), (0, browser_files_1.parseBrowserUploadMethod)(params.method), () => {
                        if (!this.server || this.leases.get(uploadTabId)?.clientId !== clientId || (this.tabGenerations.get(uploadTabId) || 0) !== tabGeneration) {
                            throw new Error('Browser upload was cancelled or its tab control was revoked');
                        }
                    });
                    return { ...this.publicTab(tab), upload: tab.upload, snapshot: tab.snapshot, snapshotError: tab.snapshotError, observation: tab.observation };
                }
                case 'wait': {
                    const waitTabId = requiredString(params.tab_id, 'tab_id');
                    const text = params.text === undefined ? undefined : requiredString(params.text, 'text');
                    const textGone = params.text_gone === undefined ? undefined : requiredString(params.text_gone, 'text_gone');
                    const timeoutMs = boundedInteger(params.timeout_ms, 'timeout_ms', 10_000, 0, MAX_WAIT_MS);
                    if (text === undefined && textGone === undefined && params.timeout_ms === undefined)
                        throw new Error('text, text_gone or timeout_ms is required');
                    return await this.manager.wait(waitTabId, { text, textGone, timeoutMs }, () => {
                        if (!this.server || (this.tabGenerations.get(waitTabId) || 0) !== tabGeneration)
                            throw new Error('Browser wait was cancelled by user takeover');
                    });
                }
                case 'download.start':
                    return await this.manager.downloadStart(requiredString(params.tab_id, 'tab_id'), {
                        url: params.url === undefined ? undefined : requiredString(params.url, 'url'),
                        snapshotId: params.snapshot_id === undefined ? undefined : requiredString(params.snapshot_id, 'snapshot_id'),
                        ref: params.ref === undefined ? undefined : requiredString(params.ref, 'ref'),
                    });
                case 'download.read':
                    return this.manager.downloadRead(requiredString(params.download_id, 'download_id'), boundedInteger(params.offset, 'offset', 0, 0, Number.MAX_SAFE_INTEGER));
                case 'screenshot':
                    return await this.manager.screenshot(requiredString(params.tab_id, 'tab_id'), params.full_page === true);
                case 'console.read':
                    return this.manager.consoleEntries(requiredString(params.tab_id, 'tab_id')).map(entry => ({
                        ...entry,
                        message: (0, browser_url_1.redactBrowserText)(entry.message, 2000),
                        sourceId: (0, browser_url_1.publicBrowserUrl)(entry.sourceId),
                    }));
                case 'console.clear':
                    this.manager.clearConsole(requiredString(params.tab_id, 'tab_id'));
                    return { ok: true };
                case 'dialog': {
                    const dialogTabId = requiredString(params.tab_id, 'tab_id');
                    const action = params.action === undefined ? 'status' : params.action;
                    if (action === 'status')
                        return { dialog: this.manager.pageDialog(dialogTabId) || null };
                    if (action !== 'accept' && action !== 'dismiss')
                        throw new Error('action must be status, accept or dismiss');
                    if (params.prompt_text !== undefined && (typeof params.prompt_text !== 'string' || params.prompt_text.length > 10_000)) {
                        throw new Error('prompt_text must be a string of at most 10000 characters');
                    }
                    const tab = await this.manager.handleDialog(dialogTabId, action === 'accept', params.prompt_text);
                    return { ...this.publicTab(tab), dialog: tab.dialog, snapshot: tab.snapshot, snapshotError: tab.snapshotError, observation: tab.observation };
                }
                case 'network.read': {
                    const filter = params.filter === undefined ? '' : requiredString(params.filter, 'filter').toLowerCase();
                    const limit = boundedInteger(params.limit, 'limit', 50, 1, MAX_NETWORK_READ);
                    const entries = this.manager.networkEntries(requiredString(params.tab_id, 'tab_id'))
                        .filter(entry => (!filter || entry.url.toLowerCase().includes(filter)) && (params.only_failed !== true || entry.failed || (entry.status ?? 0) >= 400));
                    return { total: entries.length, entries: entries.slice(-limit) };
                }
                case 'network.clear':
                    this.manager.clearNetwork(requiredString(params.tab_id, 'tab_id'));
                    return { ok: true };
                case 'lease.release':
                    this.releaseLease(requiredString(params.tab_id, 'tab_id'), clientId);
                    return { ok: true };
                default:
                    throw new Error(`Unknown Browser Broker method: ${method}`);
            }
        }
        finally {
            if (tabId && (this.tabGenerations.get(tabId) || 0) !== tabGeneration) {
                if (this.manager.state().tabs.some(tab => tab.id === tabId))
                    this.manager.cancelAgentOperation(tabId);
                if (method !== 'interact.batch')
                    throw new Error('Browser operation was cancelled by user takeover');
            }
            void operationId;
        }
    }
    publicTab(tab) {
        return {
            id: tab.id,
            title: (0, browser_url_1.redactBrowserText)(tab.title, 500),
            url: (0, browser_url_1.publicBrowserUrl)(tab.url),
            loading: tab.loading,
            canGoBack: tab.canGoBack,
            canGoForward: tab.canGoForward,
            crashed: tab.crashed,
            agentControl: tab.agentControl,
        };
    }
    publicState() {
        const state = this.manager.state();
        return {
            activeTabId: state.activeTabId,
            maxTabs: state.maxTabs,
            tabs: state.tabs.map(tab => this.publicTab(tab)),
        };
    }
    claimLease(tabId, clientId, method) {
        const lease = this.leases.get(tabId);
        if (lease && lease.expiresAt > Date.now() && lease.clientId !== clientId) {
            if (this.clientProcessIsAlive(lease.clientId)) {
                throw new Error(`Browser tab is controlled by another MCP client; user takeover is required before ${method}`);
            }
            const staleTimer = this.leaseTimers.get(tabId);
            if (staleTimer)
                clearTimeout(staleTimer);
            this.leaseTimers.delete(tabId);
            this.leases.delete(tabId);
            this.clients.delete(lease.clientId);
        }
        const expiresAt = Date.now() + LEASE_TTL_MS;
        this.leases.set(tabId, { clientId, expiresAt });
        const previousTimer = this.leaseTimers.get(tabId);
        if (previousTimer)
            clearTimeout(previousTimer);
        const timer = setTimeout(() => {
            const current = this.leases.get(tabId);
            if (!current || current.clientId !== clientId || current.expiresAt > Date.now())
                return;
            this.leases.delete(tabId);
            this.leaseTimers.delete(tabId);
            if (this.manager.state().tabs.some(tab => tab.id === tabId))
                this.manager.revokeAgentControl(tabId);
        }, LEASE_TTL_MS + 25);
        timer.unref?.();
        this.leaseTimers.set(tabId, timer);
    }
    clientProcessIsAlive(clientId) {
        const pid = this.clients.get(clientId)?.pid;
        // Older clients do not report a PID, so retain the TTL-based behavior for them.
        if (!pid)
            return true;
        try {
            process.kill(pid, 0);
            return true;
        }
        catch (error) {
            return error.code === 'EPERM';
        }
    }
    releaseLease(tabId, clientId) {
        const lease = this.leases.get(tabId);
        if (lease && lease.clientId !== clientId)
            throw new Error('Browser tab lease belongs to another MCP client');
        const timer = this.leaseTimers.get(tabId);
        if (timer)
            clearTimeout(timer);
        this.leaseTimers.delete(tabId);
        this.leases.delete(tabId);
        this.manager.revokeAgentControl(tabId);
    }
    cleanupExpiredLeases() {
        const current = Date.now();
        for (const [tabId, lease] of this.leases) {
            if (lease.expiresAt > current)
                continue;
            const timer = this.leaseTimers.get(tabId);
            if (timer)
                clearTimeout(timer);
            this.leaseTimers.delete(tabId);
            this.leases.delete(tabId);
            if (this.manager.state().tabs.some(tab => tab.id === tabId))
                this.manager.revokeAgentControl(tabId);
        }
        for (const [clientId, client] of this.clients) {
            if (current - client.lastSeenAt > 24 * 60 * 60 * 1000)
                this.clients.delete(clientId);
        }
    }
    async queued(tabId, operation) {
        const previous = this.queues.get(tabId) || Promise.resolve();
        let release;
        const next = new Promise(resolve => { release = resolve; });
        const queued = previous.catch(() => undefined).then(() => next);
        this.queues.set(tabId, queued);
        await previous.catch(() => undefined);
        try {
            return await this.withCapacity(operation);
        }
        finally {
            release();
            if (this.queues.get(tabId) === queued)
                this.queues.delete(tabId);
        }
    }
    async withCapacity(operation) {
        if (this.activeOperations >= 4) {
            await new Promise(resolve => this.capacityWaiters.push(() => {
                // Reserve the released slot before waking the waiter so a newly
                // arriving operation cannot overtake it and exceed the global cap.
                this.activeOperations += 1;
                resolve();
            }));
        }
        else {
            this.activeOperations += 1;
        }
        try {
            return await operation();
        }
        finally {
            this.activeOperations -= 1;
            this.capacityWaiters.shift()?.();
        }
    }
    async readBody(request) {
        const chunks = [];
        let length = 0;
        for await (const chunk of request) {
            const data = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
            length += data.length;
            if (length > BODY_LIMIT)
                throw new Error('Request body exceeds 16 MB');
            chunks.push(data);
        }
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!parsed || typeof parsed !== 'object')
            throw new Error('Request body must be an object');
        return parsed;
    }
    send(response, status, body) {
        if (!response.headersSent)
            response.statusCode = status;
        response.end(JSON.stringify(body));
    }
    async writeDescriptor(descriptor) {
        await (0, promises_1.mkdir)(this.brokerRoot, { recursive: true, mode: 0o700 });
        await (0, promises_1.chmod)(this.brokerRoot, 0o700);
        const destination = (0, node_path_1.join)(this.brokerRoot, 'broker.json');
        const temp = `${destination}.${process.pid}.tmp`;
        await (0, promises_1.writeFile)(temp, `${JSON.stringify(descriptor, null, 2)}\n`, { mode: 0o600 });
        await (0, promises_1.rm)(destination, { force: true });
        await (0, promises_1.rename)(temp, destination);
        await (0, promises_1.chmod)(destination, 0o600);
    }
}
exports.BrowserBroker = BrowserBroker;
//# sourceMappingURL=browser-broker.js.map