"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BrowserManager = void 0;
const browser_download_history_1 = require("./browser-download-history");
const browser_download_1 = require("./browser-download");
const desktop_i18n_1 = require("../desktop-i18n");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const browser_profile_lease_1 = require("./browser-profile-lease");
const browser_theme_1 = require("./browser-theme");
const node_crypto_1 = require("node:crypto");
const node_fs_2 = require("node:fs");
const node_path_2 = require("node:path");
const electron_1 = require("electron");
const browser_automation_1 = require("./browser-automation");
const browser_profile_store_1 = require("./browser-profile-store");
const browser_session_cookie_store_1 = require("./browser-session-cookie-store");
const browser_types_1 = require("./browser-types");
const browser_batch_1 = require("./browser-batch");
const browser_observation_1 = require("./browser-observation");
const browser_files_1 = require("./browser-files");
const browser_url_1 = require("./browser-url");
const AGENT_CONTEXT_MENU_GRACE_MS = 1500;
const CONSOLE_LIMIT = 500;
const ANNOTATION_WORLD_ID = 999;
const ANNOTATION_CANCEL_EVENT = '__hermes_browser_cancel_annotation__';
const ANNOTATION_STATE_KEY = '__hermes_browser_annotation_state__';
const SESSION_COOKIE_PERSIST_DELAY_MS = 750;
const SESSION_SHUTDOWN_TIMEOUT_MS = 2_000;
const HTML_PREVIEW_MAX_BYTES = 10 * 1024 * 1024;
function copyTab(tab) {
    return { ...tab };
}
function nextDownloadPath(directory, fileName) {
    const safeFileName = (0, node_path_2.basename)(fileName).replace(/[\u0000-\u001f]/g, '_') || 'download';
    const initial = (0, node_path_2.join)(directory, safeFileName);
    if (!(0, node_fs_2.existsSync)(initial))
        return initial;
    const extension = (0, node_path_2.extname)(safeFileName);
    const stem = safeFileName.slice(0, safeFileName.length - extension.length);
    for (let index = 1; index < 10_000; index += 1) {
        const candidate = (0, node_path_2.join)(directory, `${stem} (${index})${extension}`);
        if (!(0, node_fs_2.existsSync)(candidate))
            return candidate;
    }
    return (0, node_path_2.join)(directory, `${stem}-${Date.now()}${extension}`);
}
function proxyConfig(profile) {
    if (profile.proxyMode === 'system')
        return { mode: 'system' };
    if (profile.proxyMode === 'fixed_servers') {
        return { mode: 'fixed_servers', proxyRules: profile.proxyRules };
    }
    return { mode: 'direct' };
}
class BrowserManager {
    window;
    options;
    colorScheme = 'light';
    automation = new browser_automation_1.BrowserAutomation();
    profileStore;
    records = new Map();
    tabMutationQueue = Promise.resolve();
    downloads = [];
    downloadedFileIdentities = new Map();
    downloadHistory;
    downloadHistoryCheckpoint = 0;
    downloadActions = new Set();
    downloadItems = new Map();
    agentDownloads = new browser_files_1.BrowserDownloadStore();
    permissions = [];
    browserSessions = new Map();
    sessionCookieStore = new browser_session_cookie_store_1.BrowserSessionCookieStore();
    sessionCookieRestorePromises = new Map();
    sessionCookiePersistQueues = new Map();
    sessionCookiePersistTimers = new Map();
    sessionCookieChangeListeners = new Map();
    configuredSessions = new Set();
    configuredSessionProxies = new Map();
    automationVisibleTabs = new Set();
    attachedTabs = new Set();
    automationHosts = new Map();
    profileLeases = new browser_profile_lease_1.BrowserProfileLeases(release => electron_1.app.once('will-quit', release));
    activeAnnotationTabs = new Set();
    annotationMarkerCounts = new Map();
    stateListeners = new Set();
    activeProfileId = '';
    activeTabId;
    visible = false;
    automationSize = { width: 800, height: 600 };
    panelBounds = { x: 0, y: 0, ...this.automationSize };
    constructor(window, stateRoot, options) {
        this.window = window;
        this.options = options;
        this.profileStore = new browser_profile_store_1.BrowserProfileStore(stateRoot);
        this.downloadHistory = new browser_download_history_1.BrowserDownloadHistory(stateRoot);
    }
    async initialize() {
        await this.profileStore.initialize();
        for (const entry of this.downloadHistory.load(new Set(this.profileStore.list().map(p => p.id)))) {
            this.downloads.push(entry.download);
            if (entry.identity)
                this.downloadedFileIdentities.set(entry.download.id, entry.identity);
        }
        const profile = this.profileStore.active();
        this.activeProfileId = profile.id;
        await this.restoreTabs(profile);
        this.emitState();
    }
    onStateChange(listener) {
        this.stateListeners.add(listener);
        return () => this.stateListeners.delete(listener);
    }
    state() {
        return {
            available: true,
            activeProfileId: this.activeProfileId,
            activeTabId: this.activeTabId,
            tabs: [...this.records.values()].map(record => copyTab(record.tab)),
            profiles: this.profileStore.list(),
            downloads: this.downloads.map(item => ({ ...item })),
            permissions: this.permissions.map(item => ({ ...item })),
            visible: this.visible,
            maxTabs: browser_types_1.MAX_BROWSER_TABS,
        };
    }
    async setColorScheme(scheme) {
        this.colorScheme = scheme;
        await Promise.all([...this.records.values()].map(record => (0, browser_theme_1.applyBrowserColorScheme)(record.view, scheme)));
    }
    setViewport(bounds, visible) {
        this.panelBounds = {
            x: Math.max(0, Math.round(bounds.x)),
            y: Math.max(0, Math.round(bounds.y)),
            width: Math.max(1, Math.round(bounds.width)),
            height: Math.max(1, Math.round(bounds.height)),
        };
        const { width, height } = this.panelBounds;
        // A hidden or collapsed panel can report a 1×1 placeholder.
        if (visible && width > 1 && height > 1)
            this.automationSize = { width, height };
        this.visible = visible;
        this.syncViews();
        this.emitState();
        return this.state();
    }
    async createTab(url = 'about:blank', activate = true) {
        return this.openTab(url, activate, true);
    }
    async createHtmlPreviewTab(html, title, activate = true) {
        const size = Buffer.byteLength(html, 'utf8');
        if (size > HTML_PREVIEW_MAX_BYTES)
            throw new Error('HTML preview is too large');
        const previewTitle = String(title || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 256) || 'HTML Preview';
        const dataUrl = `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
        return this.openTab('about:blank', activate, true, { dataUrl, title: previewTitle });
    }
    async openTab(url, activate, waitForLoad, htmlPreview, openerTabId) {
        const normalizedUrl = (0, browser_url_1.normalizeBrowserUrl)(url, { allowBlank: true });
        const { record, loading } = await this.mutateTabs(async () => {
            const profile = this.requireProfile(this.activeProfileId);
            const record = await this.buildTab(profile, normalizedUrl);
            record.openerTabId = openerTabId;
            // Map insertion order is creation order, independent of tab activation.
            while (this.records.size >= browser_types_1.MAX_BROWSER_TABS) {
                await this.closeTabRecord(this.records.keys().next().value);
            }
            if (htmlPreview) {
                record.htmlPreviewTitle = htmlPreview.title;
                record.ephemeral = true;
                record.tab.title = htmlPreview.title;
            }
            this.records.set(record.tab.id, record);
            if (activate || !this.activeTabId)
                this.activeTabId = record.tab.id;
            this.syncViews();
            const loading = record.view.webContents.loadURL(htmlPreview?.dataUrl || normalizedUrl).catch(() => {
                record.tab.loading = false;
                this.refreshTab(record);
                this.emitState();
            });
            await this.persistTabs();
            this.emitState();
            return { record, loading };
        });
        // A slow page must not block another tab's creation or closure.
        if (waitForLoad)
            await loading;
        return copyTab(record.tab);
    }
    mutateTabs(operation) {
        const result = this.tabMutationQueue.then(operation);
        this.tabMutationQueue = result.then(() => undefined, () => undefined);
        return result;
    }
    async closeTab(tabId) {
        return this.mutateTabs(() => this.closeTabRecord(tabId));
    }
    async closeTabRecord(tabId) {
        const record = this.requireTab(tabId);
        await this.clearAnnotations(tabId, false);
        const ids = [...this.records.keys()];
        const index = ids.indexOf(tabId);
        const contents = record.view.webContents;
        this.window.contentView.removeChildView(record.view);
        this.automation.detach(tabId, contents);
        this.automationHosts.get(tabId)?.contentView.removeChildView(record.view);
        this.automationHosts.get(tabId)?.destroy();
        this.automationHosts.delete(tabId);
        this.attachedTabs.delete(tabId);
        this.automationVisibleTabs.delete(tabId);
        if (contents && !contents.isDestroyed())
            contents.close();
        this.records.delete(tabId);
        if (this.activeTabId === tabId)
            this.activeTabId = [...this.records.keys()][Math.max(0, index - 1)];
        await this.persistTabs();
        this.syncViews();
        this.emitState();
        return this.state();
    }
    activateTab(tabId) {
        this.requireTab(tabId);
        this.activeTabId = tabId;
        this.syncViews();
        this.emitState();
        return this.state();
    }
    async navigate(tabId, url) {
        const record = this.requireTab(tabId);
        const normalized = (0, browser_url_1.normalizeBrowserUrl)(url);
        await record.view.webContents.loadURL(normalized);
        return copyTab(record.tab);
    }
    async navigationAction(tabId, action) {
        const record = this.requireTab(tabId);
        const navigation = record.view.webContents.navigationHistory;
        if (action === 'back' && navigation.canGoBack())
            navigation.goBack();
        else if (action === 'forward' && navigation.canGoForward())
            navigation.goForward();
        else if (action === 'reload')
            record.view.webContents.reload();
        else if (action === 'stop')
            record.view.webContents.stop();
        return copyTab(record.tab);
    }
    async createProfile(input) {
        if (input.rootDirectory) {
            const sessionPath = (0, node_path_2.join)(input.rootDirectory, 'data');
            this.validateSessionScope(sessionPath);
            await this.profileLeases.acquire(sessionPath);
        }
        const profile = await this.profileStore.create(input);
        this.emitState();
        return profile;
    }
    async chooseProfileRootDirectory(defaultPath) {
        const result = await electron_1.dialog.showOpenDialog(this.window, {
            properties: ['openDirectory', 'createDirectory'],
            defaultPath: String(defaultPath || '').trim() || electron_1.app.getPath('documents'),
        });
        return result.canceled ? null : result.filePaths[0] || null;
    }
    async renameProfile(profileId, name) {
        const profile = await this.profileStore.renameProfile(profileId, name);
        this.emitState();
        return profile;
    }
    profileSwitchImpact() {
        const pendingAnnotations = new Set([...this.activeAnnotationTabs, ...this.annotationMarkerCounts.keys()]).size;
        return {
            activeAgentRuns: [...this.records.values()].filter(record => record.tab.agentControl !== 'idle').length,
            activeDownloads: this.downloads.filter(item => item.state === 'progressing').length,
            pendingAnnotations,
            openTabs: this.records.size,
            requiresConfirmation: pendingAnnotations > 0 || this.downloads.some(item => item.state === 'progressing') || [...this.records.values()].some(record => record.tab.agentControl !== 'idle'),
        };
    }
    async switchProfile(profileId, force = false) {
        if (profileId === this.activeProfileId)
            return this.state();
        const impact = this.profileSwitchImpact();
        if (impact.requiresConfirmation && !force)
            throw new Error('Profile switch requires confirmation while an Agent or download is active');
        await Promise.all([...new Set([...this.activeAnnotationTabs, ...this.annotationMarkerCounts.keys()])].map(tabId => this.clearAnnotations(tabId)));
        await this.persistTabs();
        await this.flushProfileSession(this.requireProfile(this.activeProfileId));
        this.destroyViews();
        const profile = await this.profileStore.setActive(profileId);
        this.activeProfileId = profile.id;
        await this.restoreTabs(profile);
        this.emitState();
        return this.state();
    }
    async updateProfile(profileId, input) {
        const previous = { ...this.requireProfile(profileId), tabs: [...this.requireProfile(profileId).tabs] };
        const nextRoot = String(input.rootDirectory || previous.rootPath).trim();
        const nextProxyMode = input.proxyMode || previous.proxyMode;
        const nextProxyRules = nextProxyMode === 'fixed_servers'
            ? String(input.proxyRules ?? previous.proxyRules).trim()
            : '';
        const rootChanged = (0, node_path_2.resolve)(nextRoot) !== (0, node_path_2.resolve)(previous.rootPath);
        if (rootChanged) {
            this.validateSessionScope((0, node_path_2.join)(nextRoot, 'data'));
            await this.profileLeases.acquire(previous.sessionPath);
            await this.profileLeases.acquire((0, node_path_2.join)(nextRoot, 'data'));
        }
        const connectionChanged = rootChanged
            || nextProxyMode !== previous.proxyMode
            || nextProxyRules !== previous.proxyRules;
        const rebuildActiveProfile = profileId === this.activeProfileId && connectionChanged;
        if (rebuildActiveProfile) {
            await this.persistTabs();
            await this.flushProfileSession(previous);
        }
        const profile = await this.profileStore.update(profileId, input);
        if (rebuildActiveProfile) {
            this.destroyViews();
            if (rootChanged)
                this.releaseProfileSession(previous.sessionPath);
            await this.restoreTabs(profile);
        }
        this.emitState();
        return profile;
    }
    async deleteProfile(profileId) {
        if (profileId === this.activeProfileId)
            throw new Error('Switch away from a profile before deleting it');
        await this.profileLeases.acquire(this.requireProfile(profileId).sessionPath);
        const removed = await this.profileStore.deleteProfile(profileId);
        for (let i = this.downloads.length - 1; i >= 0; i--) {
            if (this.downloads[i].profileId === profileId) {
                this.downloadedFileIdentities.delete(this.downloads[i].id);
                this.downloads.splice(i, 1);
            }
        }
        this.persistDownloadHistory();
        const managedRoot = (0, node_path_2.resolve)(this.profileStore.root, 'profiles');
        if ((0, node_path_2.resolve)(removed.sessionPath).startsWith(`${managedRoot}${process.platform === 'win32' ? '\\' : '/'}`)) {
            await electron_1.shell.trashItem((0, node_path_2.dirname)(removed.sessionPath)).catch(() => undefined);
        }
        this.emitState();
        return this.state();
    }
    async clearProfileData(profileId, kind) {
        const profile = this.requireProfile(profileId);
        if (kind === 'permission-audit') {
            for (let index = this.permissions.length - 1; index >= 0; index -= 1) {
                if (this.permissions[index].profileId === profileId)
                    this.permissions.splice(index, 1);
            }
        }
        else {
            const browserSession = await this.profileSession(profile);
            await this.waitForSessionCookieRestore(profile);
            if (kind === 'cache')
                await browserSession.clearCache();
            else {
                await browserSession.clearStorageData();
                await this.persistSessionCookies(profile, browserSession);
                browserSession.flushStorageData();
                await browserSession.cookies.flushStore();
            }
            if (profileId === this.activeProfileId) {
                for (const record of this.records.values())
                    record.view.webContents.reload();
            }
        }
        this.emitState();
        return this.state();
    }
    persistDownloadHistory(checkpoint = false) {
        if (checkpoint && Date.now() - this.downloadHistoryCheckpoint < 1000)
            return;
        try {
            this.downloadHistory.save(this.downloads, this.downloadedFileIdentities);
            this.downloadHistoryCheckpoint = Date.now();
        }
        catch (error) {
            console.warn('[desktop-browser] unable to persist download history:', error);
        }
    }
    refreshDownloads() {
        for (const item of this.downloads) {
            if (item.state !== 'completed' || this.downloadItems.has(item.id))
                continue;
            item.fileAvailable = false;
            try {
                if (!item.savePath || !(0, node_path_1.isAbsolute)(item.savePath))
                    continue;
                const current = (0, node_fs_1.lstatSync)(item.savePath);
                const original = this.downloadedFileIdentities.get(item.id);
                item.fileAvailable = current.isFile() && !!original && (current.dev === original.dev && current.ino === original.ino && current.size === original.size
                    && current.mtimeMs === original.mtimeMs);
            }
            catch { /* File moved/deleted externally; keep the history record. */ }
        }
        this.emitState();
        return this.state();
    }
    async downloadAction(downloadId, action) {
        if (!['open', 'reveal', 'remove', 'trash'].includes(action))
            throw new Error('BROWSER_DOWNLOAD_INVALID_ACTION');
        if (this.downloadActions.has(downloadId))
            throw new Error('BROWSER_DOWNLOAD_ACTIVE');
        this.downloadActions.add(downloadId);
        try {
            return await this.performDownloadAction(downloadId, action);
        }
        finally {
            this.downloadActions.delete(downloadId);
        }
    }
    async performDownloadAction(downloadId, action) {
        const download = this.downloads.find(item => item.id === downloadId);
        if (!download)
            throw new Error('BROWSER_DOWNLOAD_NOT_FOUND');
        // Resolve only Desktop-owned records, never a path supplied by the renderer.
        if (this.downloadItems.has(downloadId) || download.state === 'progressing')
            throw new Error('BROWSER_DOWNLOAD_ACTIVE');
        if (action === 'remove') {
            this.downloads.splice(this.downloads.indexOf(download), 1);
            this.downloadedFileIdentities.delete(downloadId);
        }
        else {
            const path = download.savePath;
            if (download.state !== 'completed' || !path || !(0, node_path_1.isAbsolute)(path))
                throw new Error('BROWSER_DOWNLOAD_FILE_UNAVAILABLE');
            let regular = false;
            let identity;
            try {
                identity = (0, node_fs_1.lstatSync)(path);
                regular = identity.isFile();
            }
            catch { /* moved or deleted outside Desktop */ }
            const original = this.downloadedFileIdentities.get(downloadId);
            if (!original)
                regular = false;
            if (original && identity && (original.dev !== identity.dev || original.ino !== identity.ino
                || original.size !== identity.size || original.mtimeMs !== identity.mtimeMs))
                regular = false;
            if (!regular)
                throw new Error('BROWSER_DOWNLOAD_FILE_UNAVAILABLE');
            if (action === 'open') {
                if (await electron_1.shell.openPath(path))
                    throw new Error('BROWSER_DOWNLOAD_OPEN_FAILED');
            }
            else if (action === 'reveal') {
                electron_1.shell.showItemInFolder(path);
            }
            else if (action === 'trash') {
                const result = await electron_1.dialog.showMessageBox(this.window, {
                    type: 'warning', title: (0, desktop_i18n_1.t)('browser.trashDownloadTitle'),
                    message: (0, desktop_i18n_1.t)('browser.trashDownloadMessage', { name: download.fileName }),
                    buttons: [(0, desktop_i18n_1.t)('common.cancel'), (0, desktop_i18n_1.t)('browser.trashDownloadConfirm')], defaultId: 0, cancelId: 0,
                });
                if (result.response !== 1)
                    return this.state();
                // Revalidate after the asynchronous native confirmation. Never trash a directory/symlink.
                try {
                    const current = (0, node_fs_1.lstatSync)(path);
                    regular = current.isFile() && current.dev === identity?.dev && current.ino === identity?.ino
                        && current.mtimeMs === identity?.mtimeMs && current.size === identity?.size;
                }
                catch {
                    regular = false;
                }
                if (!regular)
                    throw new Error('BROWSER_DOWNLOAD_FILE_UNAVAILABLE');
                await electron_1.shell.trashItem(path);
                // Other records can point at the same overwritten destination; leave their history intact.
                this.downloads.splice(this.downloads.indexOf(download), 1);
                this.downloadedFileIdentities.delete(downloadId);
            }
            else
                throw new Error('BROWSER_DOWNLOAD_INVALID_ACTION');
        }
        this.persistDownloadHistory();
        this.emitState();
        return this.state();
    }
    cancelDownload(downloadId) {
        const download = this.downloads.find(item => item.id === downloadId);
        if (!download)
            throw new Error('Browser download not found');
        if (download.state !== 'progressing')
            return this.state();
        const item = this.downloadItems.get(downloadId);
        if (!item)
            throw new Error('Browser download is no longer active');
        download.state = 'cancelled';
        this.downloadItems.delete(downloadId);
        item.cancel();
        this.persistDownloadHistory();
        this.emitState();
        return this.state();
    }
    async attachPluginCdp(tabId) {
        const record = this.requireTab(tabId);
        return this.withAutomationView(record, () => this.automation.attachPluginCdp(record.view.webContents));
    }
    async sendPluginCdp(tabId, method, params, sessionId) {
        const record = this.requireTab(tabId);
        return this.withAutomationView(record, () => this.automation.sendPluginCdp(record.view.webContents, method, params, sessionId));
    }
    async pluginCdpEvents(tabId, cursor, limit) {
        const record = this.requireTab(tabId);
        return this.automation.pluginCdpEvents(record.view.webContents, cursor, limit);
    }
    async snapshot(tabId, options = {}) {
        const record = this.requireTab(tabId);
        let snapshot = await this.automation.snapshot(tabId, record.view.webContents, options);
        // Loading tabs can expose only the document root for a short time. Never retry an action.
        for (let attempt = 0; !options.snapshotId && snapshot.totalNodes <= 1 && attempt < 3; attempt++) {
            await new Promise(resolve => setTimeout(resolve, 100));
            snapshot = await this.automation.snapshot(tabId, record.view.webContents, options);
        }
        return snapshot;
    }
    async readText(tabId, options) {
        const record = this.requireTab(tabId);
        return this.automation.readText(tabId, record.view.webContents, options);
    }
    async interact(tabId, action, assertActive = () => { }) {
        assertActive();
        const record = this.requireTab(tabId);
        const before = this.automation.observedState(tabId);
        const options = this.automation.snapshotSelection(tabId);
        const targets = this.automation.observedTargets(tabId, 'snapshot_id' in action ? action.snapshot_id : undefined, [action]);
        const generation = record.documentGeneration || 0;
        const tabs = new Set(this.records.keys());
        const started = Date.now();
        return this.withAutomationView(record, async () => {
            this.allowAgentContextMenu(record, [action]);
            await this.automation.interact(tabId, record.view.webContents, action, assertActive);
            const pointer = this.automation.lastPointer(record.view.webContents);
            const evidence = await this.observeOperation(record, before, targets, options, generation, tabs, assertActive, started);
            if (pointer && evidence.observation)
                evidence.observation.pointer = pointer;
            return { ...copyTab(record.tab), ...evidence };
        });
    }
    allowAgentContextMenu(record, actions) {
        if (actions.some(action => action.action === 'right_click' || action.action === 'click_at' && action.button === 'right')) {
            record.suppressContextMenuUntil = Date.now() + AGENT_CONTEXT_MENU_GRACE_MS;
        }
    }
    /**
     * While the agent controls a tab, alert/confirm stay off the user's screen: the agent sees
     * them as observation.dialog and answers through DevTools. Electron's internal -run-dialog
     * handler (which shows the native box) is only used for the user's own browsing, or when
     * the user takes over while a dialog is still unanswered.
     */
    routePageDialogs(record) {
        const emitter = record.view.webContents;
        if (typeof emitter.listeners !== 'function')
            return;
        const native = emitter.listeners('-run-dialog');
        if (!native.length)
            return;
        record.nativeDialogListeners = native;
        emitter.removeAllListeners('-run-dialog');
        emitter.on('-run-dialog', (info, callback) => {
            if (record.tab.agentControl === 'active') {
                record.heldDialog = { info, callback };
                return;
            }
            for (const listener of native)
                listener.call(emitter, info, callback);
        });
    }
    releaseHeldDialog(record) {
        const held = record.heldDialog;
        if (!held)
            return;
        record.heldDialog = undefined;
        // Only hand an unanswered dialog to the user; the page would otherwise stay blocked.
        if (!this.automation.pageDialog(record.view.webContents))
            return;
        for (const listener of record.nativeDialogListeners || [])
            listener.call(record.view.webContents, held.info, held.callback);
    }
    pageDialog(tabId) {
        return this.automation.pageDialog(this.requireTab(tabId).view.webContents);
    }
    async handleDialog(tabId, accept, promptText) {
        const record = this.requireTab(tabId);
        const before = this.automation.observedState(tabId);
        const options = this.automation.snapshotSelection(tabId);
        const generation = record.documentGeneration || 0;
        const tabs = new Set(this.records.keys());
        const dialog = await this.automation.handleDialog(tabId, record.view.webContents, accept, promptText);
        // DevTools already answered the page; Electron's callback for the held dialog is dropped, as it
        // is when Electron aborts its own box.
        record.heldDialog = undefined;
        const evidence = await this.observeOperation(record, before, [], options, generation, tabs, () => { }, Date.now());
        return { ...copyTab(record.tab), ...evidence, dialog };
    }
    networkEntries(tabId) {
        return this.automation.networkEntries(this.requireTab(tabId).view.webContents);
    }
    clearNetwork(tabId) {
        this.automation.clearNetwork(this.requireTab(tabId).view.webContents);
    }
    async observeOperation(record, before, targets, options, generation, tabs, assertActive, started = Date.now()) {
        const tabId = record.tab.id;
        const contents = record.view.webContents;
        // The page is blocked until the dialog is answered, so report it instead of reading a snapshot.
        const dialog = this.automation.pageDialog(contents);
        if (dialog) {
            return { observation: { status: 'observed', tabId, changed: true, dialog,
                    hint: `The page opened a ${dialog.type} dialog and is blocked until it is answered. Call ekko_studio_browser_dialog with action=accept or action=dismiss, then take a new snapshot.` } };
        }
        try {
            assertActive();
            const newDocument = () => (record.documentGeneration || 0) !== generation;
            const read = async () => {
                try {
                    return await this.snapshot(tabId, newDocument() ? {} : options);
                }
                catch (error) {
                    // A clicked control may remove its own scoped region.
                    if (!options.selector)
                        throw error;
                    assertActive();
                    return this.snapshot(tabId);
                }
            };
            const observe = () => (0, browser_observation_1.observeBrowserState)(newDocument() ? undefined : before, this.automation.observedState(tabId), newDocument() ? [] : targets);
            let snapshot = await read();
            let observation = observe();
            // Read-only settling catches async rendering and popup creation; dispatched actions are never replayed.
            for (let attempt = 0; attempt < 3; attempt++) {
                await new Promise(resolve => setTimeout(resolve, 100));
                assertActive();
                snapshot = await read();
                observation = observe();
                if (observation.changed && !record.view.webContents.isLoading())
                    break;
            }
            const openedTabs = [...this.records.values()].filter(item => !tabs.has(item.tab.id) && item.openerTabId === tabId)
                .map(item => ({ id: item.tab.id, title: (0, browser_url_1.redactBrowserText)(item.tab.title), url: (0, browser_url_1.publicBrowserUrl)(item.tab.url) }));
            observation.tabId = tabId;
            observation.navigation = newDocument() ? 'new_document' : before && before.url !== snapshot.url ? 'same_document' : undefined;
            if (newDocument())
                observation.changed = true;
            if (openedTabs.length) {
                observation.openedTabs = openedTabs;
                observation.changed = true;
                observation.hint = 'A new tab opened. Use its tab_id and snapshot to inspect the destination; the originating tab is not destination evidence.';
                if (openedTabs.length === 1)
                    snapshot = await this.snapshot(openedTabs[0].id);
            }
            const fileChooser = this.automation.fileChooserSince(contents, started);
            if (fileChooser) {
                observation.fileChooser = fileChooser;
                observation.changed = true;
                observation.hint = `The page tried to open a file picker; the OS dialog was suppressed. Call ekko_studio_browser_upload without ref to give it ${fileChooser.multiple ? 'files' : 'one file'}.`;
            }
            assertActive();
            return { snapshot, observation };
        }
        catch (error) {
            const lateDialog = this.automation.pageDialog(contents);
            if (lateDialog) {
                return { observation: { status: 'observed', tabId, changed: true, dialog: lateDialog,
                        hint: `The page opened a ${lateDialog.type} dialog. Call ekko_studio_browser_dialog with action=accept or action=dismiss, then take a new snapshot.` } };
            }
            assertActive();
            const message = (0, browser_url_1.redactBrowserText)(error instanceof Error ? error.message : String(error), 500);
            return { snapshotError: message, observation: { status: 'unavailable',
                    hint: 'The action was already dispatched, but follow-up evidence is unavailable. Read a fresh snapshot before deciding what to do; do not replay the action automatically.' } };
        }
    }
    async interactBatch(tabId, input, snapshotId, assertControl) {
        assertControl();
        const record = this.requireTab(tabId);
        return this.withAutomationView(record, () => this.runBatch(tabId, input, snapshotId, assertControl));
    }
    async runBatch(tabId, input, snapshotId, assertControl) {
        const actions = (0, browser_batch_1.parseBrowserBatchActions)(input);
        const record = this.requireTab(tabId);
        const snapshotOptions = this.automation.snapshotSelection(tabId);
        const prepared = this.automation.prepareBatch(tabId, snapshotId, actions);
        const before = this.automation.observedState(tabId);
        const targets = this.automation.observedTargets(tabId, snapshotId, actions);
        const tabs = new Set(this.records.keys());
        const generation = record.documentGeneration || 0;
        const deadline = Date.now() + browser_batch_1.BROWSER_BATCH_TIMEOUT_MS;
        const assertActive = () => {
            assertControl();
            if (Date.now() >= deadline)
                throw new Error('Browser batch timed out; remaining actions were skipped');
            if (this.records.get(tabId) !== record || record.view.webContents.isDestroyed())
                throw new Error('Browser tab is closed');
            if ((record.documentGeneration || 0) !== generation) {
                throw new Error('Browser page navigated; take a new snapshot before continuing');
            }
        };
        const result = { tabId, completed: 0, total: actions.length, results: [] };
        const started = Date.now();
        this.allowAgentContextMenu(record, actions);
        for (let index = 0; index < prepared.length; index += 1) {
            const action = actions[index].action;
            // A page dialog blocks the page; the remaining steps would act on an unknown state.
            if (result.completed !== index || this.automation.pageDialog(record.view.webContents)) {
                result.results.push({ index, action, status: 'skipped' });
                continue;
            }
            try {
                assertActive();
                const resolved = await this.automation.resolveBatchAction(tabId, record.view.webContents, prepared[index]);
                assertActive();
                await this.automation.interact(tabId, record.view.webContents, resolved, assertActive);
                result.completed += 1;
                result.results.push({ index, action, status: 'completed' });
            }
            catch (error) {
                result.results.push({ index, action, status: 'failed', error: (0, browser_url_1.redactBrowserText)(error instanceof Error ? error.message : String(error), 500) });
            }
        }
        try {
            assertControl();
            if (Date.now() >= deadline)
                throw new Error('Browser batch timed out');
            Object.assign(result, await this.observeOperation(record, before, targets.filter(target => target.actionIndex < result.completed), snapshotOptions, generation, tabs, () => {
                assertControl();
                if (Date.now() >= deadline)
                    throw new Error('Browser batch timed out');
            }, started));
            assertControl();
        }
        catch (error) {
            delete result.snapshot;
            result.snapshotError = (0, browser_url_1.redactBrowserText)(error instanceof Error ? error.message : String(error), 500);
        }
        return result;
    }
    async upload(tabId, snapshotId, ref, files, method, assertActive = () => { }) {
        assertActive();
        const record = this.requireTab(tabId);
        const before = this.automation.observedState(tabId);
        const options = this.automation.snapshotSelection(tabId);
        const generation = record.documentGeneration || 0;
        const tabs = new Set(this.records.keys());
        return this.withAutomationView(record, async () => {
            const upload = await this.automation.upload(tabId, record.view.webContents, snapshotId, ref, files, method, assertActive);
            const evidence = await this.observeOperation(record, before, [], options, generation, tabs, assertActive);
            return { ...copyTab(record.tab), ...evidence, upload };
        });
    }
    async wait(tabId, options, assertActive = () => { }) {
        const record = this.requireTab(tabId);
        return this.withAutomationView(record, () => this.automation.wait(tabId, record.view.webContents, options, () => {
            assertActive();
            if (this.records.get(tabId) !== record || record.view.webContents.isDestroyed())
                throw new Error('Browser tab is closed');
        }));
    }
    /** Fetch a link/media target with the tab's own session and hold it in memory for chunked reads. */
    async downloadStart(tabId, source) {
        const record = this.requireTab(tabId);
        const contents = record.view.webContents;
        let url = source.url || '';
        let suggested = '';
        if (!url) {
            if (!source.snapshotId || !source.ref)
                throw new Error('url or snapshot_id and ref are required');
            ({ url, fileName: suggested } = await this.automation.downloadSource(tabId, contents, source.snapshotId, source.ref));
        }
        else if (!/^(?:blob|data):/i.test(url)) {
            url = new URL(url, contents.getURL()).toString();
        }
        if (/^blob:/i.test(url)) {
            const blob = await this.automation.readPageBlob(contents, url, browser_files_1.MAX_BROWSER_DOWNLOAD_BYTES);
            return this.agentDownloads.add(blob.data, { fileName: suggested || 'download', mimeType: blob.type, sourceUrl: 'blob:' });
        }
        if (/^data:/i.test(url)) {
            const response = await fetch(url);
            const data = await (0, browser_files_1.readLimitedBody)(response, browser_files_1.MAX_BROWSER_DOWNLOAD_BYTES);
            return this.agentDownloads.add(data, { fileName: suggested || 'download', mimeType: (response.headers.get('content-type') || '').split(';')[0], sourceUrl: 'data:' });
        }
        // The tab session carries the page's cookies and proxy, so authenticated files download like a user click.
        // Redirects are followed manually so every hop passes the same address policy as navigation.
        const referer = /^https?:/i.test(contents.getURL()) ? `${new URL(contents.getURL()).origin}/` : undefined;
        const downloaded = await (0, browser_download_1.downloadBrowserFile)(contents.session, url, referer);
        return this.agentDownloads.add(downloaded.data, {
            fileName: (0, browser_files_1.fileNameFromResponse)(downloaded.url, downloaded.contentDisposition, suggested),
            mimeType: downloaded.mimeType, sourceUrl: (0, browser_url_1.publicBrowserUrl)(downloaded.url),
        });
    }
    downloadRead(downloadId, offset) {
        return this.agentDownloads.read(downloadId, offset);
    }
    async screenshot(tabId, fullPage = false) {
        const record = this.requireTab(tabId);
        return this.withAutomationView(record, () => this.automation.screenshot(tabId, record.view.webContents, fullPage));
    }
    consoleEntries(tabId) {
        return this.requireTab(tabId).console.map(entry => ({ ...entry }));
    }
    clearConsole(tabId) {
        this.requireTab(tabId).console = [];
    }
    setAgentControl(tabId, control, label, action) {
        const record = this.requireTab(tabId);
        const tab = record.tab;
        if ((tab.agentControl === 'active') !== (control === 'active')) {
            // Agent clicks on upload buttons must not open the OS file dialog on the user's screen.
            void this.automation.setFileChooserInterception(record.view.webContents, control === 'active').catch(() => undefined);
        }
        tab.agentControl = control;
        if (control !== 'active')
            this.releaseHeldDialog(record);
        tab.agentLabel = label;
        tab.agentAction = action;
        this.emitState();
    }
    revokeAgentControl(tabId) {
        this.setAgentControl(tabId, 'idle');
    }
    cancelAgentOperation(tabId) {
        const record = this.requireTab(tabId);
        if (record.view.webContents.isLoading())
            record.view.webContents.stop();
        this.automation.invalidate(tabId);
        this.revokeAgentControl(tabId);
    }
    async annotate(tabId, mode) {
        const record = this.requireTab(tabId);
        if (this.activeAnnotationTabs.has(tabId))
            throw new Error('An annotation is already active in this tab');
        const marker = (this.annotationMarkerCounts.get(tabId) || 0) + 1;
        this.visible = true;
        this.activeTabId = tabId;
        this.syncViews();
        this.activeAnnotationTabs.add(tabId);
        this.emitState();
        try {
            const selected = await record.view.webContents.executeJavaScriptInIsolatedWorld(ANNOTATION_WORLD_ID, [{
                    code: `new Promise((resolve, reject) => {
        const mode = ${JSON.stringify(mode)};
        const marker = ${marker};
        const annotationStateKey = ${JSON.stringify(ANNOTATION_STATE_KEY)};
        const root = document.documentElement;
        let annotationState = globalThis[annotationStateKey];
        if (!annotationState || !annotationState.host?.isConnected) {
          const host = document.createElement('div');
          Object.assign(host.style, { position:'fixed', inset:'0', zIndex:'2147483646', pointerEvents:'none' });
          root.appendChild(host);
          const shadowRoot = host.attachShadow({ mode:'closed' });
          const marks = new Map();
          let refreshFrame = 0;
          const positionMark = mark => {
            let r;
            if (mark.target?.isConnected) {
              const rect=mark.target.getBoundingClientRect();
              r={x:rect.left,y:rect.top,width:rect.width,height:rect.height};
            } else if (mark.documentRegion) {
              r={x:mark.documentRegion.x-scrollX,y:mark.documentRegion.y-scrollY,width:mark.documentRegion.width,height:mark.documentRegion.height};
            } else return;
            Object.assign(mark.box.style, { display:'block', left:r.x+'px', top:r.y+'px', width:r.width+'px', height:r.height+'px' });
            const below=innerHeight-(r.y+r.height)>=64;
            Object.assign(mark.badge.style, below ? { top:'calc(100% + 4px)', bottom:'auto' } : { top:'auto', bottom:'calc(100% + 4px)' });
            const alignRight=r.x+300>innerWidth;
            Object.assign(mark.badge.style, alignRight ? { left:'auto', right:'-2px' } : { left:'-2px', right:'auto' });
          };
          const refresh = () => { marks.forEach(positionMark); };
          const track = () => { refresh(); refreshFrame=requestAnimationFrame(track); };
          const destroy = () => {
            if(refreshFrame)cancelAnimationFrame(refreshFrame);
            host.remove();
            delete globalThis[annotationStateKey];
          };
          annotationState = { host, root:shadowRoot, marks, positionMark, refresh, destroy };
          globalThis[annotationStateKey] = annotationState;
          refreshFrame=requestAnimationFrame(track);
        }
        const overlay = document.createElement('div');
        const box = document.createElement('div');
        const badge = document.createElement('span');
        Object.assign(overlay.style, { position:'fixed', inset:'0', zIndex:'2147483647', cursor:'crosshair', background:'rgba(59,130,246,.04)' });
        Object.assign(box.style, { position:'fixed', display:'none', pointerEvents:'none', border:'2px solid #3b82f6', background:'rgba(59,130,246,.14)', boxSizing:'border-box' });
        Object.assign(badge.style, { position:'absolute', left:'-2px', top:'calc(100% + 4px)', maxWidth:'min(300px, calc(100vw - 16px))', maxHeight:'52px', padding:'3px 7px', overflow:'hidden', color:'#fff', background:'rgba(37,99,235,.96)', borderRadius:'6px', boxShadow:'0 3px 12px rgba(15,23,42,.28)', whiteSpace:'pre-wrap', overflowWrap:'anywhere', font:'600 12px/16px system-ui,sans-serif', boxSizing:'border-box' });
        badge.textContent = String(marker);
        box.setAttribute('data-hermes-browser-annotation-mark', String(marker));
        box.appendChild(badge);
        root.appendChild(overlay);
        annotationState.root.appendChild(box);
        const mark = { box, badge, target:null, documentRegion:null };
        annotationState.marks.set(marker, mark);
        let start = null, moveHandler = null, clickHandler = null, finished = false;
        const removePersistentMark = () => { box.remove(); annotationState.marks.delete(marker); if(!annotationState.marks.size)annotationState.destroy(); };
        const cleanup = removeMark => { overlay.remove(); if(removeMark)removePersistentMark(); removeEventListener('keydown', onKey, true); removeEventListener(${JSON.stringify(ANNOTATION_CANCEL_EVENT)}, onCancel, true); if(moveHandler)removeEventListener('mousemove',moveHandler,true); if(clickHandler)removeEventListener('click',clickHandler,true); };
        const draw = r => { Object.assign(box.style, { display:'block', left:r.x+'px', top:r.y+'px', width:r.width+'px', height:r.height+'px' }); const below=innerHeight-(r.y+r.height)>=64; Object.assign(badge.style, below ? { top:'calc(100% + 4px)', bottom:'auto' } : { top:'auto', bottom:'calc(100% + 4px)' }); const alignRight=r.x+300>innerWidth; Object.assign(badge.style, alignRight ? { left:'auto', right:'-2px' } : { left:'-2px', right:'auto' }); };
        const finish = (region, element, target) => { if(finished)return; finished=true; mark.target=target || null; mark.documentRegion={x:region.x+scrollX,y:region.y+scrollY,width:region.width,height:region.height}; annotationState.positionMark(mark); overlay.onpointerdown=null; overlay.onpointermove=null; overlay.onpointerup=null; cleanup(false); resolve({ region, element, viewport:{ width:innerWidth, height:innerHeight, scaleFactor:devicePixelRatio || 1 } }); };
        const onKey = event => { if (event.key === 'Escape') { event.preventDefault(); cleanup(true); reject(new Error('Annotation cancelled')); } };
        const onCancel = () => { cleanup(true); reject(new Error('Annotation cancelled')); };
        addEventListener('keydown', onKey, true);
        addEventListener(${JSON.stringify(ANNOTATION_CANCEL_EVENT)}, onCancel, true);
        if (mode === 'element') {
          const elementBelow = (x, y) => { overlay.style.visibility='hidden'; box.style.visibility='hidden'; const target=document.elementFromPoint(x,y); overlay.style.visibility=''; box.style.visibility=''; return target; };
          moveHandler = event => {
            if(finished)return;
            const target = elementBelow(event.clientX, event.clientY);
            if (!target || target === overlay || target === box) return;
            const r = target.getBoundingClientRect(); draw({ x:r.left, y:r.top, width:r.width, height:r.height });
          };
          clickHandler = event => {
            if(finished)return;
            event.preventDefault(); event.stopImmediatePropagation();
            const target = elementBelow(event.clientX, event.clientY);
            if (!target) return;
            const r = target.getBoundingClientRect();
            const safeIdentifier = value => { const text=String(value||'').slice(0,80); return text && /^[A-Za-z0-9_-]+$/.test(text) && !/(token|secret|password|auth|session|key)/i.test(text) ? text : undefined; };
            finish({ x:r.left, y:r.top, width:r.width, height:r.height }, { role:String(target.getAttribute('role') || '').slice(0,40) || undefined, name:String(target.getAttribute('aria-label') || target.textContent || '').trim().slice(0,120) || undefined, tag:target.tagName.toLowerCase(), id:safeIdentifier(target.id), classNames:[...target.classList].map(safeIdentifier).filter(Boolean).slice(0,8) }, target);
          };
          addEventListener('mousemove', moveHandler, true);
          addEventListener('click', clickHandler, true);
        } else {
          overlay.onpointerdown = event => { if(finished)return; start = { x:event.clientX, y:event.clientY }; overlay.setPointerCapture(event.pointerId); };
          overlay.onpointermove = event => { if (finished || !start) return; const x=Math.min(start.x,event.clientX), y=Math.min(start.y,event.clientY); draw({x,y,width:Math.abs(event.clientX-start.x),height:Math.abs(event.clientY-start.y)}); };
          overlay.onpointerup = event => { if (finished || !start) return; const region={x:Math.min(start.x,event.clientX),y:Math.min(start.y,event.clientY),width:Math.abs(event.clientX-start.x),height:Math.abs(event.clientY-start.y)}; if(region.width<4||region.height<4){cleanup(true);reject(new Error('Selection is too small'));return;} finish(region); };
        }
      })`,
                }], true);
            const whole = await this.automation.screenshot(tabId, record.view.webContents, false);
            this.annotationMarkerCounts.set(tabId, marker);
            return {
                tabId,
                marker,
                mode,
                url: (0, browser_url_1.publicBrowserUrl)(record.tab.url),
                title: (0, browser_url_1.redactBrowserText)(record.tab.title),
                viewport: selected.viewport,
                region: selected.region,
                element: selected.element ? {
                    ...selected.element,
                    role: selected.element.role ? (0, browser_url_1.redactBrowserText)(selected.element.role, 40) : undefined,
                    name: selected.element.name ? (0, browser_url_1.redactBrowserText)(selected.element.name, 120) : undefined,
                } : undefined,
                // Keep the full visible browser viewport. Completed numbered marks stay
                // rendered until the annotation session is sent or cleared, so one
                // screenshot can explain multiple selections to the vision model.
                screenshot: whole,
            };
        }
        catch (error) {
            await this.cleanupAnnotationPage(tabId, `(()=>{const state=globalThis[${JSON.stringify(ANNOTATION_STATE_KEY)}];const mark=state?.marks?.get(${marker});if(mark){mark.box.remove();state.marks.delete(${marker});if(!state.marks.size)state.destroy()}})()`);
            throw error;
        }
        finally {
            await this.cleanupAnnotationPage(tabId, `dispatchEvent(new CustomEvent(${JSON.stringify(ANNOTATION_CANCEL_EVENT)}))`);
            this.activeAnnotationTabs.delete(tabId);
            this.emitState();
        }
    }
    async cancelAnnotation(tabId) {
        if (!this.activeAnnotationTabs.has(tabId))
            return false;
        const contents = this.records.get(tabId)?.view.webContents;
        if (!contents || contents.isDestroyed()) {
            this.activeAnnotationTabs.delete(tabId);
            this.emitState();
            return false;
        }
        await this.cleanupAnnotationPage(tabId, `dispatchEvent(new CustomEvent(${JSON.stringify(ANNOTATION_CANCEL_EVENT)}))`);
        return true;
    }
    async updateAnnotationNote(tabId, marker, note) {
        const record = this.requireTab(tabId);
        if (!this.annotationMarkerCounts.has(tabId))
            return false;
        const normalized = note.trim().slice(0, 500);
        return record.view.webContents.executeJavaScriptInIsolatedWorld(ANNOTATION_WORLD_ID, [{
                code: `(()=>{const state=globalThis[${JSON.stringify(ANNOTATION_STATE_KEY)}];const mark=state?.marks?.get(${marker});if(!mark)return false;mark.badge.textContent=${JSON.stringify(String(marker))}+(${JSON.stringify(normalized)}?' · '+${JSON.stringify(normalized)}:'');state.positionMark(mark);return true})()`,
            }], true).then(Boolean).catch(() => false);
    }
    async captureAnnotations(tabId) {
        if (!this.annotationMarkerCounts.has(tabId))
            throw new Error('Browser annotation session not found');
        const record = this.requireTab(tabId);
        await record.view.webContents.executeJavaScriptInIsolatedWorld(ANNOTATION_WORLD_ID, [{
                code: `globalThis[${JSON.stringify(ANNOTATION_STATE_KEY)}]?.refresh?.()`,
            }], true).catch(() => undefined);
        return this.screenshot(tabId, false);
    }
    async removeAnnotation(tabId, marker) {
        if (!Number.isSafeInteger(marker) || marker < 1)
            throw new Error('Invalid browser annotation marker');
        if (this.activeAnnotationTabs.has(tabId))
            throw new Error('An annotation is already active in this tab');
        const contents = this.requireTab(tabId).view.webContents;
        if (!contents || contents.isDestroyed())
            throw new Error('Browser tab is no longer available');
        const remaining = await contents.executeJavaScriptInIsolatedWorld(ANNOTATION_WORLD_ID, [{
                code: `(()=>{const state=globalThis[${JSON.stringify(ANNOTATION_STATE_KEY)}];if(!state)return [];const mark=state.marks.get(${marker});if(mark){mark.box.remove();state.marks.delete(${marker})}const remaining=[...state.marks.keys()];if(!remaining.length)state.destroy();return remaining})()`,
            }], true);
        if (this.records.get(tabId)?.view.webContents !== contents || contents.isDestroyed())
            return true;
        // Keep surviving marker numbers stable so their notes and submitted refs agree.
        if (remaining.length)
            this.annotationMarkerCounts.set(tabId, Math.max(...remaining));
        else
            this.annotationMarkerCounts.delete(tabId);
        this.emitState();
        return true;
    }
    async cleanupAnnotationPage(tabId, code) {
        const contents = this.records.get(tabId)?.view.webContents;
        if (!contents || contents.isDestroyed())
            return;
        try {
            await contents.executeJavaScriptInIsolatedWorld(ANNOTATION_WORLD_ID, [{ code }], true);
        }
        catch { /* the renderer may disappear while annotation cleanup is running */ }
    }
    async clearAnnotations(tabId, waitForPage = true) {
        const wasActive = this.activeAnnotationTabs.has(tabId);
        const hadMarks = this.annotationMarkerCounts.has(tabId);
        if (!wasActive && !hadMarks)
            return false;
        const cleanup = this.cleanupAnnotationPage(tabId, `dispatchEvent(new CustomEvent(${JSON.stringify(ANNOTATION_CANCEL_EVENT)}));globalThis[${JSON.stringify(ANNOTATION_STATE_KEY)}]?.destroy?.()`);
        if (waitForPage)
            await cleanup;
        else
            void cleanup;
        this.activeAnnotationTabs.delete(tabId);
        this.annotationMarkerCounts.delete(tabId);
        if (wasActive || hadMarks)
            this.emitState();
        return wasActive || hadMarks;
    }
    async destroy(timeoutMs = SESSION_SHUTDOWN_TIMEOUT_MS) {
        for (const item of this.downloadItems.values())
            item.cancel();
        this.downloadItems.clear();
        this.destroyViews();
        for (const timer of this.sessionCookiePersistTimers.values())
            clearTimeout(timer);
        this.sessionCookiePersistTimers.clear();
        const profiles = (() => {
            try {
                return this.profileStore.list().filter(profile => this.browserSessions.has(profile.sessionPath));
            }
            catch {
                return [];
            }
        })();
        let timeout;
        const flushed = await Promise.race([
            Promise.all(profiles.map(profile => this.flushProfileSession(profile)))
                .then(() => true)
                .catch(error => {
                console.warn('[desktop-browser] failed to persist browser sessions during shutdown:', error);
                return true;
            }),
            new Promise(resolveTimeout => {
                timeout = setTimeout(() => resolveTimeout(false), Math.max(0, timeoutMs));
            }),
        ]);
        if (timeout)
            clearTimeout(timeout);
        if (!flushed)
            console.warn(`[desktop-browser] browser session shutdown exceeded ${timeoutMs}ms; continuing app exit`);
        for (const [sessionPath, browserSession] of this.browserSessions) {
            const listener = this.sessionCookieChangeListeners.get(sessionPath);
            if (listener)
                browserSession.cookies.off('changed', listener);
        }
        this.browserSessions.clear();
        this.sessionCookieRestorePromises.clear();
        this.sessionCookiePersistQueues.clear();
        this.sessionCookieChangeListeners.clear();
        this.stateListeners.clear();
    }
    async buildTab(profile, url) {
        const id = (0, node_crypto_1.randomUUID)();
        const browserSession = await this.profileSession(profile);
        await this.configureSession(profile, browserSession);
        const view = new electron_1.WebContentsView({
            webPreferences: {
                session: browserSession,
                sandbox: true,
                contextIsolation: true,
                nodeIntegration: false,
                webSecurity: true,
                allowRunningInsecureContent: false,
                spellcheck: true,
            },
        });
        view.setBackgroundColor((0, browser_theme_1.browserBackground)(this.colorScheme));
        const tab = {
            id,
            profileId: profile.id,
            title: url === 'about:blank' ? 'New Tab' : url,
            url,
            loading: false,
            canGoBack: false,
            canGoForward: false,
            crashed: false,
            agentControl: 'idle',
        };
        const record = { tab, view, console: [] };
        const contents = view.webContents;
        this.routePageDialogs(record);
        contents.on('dom-ready', () => {
            void (0, browser_theme_1.applyBrowserColorScheme)(view, this.colorScheme).catch(error => {
                console.warn('[desktop-browser] color scheme update failed', error);
            });
        });
        contents.setWindowOpenHandler(details => {
            if (!(0, browser_url_1.isAllowedBrowserRequest)(details.url))
                return { action: 'deny' };
            void this.openTab(details.url, true, false, undefined, id).catch(error => {
                console.warn('[desktop-browser] failed to open popup:', error);
            });
            return { action: 'deny' };
        });
        contents.on('context-menu', event => {
            event.preventDefault();
            if ((record.suppressContextMenuUntil || 0) > Date.now())
                return;
            if (!this.options || contents.isDestroyed())
                return;
            electron_1.Menu.buildFromTemplate([
                { label: this.options.selectElementLabel, click: () => this.options?.onAnnotationRequest(id, 'element') },
                { label: this.options.selectRegionLabel, click: () => this.options?.onAnnotationRequest(id, 'region') },
            ]).popup({ window: this.window });
        });
        contents.on('will-navigate', details => {
            if (record.htmlPreviewTitle && details.url.startsWith('data:text/html'))
                return;
            if (!(0, browser_url_1.isAllowedBrowserRequest)(details.url))
                details.preventDefault();
        });
        const invalidateDocument = () => {
            record.documentGeneration = (record.documentGeneration || 0) + 1;
            this.automation.invalidate(id);
        };
        contents.on('did-start-navigation', (_event, _url, isInPlace, isMainFrame) => {
            if (isMainFrame && !isInPlace)
                invalidateDocument();
        });
        contents.on('did-start-loading', () => { tab.loading = true; this.emitState(); });
        contents.on('did-stop-loading', () => { tab.loading = false; this.refreshTab(record); this.emitState(); });
        contents.on('did-fail-load', () => { tab.loading = false; this.refreshTab(record); this.emitState(); });
        const persistNavigation = () => { void this.persistTabs().catch(error => console.warn('[desktop-browser] failed to persist tabs:', error)); };
        contents.on('did-navigate', () => { this.refreshTab(record); invalidateDocument(); persistNavigation(); this.emitState(); });
        contents.on('did-navigate-in-page', () => { this.refreshTab(record); this.automation.invalidate(id); persistNavigation(); this.emitState(); });
        contents.on('page-title-updated', (_event, title) => {
            const isHtmlPreview = !!record.htmlPreviewTitle && contents.getURL().startsWith('data:text/html');
            tab.title = title || (isHtmlPreview ? record.htmlPreviewTitle || 'HTML Preview' : tab.url);
            this.emitState();
        });
        contents.on('page-favicon-updated', (_event, favicons) => { tab.faviconUrl = favicons[0]; this.emitState(); });
        contents.on('render-process-gone', () => { tab.crashed = true; tab.loading = false; invalidateDocument(); this.emitState(); });
        if (!contents.isDestroyed()) {
            contents.debugger.on('detach', () => {
                invalidateDocument();
                tab.agentControl = 'idle';
                tab.agentLabel = undefined;
                tab.agentAction = undefined;
                this.emitState();
            });
        }
        contents.on('console-message', details => {
            const levelNumber = { debug: 0, info: 1, warning: 2, error: 3 }[details.level] ?? 1;
            record.console.push({ level: levelNumber, message: details.message, line: details.lineNumber, sourceId: details.sourceId, timestamp: new Date().toISOString() });
            if (record.console.length > CONSOLE_LIMIT)
                record.console.splice(0, record.console.length - CONSOLE_LIMIT);
        });
        return record;
    }
    validateSessionScope(sessionPath) {
        if (process.platform === 'darwin') {
            const root = (0, node_fs_1.realpathSync)(electron_1.app.getPath('sessionData'));
            const allowedRoots = [root];
            // The primary local Session keeps its original userData directory, while
            // managed browser profiles have always lived under the Studio home.
            // Isolated device/remote Sessions must still stay inside sessionData.
            if (root === (0, node_fs_1.realpathSync)(electron_1.app.getPath('userData'))) {
                allowedRoots.push((0, node_fs_1.realpathSync)((0, node_path_2.join)(this.profileStore.root, 'profiles')));
            }
            let parent = (0, node_path_2.resolve)(sessionPath);
            const suffix = [];
            while (!(0, node_fs_2.existsSync)(parent)) {
                suffix.unshift((0, node_path_2.basename)(parent));
                parent = (0, node_path_2.dirname)(parent);
            }
            const candidate = (0, node_path_2.resolve)((0, node_fs_1.realpathSync)(parent), ...suffix);
            const allowed = allowedRoots.some(allowedRoot => {
                const subpath = (0, node_path_1.relative)(allowedRoot, candidate);
                return subpath !== '..' && !subpath.startsWith(`..${node_path_1.sep}`) && !(0, node_path_1.isAbsolute)(subpath);
            });
            if (!allowed)
                throw new Error((0, desktop_i18n_1.t)('browser.profileOutsideStorage', { root }));
        }
    }
    async profileSession(profile) {
        this.validateSessionScope(profile.sessionPath);
        await this.profileLeases.acquire(profile.sessionPath);
        const existing = this.browserSessions.get(profile.sessionPath);
        if (existing)
            return existing;
        const sessionProfile = { ...profile, tabs: [...profile.tabs] };
        const browserSession = electron_1.session.fromPath(profile.sessionPath, { cache: true });
        const actualPath = browserSession.getStoragePath();
        const normalizePath = (pathname) => process.platform === 'win32' ? (0, node_path_2.resolve)(pathname).toLowerCase() : (0, node_path_2.resolve)(pathname);
        if (!browserSession.isPersistent() || !actualPath || normalizePath(actualPath) !== normalizePath(profile.sessionPath)) {
            throw new Error(`Browser profile Session is not persistent at its configured data path: ${profile.sessionPath}`);
        }
        this.browserSessions.set(profile.sessionPath, browserSession);
        const restore = this.sessionCookieStore.restore(sessionProfile.sessionPath, browserSession.cookies)
            .then(result => {
            if (result.failed > 0) {
                console.warn(`[desktop-browser] failed to restore ${result.failed} session cookies for profile ${sessionProfile.id}`);
            }
        })
            .catch(error => {
            console.warn(`[desktop-browser] failed to restore session cookies for profile ${sessionProfile.id}:`, error);
        })
            .then(() => {
            if (this.browserSessions.get(sessionProfile.sessionPath) !== browserSession)
                return;
            const listener = () => this.scheduleSessionCookiePersist(sessionProfile, browserSession);
            browserSession.cookies.on('changed', listener);
            this.sessionCookieChangeListeners.set(sessionProfile.sessionPath, listener);
        });
        this.sessionCookieRestorePromises.set(sessionProfile.sessionPath, restore);
        return browserSession;
    }
    async flushProfileSession(profile) {
        const browserSession = await this.profileSession(profile);
        this.clearSessionCookiePersistTimer(profile.sessionPath);
        await this.waitForSessionCookieRestore(profile);
        await this.persistSessionCookies(profile, browserSession);
        browserSession.flushStorageData();
        await browserSession.cookies.flushStore();
    }
    async waitForSessionCookieRestore(profile) {
        await this.sessionCookieRestorePromises.get(profile.sessionPath);
    }
    clearSessionCookiePersistTimer(sessionPath) {
        const timer = this.sessionCookiePersistTimers.get(sessionPath);
        if (timer)
            clearTimeout(timer);
        this.sessionCookiePersistTimers.delete(sessionPath);
    }
    scheduleSessionCookiePersist(profile, browserSession) {
        this.clearSessionCookiePersistTimer(profile.sessionPath);
        const timer = setTimeout(() => {
            this.sessionCookiePersistTimers.delete(profile.sessionPath);
            void this.persistSessionCookies(profile, browserSession).catch(error => {
                console.warn(`[desktop-browser] failed to persist session cookies for profile ${profile.id}:`, error);
            });
        }, SESSION_COOKIE_PERSIST_DELAY_MS);
        timer.unref?.();
        this.sessionCookiePersistTimers.set(profile.sessionPath, timer);
    }
    async persistSessionCookies(profile, browserSession) {
        const previous = this.sessionCookiePersistQueues.get(profile.sessionPath) || Promise.resolve();
        const next = previous.catch(() => undefined).then(async () => {
            await this.sessionCookieStore.persist(profile.sessionPath, browserSession.cookies);
        });
        this.sessionCookiePersistQueues.set(profile.sessionPath, next);
        try {
            await next;
        }
        finally {
            if (this.sessionCookiePersistQueues.get(profile.sessionPath) === next) {
                this.sessionCookiePersistQueues.delete(profile.sessionPath);
            }
        }
    }
    releaseProfileSession(sessionPath) {
        this.clearSessionCookiePersistTimer(sessionPath);
        const browserSession = this.browserSessions.get(sessionPath);
        const listener = this.sessionCookieChangeListeners.get(sessionPath);
        if (browserSession && listener)
            browserSession.cookies.off('changed', listener);
        this.browserSessions.delete(sessionPath);
        this.sessionCookieRestorePromises.delete(sessionPath);
        this.sessionCookiePersistQueues.delete(sessionPath);
        this.sessionCookieChangeListeners.delete(sessionPath);
        this.configuredSessions.delete(sessionPath);
        this.configuredSessionProxies.delete(sessionPath);
    }
    async configureSession(profile, browserSession) {
        await this.waitForSessionCookieRestore(profile);
        const proxy = proxyConfig(profile);
        const proxySignature = JSON.stringify(proxy);
        if (this.configuredSessionProxies.get(profile.sessionPath) !== proxySignature) {
            await browserSession.setProxy(proxy);
            await browserSession.closeAllConnections();
            this.configuredSessionProxies.set(profile.sessionPath, proxySignature);
        }
        if (this.configuredSessions.has(profile.sessionPath))
            return;
        this.configuredSessions.add(profile.sessionPath);
        browserSession.setDownloadPath(profile.downloadPath);
        browserSession.setPermissionCheckHandler((contents, permission, origin) => {
            this.recordPermission(profile.id, origin || contents?.getURL() || 'unknown', permission);
            return false;
        });
        browserSession.setPermissionRequestHandler((contents, permission, callback) => {
            const origin = (() => { try {
                return new URL(contents.getURL()).origin;
            }
            catch {
                return 'unknown';
            } })();
            this.recordPermission(profile.id, origin, permission);
            callback(false);
        });
        browserSession.setDisplayMediaRequestHandler((_request, callback) => callback({}));
        browserSession.webRequest.onBeforeRequest((details, callback) => callback({ cancel: !(0, browser_url_1.isAllowedBrowserSubresource)(details.url) }));
        browserSession.on('will-download', (_event, item, contents) => {
            try {
                this.handleDownload(this.requireProfile(profile.id), item, contents);
            }
            catch (error) {
                item.cancel();
                console.warn('[desktop-browser] failed to prepare download:', error);
            }
        });
    }
    handleDownload(profile, item, contents) {
        const record = [...this.records.values()].find(candidate => candidate.view.webContents === contents);
        if (!record || record.tab.profileId !== profile.id) {
            item.cancel();
            return;
        }
        const safeFileName = (0, node_path_2.basename)(item.getFilename()).replace(/[\u0000-\u001f]/g, '_') || 'download';
        let directory = profile.downloadPath;
        if (profile.lastDownloadDirectory) {
            try {
                if ((0, node_fs_1.statSync)(profile.lastDownloadDirectory).isDirectory())
                    directory = profile.lastDownloadDirectory;
            }
            catch { /* unavailable drive: use the managed directory */ }
        }
        const basePath = (0, node_path_2.join)(directory, safeFileName);
        const savePath = profile.downloadConflictPolicy === 'uniquify' ? nextDownloadPath(directory, safeFileName) : basePath;
        const askForPath = profile.askBeforeDownload
            || (profile.downloadConflictPolicy === 'ask' && (0, node_fs_2.existsSync)(basePath));
        // Electron only supports configuring the destination while will-download is
        // running. Its own dialog must handle prompted downloads; awaiting a separate
        // dialog here leaves macOS temporary files that never reach the selected path.
        if (askForPath)
            item.setSaveDialogOptions({ defaultPath: savePath });
        else
            item.setSavePath(savePath);
        const download = {
            id: (0, node_crypto_1.randomUUID)(), profileId: profile.id, fileName: item.getFilename(), sourceUrl: item.getURL(),
            ...(askForPath ? {} : { savePath }),
            receivedBytes: 0, totalBytes: item.getTotalBytes(), state: 'progressing', startedAt: new Date().toISOString(),
        };
        this.downloads.unshift(download);
        this.downloadItems.set(download.id, item);
        this.persistDownloadHistory();
        const rememberDirectory = () => {
            const path = item.getSavePath();
            // A cancelled save dialog has no confirmed destination. Never copy another profile's preference.
            if (!path || !(0, node_path_1.isAbsolute)(path) || item.getState() === 'cancelled')
                return;
            void this.profileStore.rememberDownloadDirectory(profile.id, (0, node_path_2.dirname)(path)).catch(error => {
                console.warn('[desktop-browser] failed to remember download directory:', error);
            });
        };
        item.on('updated', (_event, state) => {
            if (!this.downloadItems.has(download.id))
                return;
            download.receivedBytes = item.getReceivedBytes();
            download.totalBytes = item.getTotalBytes();
            download.savePath = item.getSavePath() || download.savePath;
            rememberDirectory();
            const currentState = item.getState();
            download.state = currentState === 'progressing'
                ? (state === 'interrupted' ? 'interrupted' : 'progressing')
                : currentState;
            this.persistDownloadHistory(true);
            this.emitState();
        });
        item.once('done', (_event, state) => {
            this.downloadItems.delete(download.id);
            download.receivedBytes = item.getReceivedBytes();
            download.totalBytes = item.getTotalBytes();
            download.savePath = item.getSavePath() || download.savePath;
            download.state = state;
            if (state === 'completed') {
                rememberDirectory();
                try {
                    if (download.savePath)
                        this.downloadedFileIdentities.set(download.id, (0, node_fs_1.lstatSync)(download.savePath));
                }
                catch { /* file may already have been moved outside Desktop */ }
            }
            this.persistDownloadHistory();
            this.emitState();
        });
        this.emitState();
    }
    async restoreTabs(profile) {
        await Promise.all(profile.tabs.slice(-browser_types_1.MAX_BROWSER_TABS).map(url => this.openTab(url, false, false)));
        this.activeTabId = [...this.records.keys()][0];
        this.syncViews();
    }
    async persistTabs() {
        if (!this.activeProfileId)
            return;
        await this.profileStore.setTabs(this.activeProfileId, [...this.records.values()].filter(record => !record.ephemeral).map(record => record.tab.url));
    }
    refreshTab(record) {
        const contents = record.view.webContents;
        if (!contents || contents.isDestroyed())
            return;
        const currentUrl = contents.getURL() || 'about:blank';
        const isHtmlPreview = !!record.htmlPreviewTitle && currentUrl.startsWith('data:text/html');
        if (record.htmlPreviewTitle)
            record.ephemeral = isHtmlPreview;
        record.tab.url = isHtmlPreview ? 'about:blank' : currentUrl;
        record.tab.title = contents.getTitle() || (isHtmlPreview ? record.htmlPreviewTitle || 'HTML Preview' : record.tab.url);
        record.tab.canGoBack = contents.navigationHistory.canGoBack();
        record.tab.canGoForward = contents.navigationHistory.canGoForward();
        record.tab.crashed = false;
    }
    syncViews() {
        const { width, height } = this.automationSize;
        const automationBounds = { x: 0, y: 0, width, height };
        for (const [id, record] of this.records) {
            const userVisible = this.visible && id === this.activeTabId;
            // Attaching a WebContentsView can make it the native first responder on
            // macOS, even when hidden. Only user-visible tabs belong to the host tree.
            if (userVisible && !this.attachedTabs.has(id)) {
                this.automationHosts.get(id)?.contentView.removeChildView(record.view);
                this.window.contentView.addChildView(record.view);
                this.attachedTabs.add(id);
            }
            else if (!userVisible && this.attachedTabs.delete(id)) {
                this.window.contentView.removeChildView(record.view);
            }
            if (!userVisible && this.automationVisibleTabs.has(id)) {
                let host = this.automationHosts.get(id);
                if (!host) {
                    host = new electron_1.BrowserWindow({
                        show: false, focusable: false, skipTaskbar: true,
                        width, height,
                        webPreferences: { offscreen: true, sandbox: true, contextIsolation: true, nodeIntegration: false },
                    });
                    this.automationHosts.set(id, host);
                }
                host.setSize(width, height);
                host.contentView.addChildView(record.view);
            }
            record.view.setBounds(userVisible ? this.panelBounds : automationBounds);
            record.view.setVisible(userVisible || this.automationVisibleTabs.has(id));
        }
    }
    async withAutomationView(record, operation) {
        const tabId = record.tab.id;
        const contents = record.view.webContents;
        const throttled = contents.getBackgroundThrottling();
        // Background/occluded windows otherwise delay page timers past the observation window.
        contents.setBackgroundThrottling(false);
        const alreadyRendering = this.visible && this.activeTabId === tabId;
        try {
            if (!alreadyRendering) {
                this.automationVisibleTabs.add(tabId);
                this.syncViews();
                await new Promise(resolve => setTimeout(resolve, 16));
            }
            // CDP targets this WebContents directly. Native focus belongs to the user:
            // even read-only waits/screenshots must not steal it from another app/view.
            // DOM element focus for typing is handled inside the target page.
            return await operation();
        }
        finally {
            if (!contents.isDestroyed())
                contents.setBackgroundThrottling(throttled);
            if (!alreadyRendering) {
                this.automationVisibleTabs.delete(tabId);
                this.syncViews();
            }
        }
    }
    destroyViews() {
        for (const [id, record] of this.records) {
            const contents = record.view.webContents;
            this.window.contentView.removeChildView(record.view);
            this.automationHosts.get(id)?.contentView.removeChildView(record.view);
            this.automationHosts.get(id)?.destroy();
            this.automation.detach(id, contents);
            if (contents && !contents.isDestroyed())
                contents.close();
        }
        this.records.clear();
        this.automationVisibleTabs.clear();
        this.attachedTabs.clear();
        this.automationHosts.clear();
        this.activeAnnotationTabs.clear();
        this.annotationMarkerCounts.clear();
        this.activeTabId = undefined;
    }
    requireTab(tabId) {
        const record = this.records.get(tabId);
        if (!record)
            throw new Error('Browser tab not found');
        return record;
    }
    requireProfile(profileId) {
        const profile = this.profileStore.get(profileId);
        if (!profile)
            throw new Error('Browser profile not found');
        return profile;
    }
    recordPermission(profileId, input, permission) {
        const origin = (() => { try {
            return new URL(input).origin;
        }
        catch {
            return input.slice(0, 500) || 'unknown';
        } })();
        const existing = this.permissions.find(item => item.profileId === profileId && item.origin === origin && item.permission === permission);
        if (existing)
            existing.lastRequestedAt = new Date().toISOString();
        else
            this.permissions.unshift({ id: (0, node_crypto_1.randomUUID)(), profileId, origin, permission, allowed: false, lastRequestedAt: new Date().toISOString() });
        if (this.permissions.length > 500)
            this.permissions.length = 500;
        this.emitState();
    }
    emitState() {
        const state = this.state();
        for (const listener of this.stateListeners)
            listener(state);
    }
}
exports.BrowserManager = BrowserManager;
//# sourceMappingURL=browser-manager.js.map