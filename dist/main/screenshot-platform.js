"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.screenshotEnvironment = screenshotEnvironment;
exports.waitForScreenshot = waitForScreenshot;
const electron_1 = require("electron");
/** A DISPLAY in a Wayland session describes Xwayland, not the whole desktop. */
function screenshotEnvironment(platform = process.platform, env = process.env, ozone) {
    if (platform === 'darwin' || platform === 'win32') {
        return { capture: 'electron', presentation: 'desktop-overlay', hideWindows: true, regionSelection: 'studio' };
    }
    if (platform === 'linux') {
        ozone ??= electron_1.app.commandLine.getSwitchValue('ozone-platform');
        const wayland = env.XDG_SESSION_TYPE === 'wayland' || !!env.WAYLAND_DISPLAY || ozone === 'wayland';
        const x11 = !wayland && !!env.DISPLAY && (env.XDG_SESSION_TYPE === 'x11' || ozone === 'x11');
        return {
            capture: x11 ? 'electron' : 'portal-screenshot',
            presentation: x11 ? 'desktop-overlay' : 'image-editor',
            // No Linux compositor has passed the native pixel acceptance matrix yet.
            hideWindows: false,
            regionSelection: x11 ? 'studio' : 'system-or-studio',
        };
    }
    return { capture: 'unavailable', presentation: 'image-editor', hideWindows: false, regionSelection: 'studio' };
}
/** Cancellation settles locally even when a native operation never calls back. */
function waitForScreenshot(operation, signal, timeout = 10_000) {
    return new Promise((resolve, reject) => {
        const abort = () => finish(undefined, signal.reason || new Error('SCREENSHOT_CANCELLED'));
        const timer = setTimeout(() => finish(undefined, new Error('SCREENSHOT_TIMEOUT')), timeout);
        let settled = false;
        function finish(value, error) {
            if (settled)
                return;
            settled = true;
            clearTimeout(timer);
            signal.removeEventListener('abort', abort);
            error ? reject(error) : resolve(value);
        }
        operation.then(value => finish(value), error => finish(undefined, error));
        signal.addEventListener('abort', abort, { once: true });
        if (signal.aborted)
            abort();
    });
}
//# sourceMappingURL=screenshot-platform.js.map