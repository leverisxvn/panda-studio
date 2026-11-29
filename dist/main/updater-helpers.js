"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isWindowsUpdaterLockError = isWindowsUpdaterLockError;
exports.pendingUpdateDirectories = pendingUpdateDirectories;
const node_path_1 = require("node:path");
function isWindowsUpdaterLockError(err) {
    const message = String(err?.message || err || '');
    return /failed to uninstall old application files/i.test(message)
        || /\bquitandinstall\b/i.test(message) && /\b(?:code|errno)?\s*:?\s*2\b/i.test(message)
        || /\bsquirrel\b/i.test(message) && /\b(?:code|errno)?\s*:?\s*2\b/i.test(message);
}
function updateCacheNames(appName) {
    const names = new Set();
    const trimmed = appName.trim();
    if (trimmed) {
        names.add(`${trimmed}-updater`);
        const kebab = trimmed
            .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
            .replace(/[^a-zA-Z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .toLowerCase();
        if (kebab)
            names.add(`${kebab}-updater`);
    }
    names.add('hermes-studio-updater');
    names.add('Hermes Studio-updater');
    names.add('ekko-studio-updater');
   names.add('Panda Studio-updater');
    return [...names];
}
function pendingUpdateDirectories(options) {
    const bases = new Set();
    const appDataPath = options.appDataPath?.trim();
    const localAppData = options.localAppData?.trim();
    if (localAppData)
        bases.add(localAppData);
    if (appDataPath)
        bases.add(appDataPath);
    if (!bases.size)
        return [];
    return [...bases].flatMap(base => updateCacheNames(options.appName|| 'Panda Studio')
        .map(name => (0, node_path_1.join)(base, name, 'pending')));
}
//# sourceMappingURL=updater-helpers.js.map