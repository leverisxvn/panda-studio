"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.browserBackground = browserBackground;
exports.applyBrowserColorScheme = applyBrowserColorScheme;
function browserBackground(scheme) {
    return scheme === 'dark' ? '#1a1a1a' : '#ffffff';
}
/** Native Chromium color adjustment, not CSS inversion or injected website scripts. */
async function applyBrowserColorScheme(view, scheme) {
    view.setBackgroundColor(browserBackground(scheme));
    const contents = view.webContents;
    if (contents.isDestroyed())
        return;
    if (!contents.debugger.isAttached())
        contents.debugger.attach('1.3');
    await contents.debugger.sendCommand('Emulation.setAutoDarkModeOverride', { enabled: scheme === 'dark' });
    await contents.debugger.sendCommand('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-color-scheme', value: scheme }],
    });
}
//# sourceMappingURL=browser-theme.js.map