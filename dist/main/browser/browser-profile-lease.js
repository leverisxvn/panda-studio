"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BrowserProfileLeases = void 0;
const desktop_i18n_1 = require("../desktop-i18n");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const device_window_owner_1 = require("../device-window-owner");
/** Chromium keeps a Session alive after views close. Hold until process exit. */
class BrowserProfileLeases {
    onExit;
    static leases = new Map();
    constructor(onExit) {
        this.onExit = onExit;
    }
    async acquire(path) {
        // Reserve a not-yet-created data directory without making an empty profile
        // root nonempty before BrowserProfileStore validates it. Resolve existing
        // ancestors so symlink aliases contend for the same cross-process owner.
        let parent = (0, node_path_1.resolve)(path);
        const suffix = [];
        while (!(0, node_fs_1.existsSync)(parent)) {
            suffix.unshift((0, node_path_1.basename)(parent));
            parent = (0, node_path_1.dirname)(parent);
        }
        const canonical = (0, node_path_1.resolve)((0, node_fs_1.realpathSync)(parent), ...suffix);
        let pending = BrowserProfileLeases.leases.get(canonical);
        if (!pending) {
            pending = (async () => {
                const release = await (0, device_window_owner_1.ownDeviceWindow)((0, device_window_owner_1.deviceWindowEndpoint)('browser-profile-storage-v1', canonical), () => { });
                if (!release)
                    throw new Error((0, desktop_i18n_1.t)('browser.profileInUse'));
                this.onExit(release);
            })();
            BrowserProfileLeases.leases.set(canonical, pending);
            pending.catch(() => { if (BrowserProfileLeases.leases.get(canonical) === pending)
                BrowserProfileLeases.leases.delete(canonical); });
        }
        await pending;
    }
}
exports.BrowserProfileLeases = BrowserProfileLeases;
//# sourceMappingURL=browser-profile-lease.js.map