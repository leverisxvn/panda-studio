"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetDesktopDefaultLogin = resetDesktopDefaultLogin;
const node_child_process_1 = require("node:child_process");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const paths_1 = require("./paths");
const DEFAULT_USERNAME = 'admin';
const DEFAULT_PASSWORD = '123456';
const EXEC_MAX_BUFFER = 1024 * 1024;
function resolveNodeForWebUiCli() {
    try {
        const node = (0, paths_1.bundledNode)();
        if ((0, node_fs_1.existsSync)(node))
            return node;
    }
    catch {
        /* fall back to the current executable */
    }
    return process.execPath;
}
function webUiCliScriptPath() {
    return (0, node_path_1.join)((0, paths_1.webuiDir)(), 'bin', 'hermes-web-ui.mjs');
}
async function runWebUiCliCommand(command) {
    const node = resolveNodeForWebUiCli();
    const script = webUiCliScriptPath();
    const home = (0, paths_1.webUiHome)();
    await new Promise((resolve, reject) => {
        (0, node_child_process_1.execFile)(node, [script, command], {
            cwd: (0, paths_1.webuiDir)(),
            env: {
                ...process.env,
                ELECTRON_RUN_AS_NODE: '1',
                HERMES_WEB_UI_HOME: home,
                HERMES_WEBUI_STATE_DIR: home,
            },
            maxBuffer: EXEC_MAX_BUFFER,
            windowsHide: true,
        }, (error, _stdout, stderr) => {
            if (!error) {
                resolve();
                return;
            }
            const detail = typeof stderr === 'string' && stderr.trim() ? stderr.trim() : error.message;
            reject(new Error(detail));
        });
    });
}
async function resetDesktopDefaultLogin() {
    await runWebUiCliCommand('reset-default-login');
    await runWebUiCliCommand('clear-login-locks');
    return { username: DEFAULT_USERNAME, password: DEFAULT_PASSWORD };
}
//# sourceMappingURL=desktop-login-reset.js.map