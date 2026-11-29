"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runtimePlatformKey = runtimePlatformKey;
exports.resolveRuntimeResourceDir = resolveRuntimeResourceDir;
const node_os_1 = require("node:os");
const node_path_1 = require("node:path");
function runtimePlatformKey(platformName = (0, node_os_1.platform)(), archName = (0, node_os_1.arch)()) {
    const osLabel = platformName === 'win32' ? 'win' : platformName === 'darwin' ? 'mac' : platformName;
    return `${osLabel}-${archName}`;
}
function resolveRuntimeResourceDir(name, packaged, appPath, runtimeRoot, platformKey = runtimePlatformKey()) {
    if (packaged)
        return (0, node_path_1.join)(runtimeRoot, name);
    return (0, node_path_1.resolve)(appPath, 'resources', name, platformKey);
}
//# sourceMappingURL=runtime-paths.js.map