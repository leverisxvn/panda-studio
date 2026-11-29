"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.desktopUpdateChannel = desktopUpdateChannel;
exports.validateTestUpdateUrl = validateTestUpdateUrl;
exports.resolveDesktopUpdateSource = resolveDesktopUpdateSource;
exports.readDesktopUpdateSource = readDesktopUpdateSource;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const PRIMARY_FEED = 'https://download.ekkolearnai.com/latest';
const FALLBACK_FEED = 'https://github.com/EKKOLearnAI/ekko-studio/releases/latest/download';
function desktopUpdateChannel(platform = process.platform, arch = process.arch) {
    return platform === 'win32' && arch === 'arm64' ? 'latest-arm64' : 'latest';
}
function validateTestUpdateUrl(value) {
    if (typeof value !== 'string' || !value.trim() || /[\r\n\t]/.test(value)) {
        throw new Error('A test update feed directory URL is required');
    }
    let url;
    try {
        url = new URL(value.trim());
    }
    catch {
        throw new Error('Invalid test update feed URL');
    }
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
        throw new Error('Test update feeds require HTTPS without credentials, query parameters or fragments');
    }
    const path = decodeURIComponent(url.pathname).replace(/\/+$/, '').toLowerCase();
    if (path.endsWith('.yml') || path.endsWith('.yaml')) {
        throw new Error('Use the feed directory URL, not the update manifest URL');
    }
    if ((url.hostname === 'download.ekkolearnai.com' && (!path || path === '/latest' || path.startsWith('/latest/')))
        || (url.hostname === 'github.com' && path.startsWith('/ekkolearnai/ekko-studio/releases'))) {
        throw new Error('The production update source cannot be used for test builds');
    }
    url.pathname = `${url.pathname.replace(/\/+$/, '')}/`;
    return url.href;
}
function resolveDesktopUpdateSource(metadata) {
    if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
        throw new Error('Invalid desktop package metadata');
    }
    // Only package metadata can select a test feed. No runtime environment or UI
    // setting can switch a production installation to a test server.
    if (!Object.prototype.hasOwnProperty.call(metadata, 'desktopUpdate')) {
        return { channel: 'stable', url: PRIMARY_FEED, fallbackUrl: FALLBACK_FEED };
    }
    const config = metadata.desktopUpdate;
    if (!config || typeof config !== 'object' || !('channel' in config) || config.channel !== 'test' || !('url' in config)) {
        throw new Error('Invalid packaged test update configuration; refusing to use production feeds');
    }
    return { channel: 'test', url: validateTestUpdateUrl(config.url) };
}
function readDesktopUpdateSource(appPath) {
    // Read/parse errors deliberately propagate: broken test metadata must not
    // silently turn a test installation back into a production installation.
    return resolveDesktopUpdateSource(JSON.parse((0, node_fs_1.readFileSync)((0, node_path_1.join)(appPath, 'package.json'), 'utf8')));
}
//# sourceMappingURL=updater-source.js.map