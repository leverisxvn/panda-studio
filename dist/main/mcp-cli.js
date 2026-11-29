"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseBundledMcpArgs = parseBundledMcpArgs;
exports.runBundledMcpCli = runBundledMcpCli;
const node_child_process_1 = require("node:child_process");
const node_path_1 = require("node:path");
function parseBundledMcpArgs(argv, resourcesPath) {
    const script = argv[1];
    if (!script)
        return null;
    const bin = (0, node_path_1.join)(resourcesPath, 'webui', 'bin');
    if (!['ekko-studio-mcp.mjs', 'hermes-studio-mcp.mjs', 'hermes-web-ui-mcp.mjs'].some(name => (0, node_path_1.resolve)(script) === (0, node_path_1.join)(bin, name))) {
        return null;
    }
    return argv.slice(1);
}
async function runBundledMcpCli(args) {
    return await new Promise(resolveExit => {
        const child = (0, node_child_process_1.spawn)(process.execPath, args, {
            env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
            stdio: 'inherit',
            windowsHide: true,
        });
        const terminate = () => { child.kill('SIGTERM'); };
        const interrupt = () => { child.kill('SIGINT'); };
        process.on('SIGTERM', terminate);
        process.on('SIGINT', interrupt);
        process.once('exit', terminate);
        const cleanup = () => {
            process.removeListener('SIGTERM', terminate);
            process.removeListener('SIGINT', interrupt);
            process.removeListener('exit', terminate);
        };
        child.once('error', error => {
            cleanup();
            console.error(`Failed to start bundled MCP: ${error.message}`);
            resolveExit(1);
        });
        child.once('exit', (code, signal) => {
            cleanup();
            resolveExit(code ?? (signal === 'SIGINT' ? 130 : 143));
        });
    });
}
//# sourceMappingURL=mcp-cli.js.map