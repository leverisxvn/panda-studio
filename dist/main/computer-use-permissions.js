"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getComputerUsePermissions = getComputerUsePermissions;
exports.requestComputerUsePermission = requestComputerUsePermission;
exports.registerComputerUsePermissionsIpc = registerComputerUsePermissionsIpc;
const electron_1 = require("electron");
function getComputerUsePermissions() {
    if (process.platform !== 'darwin')
        return { supported: false };
    return {
        supported: true,
        accessibility: electron_1.systemPreferences.isTrustedAccessibilityClient(false) ? 'granted' : 'denied',
        screenRecording: electron_1.systemPreferences.getMediaAccessStatus('screen'),
    };
}
async function requestComputerUsePermission(permission) {
    if (permission !== 'accessibility' && permission !== 'screenRecording')
        throw new Error('Invalid Computer Use permission');
    if (process.platform !== 'darwin')
        throw new Error('macOS permission settings are unavailable on this platform');
    if (permission === 'accessibility') {
        // Only an explicit user action may register/request permission for this app.
        electron_1.systemPreferences.isTrustedAccessibilityClient(true);
    }
    else if (!['granted', 'restricted'].includes(electron_1.systemPreferences.getMediaAccessStatus('screen'))) {
        // Registration can wait on a native consent dialog indefinitely. Start it
        // without awaiting it so the explicit authorization action opens Settings now.
        // Never collect thumbnails or return source metadata to the renderer.
        try {
            void electron_1.desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 }, fetchWindowIcons: false }).catch(() => { });
        }
        catch { /* Registration failure must not block opening the permission pane. */ }
    }
    const pane = permission === 'accessibility' ? 'Privacy_Accessibility' : 'Privacy_ScreenCapture';
    await electron_1.shell.openExternal(`x-apple.systempreferences:com.apple.preference.security?${pane}`);
}
function registerComputerUsePermissionsIpc(authorize) {
    // Shared by all Studio windows and renderer reloads; resets on app restart.
    let reminderClaimed = false;
    electron_1.ipcMain.handle('hermes-desktop:computer-use-claim-reminder', event => {
        authorize(event);
        if (reminderClaimed)
            return null;
        const status = getComputerUsePermissions();
        if (!status.supported || ![status.accessibility, status.screenRecording].some(value => ['denied', 'not-determined', 'restricted'].includes(value)))
            return null;
        reminderClaimed = true;
        return status;
    });
    electron_1.ipcMain.handle('hermes-desktop:computer-use-permissions', event => {
        authorize(event);
        return getComputerUsePermissions();
    });
    electron_1.ipcMain.handle('hermes-desktop:computer-use-request-permission', (event, permission) => {
        authorize(event);
        return requestComputerUsePermission(permission);
    });
}
//# sourceMappingURL=computer-use-permissions.js.map