"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseHermesCliArgs = parseHermesCliArgs;
exports.runBundledHermesCli = runBundledHermesCli;
const node_child_process_1 = require("node:child_process");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const paths_1 = require("./paths");
const cli_constants_1 = require("./cli-constants");
const runtime_manager_1 = require("./runtime-manager");
const hermes_cli_invocation_1 = require("./hermes-cli-invocation");
function parseHermesCliArgs(argv = process.argv) {
    const index = argv.indexOf(cli_constants_1.HERMES_CLI_ARG);
    if (index < 0)
        return null;
    return argv.slice(index + 1);
}
async function runBundledHermesCli(args) {
    try {
        await (0, runtime_manager_1.ensureDesktopRuntime)();
    }
    catch (err) {
        console.error(`Failed to prepare Hermes runtime: ${err instanceof Error ? err.message : String(err)}`);
        return 1;
    }
    const hermesCommand = (0, paths_1.hermesBin)();
    const pythonCommand = (0, paths_1.bundledPython)();
    const invocation = (0, hermes_cli_invocation_1.resolveDesktopHermesCliInvocation)(process.platform, hermesCommand, pythonCommand);
    if (!(0, node_fs_1.existsSync)(hermesCommand)) {
        console.error(`hermes binary missing at ${hermesCommand}`);
        console.error('Run: npm run prepare:runtime (to build a local Hermes runtime)');
        return 127;
    }
    if (!(0, node_fs_1.existsSync)(invocation.command)) {
        console.error(`Hermes CLI runtime missing at ${invocation.command}`);
        console.error('Run: npm run prepare:runtime (to build a local Hermes runtime)');
        return 127;
    }
    (0, node_fs_1.mkdirSync)((0, paths_1.webUiHome)(), { recursive: true });
    (0, node_fs_1.mkdirSync)((0, paths_1.hermesHome)(), { recursive: true });
    const binDir = (0, node_path_1.dirname)(hermesCommand);
    const bundledNodeBin = (0, paths_1.nodeBinDir)();
    const bundledPythonEnvironment = (0, paths_1.pythonEnvironmentDir)();
    const bundledAgentBrowserBin = process.platform === 'win32'
        ? (0, node_path_1.join)((0, paths_1.pythonDir)(), 'node')
        : (0, node_path_1.join)((0, paths_1.pythonDir)(), 'node', 'bin');
    const inheritedPath = process.env.PATH || process.env.Path || '';
    const pathValue = [
        binDir,
        bundledAgentBrowserBin,
        bundledNodeBin,
        (0, paths_1.gitPathDirs)().join(node_path_1.delimiter),
        inheritedPath,
    ].filter(Boolean).join(node_path_1.delimiter);
    const gitBin = (0, paths_1.bundledGit)();
    const browserExecutableOverride = process.env.AGENT_BROWSER_EXECUTABLE_PATH?.trim();
    const env = {
        ...process.env,
        HERMES_DESKTOP: 'true',
        HERMES_BIN: hermesCommand,
        HERMES_AGENT_BRIDGE_PYTHON: pythonCommand,
        HERMES_AGENT_CLI_PYTHON: pythonCommand,
        HERMES_AGENT_ROOT: (0, paths_1.pythonDir)(),
        VIRTUAL_ENV: bundledPythonEnvironment,
        UV_PROJECT_ENVIRONMENT: bundledPythonEnvironment,
        // Keep uv pinned to the bundled interpreter when a terminal subprocess
        // deliberately strips VIRTUAL_ENV to protect unrelated user projects.
        UV_PYTHON: pythonCommand,
        ...(process.platform === 'win32' ? {} : { UV_SYSTEM_PYTHON: '1' }),
        HERMES_AGENT_NODE: (0, paths_1.bundledNode)(),
        HERMES_AGENT_NODE_ROOT: process.platform === 'win32' ? bundledNodeBin : (0, node_path_1.dirname)(bundledNodeBin),
        AGENT_BROWSER_HOME: process.env.AGENT_BROWSER_HOME?.trim() || (0, paths_1.bundledAgentBrowserHome)(),
        ...(browserExecutableOverride ? { AGENT_BROWSER_EXECUTABLE_PATH: browserExecutableOverride } : {}),
        PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH || (0, node_path_1.join)((0, paths_1.pythonDir)(), 'ms-playwright'),
        ...(gitBin ? { HERMES_AGENT_GIT: gitBin } : {}),
        HERMES_HOME: (0, paths_1.hermesHome)(),
        HERMES_WEB_UI_HOME: (0, paths_1.webUiHome)(),
        HERMES_WEBUI_STATE_DIR: (0, paths_1.webUiHome)(),
        PATH: pathValue,
    };
    return await new Promise(resolve => {
        const child = (0, node_child_process_1.spawn)(invocation.command, [...invocation.argsPrefix, ...args], {
            env,
            stdio: 'inherit',
            windowsHide: true,
        });
        child.once('error', (err) => {
            console.error(`Failed to run bundled Hermes CLI: ${err.message}`);
            resolve(1);
        });
        child.once('exit', (code, signal) => {
            if (typeof code === 'number') {
                resolve(code);
                return;
            }
            console.error(`Bundled Hermes CLI exited from signal ${signal || 'unknown'}`);
            resolve(1);
        });
    });
}
//# sourceMappingURL=hermes-cli.js.map