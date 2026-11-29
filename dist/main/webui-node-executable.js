"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveWebUiNodeExecutable = resolveWebUiNodeExecutable;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
function resolveWebUiNodeExecutable(options = {}) {
    const platform = options.platform ?? process.platform;
    const executable = options.executable ?? process.execPath;
    const electron = options.electron ?? Boolean(process.versions.electron);
    if (platform !== 'darwin' || !electron)
        return executable;
    // Native libraries such as Cua can register a Node-mode process with AppKit.
    // The generic Electron Helper has LSUIElement=true, so that registration
    // cannot create a second, indefinitely bouncing Dock icon for the backend.
    const contents = (0, node_path_1.dirname)((0, node_path_1.dirname)(executable));
    const name = (0, node_path_1.basename)(executable);
    const alreadyHelper = name.endsWith(' Helper') && (0, node_path_1.basename)((0, node_path_1.dirname)((0, node_path_1.dirname)(contents))) === 'Frameworks';
    const helper = alreadyHelper ? executable : (0, node_path_1.join)(contents, 'Frameworks', `${name} Helper.app`, 'Contents', 'MacOS', `${name} Helper`);
    try {
        (0, node_fs_1.accessSync)(helper, node_fs_1.constants.X_OK);
    }
    catch (cause) {
        // Falling back to the GUI executable would silently reintroduce the bug.
        throw new Error(`macOS Web UI Helper is missing or not executable: ${helper}`, { cause });
    }
    return helper;
}
//# sourceMappingURL=webui-node-executable.js.map