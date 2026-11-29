"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseScreenshotRequest = parseScreenshotRequest;
exports.cancelRegionScreenshot = cancelRegionScreenshot;
exports.screenshotPngSize = screenshotPngSize;
exports.getScreenshotCapabilities = getScreenshotCapabilities;
exports.captureRegionScreenshot = captureRegionScreenshot;
const node_crypto_1 = require("node:crypto");
const electron_1 = require("electron");
const screenshot_overlay_1 = require("./screenshot-overlay");
const screenshot_windows_1 = require("./screenshot-windows");
const screenshot_bitmap_1 = require("./screenshot-bitmap");
const screenshot_platform_1 = require("./screenshot-platform");
const screenshot_portal_1 = require("./screenshot-portal");
let activeCapture = null;
function checkScreenPermission() {
    if (process.platform !== 'darwin')
        return;
    const status = electron_1.systemPreferences.getMediaAccessStatus('screen');
    if (status === 'denied' || status === 'restricted')
        throw new Error('SCREENSHOT_PERMISSION_DENIED');
}
function parseScreenshotRequest(value) {
    const request = value;
    if (!request || typeof request.requestId !== 'string' || request.requestId.length > 100 || !request.requestId
        || (request.hideWindows !== undefined && typeof request.hideWindows !== 'boolean')
        || !request.labels || !['hint', 'confirm', 'cancel', 'reset'].every(key => {
        const label = request.labels[key];
        return typeof label === 'string' && label.length > 0 && label.length <= 300;
    }) || (request.labels.tools && Object.entries(request.labels.tools).some(([key, label]) => !['select', 'rectangle', 'ellipse', 'arrow', 'pen', 'text', 'mosaic', 'undo', 'redo', 'color', 'lineWidth', 'textPlaceholder', 'zoomIn', 'zoomOut', 'fit', 'source'].includes(key)
        || typeof label !== 'string' || !label || label.length > 300)))
        throw new Error('Invalid screenshot request');
    return { ...request, hideWindows: request.hideWindows === true };
}
function cancelRegionScreenshot(ownerId, requestId) {
    if (activeCapture?.ownerId !== ownerId || activeCapture.requestId !== requestId)
        return false;
    activeCapture.cancel();
    return true;
}
/** Accept only PNGs with exactly the expected crop dimensions, without decoding/re-encoding them. */
function screenshotPngSize(value) {
    if (!(value instanceof Uint8Array) || value.byteLength < 24 || value.byteLength > 64 * 1024 * 1024)
        throw new Error('SCREENSHOT_INVALID_IMAGE');
    const png = Buffer.from(value.buffer, value.byteOffset, value.byteLength);
    if (!png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) || png.toString('ascii', 12, 16) !== 'IHDR')
        throw new Error('SCREENSHOT_INVALID_IMAGE');
    return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}
async function getScreenshotCapabilities(signal = new AbortController().signal) {
    const capabilities = (0, screenshot_platform_1.screenshotEnvironment)();
    if (capabilities.capture === 'portal-screenshot') {
        try {
            await (0, screenshot_portal_1.probeScreenshotPortal)(signal);
        }
        catch (error) {
            if (signal.aborted)
                throw error;
            return { ...capabilities, capture: 'unavailable' };
        }
    }
    return capabilities;
}
async function captureRegionScreenshot(owner, request, studioWindows, beforeHide) {
    if (activeCapture)
        throw new Error('SCREENSHOT_BUSY');
    checkScreenPermission();
    const controller = new AbortController();
    const signal = controller.signal;
    let dismiss = null;
    const cancel = () => { controller.abort(new Error('SCREENSHOT_CANCELLED')); dismiss?.(); };
    let usesDesktopBounds = false;
    const onDisplayMetricsChanged = (_event, _display, metrics) => {
        if (usesDesktopBounds && metrics.some(metric => ['bounds', 'scaleFactor', 'rotation'].includes(metric)))
            cancel();
    };
    const onDisplayRemoved = () => { if (usesDesktopBounds)
        cancel(); };
    activeCapture = { ownerId: owner.webContents.id, requestId: request.requestId, cancel };
    const hidden = new Map();
    owner.once('closed', cancel);
    electron_1.app.once('before-quit', cancel);
    electron_1.screen.on('display-removed', onDisplayRemoved);
    electron_1.screen.on('display-metrics-changed', onDisplayMetricsChanged);
    let entries = [];
    try {
        if (request.hideWindows && !(0, screenshot_platform_1.screenshotEnvironment)().hideWindows)
            throw new Error('SCREENSHOT_HIDE_UNAVAILABLE');
        const capabilities = await getScreenshotCapabilities(signal);
        if (capabilities.capture === 'unavailable')
            throw new Error('SCREENSHOT_PORTAL_UNAVAILABLE');
        if (signal.aborted)
            return null;
        const displays = electron_1.screen.getAllDisplays();
        usesDesktopBounds = capabilities.presentation === 'desktop-overlay';
        if (usesDesktopBounds && !displays.length)
            throw new Error('SCREENSHOT_SOURCE_UNAVAILABLE');
        const preparing = usesDesktopBounds ? (0, screenshot_windows_1.prepareScreenshotOverlays)(displays) : (0, screenshot_windows_1.prepareScreenshotImageEditor)();
        void preparing.catch(() => undefined);
        if (request.hideWindows) {
            beforeHide?.();
            for (const window of new Set(studioWindows)) {
                if (window.isDestroyed() || !window.isVisible() || window.isMinimized())
                    continue;
                hidden.set(window, window.getOpacity());
                window.setOpacity(0);
                window.hide();
            }
            if (hidden.size) {
                const rates = displays.map(display => display.displayFrequency).filter(rate => Number.isFinite(rate) && rate > 0);
                // Windows/macOS only. Linux has no validated compositor hiding strategy.
                const delay = Math.ceil(2000 / (rates.length ? Math.min(...rates) : 60));
                await (0, screenshot_platform_1.waitForScreenshot)(new Promise(resolve => setTimeout(resolve, delay)), signal);
            }
        }
        let frames;
        if (capabilities.capture === 'portal-screenshot') {
            const frame = await (0, screenshot_portal_1.capturePortalScreenshot)(signal);
            if (!frame)
                return null;
            frames = [frame];
        }
        else {
            const sources = await (0, screenshot_platform_1.waitForScreenshot)(electron_1.desktopCapturer.getSources({
                types: ['screen'],
                thumbnailSize: {
                    width: Math.max(...displays.map(display => Math.ceil(display.size.width * display.scaleFactor))),
                    height: Math.max(...displays.map(display => Math.ceil(display.size.height * display.scaleFactor))),
                },
            }), signal);
            checkScreenPermission();
            if (signal.aborted)
                return null;
            const ids = sources.map(source => source.display_id);
            const mapped = sources.length === displays.length && ids.every(id => !!id && displays.some(display => String(display.id) === id)) && new Set(ids).size === ids.length;
            usesDesktopBounds = usesDesktopBounds && mapped;
            frames = sources.filter(source => !source.thumbnail.isEmpty()).map(source => {
                const display = usesDesktopBounds ? displays.find(display => String(display.id) === source.display_id) : undefined;
                return {
                    id: (0, node_crypto_1.randomUUID)(), bitmap: (0, screenshot_bitmap_1.screenshotBitmap)(source.thumbnail),
                    ...(display ? { displayId: String(display.id), desktopBounds: display.bounds } : {}),
                };
            });
            if (!frames.length || (usesDesktopBounds && frames.length !== displays.length))
                throw new Error('SCREENSHOT_SOURCE_UNAVAILABLE');
        }
        // An unmapped source is an independent image; never infer a monitor by name or order.
        entries = await (0, screenshot_platform_1.waitForScreenshot)(usesDesktopBounds ? preparing : (0, screenshot_windows_1.prepareScreenshotImageEditor)(), signal);
        if (signal.aborted)
            return null;
        return await new Promise((resolve, reject) => {
            const overlays = new Map(entries.map(entry => [entry.window.webContents.id, entry]));
            const prepared = new Set();
            let settled = false;
            let shown = false;
            const loadTimeout = setTimeout(() => finish(null, new Error('SCREENSHOT_CAPTURE_FAILED')), 10_000);
            const closed = () => finish(null);
            const finish = (result, error) => {
                if (settled)
                    return;
                settled = true;
                clearTimeout(loadTimeout);
                electron_1.ipcMain.removeListener('hermes-desktop:screenshot-overlay-submit', submit);
                electron_1.ipcMain.removeListener('hermes-desktop:screenshot-overlay-cancel', onCancel);
                electron_1.ipcMain.removeListener('hermes-desktop:screenshot-overlay-select', select);
                electron_1.ipcMain.removeListener('hermes-desktop:screenshot-overlay-ready', ready);
                for (const entry of entries)
                    entry.window.removeListener('closed', closed);
                dismiss = null;
                error ? reject(error) : resolve(result);
            };
            const fail = (reason) => finish(null, reason instanceof Error ? reason : new Error('SCREENSHOT_CAPTURE_FAILED', { cause: reason }));
            const trustedOverlay = (event) => event.senderFrame === event.sender.mainFrame ? overlays.get(event.sender.id) : undefined;
            const submit = (event, value) => {
                const overlay = trustedOverlay(event);
                const payload = value;
                if (!overlay || !payload || payload.requestId !== request.requestId)
                    return;
                try {
                    const frame = frames.find(frame => frame.id === payload.frameId && (!usesDesktopBounds || frame.displayId === String(overlay.display?.id)));
                    if (!frame)
                        return;
                    // Both editors submit original image pixels, independent of DPI, zoom, or window size.
                    const region = (0, screenshot_overlay_1.screenshotPixelRegion)(payload.region, frame.bitmap, frame.bitmap);
                    const size = screenshotPngSize(payload.png);
                    if (size.width !== region.width || size.height !== region.height)
                        return;
                    const png = Buffer.from(payload.png);
                    finish({ dataUrl: `data:image/png;base64,${png.toString('base64')}`, ...size });
                }
                catch { /* Malformed messages do not terminate a valid editor session. */ }
            };
            const onCancel = (event) => { if (trustedOverlay(event))
                finish(null); };
            const select = (event) => {
                if (!trustedOverlay(event))
                    return;
                try {
                    for (const [id, entry] of overlays)
                        if (id !== event.sender.id && !entry.window.isDestroyed())
                            entry.window.webContents.send('hermes-desktop:screenshot-overlay-reset');
                }
                catch (error) {
                    fail(error);
                }
            };
            const ready = (event, requestId) => {
                if (!trustedOverlay(event) || requestId !== request.requestId || settled || shown)
                    return;
                prepared.add(event.sender.id);
                if (prepared.size !== entries.length)
                    return;
                shown = true;
                clearTimeout(loadTimeout);
                try {
                    if (usesDesktopBounds) {
                        const activeDisplay = electron_1.screen.getDisplayNearestPoint(electron_1.screen.getCursorScreenPoint());
                        for (const entry of entries)
                            entry.window.showInactive();
                        entries.find(entry => entry.display?.id === activeDisplay.id)?.window.focus();
                    }
                    else
                        entries[0].window.show();
                }
                catch (error) {
                    fail(error);
                }
            };
            dismiss = () => finish(null);
            electron_1.ipcMain.on('hermes-desktop:screenshot-overlay-submit', submit);
            electron_1.ipcMain.on('hermes-desktop:screenshot-overlay-cancel', onCancel);
            electron_1.ipcMain.on('hermes-desktop:screenshot-overlay-select', select);
            electron_1.ipcMain.on('hermes-desktop:screenshot-overlay-ready', ready);
            try {
                for (const entry of entries) {
                    entry.window.once('closed', closed);
                    const frame = usesDesktopBounds ? frames.find(frame => frame.displayId === String(entry.display?.id)) : frames[0];
                    entry.window.webContents.send('hermes-desktop:screenshot-overlay-init', {
                        requestId: request.requestId, frameId: frame.id, bitmap: frame.bitmap,
                        presentation: usesDesktopBounds ? 'desktop-overlay' : 'image-editor',
                        initialSelection: frame.initialSelection, labels: request.labels,
                        ...(!usesDesktopBounds && frames.length > 1 ? { frames } : {}),
                    });
                }
            }
            catch (error) {
                fail(error);
            }
            if (signal.aborted)
                finish(null);
        });
    }
    catch (error) {
        if (signal.aborted)
            return null;
        throw error;
    }
    finally {
        activeCapture = null;
        owner.removeListener('closed', cancel);
        electron_1.app.removeListener('before-quit', cancel);
        electron_1.screen.removeListener('display-removed', onDisplayRemoved);
        electron_1.screen.removeListener('display-metrics-changed', onDisplayMetricsChanged);
        for (const entry of entries)
            if (!entry.window.isDestroyed()) {
                try {
                    entry.window.hide();
                    entry.window.webContents.send('hermes-desktop:screenshot-overlay-clear');
                }
                catch (error) {
                    // An unusable overlay must not prevent restoring the chat windows below it.
                    console.warn('[screenshot] could not clear overlay:', error);
                    try {
                        entry.window.destroy();
                    }
                    catch (error) {
                        console.warn('[screenshot] could not dispose overlay:', error);
                    }
                }
            }
        // Restore only windows actually changed, including if hiding failed partway through.
        for (const [window, opacity] of hidden)
            if (!window.isDestroyed()) {
                try {
                    window.setOpacity(opacity);
                }
                catch (error) {
                    console.warn('[screenshot] could not restore opacity:', error);
                }
                try {
                    window.showInactive();
                }
                catch (error) {
                    console.warn('[screenshot] could not restore window:', error);
                }
            }
        if (!owner.isDestroyed() && owner.isVisible() && !owner.isMinimized()) {
            try {
                owner.focus();
            }
            catch (error) {
                console.warn('[screenshot] could not restore focus:', error);
            }
        }
    }
}
//# sourceMappingURL=screenshot.js.map