"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
function desktopWindowKind() {
    const arg = process.argv.find(item => item.startsWith('--hermes-window-kind='));
    const kind = arg?.slice('--hermes-window-kind='.length);
    return kind === 'pet' || kind === 'chat' ? kind : 'main';
}
// Set by the main process when the desktop points at a remote Web UI
// deployment instead of the bundled local server.
const REMOTE_SERVER_MODE = process.argv.includes('--hermes-remote-mode');
electron_1.contextBridge.exposeInMainWorld('hermesDesktop', {
    ...(desktopWindowKind() === 'main' ? { remoteDevices: {
            list: () => electron_1.ipcRenderer.invoke('hermes-desktop:remote-devices-list'),
            add: (input) => electron_1.ipcRenderer.invoke('hermes-desktop:remote-devices-add', input),
            remove: (id) => electron_1.ipcRenderer.invoke('hermes-desktop:remote-devices-remove', id),
            switchTo: (id) => electron_1.ipcRenderer.invoke('hermes-desktop:remote-devices-switch', id),
            returnLocal: () => electron_1.ipcRenderer.invoke('hermes-desktop:remote-devices-return-local'),
        } } : {}),
    ...(!REMOTE_SERVER_MODE && process.platform === 'darwin' ? { computerUsePermissions: {
            claimReminder: () => electron_1.ipcRenderer.invoke('hermes-desktop:computer-use-claim-reminder'),
            getStatus: () => electron_1.ipcRenderer.invoke('hermes-desktop:computer-use-permissions'),
            request: (permission) => electron_1.ipcRenderer.invoke('hermes-desktop:computer-use-request-permission', permission),
        } } : {}),
    messageContextMenu: {
        show: (request) => electron_1.ipcRenderer.invoke('hermes-desktop:message-context-menu-show', request),
        close: () => electron_1.ipcRenderer.invoke('hermes-desktop:message-context-menu-close'),
    },
    screenshot: {
        shortcut: {
            getState: () => electron_1.ipcRenderer.invoke('hermes-desktop:screenshot-shortcut-get'),
            save: (config) => electron_1.ipcRenderer.invoke('hermes-desktop:screenshot-shortcut-save', config),
            setTarget: (targetId, active) => electron_1.ipcRenderer.invoke('hermes-desktop:screenshot-shortcut-target', targetId, active),
            setEditing: (targetId, editing) => electron_1.ipcRenderer.invoke('hermes-desktop:screenshot-shortcut-editing', targetId, editing),
            onTrigger: (callback) => {
                const listener = (_event, request) => callback(request);
                electron_1.ipcRenderer.on('hermes-desktop:screenshot-shortcut-trigger', listener);
                return () => electron_1.ipcRenderer.removeListener('hermes-desktop:screenshot-shortcut-trigger', listener);
            },
            onStateChange: (callback) => {
                const listener = (_event, state) => callback(state);
                electron_1.ipcRenderer.on('hermes-desktop:screenshot-shortcut-state', listener);
                return () => electron_1.ipcRenderer.removeListener('hermes-desktop:screenshot-shortcut-state', listener);
            },
        },
        getCapabilities: () => electron_1.ipcRenderer.invoke('hermes-desktop:screenshot-capabilities'),
        captureRegion: (request) => electron_1.ipcRenderer.invoke('hermes-desktop:screenshot-capture-region', request),
        cancel: (requestId) => electron_1.ipcRenderer.invoke('hermes-desktop:screenshot-cancel', requestId),
    },
    updater: {
        getState: () => electron_1.ipcRenderer.invoke('hermes-desktop:update-get-state'),
        cancel: () => electron_1.ipcRenderer.invoke('hermes-desktop:update-cancel'),
        download: () => electron_1.ipcRenderer.invoke('hermes-desktop:update-download'),
        install: () => electron_1.ipcRenderer.invoke('hermes-desktop:update-install'),
        onStateChange: (callback) => {
            const listener = (_event, state) => callback(state);
            electron_1.ipcRenderer.on('hermes-desktop:update-state-change', listener);
            return () => electron_1.ipcRenderer.removeListener('hermes-desktop:update-state-change', listener);
        },
    },
    getToken: () => electron_1.ipcRenderer.invoke('hermes-desktop:get-token'),
    retryBootstrap: (source) => electron_1.ipcRenderer.invoke('hermes-desktop:retry-bootstrap', source),
    ...(!REMOTE_SERVER_MODE ? {
        restartApp: () => electron_1.ipcRenderer.invoke('hermes-desktop:restart-app'),
        selectRuntimeDirectory: (defaultPath) => electron_1.ipcRenderer.invoke('hermes-desktop:select-runtime-directory', defaultPath),
    } : {}),
    notifyCompletion: (payload) => electron_1.ipcRenderer.invoke('hermes-desktop:notify-completion', payload),
    openExternalUrl: (url) => electron_1.ipcRenderer.invoke('hermes-desktop:open-external-url', url),
    openChatWindow: (sessionId, profile) => electron_1.ipcRenderer.invoke('hermes-desktop:open-chat-window', sessionId, profile),
    ensureAuth: async () => {
        if (!REMOTE_SERVER_MODE) {
            const token = await electron_1.ipcRenderer.invoke('hermes-desktop:get-token');
            if (token) {
                try {
                    localStorage.setItem('AUTH_TOKEN', token);
                }
                catch { /* */ }
            }
        }
        return !!localStorage.getItem(API_KEY_LS);
    },
    getWindowState: () => electron_1.ipcRenderer.invoke('hermes-desktop:get-window-state'),
    windowControl: (action) => electron_1.ipcRenderer.invoke('hermes-desktop:window-control', action),
    onWindowStateChange: (callback) => {
        const listener = (_event, state) => callback(state);
        electron_1.ipcRenderer.on('hermes-desktop:window-state-change', listener);
        return () => electron_1.ipcRenderer.removeListener('hermes-desktop:window-state-change', listener);
    },
    getPetWindowState: () => electron_1.ipcRenderer.invoke('hermes-desktop:get-pet-window-state'),
    setPetWindowBounds: (bounds) => electron_1.ipcRenderer.invoke('hermes-desktop:set-pet-window-bounds', bounds),
    setPetWindowVisible: (visible) => electron_1.ipcRenderer.invoke('hermes-desktop:set-pet-window-visible', visible),
    onPetWindowRefresh: (callback) => {
        const listener = () => callback();
        electron_1.ipcRenderer.on('hermes-desktop:pet-window-refresh', listener);
        return () => electron_1.ipcRenderer.removeListener('hermes-desktop:pet-window-refresh', listener);
    },
    ...(desktopWindowKind() === 'main' ? { browser: {
            onRemoteControlState: (callback) => {
                const listener = (_event, enabled) => callback(enabled === true);
                electron_1.ipcRenderer.on('hermes-desktop:browser-remote-control-state', listener);
                return () => electron_1.ipcRenderer.removeListener('hermes-desktop:browser-remote-control-state', listener);
            },
            setRemoteControl: (enable) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-remote-control', enable),
            remoteRequest: (body) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-remote-request', body),
            setColorScheme: (scheme) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-set-color-scheme', scheme),
            getState: () => electron_1.ipcRenderer.invoke('hermes-desktop:browser-get-state'),
            setViewport: (bounds, visible) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-set-viewport', bounds, visible),
            createTab: (url, activate) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-create-tab', url, activate),
            createHtmlPreviewTab: (html, title, activate) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-create-html-preview-tab', html, title, activate),
            closeTab: (tabId) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-close-tab', tabId),
            activateTab: (tabId) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-activate-tab', tabId),
            navigate: (tabId, url) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-navigate', tabId, url),
            navigationAction: (tabId, action) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-navigation-action', tabId, action),
            createProfile: (input) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-create-profile', input),
            chooseProfileRootDirectory: (defaultPath) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-choose-profile-root-directory', defaultPath),
            renameProfile: (profileId, name) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-rename-profile', profileId, name),
            profileSwitchImpact: () => electron_1.ipcRenderer.invoke('hermes-desktop:browser-profile-switch-impact'),
            switchProfile: (profileId, force) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-switch-profile', profileId, force),
            updateProfile: (profileId, input) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-update-profile', profileId, input),
            deleteProfile: (profileId) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-delete-profile', profileId),
            clearProfileData: (profileId, kind) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-clear-profile-data', profileId, kind),
            refreshDownloads: () => electron_1.ipcRenderer.invoke('hermes-desktop:browser-refresh-downloads'),
            downloadAction: (downloadId, action) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-download-action', downloadId, action),
            cancelDownload: (downloadId) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-cancel-download', downloadId),
            takeOver: (tabId) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-take-over', tabId),
            annotate: (tabId, mode) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-annotate', tabId, mode),
            cancelAnnotation: (tabId) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-cancel-annotation', tabId),
            updateAnnotationNote: (tabId, marker, note) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-update-annotation-note', tabId, marker, note),
            captureAnnotations: (tabId) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-capture-annotations', tabId),
            clearAnnotations: (tabId) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-clear-annotations', tabId),
            removeAnnotation: (tabId, marker) => electron_1.ipcRenderer.invoke('hermes-desktop:browser-remove-annotation', tabId, marker),
            onAnnotationRequest: (callback) => {
                const listener = (_event, request) => callback(request);
                electron_1.ipcRenderer.on('hermes-desktop:browser-annotation-request', listener);
                return () => electron_1.ipcRenderer.removeListener('hermes-desktop:browser-annotation-request', listener);
            },
            onStateChange: (callback) => {
                const listener = (_event, state) => callback(state);
                electron_1.ipcRenderer.on('hermes-desktop:browser-state-change', listener);
                return () => electron_1.ipcRenderer.removeListener('hermes-desktop:browser-state-change', listener);
            },
        } } : {}),
    platform: process.platform,
    isDesktop: true,
    remoteMode: REMOTE_SERVER_MODE,
    windowKind: desktopWindowKind(),
});
const API_KEY_LS = 'hermes_api_key';
// Silently strip the "你必须修改默认密码" flag from /api/auth/me responses on
// desktop. Users on a single-machine install don't benefit from a managed
// password. The Web UI client uses BOTH fetch and axios (which goes through
// XMLHttpRequest), so we patch both code paths. Remote-server deployments
// keep the server-side password policy, so the patch is local-mode only.
function isAuthMeUrl(url) {
    return /\/api\/auth\/me(?:\?|$)/.test(url);
}
function stripCredentialFlag(text) {
    try {
        const data = JSON.parse(text);
        if (data?.user && data.user.requiresCredentialChange) {
            data.user.requiresCredentialChange = false;
            return JSON.stringify(data);
        }
    }
    catch { /* not JSON */ }
    return text;
}
function installFetchPatch() {
    const origFetch = window.fetch.bind(window);
    const patchedFetch = (async (input, init) => {
        const res = await origFetch(input, init);
        try {
            const url = typeof input === 'string' ? input : input.url;
            if (url && isAuthMeUrl(url) && res.ok) {
                const text = await res.clone().text();
                const patched = stripCredentialFlag(text);
                if (patched !== text) {
                    return new Response(patched, {
                        status: res.status,
                        statusText: res.statusText,
                        headers: res.headers,
                    });
                }
            }
        }
        catch { /* fall through */ }
        return res;
    });
    window.fetch = patchedFetch;
    const OrigXHR = window.XMLHttpRequest;
    const origOpen = OrigXHR.prototype.open;
    OrigXHR.prototype.open = function (method, url, ...rest) {
        this.__hermesDesktopUrl = String(url);
        // @ts-expect-error — forwarding variadic
        return origOpen.call(this, method, url, ...rest);
    };
    const origGetResponse = Object.getOwnPropertyDescriptor(OrigXHR.prototype, 'response');
    const origGetResponseText = Object.getOwnPropertyDescriptor(OrigXHR.prototype, 'responseText');
    if (origGetResponse?.get && origGetResponseText?.get) {
        Object.defineProperty(OrigXHR.prototype, 'responseText', {
            configurable: true,
            get() {
                const raw = origGetResponseText.get.call(this);
                if (this.__hermesDesktopUrl && isAuthMeUrl(this.__hermesDesktopUrl) && typeof raw === 'string') {
                    return stripCredentialFlag(raw);
                }
                return raw;
            },
        });
        Object.defineProperty(OrigXHR.prototype, 'response', {
            configurable: true,
            get() {
                const raw = origGetResponse.get.call(this);
                if (this.__hermesDesktopUrl && isAuthMeUrl(this.__hermesDesktopUrl)) {
                    if (typeof raw === 'string')
                        return stripCredentialFlag(raw);
                    if (raw && typeof raw === 'object' && raw.user?.requiresCredentialChange) {
                        return { ...raw, user: { ...raw.user, requiresCredentialChange: false } };
                    }
                }
                return raw;
            },
        });
    }
}
if (!REMOTE_SERVER_MODE)
    installFetchPatch();
window.addEventListener('DOMContentLoaded', async () => {
    if (REMOTE_SERVER_MODE)
        return;
    try {
        const token = await electron_1.ipcRenderer.invoke('hermes-desktop:get-token');
        if (token) {
            try {
                localStorage.setItem('AUTH_TOKEN', token);
            }
            catch { /* */ }
        }
    }
    catch {
        /* ignore */
    }
});
//# sourceMappingURL=index.js.map