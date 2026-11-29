"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CdpTabState = exports.NETWORK_LOG_LIMIT = void 0;
const browser_url_1 = require("./browser-url");
// Per-tab DevTools state shared by automation: out-of-process iframe sessions,
// a blocking page dialog, an intercepted file chooser and a bounded network log.
exports.NETWORK_LOG_LIMIT = 300;
const MAX_FRAME_SESSIONS = 32;
class CdpTabState {
    contents;
    sessions = new Map();
    dialog;
    fileChooser;
    interceptFileChooser = false;
    /** Whether the root session has its domains and iframe auto-attach enabled. */
    configured = false;
    network = [];
    lastPointer;
    onDragIntercepted;
    eventSequence = 0;
    protocolEvents = [];
    pluginInfo() {
        return { cursor: this.eventSequence, sessions: [...this.sessions.values()].map(({ sessionId, targetId }) => ({ sessionId, targetId })) };
    }
    async pluginSend(method, params, sessionId) {
        // Browser/Target ownership stays with the host; plugins address only this tab and its known child frames.
        const domains = new Set(['Page', 'Runtime', 'DOM', 'DOMDebugger', 'CSS', 'Network', 'Fetch', 'Input', 'Emulation', 'Accessibility', 'Performance', 'Profiler', 'HeapProfiler', 'Log', 'Security', 'Audits', 'Overlay', 'Animation', 'Debugger', 'IO']);
        if (!/^[A-Z][A-Za-z]+\.[a-zA-Z][a-zA-Z0-9]+$/.test(method) || !domains.has(method.split('.')[0]))
            throw new Error('Unsupported tab CDP method');
        if (sessionId && !this.sessions.has(sessionId))
            throw new Error('CDP frame session is unavailable');
        return await this.send(method, params, sessionId);
    }
    pluginEvents(cursor, limit) {
        const oldestCursor = this.protocolEvents[0]?.sequence ?? this.eventSequence + 1;
        const events = this.protocolEvents.filter(event => event.sequence > cursor).slice(0, limit);
        return { cursor: events.at(-1)?.sequence ?? Math.max(cursor, this.eventSequence), oldestCursor,
            dropped: cursor < oldestCursor - 1, events };
    }
    requests = new Map();
    dialogWaiters = new Set();
    listener;
    detachListener;
    constructor(contents) {
        this.contents = contents;
    }
    send(method, params = {}, sessionId) {
        return (sessionId
            ? this.contents.debugger.sendCommand(method, params, sessionId)
            : this.contents.debugger.sendCommand(method, params));
    }
    /** Subscribe once per attach; Electron delivers child-session events with their session id. */
    listen() {
        const api = this.contents.debugger;
        if (this.listener || typeof api.on !== 'function')
            return;
        this.listener = (_event, method, params, sessionId) => this.handle(method, params || {}, sessionId || undefined);
        this.detachListener = () => this.reset();
        api.on('message', this.listener);
        api.on('detach', this.detachListener);
    }
    /** Forget session-bound state after the debugger detaches; the next attach reconfigures. */
    reset() {
        this.configured = false;
        this.protocolEvents = [];
        this.sessions.clear();
        this.requests.clear();
        this.dialog = undefined;
        this.fileChooser = undefined;
        this.notifyDialog();
    }
    dispose() {
        const api = this.contents.debugger;
        if (typeof api.removeListener === 'function') {
            if (this.listener)
                api.removeListener('message', this.listener);
            if (this.detachListener)
                api.removeListener('detach', this.detachListener);
        }
        this.listener = undefined;
        this.detachListener = undefined;
        this.reset();
    }
    /** Resolves when a page dialog opens; used to stop waiting on a command the dialog blocks. */
    async untilDialog(operation) {
        if (this.dialog) {
            operation.catch(() => undefined);
            return 'dialog';
        }
        let release;
        const opened = new Promise(resolve => {
            release = () => { if (this.dialog)
                resolve('dialog'); };
            this.dialogWaiters.add(release);
        });
        try {
            const result = await Promise.race([operation, opened]);
            if (result === 'dialog')
                operation.catch(() => undefined);
            return result;
        }
        finally {
            this.dialogWaiters.delete(release);
        }
    }
    async configureSession(sessionId) {
        const commands = [
            ['Page.enable', {}], ['DOM.enable', {}], ['Network.enable', { maxTotalBufferSize: 0, maxResourceBufferSize: 0 }],
            ['Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true, filter: [{ type: 'iframe' }] }],
        ];
        if (this.interceptFileChooser)
            commands.push(['Page.setInterceptFileChooserDialog', { enabled: true }]);
        for (const [method, params] of commands)
            await this.send(method, params, sessionId).catch(() => undefined);
    }
    async setFileChooserInterception(enabled) {
        this.interceptFileChooser = enabled;
        if (!enabled)
            this.fileChooser = undefined;
        if (!this.contents.debugger.isAttached())
            return;
        await Promise.all([undefined, ...this.sessions.keys()].map(sessionId => this.send('Page.setInterceptFileChooserDialog', { enabled }, sessionId).catch(() => undefined)));
    }
    clearNetwork() {
        this.network = [];
        this.requests.clear();
    }
    notifyDialog() {
        for (const waiter of [...this.dialogWaiters])
            waiter();
    }
    handle(method, params, sessionId) {
        const encoded = JSON.stringify(params);
        const truncated = Buffer.byteLength(encoded) > 16_000;
        this.protocolEvents.push({ sequence: ++this.eventSequence, method, params: truncated ? {} : JSON.parse(encoded), ...(sessionId ? { sessionId } : {}), ...(truncated ? { truncated: true } : {}) });
        if (this.protocolEvents.length > 64)
            this.protocolEvents.shift();
        switch (method) {
            case 'Target.attachedToTarget': {
                const child = params.sessionId;
                // Electron emits this synchronously from inside Chromium's auto-attach loop;
                // sending a command re-entrantly there crashes the browser process.
                if (params.targetInfo?.type !== 'iframe' || this.sessions.size >= MAX_FRAME_SESSIONS) {
                    setImmediate(() => void this.send('Target.detachFromTarget', { sessionId: child }, sessionId).catch(() => undefined));
                    return;
                }
                const session = { sessionId: child, targetId: params.targetInfo.targetId, parentSessionId: sessionId, ready: Promise.resolve() };
                session.ready = new Promise(resolve => setImmediate(resolve)).then(() => this.sessions.has(child) ? this.configureSession(child) : undefined);
                this.sessions.set(child, session);
                return;
            }
            case 'Target.detachedFromTarget': {
                const removed = [params.sessionId];
                while (removed.length) {
                    const id = removed.pop();
                    this.sessions.delete(id);
                    for (const item of this.sessions.values())
                        if (item.parentSessionId === id)
                            removed.push(item.sessionId);
                }
                return;
            }
            case 'Page.javascriptDialogOpening':
                this.dialog = {
                    type: params.type, message: (0, browser_url_1.redactBrowserText)(params.message, 2000), url: (0, browser_url_1.publicBrowserUrl)(String(params.url || '')),
                    ...(params.type === 'prompt' ? { defaultPrompt: (0, browser_url_1.redactBrowserText)(params.defaultPrompt, 500) } : {}),
                    openedAt: new Date().toISOString(), sessionId,
                };
                this.notifyDialog();
                return;
            case 'Page.javascriptDialogClosed':
                if (this.dialog?.sessionId === sessionId)
                    this.dialog = undefined;
                return;
            case 'Page.fileChooserOpened':
                if (typeof params.backendNodeId === 'number') {
                    this.fileChooser = { backendNodeId: params.backendNodeId, sessionId, multiple: params.mode === 'selectMultiple', openedAt: Date.now() };
                }
                return;
            case 'Input.dragIntercepted':
                this.onDragIntercepted?.(params.data);
                return;
            case 'Network.requestWillBeSent': {
                const key = `${sessionId || ''}#${params.requestId}`;
                // Redirects reuse the request id; finish the previous hop first.
                const previous = this.requests.get(key);
                if (previous && params.redirectResponse)
                    this.finish(key, { status: params.redirectResponse.status });
                const entry = {
                    method: String(params.request?.method || 'GET'), url: (0, browser_url_1.publicBrowserUrl)(String(params.request?.url || '')),
                    type: String(params.type || 'Other'), startedAt: new Date().toISOString(),
                    ...(sessionId ? { frame: 'iframe' } : {}),
                };
                this.requests.set(key, { entry, started: Date.now() });
                this.push(entry);
                return;
            }
            case 'Network.responseReceived': {
                const pending = this.requests.get(`${sessionId || ''}#${params.requestId}`);
                if (!pending)
                    return;
                pending.entry.status = params.response?.status;
                pending.entry.mimeType = String(params.response?.mimeType || '').slice(0, 100);
                if (params.response?.fromDiskCache || params.response?.fromServiceWorker)
                    pending.entry.fromCache = true;
                return;
            }
            case 'Network.loadingFinished':
                this.finish(`${sessionId || ''}#${params.requestId}`, { encodedBytes: params.encodedDataLength });
                return;
            case 'Network.loadingFailed':
                this.finish(`${sessionId || ''}#${params.requestId}`, {
                    failed: true, error: params.canceled ? 'canceled' : (0, browser_url_1.redactBrowserText)(params.errorText || params.blockedReason || 'failed', 200),
                });
                return;
        }
    }
    finish(key, update) {
        const pending = this.requests.get(key);
        if (!pending)
            return;
        this.requests.delete(key);
        Object.assign(pending.entry, update, { durationMs: Date.now() - pending.started });
        if (typeof pending.entry.encodedBytes === 'number')
            pending.entry.encodedBytes = Math.max(0, Math.round(pending.entry.encodedBytes));
    }
    push(entry) {
        this.network.push(entry);
        if (this.network.length > exports.NETWORK_LOG_LIMIT)
            this.network.splice(0, this.network.length - exports.NETWORK_LOG_LIMIT);
        if (this.requests.size > exports.NETWORK_LOG_LIMIT) {
            for (const key of [...this.requests.keys()].slice(0, this.requests.size - exports.NETWORK_LOG_LIMIT))
                this.requests.delete(key);
        }
    }
}
exports.CdpTabState = CdpTabState;
//# sourceMappingURL=browser-cdp.js.map