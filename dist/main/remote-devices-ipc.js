"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerRemoteDevicesIpc = registerRemoteDevicesIpc;
const electron_1 = require("electron");
const window_open_policy_1 = require("./window-open-policy");
function registerRemoteDevicesIpc(devices, context) {
    function authorize(event, recovery = false) {
        const current = context();
        if (!current.mainContents || event.sender !== current.mainContents
            || event.senderFrame !== event.sender.mainFrame
            || (!(0, window_open_policy_1.isTrustedDesktopAppUrl)(event.senderFrame?.url || '', current.serverUrl)
                && !(recovery && current.recoveryUrl && event.senderFrame?.url === current.recoveryUrl))) {
            throw new Error('Remote devices can only be managed from the main Studio window');
        }
    }
    electron_1.ipcMain.handle('hermes-desktop:remote-devices-list', event => {
        authorize(event);
        return devices().state();
    });
    electron_1.ipcMain.handle('hermes-desktop:remote-devices-add', (event, input) => {
        authorize(event);
        const state = devices().add(input);
        context().onChanged?.();
        return state;
    });
    electron_1.ipcMain.handle('hermes-desktop:remote-devices-remove', (event, id) => {
        authorize(event);
        const state = devices().remove(id);
        context().onChanged?.();
        return state;
    });
    electron_1.ipcMain.handle('hermes-desktop:remote-devices-switch', (event, id) => {
        authorize(event);
        return devices().switchTo(id);
    });
    electron_1.ipcMain.handle('hermes-desktop:remote-devices-return-local', event => {
        authorize(event, true);
        return devices().switchTo(null);
    });
}
//# sourceMappingURL=remote-devices-ipc.js.map