"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
// Exposed only in the desktop-owned toolbar and management window.
electron_1.contextBridge.exposeInMainWorld('studioDevices', {
    state: () => electron_1.ipcRenderer.invoke('studio-native-devices:state'),
    menu: () => electron_1.ipcRenderer.invoke('studio-native-devices:menu'),
    dismiss: () => electron_1.ipcRenderer.invoke('studio-native-devices:dismiss'),
    manage: () => electron_1.ipcRenderer.invoke('studio-native-devices:manage'),
    add: (input) => electron_1.ipcRenderer.invoke('studio-native-devices:add', input),
    remove: (id) => electron_1.ipcRenderer.invoke('studio-native-devices:remove', id),
    switchTo: (id) => electron_1.ipcRenderer.invoke('studio-native-devices:switch', id),
    confirm: (token, mode) => electron_1.ipcRenderer.invoke('studio-native-devices:confirm', token, mode),
    cancel: (token) => electron_1.ipcRenderer.invoke('studio-native-devices:cancel', token),
    onChange: (callback) => {
        const listener = () => callback();
        electron_1.ipcRenderer.on('studio-native-devices:changed', listener);
        return () => electron_1.ipcRenderer.removeListener('studio-native-devices:changed', listener);
    },
});
//# sourceMappingURL=native-devices.js.map