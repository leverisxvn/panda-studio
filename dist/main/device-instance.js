"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEVICE_INSTANCE_ENV = void 0;
exports.deviceInstanceLaunch = deviceInstanceLaunch;
exports.prepareDeviceInstance = prepareDeviceInstance;
const node_crypto_1 = require("node:crypto");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
exports.DEVICE_INSTANCE_ENV = 'EKKO_STUDIO_DEVICE_INSTANCE';
/** An instance has its own single-instance lock, browser storage and Studio home. */
function deviceInstanceLaunch(input) {
    const root = input.env.EKKO_STUDIO_DEVICE_ROOT || input.home;
    const browserRoot = input.env.EKKO_STUDIO_DEVICE_BROWSER_ROOT || input.userData;
    const id = (0, node_crypto_1.createHash)('sha256').update(input.serverUrl || 'local').digest('hex').slice(0, 32);
    if (!/^[a-zA-Z0-9-]{1,80}$/.test(id))
        throw new Error('Invalid device instance ID');
    const home = (0, node_path_1.join)(root, 'device-instances', id);
    const userData = (0, node_path_1.join)(browserRoot, 'device-instances', id);
    const env = { ...input.env, EKKO_STUDIO_DEVICE_ROOT: root, EKKO_STUDIO_DEVICE_BROWSER_ROOT: browserRoot, [exports.DEVICE_INSTANCE_ENV]: id,
        HERMES_WEB_UI_HOME: home, HERMES_WEBUI_STATE_DIR: home, HERMES_HOME: (0, node_path_1.join)(home, 'hermes'),
        EKKO_STUDIO_INSTANCE_USER_DATA: userData,
    };
    // Settings, not inherited environment, own the selected device after launch.
    for (const key of Object.keys(env)) {
        if (/(?:TOKEN|PASSWORD|SECRET|API_?KEY|AUTHORIZATION|COOKIE)/i.test(key))
            delete env[key];
    }
    // Fixed device instances must always start on their identity target, even
    // if old instance settings were left pointing elsewhere.
    env.EKKO_STUDIO_DESKTOP_SERVER_URL = input.serverUrl || '';
    delete env.ELECTRON_RUN_AS_NODE;
    delete env.HERMES_DESKTOP_PORT;
    return { id, home, userData, env,
        args: input.packaged ? [] : [input.argv[1]],
        settings: { serverUrl: input.serverUrl, devices: input.devices }, };
}
function prepareDeviceInstance(launch) {
    (0, node_fs_1.mkdirSync)(launch.home, { recursive: true });
    (0, node_fs_1.mkdirSync)(launch.userData, { recursive: true });
    const file = (0, node_path_1.join)(launch.home, 'desktop-remote-server.json');
    if (!(0, node_fs_1.existsSync)(file)) {
        try {
            (0, node_fs_1.writeFileSync)(file, JSON.stringify(launch.settings), { mode: 0o600, flag: 'wx' });
        }
        catch (e) {
            if (e.code !== 'EEXIST')
                throw e;
        }
    }
}
//# sourceMappingURL=device-instance.js.map