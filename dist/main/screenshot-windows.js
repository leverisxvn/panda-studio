"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prepareScreenshotImageEditor = prepareScreenshotImageEditor;
exports.warmScreenshotEditor = warmScreenshotEditor;
exports.prepareScreenshotOverlays = prepareScreenshotOverlays;
exports.disposeScreenshotOverlays = disposeScreenshotOverlays;
const electron_1 = require("electron");
const node_path_1 = require("node:path");
const screenshot_overlay_1 = require("./screenshot-overlay");
const screenshot_platform_1 = require("./screenshot-platform");
const windows = new Map();
let imageEditor;
function loadEditor(window) {
    window.setMenu(null);
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    window.webContents.on('will-navigate', event => event.preventDefault());
    window.webContents.on('render-process-gone', () => { if (!window.isDestroyed())
        window.destroy(); });
    const loaded = window.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent((0, screenshot_overlay_1.screenshotOverlayHtml)())}`);
    void loaded.catch(() => { if (!window.isDestroyed())
        window.destroy(); });
    return loaded;
}
const webPreferences = () => ({
    preload: (0, node_path_1.join)(__dirname, '../preload/screenshot-overlay.js'),
    contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false,
});
async function prepareScreenshotImageEditor() {
    if (!imageEditor || imageEditor.window.isDestroyed()) {
        const window = new electron_1.BrowserWindow({
            width: 1000, height: 740, minWidth: 600, minHeight: 480, show: false,
            title:'Panda Studio',
            useContentSize: true, autoHideMenuBar: true, backgroundColor: '#181b22',
            webPreferences: webPreferences(),
        });
        // Closing this editor is cancellation; the next request creates a fresh window.
        window.once('closed', () => { if (imageEditor?.window === window)
            imageEditor = undefined; });
        imageEditor = { window, loaded: loadEditor(window), mode: 'image-editor' };
    }
    const entry = imageEditor;
    await entry.loaded;
    return [entry];
}
function warmScreenshotEditor() {
    return (0, screenshot_platform_1.screenshotEnvironment)().presentation === 'desktop-overlay' ? prepareScreenshotOverlays() : prepareScreenshotImageEditor();
}
/** Preload the small editor document. Screenshots are supplied only for an active request. */
async function prepareScreenshotOverlays(displays = electron_1.screen.getAllDisplays()) {
    for (const [id, entry] of windows) {
        const display = displays.find(item => item.id === id);
        if (!display || JSON.stringify(display.bounds) !== JSON.stringify(entry.display.bounds) || display.scaleFactor !== entry.display.scaleFactor) {
            windows.delete(id);
            if (!entry.window.isDestroyed())
                entry.window.destroy();
        }
    }
    const entries = displays.map(display => {
        const existing = windows.get(display.id);
        if (existing && !existing.window.isDestroyed())
            return existing;
        const window = new electron_1.BrowserWindow({
            ...display.bounds, frame: false, show: false, resizable: false, movable: false,
            minimizable: false, maximizable: false, skipTaskbar: true, alwaysOnTop: true,
            hasShadow: false, enableLargerThanScreen: true, backgroundColor: '#000000',
            // Win32's default frameless caption/resize frame can shrink or offset the
            // client area. A screenshot overlay needs edge-to-edge rectangular content.
            ...(process.platform === 'win32' ? { thickFrame: false, roundedCorners: false, useContentSize: true } : {}),
            ...(process.platform === 'darwin' ? { type: 'panel' } : {}),
            webPreferences: webPreferences(),
        });
        window.setAlwaysOnTop(true, 'screen-saver');
        // macOS's default process-type transformation briefly hides every app window and the Dock.
        if (process.platform === 'darwin')
            window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true });
        else if (process.platform === 'linux')
            window.setVisibleOnAllWorkspaces(true);
        window.once('closed', () => { if (windows.get(display.id)?.window === window)
            windows.delete(display.id); });
        const loaded = loadEditor(window);
        const entry = { window, display, loaded, mode: 'desktop-overlay' };
        windows.set(display.id, entry);
        return entry;
    });
    await Promise.all(entries.map(entry => entry.loaded));
    if (process.platform === 'win32') {
        // Reapply after native initialization, including warmed windows. These are
        // Electron DIP bounds, not the taskbar work area or bitmap pixel dimensions.
        for (const entry of entries)
            entry.window.setBounds(entry.display.bounds, false);
    }
    return entries;
}
function disposeScreenshotOverlays() {
    const entries = [...windows.values()];
    if (imageEditor)
        entries.push(imageEditor);
    imageEditor = undefined;
    windows.clear();
    for (const entry of entries)
        if (!entry.window.isDestroyed())
            entry.window.destroy();
}
//# sourceMappingURL=screenshot-windows.js.map