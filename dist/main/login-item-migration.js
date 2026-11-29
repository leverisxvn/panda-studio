"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.migrateWindowsLoginItem = migrateWindowsLoginItem;
const node_path_1 = require("node:path");
// The AppUserModelId (and therefore the Run value name) did not change with
// branding. Replace that one value in place; never enable a new startup item.
function migrateWindowsLoginItem(app, appUserModelId, executablePath = process.execPath, platform = process.platform) {
    if (platform !== 'win32' || !app.isPackaged)
        return false;
   if (node_path_1.win32.basename(executablePath).toLowerCase() !== 'panda studio.exe')
        return false;
    const legacyPath = node_path_1.win32.join(node_path_1.win32.dirname(executablePath), 'Hermes Studio.exe');
    const args = ['--hidden'];
    const settings = app.getLoginItemSettings({ path: legacyPath, args });
    const legacyItem = settings.launchItems?.find(item => (item.scope === 'user' && item.name === appUserModelId &&
        node_path_1.win32.normalize(item.path).toLowerCase() === node_path_1.win32.normalize(legacyPath).toLowerCase() &&
        item.args.length === 1 && item.args[0] === '--hidden' &&
        typeof item.enabled === 'boolean'));
    if (!legacyItem)
        return false;
    app.setLoginItemSettings({
        name: appUserModelId,
        path: executablePath,
        args,
        openAtLogin: true,
        enabled: legacyItem.enabled,
    });
    return true;
}
//# sourceMappingURL=login-item-migration.js.map