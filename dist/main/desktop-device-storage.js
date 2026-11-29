"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.desktopDeviceStoragePaths = desktopDeviceStoragePaths;
exports.desktopWindowSession = desktopWindowSession;
const node_crypto_1 = require("node:crypto");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const electron_1 = require("electron");
const remote_server_1 = require("./remote-server");
function desktopDeviceStoragePaths(home, remoteServerUrl) {
    // Keep the existing local login, browser profiles and cookies in place.
    if (remoteServerUrl === null)
        return { sessionPath: null, browserRoot: (0, node_path_1.join)(home, 'desktop-browser') };
    const normalized = (0, remote_server_1.normalizeRemoteServerUrl)(remoteServerUrl);
    if (!normalized)
        throw new Error('Invalid remote device storage URL');
    // Include protocol, port and base path. Web origins alone cannot separate
    // same-origin deployments, and cookies can cross ports on the same host.
    const key = (0, node_crypto_1.createHash)('sha256').update(normalized).digest('hex');
    const root = (0, node_path_1.join)(home, 'desktop-remote-devices', key);
    return { sessionPath: (0, node_path_1.join)(root, 'session'), browserRoot: (0, node_path_1.join)(root, 'browser') };
}
function desktopWindowSession(home, remoteServerUrl) {
    const { sessionPath } = desktopDeviceStoragePaths(home, remoteServerUrl);
    if (!sessionPath)
        return electron_1.session.defaultSession;
    (0, node_fs_1.mkdirSync)(sessionPath, { recursive: true, mode: 0o700 });
    return electron_1.session.fromPath(sessionPath, { cache: true });
}
//# sourceMappingURL=desktop-device-storage.js.map