"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.configureEarlyDesktopStorage = configureEarlyDesktopStorage;
// Must be the first main-entry import: modules such as electron-updater may
// initialize Electron networking during evaluation. Changing sessionData later
// does not expand the already-created macOS network process sandbox grant.
const electron_1 = require("electron");
const node_fs_1 = require("node:fs");
const node_os_1 = require("node:os");
const node_path_1 = require("node:path");
function configureEarlyDesktopStorage(host, env, userHome) {
    if (env.EKKO_STUDIO_DEVICE_INSTANCE && env.EKKO_STUDIO_INSTANCE_USER_DATA) {
        (0, node_fs_1.mkdirSync)(env.EKKO_STUDIO_INSTANCE_USER_DATA, { recursive: true, mode: 0o700 });
        host.setPath('userData', env.EKKO_STUDIO_INSTANCE_USER_DATA);
    }
    // Match webUiHome without importing paths/remote-server (those import other
    // Desktop modules). Preserve the legacy local default Session for normal users.
    const root = (0, node_path_1.resolve)(env.HERMES_WEB_UI_HOME?.trim() || (0, node_path_1.resolve)(userHome, '.hermes-web-ui'));
    let savedRemote = false;
    try {
        const value = JSON.parse((0, node_fs_1.readFileSync)((0, node_path_1.resolve)(root, 'desktop-remote-server.json'), 'utf8')).serverUrl;
        savedRemote = typeof value === 'string' && /^https?:\/\//i.test(value);
    }
    catch { /* no saved remote selection */ }
    if (env.EKKO_STUDIO_DEVICE_INSTANCE || env.EKKO_STUDIO_DESKTOP_SERVER_URL?.trim() || savedRemote) {
        (0, node_fs_1.mkdirSync)(root, { recursive: true, mode: 0o700 });
        host.setPath('sessionData', root);
    }
}
configureEarlyDesktopStorage(electron_1.app, process.env, (0, node_os_1.homedir)());
//# sourceMappingURL=desktop-storage-bootstrap.js.map