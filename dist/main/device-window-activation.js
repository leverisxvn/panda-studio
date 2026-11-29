"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activateDeviceWindow = activateDeviceWindow;
/** User-requested activation only. Never leave a normal window always-on-top. */
function activateDeviceWindow(window, platform = process.platform) {
    if (window.isDestroyed())
        return;
    if (window.isMinimized())
        window.restore();
    window.show();
    if (platform !== 'win32') {
        window.focus();
        return;
    }
    const pinned = window.isAlwaysOnTop();
    try {
        if (!pinned)
            window.setAlwaysOnTop(true);
        window.moveTop();
        window.focus();
    }
    finally {
        if (!pinned && !window.isDestroyed())
            window.setAlwaysOnTop(false);
    }
}
//# sourceMappingURL=device-window-activation.js.map