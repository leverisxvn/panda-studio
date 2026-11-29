"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
electron_1.contextBridge.exposeInMainWorld('screenshotOverlay', {
    submit: (payload) => electron_1.ipcRenderer.send('hermes-desktop:screenshot-overlay-submit', payload),
    ready: (requestId) => electron_1.ipcRenderer.send('hermes-desktop:screenshot-overlay-ready', requestId),
    cancel: () => electron_1.ipcRenderer.send('hermes-desktop:screenshot-overlay-cancel'),
    select: () => electron_1.ipcRenderer.send('hermes-desktop:screenshot-overlay-select'),
    onInit: (callback) => {
        const listener = (_event, payload) => callback(payload);
        electron_1.ipcRenderer.on('hermes-desktop:screenshot-overlay-init', listener);
        return () => electron_1.ipcRenderer.removeListener('hermes-desktop:screenshot-overlay-init', listener);
    },
    onClear: (callback) => {
        const listener = () => callback();
        electron_1.ipcRenderer.on('hermes-desktop:screenshot-overlay-clear', listener);
        return () => electron_1.ipcRenderer.removeListener('hermes-desktop:screenshot-overlay-clear', listener);
    },
    onReset: (callback) => {
        const listener = () => callback();
        electron_1.ipcRenderer.on('hermes-desktop:screenshot-overlay-reset', listener);
        return () => electron_1.ipcRenderer.removeListener('hermes-desktop:screenshot-overlay-reset', listener);
    },
});
//# sourceMappingURL=screenshot-overlay.js.map