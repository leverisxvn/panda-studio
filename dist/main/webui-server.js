"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setWebUiUnexpectedExitHandler = setWebUiUnexpectedExitHandler;
exports.setWebUiRestartRequestHandler = setWebUiRestartRequestHandler;
exports.getToken = getToken;
exports.getServerUrl = getServerUrl;
exports.startWebUiServer = startWebUiServer;
exports.stopWebUiServer = stopWebUiServer;
const desktop_listening_message_1 = require("./desktop-listening-message");
const node_child_process_1 = require("node:child_process");
const node_fs_1 = require("node:fs");
const node_net_1 = require("node:net");
const node_os_1 = require("node:os");
const node_path_1 = require("node:path");
const node_crypto_1 = require("node:crypto");
const node_util_1 = require("node:util");
const electron_1 = require("electron");
const paths_1 = require("./paths");
const hermes_environment_selection_1 = require("./hermes-environment-selection");
const webui_port_1 = require("./webui-port");
const webui_startup_diagnostics_1 = require("./webui-startup-diagnostics");
const webui_node_executable_1 = require("./webui-node-executable");
const DEFAULT_PORT = 8748;
const DEFAULT_READY_TIMEOUT_MS = 120_000;
const DEFAULT_FULL_STARTUP_WAIT_MS = 0;
const DEFAULT_STOP_TIMEOUT_MS = 20_000;
const DEFAULT_GRACEFUL_STOP_TIMEOUT_MS = 18_000;
const FORCE_KILL_COMMAND_TIMEOUT_MS = 5_000;
const AGENT_BRIDGE_STARTED_MARKER = '[bootstrap] agent bridge started';
const AGENT_BRIDGE_FAILED_MARKER = '[bootstrap] agent bridge failed to start';
const DESKTOP_RESTART_REQUEST = 'hermes-desktop:restart-app';
const execFileAsync = (0, node_util_1.promisify)(node_child_process_1.execFile);
let serverProc = null;
let cachedToken = null;
let currentServerPort = DEFAULT_PORT;
let unexpectedExitHandler = null;
let restartRequestHandler = null;
function setWebUiUnexpectedExitHandler(handler) {
    unexpectedExitHandler = handler;
}
function setWebUiRestartRequestHandler(handler) {
    restartRequestHandler = handler;
}
function isDesktopRestartRequest(message) {
    return Boolean(message
        && typeof message === 'object'
        && message.type === DESKTOP_RESTART_REQUEST);
}
function posixDescendantPids(rootPid) {
    try {
        const output = (0, node_child_process_1.execFileSync)('ps', ['-ax', '-o', 'pid=,ppid='], {
            encoding: 'utf-8',
            timeout: 5_000,
        });
        const children = new Map();
        for (const line of output.split(/\r?\n/)) {
            const match = line.trim().match(/^(\d+)\s+(\d+)$/);
            if (!match)
                continue;
            const pid = Number(match[1]);
            const parentPid = Number(match[2]);
            children.set(parentPid, [...(children.get(parentPid) || []), pid]);
        }
        const descendants = [];
        const visit = (parentPid) => {
            for (const pid of children.get(parentPid) || []) {
                visit(pid);
                descendants.push(pid);
            }
        };
        visit(rootPid);
        return descendants;
    }
    catch {
        return [];
    }
}
function killProcessTree(proc) {
    if (!proc.pid)
        return;
    if (process.platform === 'win32') {
        try {
            (0, node_child_process_1.execFileSync)('taskkill.exe', ['/PID', String(proc.pid), '/T', '/F'], {
                encoding: 'utf-8',
                timeout: FORCE_KILL_COMMAND_TIMEOUT_MS,
                windowsHide: true,
            });
            return;
        }
        catch {
            /* fall through */
        }
    }
    else {
        for (const pid of posixDescendantPids(proc.pid)) {
            try {
                process.kill(pid, 'SIGKILL');
            }
            catch {
                /* already exited */
            }
        }
    }
    try {
        proc.kill('SIGKILL');
    }
    catch {
        /* ignore */
    }
}
function envPositiveInt(name) {
    const raw = process.env[name];
    if (!raw)
        return undefined;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : undefined;
}
function readyTimeoutMs() {
    return envPositiveInt('HERMES_DESKTOP_READY_TIMEOUT_MS') || DEFAULT_READY_TIMEOUT_MS;
}
function fullStartupWaitMs() {
    const raw = process.env.HERMES_DESKTOP_FULL_STARTUP_WAIT_MS;
    if (raw === undefined)
        return DEFAULT_FULL_STARTUP_WAIT_MS;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : DEFAULT_FULL_STARTUP_WAIT_MS;
}
function gracefulStopTimeoutMs() {
    return envPositiveInt('HERMES_DESKTOP_GRACEFUL_STOP_TIMEOUT_MS') || DEFAULT_GRACEFUL_STOP_TIMEOUT_MS;
}
function timeoutAfter(ms, message) {
    return new Promise((_, reject) => {
        const timer = setTimeout(() => reject(new Error(message)), ms);
        timer.unref?.();
    });
}
function createAgentBridgeStartupTracker() {
    let output = '';
    let state = 'pending';
    let resolveReady = null;
    let rejectReady = null;
    const settle = (nextState) => {
        if (state !== 'pending')
            return;
        state = nextState;
        if (nextState === 'started') {
            resolveReady?.();
        }
        else {
            rejectReady?.(new Error('Agent bridge failed to start'));
        }
    };
    const observe = (chunk) => {
        if (state !== 'pending')
            return;
        output = (output + chunk.toString('utf-8')).slice(-4096);
        if (output.includes(AGENT_BRIDGE_STARTED_MARKER)) {
            settle('started');
        }
        else if (output.includes(AGENT_BRIDGE_FAILED_MARKER)) {
            settle('failed');
        }
    };
    const wait = (timeoutMs) => {
        if (state === 'started')
            return Promise.resolve();
        if (state === 'failed')
            return Promise.reject(new Error('Agent bridge failed to start'));
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                if (state !== 'pending')
                    return;
                state = 'failed';
                reject(new Error(`Agent bridge did not become ready within ${timeoutMs}ms`));
            }, timeoutMs);
            resolveReady = () => {
                clearTimeout(timer);
                resolve();
            };
            rejectReady = (err) => {
                clearTimeout(timer);
                reject(err);
            };
        });
    };
    return { observe, wait };
}
function ensureToken() {
    if (cachedToken)
        return cachedToken;
    const file = (0, paths_1.tokenFile)();
    (0, node_fs_1.mkdirSync)((0, node_path_1.dirname)(file), { recursive: true });
    if ((0, node_fs_1.existsSync)(file)) {
        cachedToken = (0, node_fs_1.readFileSync)(file, 'utf-8').trim();
        if (cachedToken)
            return cachedToken;
    }
    cachedToken = (0, node_crypto_1.randomBytes)(32).toString('hex');
    (0, node_fs_1.writeFileSync)(file, cachedToken + '\n', { mode: 0o600 });
    return cachedToken;
}
// node-pty ships per-platform prebuilds with a `spawn-helper` binary that
// loses its +x bit when copied across some filesystems. Restore it.
function ensureNativeModules() {
    try {
        const helper = (0, node_path_1.join)((0, paths_1.webuiDir)(), 'node_modules', 'node-pty', 'prebuilds', `${process.platform}-${process.arch}`, 'spawn-helper');
        if ((0, node_fs_1.existsSync)(helper))
            (0, node_fs_1.chmodSync)(helper, 0o755);
    }
    catch {
        /* ignore */
    }
}
const COMMON_USER_BIN_DIRS = process.platform === 'win32'
    ? []
    : [
        (0, node_path_1.join)((0, node_os_1.homedir)(), '.local', 'bin'),
        '/opt/homebrew/bin',
        '/usr/local/bin',
        '/usr/bin',
        '/bin',
        '/usr/sbin',
        '/sbin',
    ];
const PATH_MARKER_START = '__HERMES_DESKTOP_PATH_START__';
const PATH_MARKER_END = '__HERMES_DESKTOP_PATH_END__';
function mergePathEntries(...paths) {
    const seen = new Set();
    const entries = [];
    for (const rawPath of paths) {
        if (!rawPath)
            continue;
        for (const entry of rawPath.split(node_path_1.delimiter)) {
            const trimmed = entry.trim();
            if (!trimmed)
                continue;
            const key = process.platform === 'win32' ? trimmed.toLowerCase() : trimmed;
            if (seen.has(key))
                continue;
            seen.add(key);
            entries.push(trimmed);
        }
    }
    return entries.join(node_path_1.delimiter);
}
function readRuntimeManifestSummary(directory) {
    try {
        return JSON.parse((0, node_fs_1.readFileSync)((0, node_path_1.join)(directory, 'runtime-manifest.json'), 'utf8'));
    }
    catch {
        return null;
    }
}
function runtimeVersionFromManifest(directory, fallback = '') {
    const manifest = readRuntimeManifestSummary(directory);
    if (manifest?.hermesAgentVersion?.trim())
        return manifest.hermesAgentVersion.trim();
    const assetName = manifest?.asset?.name || '';
    return assetName.match(/hermes-agent-([^-]+)-/)?.[1] || fallback;
}
function validateManagedRuntimeCandidate(candidate, requireManifest) {
    const requiredGroups = [
        { label: 'Python executable', paths: [candidate.pythonPath] },
        { label: 'Hermes executable', paths: [candidate.path] },
        { label: 'Node executable', paths: [candidate.nodePath] },
    ];
    if (process.platform === 'win32') {
        requiredGroups.push({ label: 'Git executable', paths: [candidate.gitBin || (0, node_path_1.join)(candidate.directory, 'git', 'cmd', 'git.exe')] });
    }
    const missing = requiredGroups.filter(group => !group.paths.some(node_fs_1.existsSync));
    if (missing.length > 0) {
        return missing.map(group => `${group.label} is missing: ${group.paths.join(' or ')}`).join('; ');
    }
    if (!requireManifest)
        return '';
    const manifest = readRuntimeManifestSummary(candidate.directory);
    if (!manifest)
        return `Runtime manifest is missing or invalid: ${(0, node_path_1.join)(candidate.directory, 'runtime-manifest.json')}`;
    const expectedPlatform = (0, paths_1.runtimePlatformKey)();
    if (manifest.platform && manifest.platform !== expectedPlatform) {
        return `Runtime platform mismatch: expected ${expectedPlatform}, received ${manifest.platform}`;
    }
    if ((manifest.schema || 0) >= 2) {
        const sourceFiles = [
            (0, node_path_1.join)(candidate.agentRoot, '.git', 'HEAD'),
            (0, node_path_1.join)(candidate.agentRoot, 'pyproject.toml'),
        ];
        const missingSourceFiles = sourceFiles.filter(file => !(0, node_fs_1.existsSync)(file));
        if (missingSourceFiles.length > 0) {
            return `Runtime updateable source files are missing: ${missingSourceFiles.join(', ')}`;
        }
        if (manifest.hermesSource?.installMethod !== 'git'
            || !manifest.hermesSource.repository
            || !manifest.hermesSource.ref
            || !/^[0-9a-f]{40}$/i.test(manifest.hermesSource.commit || '')) {
            return 'Runtime Hermes Git source metadata is invalid';
        }
    }
    return '';
}
function directManagedRuntimeCandidate(directory, version, userSearchPath) {
    const agentRoot = (0, node_path_1.join)(directory, 'python');
    const venvRoot = (0, node_path_1.join)(agentRoot, 'venv');
    const environmentRoot = process.platform === 'win32'
        ? [(0, node_path_1.join)(venvRoot, 'Scripts', 'python.exe'), (0, node_path_1.join)(venvRoot, 'python.exe')].some(node_fs_1.existsSync) ? venvRoot : agentRoot
        : (0, node_fs_1.existsSync)((0, node_path_1.join)(venvRoot, 'bin', 'python3')) ? venvRoot : agentRoot;
    const pythonPath = process.platform === 'win32'
        ? (0, node_fs_1.existsSync)((0, node_path_1.join)(environmentRoot, 'Scripts', 'python.exe'))
            ? (0, node_path_1.join)(environmentRoot, 'Scripts', 'python.exe')
            : (0, node_path_1.join)(environmentRoot, 'python.exe')
        : (0, node_path_1.join)(environmentRoot, 'bin', 'python3');
    const commandWrapper = (0, node_path_1.join)(environmentRoot, 'Scripts', 'hermes.cmd');
    const executable = (0, node_path_1.join)(environmentRoot, 'Scripts', 'hermes.exe');
    const path = process.platform === 'win32'
        ? (0, node_fs_1.existsSync)(commandWrapper) || !(0, node_fs_1.existsSync)(executable) ? commandWrapper : executable
        : (0, node_path_1.join)(environmentRoot, 'bin', 'hermes');
    const nodeBin = process.platform === 'win32' ? (0, node_path_1.join)(directory, 'node') : (0, node_path_1.join)(directory, 'node', 'bin');
    const nodePath = process.platform === 'win32' ? (0, node_path_1.join)(nodeBin, 'node.exe') : (0, node_path_1.join)(nodeBin, 'node');
    const gitBin = process.platform === 'win32' ? (0, node_path_1.join)(directory, 'git', 'cmd', 'git.exe') : undefined;
    const gitPath = process.platform === 'win32'
        ? [(0, node_path_1.join)(directory, 'git', 'cmd'), (0, node_path_1.join)(directory, 'git', 'mingw64', 'bin'), (0, node_path_1.join)(directory, 'git', 'clangarm64', 'bin')].filter(node_fs_1.existsSync).join(node_path_1.delimiter)
        : '';
    const agentBrowserHome = (0, node_path_1.join)(agentRoot, 'agent-browser');
    const agentBrowserBin = process.platform === 'win32'
        ? (0, node_path_1.join)(agentRoot, 'node')
        : (0, node_path_1.join)(agentRoot, 'node', 'bin');
    const candidate = {
        directory,
        path,
        pythonPath,
        agentRoot,
        environmentRoot,
        managedRuntimeVersion: runtimeVersionFromManifest(directory, version),
        agentBrowserBin,
        agentBrowserHome,
        nodeBin,
        nodePath,
        gitBin,
        gitPath,
        playwrightBrowsers: (0, node_path_1.join)(agentRoot, 'ms-playwright'),
        probePath: mergePathEntries((0, node_path_1.dirname)(path), (0, node_path_1.dirname)(pythonPath), agentBrowserBin, nodeBin, gitPath, userSearchPath),
    };
    candidate.validationError = validateManagedRuntimeCandidate(candidate, true);
    return candidate;
}
function managedRuntimeCandidates(primary, userSearchPath) {
    if (process.env.HERMES_DESKTOP_RUNTIME_DIR?.trim())
        return [primary];
    const currentPlatform = (0, paths_1.runtimePlatformKey)();
    const root = (0, node_path_1.join)((0, paths_1.runtimeStorageRoot)(), 'hermes');
    let versionDirectories = [];
    try {
        versionDirectories = (0, node_fs_1.readdirSync)(root, { withFileTypes: true })
            .filter(entry => entry.isDirectory())
            .map(entry => ({ version: entry.name, directory: (0, node_path_1.join)(root, entry.name, currentPlatform) }))
            .filter(item => (0, node_fs_1.existsSync)(item.directory))
            .sort((left, right) => right.version.localeCompare(left.version, undefined, { numeric: true }));
    }
    catch {
        // Missing Runtime storage is a normal first-launch state.
    }
    const candidates = [];
    const seen = new Set();
    const validationFailures = new Map();
    try {
        const active = JSON.parse((0, node_fs_1.readFileSync)((0, node_path_1.join)((0, paths_1.webUiHome)(), 'desktop-runtime', 'active-version.json'), 'utf8'));
        for (const failure of active.runtimeValidationFailures || []) {
            if (failure.directory?.trim()) {
                validationFailures.set((0, node_path_1.resolve)(failure.directory), failure.reason || 'Runtime validation failed');
            }
        }
        const activeDirectory = active.runtimeDirectory?.trim();
        if (activeDirectory) {
            const activeCandidate = directManagedRuntimeCandidate(activeDirectory, active.hermesRuntimeVersion || (0, node_path_1.basename)((0, node_path_1.dirname)(activeDirectory)), userSearchPath);
            activeCandidate.validationError ||= validationFailures.get((0, node_path_1.resolve)(activeDirectory));
            candidates.push(activeCandidate);
            seen.add((0, node_path_1.resolve)(activeCandidate.directory));
        }
    }
    catch {
        // A missing active selection is a normal first-launch state.
    }
    if (!seen.has((0, node_path_1.resolve)(primary.directory))) {
        primary.validationError ||= validationFailures.get((0, node_path_1.resolve)(primary.directory));
        candidates.push(primary);
        seen.add((0, node_path_1.resolve)(primary.directory));
    }
    for (const item of versionDirectories) {
        const key = (0, node_path_1.resolve)(item.directory);
        if (seen.has(key))
            continue;
        seen.add(key);
        const candidate = directManagedRuntimeCandidate(item.directory, item.version, userSearchPath);
        candidate.validationError ||= validationFailures.get(key);
        candidates.push(candidate);
    }
    return candidates;
}
function extractMarkedPath(output) {
    const start = output.lastIndexOf(PATH_MARKER_START);
    const end = output.lastIndexOf(PATH_MARKER_END);
    if (start < 0 || end <= start)
        return null;
    const value = output.slice(start + PATH_MARKER_START.length, end).trim();
    return value || null;
}
function compareNodeVersionDesc(left, right) {
    const leftParts = left.replace(/^v/, '').split('.').map(part => Number.parseInt(part, 10) || 0);
    const rightParts = right.replace(/^v/, '').split('.').map(part => Number.parseInt(part, 10) || 0);
    for (let index = 0; index < Math.max(leftParts.length, rightParts.length); index += 1) {
        const diff = (rightParts[index] || 0) - (leftParts[index] || 0);
        if (diff !== 0)
            return diff;
    }
    return right.localeCompare(left);
}
function getNvmNodeBinPaths() {
    if (process.platform === 'win32')
        return '';
    const nvmDir = process.env.NVM_DIR?.trim() || (0, node_path_1.join)((0, node_os_1.homedir)(), '.nvm');
    const versionsDir = (0, node_path_1.join)(nvmDir, 'versions', 'node');
    if (!(0, node_fs_1.existsSync)(versionsDir))
        return '';
    try {
        return (0, node_fs_1.readdirSync)(versionsDir, { withFileTypes: true })
            .filter(entry => entry.isDirectory())
            .map(entry => entry.name)
            .sort(compareNodeVersionDesc)
            .map(version => (0, node_path_1.join)(versionsDir, version, 'bin'))
            .filter(binDir => (0, node_fs_1.existsSync)(binDir))
            .join(node_path_1.delimiter);
    }
    catch {
        return '';
    }
}
async function getLoginShellPath() {
    if (process.platform === 'win32')
        return null;
    const shell = process.env.SHELL?.trim() || (process.platform === 'darwin' ? '/bin/zsh' : '/bin/sh');
    if (!(0, node_fs_1.existsSync)(shell))
        return null;
    try {
        const { stdout } = await execFileAsync(shell, ['-l', '-c', `printf '\\n${PATH_MARKER_START}%s${PATH_MARKER_END}\\n' "$PATH"`], {
            encoding: 'utf-8',
            timeout: 1500,
            windowsHide: true,
            env: process.env,
        });
        return extractMarkedPath(stdout) || stdout.trim() || null;
    }
    catch {
        return null;
    }
}
function getToken() {
    return ensureToken();
}
function getServerUrl(port = DEFAULT_PORT) {
    return `http://127.0.0.1:${port}`;
}
async function getFreeTcpPort() {
    return await new Promise((resolveFreePort, rejectFreePort) => {
        const server = (0, node_net_1.createServer)();
        server.unref();
        server.once('error', rejectFreePort);
        server.listen(0, '127.0.0.1', () => {
            const address = server.address();
            server.close(() => {
                if (typeof address === 'object' && address?.port) {
                    resolveFreePort(address.port);
                }
                else {
                    rejectFreePort(new Error('Unable to allocate local TCP port'));
                }
            });
        });
    });
}
async function getFreeTcpPortInRange(min, max) {
    for (let attempt = 0; attempt < 100; attempt += 1) {
        const port = min + ((0, node_crypto_1.randomBytes)(2).readUInt16BE(0) % (max - min + 1));
        // Bridge workers use tcp://127.0.0.1, so keep the probe on the same
        // loopback address instead of reserving an IPv4 wildcard port.
        if (await (0, webui_port_1.canBindTcpPort)(port, '127.0.0.1'))
            return port;
    }
    return getFreeTcpPort();
}
async function startWebUiServer(port = DEFAULT_PORT) {
    ensureNativeModules();
    const token = ensureToken();
    currentServerPort = port;
    const primaryWebUiDir = (0, paths_1.webuiDir)();
    const primaryEntry = (0, paths_1.webuiServerEntryFor)(primaryWebUiDir);
    if (!(0, node_fs_1.existsSync)(primaryEntry)) {
        throw new Error(`Web UI server entry not found at ${primaryEntry}. Run: npm run build:webui`);
    }
    const home = (0, paths_1.webUiHome)();
    const agentHome = (0, paths_1.hermesHome)();
    (0, node_fs_1.mkdirSync)(home, { recursive: true });
    (0, node_fs_1.mkdirSync)(agentHome, { recursive: true });
    const isWin = process.platform === 'win32';
    const bridgePort = await getFreeTcpPort();
    const workerPortBase = await getFreeTcpPortInRange(20000, 59000);
    const loginShellPath = await getLoginShellPath();
    const nvmNodeBinPaths = getNvmNodeBinPaths();
    const userSearchPath = mergePathEntries(loginShellPath, nvmNodeBinPaths, process.env.PATH, process.env.Path, COMMON_USER_BIN_DIRS.join(node_path_1.delimiter));
    const primaryRuntimeDirectory = (0, paths_1.desktopRuntimeDir)();
    const primaryPythonRoot = (0, paths_1.pythonDir)();
    const primaryPythonEnvironment = (0, paths_1.pythonEnvironmentDir)();
    const primaryPythonPath = (0, paths_1.bundledPython)();
    const primaryHermesPath = (0, paths_1.hermesBin)();
    const bundledNodeBin = (0, paths_1.nodeBinDir)();
    const primaryNodePath = (0, paths_1.bundledNode)();
    const primaryGitBin = (0, paths_1.bundledGit)();
    const primaryGitPath = (0, paths_1.gitPathDirs)().join(node_path_1.delimiter);
    const primaryAgentBrowserHome = (0, paths_1.bundledAgentBrowserHome)();
    const primaryAgentBrowserBin = isWin
        ? (0, node_path_1.join)(primaryPythonRoot, 'node')
        : (0, node_path_1.join)(primaryPythonRoot, 'node', 'bin');
    const primaryRuntime = {
        directory: primaryRuntimeDirectory,
        path: primaryHermesPath,
        pythonPath: primaryPythonPath,
        agentRoot: primaryPythonRoot,
        environmentRoot: primaryPythonEnvironment,
        managedRuntimeVersion: runtimeVersionFromManifest(primaryRuntimeDirectory, (0, node_path_1.basename)((0, node_path_1.dirname)(primaryRuntimeDirectory))),
        agentBrowserBin: primaryAgentBrowserBin,
        agentBrowserHome: primaryAgentBrowserHome,
        nodeBin: bundledNodeBin,
        nodePath: primaryNodePath,
        gitBin: primaryGitBin,
        gitPath: primaryGitPath,
        playwrightBrowsers: (0, node_path_1.join)(primaryPythonRoot, 'ms-playwright'),
        probePath: mergePathEntries((0, node_path_1.dirname)(primaryHermesPath), (0, node_path_1.dirname)(primaryPythonPath), primaryAgentBrowserBin, bundledNodeBin, primaryGitPath, userSearchPath),
    };
    primaryRuntime.validationError = validateManagedRuntimeCandidate(primaryRuntime, electron_1.app.isPackaged || Boolean(process.env.HERMES_DESKTOP_RUNTIME_DIR?.trim()));
    const runtimeCandidates = managedRuntimeCandidates(primaryRuntime, userSearchPath);
    const hermesSelection = await (0, hermes_environment_selection_1.resolveDesktopHermesSelection)({
        env: process.env,
        searchPath: userSearchPath,
        hermesHome: agentHome,
        managedRuntimes: runtimeCandidates,
    });
    const selectedManagedRuntime = hermesSelection.source === 'managed-runtime'
        ? runtimeCandidates.find(candidate => (0, node_path_1.resolve)(candidate.path) === (0, node_path_1.resolve)(hermesSelection.path))
        : undefined;
    const runtimeSupport = hermesSelection.source === 'none'
        ? undefined
        : selectedManagedRuntime || runtimeCandidates.find(candidate => !candidate.validationError);
    const runtimeFailures = hermesSelection.managedRuntimeFailures || [];
    if (runtimeFailures.length > 0) {
        for (const failure of runtimeFailures) {
            console.warn(`[runtime] rejected Runtime "${failure.directory}": ${failure.reason}`);
        }
        (0, paths_1.recordRuntimeSelectionResult)(runtimeFailures, selectedManagedRuntime
            ? {
                directory: selectedManagedRuntime.directory,
                version: selectedManagedRuntime.managedRuntimeVersion || hermesSelection.version,
            }
            : undefined);
    }
    const runtimePath = mergePathEntries(hermesSelection.path ? (0, node_path_1.dirname)(hermesSelection.path) : '', hermesSelection.pythonPath ? (0, node_path_1.dirname)(hermesSelection.pythonPath) : '', runtimeSupport?.agentBrowserBin, runtimeSupport?.nodeBin, runtimeSupport?.gitPath, userSearchPath);
    const browserExecutableOverride = process.env.AGENT_BROWSER_EXECUTABLE_PATH?.trim();
    console.log(`[desktop] Hermes source=${hermesSelection.source} `
        + `version=${hermesSelection.version || '-'} path=${hermesSelection.path || '-'}`);
    // Use Node mode for the macOS Helper and the Electron executable elsewhere.
    const env = (0, hermes_environment_selection_1.withDesktopHermesSelection)({
        ...process.env,
        ELECTRON_RUN_AS_NODE: '1',
        NODE_ENV: 'production',
        HERMES_DESKTOP: 'true',
        ...(runtimeSupport && (0, node_fs_1.existsSync)(runtimeSupport.nodePath) ? {
            HERMES_AGENT_NODE: runtimeSupport.nodePath,
            HERMES_AGENT_NODE_ROOT: isWin ? runtimeSupport.nodeBin : (0, node_path_1.dirname)(runtimeSupport.nodeBin),
        } : {}),
        ...(process.env.AGENT_BROWSER_HOME?.trim()
            ? { AGENT_BROWSER_HOME: process.env.AGENT_BROWSER_HOME.trim() }
            : runtimeSupport && (0, node_fs_1.existsSync)(runtimeSupport.agentBrowserHome)
                ? { AGENT_BROWSER_HOME: runtimeSupport.agentBrowserHome }
                : {}),
        ...(browserExecutableOverride ? { AGENT_BROWSER_EXECUTABLE_PATH: browserExecutableOverride } : {}),
        ...(process.env.PLAYWRIGHT_BROWSERS_PATH
            ? { PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH }
            : runtimeSupport && (0, node_fs_1.existsSync)(runtimeSupport.playwrightBrowsers)
                ? { PLAYWRIGHT_BROWSERS_PATH: runtimeSupport.playwrightBrowsers }
                : {}),
        ...(runtimeSupport?.gitBin && (0, node_fs_1.existsSync)(runtimeSupport.gitBin) ? { HERMES_AGENT_GIT: runtimeSupport.gitBin } : {}),
        // Force TCP loopback for the agent bridge. The default `ipc:///tmp/...`
        // unix socket is rejected on macOS in some EDR/sandbox setups (silent
        // SIGKILL of the bridge child within ~150ms). TCP on 127.0.0.1 works
        // identically and avoids the issue cross-platform.
        HERMES_AGENT_BRIDGE_ENDPOINT: `tcp://127.0.0.1:${bridgePort}`,
        // Desktop opens the UI as soon as the Web UI HTTP server is ready, while
        // the Python bridge starts in the background. Let the first chat/context
        // request wait for broker readiness instead of failing during cold start.
        HERMES_AGENT_BRIDGE_CONNECT_RETRY_MS: process.env.HERMES_AGENT_BRIDGE_CONNECT_RETRY_MS ?? '120000',
        // Force TCP for worker endpoints too (upstream #1106). Same EDR/sandbox
        // reason as above — default ipc:// unix sockets in /tmp get killed.
        HERMES_AGENT_BRIDGE_WORKER_TRANSPORT: 'tcp',
        HERMES_AGENT_BRIDGE_WORKER_PORT_BASE: String(workerPortBase),
        // And for preview-mode bridges spawned by the in-app update controller.
        HERMES_WEB_UI_PREVIEW_AGENT_BRIDGE_TRANSPORT: 'tcp',
        // Suppress the npm-registry update prompt (upstream #1105). hermes-web-ui
        // is bundled here; users can't `npm i -g` to upgrade, they have to wait
        // for the wrapper app to ship a new release.
        HERMES_WEB_UI_DISABLE_UPDATE_CHECK: 'true',
        // Single-user desktop install: open the gateway's user allowlist by
        // default. Otherwise the gateway silently drops every inbound platform
        // message (DingTalk/Slack/Telegram) with a startup warning. Users can
        // still override by setting GATEWAY_ALLOW_ALL_USERS=false in their
        // HERMES_HOME/.env or by configuring per-platform allowlists.
        GATEWAY_ALLOW_ALL_USERS: process.env.GATEWAY_ALLOW_ALL_USERS ?? 'true',
        // Keep the bundled Hermes Agent, bridge, gateway, and Web UI path helpers
        // on the same ~/.hermes data directory on every platform.
        HERMES_HOME: agentHome,
        HERMES_WEB_UI_HOME: home,
        HERMES_WEBUI_STATE_DIR: home,
        AUTH_TOKEN: token,
        PORT: String(port),
        // The selected Hermes/Python pair is first. Bundled auxiliary tools remain
        // available after selection without influencing which Hermes wins.
        PATH: runtimePath,
    }, hermesSelection);
    // Desktop launches a dedicated Studio server with its own broker endpoint.
    // Clear inherited worker identity vars if Desktop was started from a worker shell.
    delete env.HERMES_AGENT_BRIDGE_WORKER_PROFILE;
    delete env.HERMES_AGENT_BRIDGE_BROKER_PID;
    const released = port > 0 && await (0, webui_port_1.releaseOccupiedWebUiPort)(port, token);
    if (released) {
        console.warn(`[webui] released an orphaned Desktop Web UI on port ${port}`);
    }
    const fallbackWebUiDir = (0, paths_1.defaultWebuiDir)();
    try {
        return await launchWebUiServer(primaryWebUiDir, primaryEntry, env, port);
    }
    catch (err) {
        if ((0, node_path_1.resolve)(primaryWebUiDir) === (0, node_path_1.resolve)(fallbackWebUiDir))
            throw err;
        const fallbackEntry = (0, paths_1.webuiServerEntryFor)(fallbackWebUiDir);
        if (!(0, node_fs_1.existsSync)(fallbackEntry))
            throw err;
        console.warn(`[webui] startup failed for active Web UI at ${primaryWebUiDir}; retrying bundled Web UI at ${fallbackWebUiDir}: ${err instanceof Error ? err.message : String(err)}`);
        (0, paths_1.clearActiveWebUiDirectory)(primaryWebUiDir);
        return await launchWebUiServer(fallbackWebUiDir, fallbackEntry, env, port);
    }
}
async function launchWebUiServer(webUiDirectory, entry, env, port) {
    const executable = (0, webui_node_executable_1.resolveWebUiNodeExecutable)();
    const diagnostics = new webui_startup_diagnostics_1.WebUiStartupDiagnostics((0, node_path_1.join)((0, paths_1.webUiHome)(), 'logs', 'desktop-startup.log'), `Desktop ${electron_1.app.getVersion()} ${process.platform}-${process.arch}; `
        + `Electron ${process.versions.electron || '-'}; Node ${process.versions.node}\n`
        + `Executable: ${executable}\nWeb UI: ${webUiDirectory}\nEntry: ${entry}`);
    serverProc = (0, node_child_process_1.spawn)(executable, [entry], {
        cwd: webUiDirectory,
        env,
        stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
        windowsHide: true,
    });
    const launchedProc = serverProc;
    const bridgeStartup = createAgentBridgeStartupTracker();
    let startupReady = false;
    let resolveListening;
    const listening = port === 0 ? new Promise(resolve => { resolveListening = resolve; }) : Promise.resolve(port);
    launchedProc.stdout?.on('data', (chunk) => {
        diagnostics.observeStdout(chunk);
        bridgeStartup.observe(chunk);
        try {
            process.stdout.write(`[webui] ${chunk}`);
        }
        catch {
            /* EPIPE: parent stdout closed, ignore */
        }
    });
    launchedProc.stdout?.on('error', () => { });
    launchedProc.stderr?.on('data', (chunk) => {
        diagnostics.observeStderr(chunk);
        bridgeStartup.observe(chunk);
        try {
            process.stderr.write(`[webui] ${chunk}`);
        }
        catch {
            /* EPIPE: parent stderr closed, ignore */
        }
    });
    launchedProc.stderr?.on('error', () => { });
    launchedProc.on('message', message => {
        const selected = (0, desktop_listening_message_1.desktopListeningPort)(message);
        if (serverProc === launchedProc && port === 0 && selected) {
            resolveListening(selected);
            return;
        }
        if (serverProc !== launchedProc || !isDesktopRestartRequest(message))
            return;
        if (!restartRequestHandler) {
            console.warn('[desktop] Web UI requested an App restart before a handler was registered');
            return;
        }
        restartRequestHandler();
    });
    launchedProc.on('exit', (code, signal) => {
        console.error(`[webui] server exited code=${code} signal=${signal}`);
        if (serverProc === launchedProc)
            serverProc = null;
        if (startupReady && code !== 0 && electron_1.app.isReady()) {
            unexpectedExitHandler?.({ code, signal });
        }
    });
    const timeoutMs = readyTimeoutMs();
    const bridgeReady = bridgeStartup.wait(timeoutMs);
    // A pre-readiness failure can return before the bridge timeout settles.
    void bridgeReady.catch(() => undefined);
    const exitBeforeReady = new Promise((_, reject) => {
        launchedProc.once('error', reject);
        // close follows drained stdout/stderr; exit can arrive before the traceback.
        launchedProc.once('close', (code, signal) => {
            reject(new Error(`Web UI server exited before becoming ready code=${code} signal=${signal}`));
        });
    });
    try {
        let listeningTimer;
        try {
            port = await Promise.race([listening, exitBeforeReady, new Promise((_, reject) => {
                    listeningTimer = setTimeout(() => reject(new Error('Desktop server did not report its bound port')), timeoutMs);
                })]);
        }
        finally {
            clearTimeout(listeningTimer);
        }
        currentServerPort = port;
        await Promise.race([waitForReady(port, timeoutMs), exitBeforeReady]);
        startupReady = true;
    }
    catch (err) {
        await terminateLaunchedProcess(launchedProc);
        if (serverProc === launchedProc)
            serverProc = null;
        throw diagnostics.failure(err);
    }
    const fullStartupTimeoutMs = fullStartupWaitMs();
    if (fullStartupTimeoutMs > 0) {
        await Promise.race([
            bridgeReady,
            timeoutAfter(fullStartupTimeoutMs, `Agent bridge did not become ready within ${fullStartupTimeoutMs}ms`),
        ]).catch(err => {
            console.warn(`[webui] agent bridge was not ready during startup: ${err instanceof Error ? err.message : String(err)}`);
        });
        void bridgeReady.catch(() => undefined);
    }
    else {
        void bridgeReady.catch(err => {
            console.warn(`[webui] agent bridge was not ready during startup: ${err instanceof Error ? err.message : String(err)}`);
        });
    }
    return getServerUrl(port);
}
async function terminateLaunchedProcess(proc) {
    if (proc.killed || proc.exitCode !== null || proc.signalCode !== null)
        return;
    await new Promise(resolveDone => {
        const timer = setTimeout(() => resolveDone(), 3000);
        proc.once('exit', () => {
            clearTimeout(timer);
            resolveDone();
        });
        killProcessTree(proc);
    });
}
async function waitForReady(port, timeoutMs) {
    const deadline = Date.now() + timeoutMs;
    const url = `http://127.0.0.1:${port}/health/ready`;
    while (Date.now() < deadline) {
        try {
            const res = await fetch(url, { signal: AbortSignal.timeout(1000) });
            if (res.ok)
                return;
        }
        catch {
            /* not ready yet */
        }
        await new Promise(r => setTimeout(r, 300));
    }
    throw new Error(`Web UI shell did not become ready within ${timeoutMs}ms`);
}
async function requestGracefulShutdown(port, token) {
    const timeoutMs = gracefulStopTimeoutMs();
    const response = await fetch(`http://127.0.0.1:${port}/api/desktop/shutdown`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok && response.status !== 202) {
        throw new Error(`desktop shutdown returned HTTP ${response.status}`);
    }
}
async function stopWebUiServer() {
    if (!serverProc)
        return;
    const proc = serverProc;
    const exited = new Promise(resolve => {
        proc.once('exit', () => resolve());
    });
    const forceAfter = new Promise(resolve => {
        const timer = setTimeout(() => {
            killProcessTree(proc);
            resolve();
        }, envPositiveInt('HERMES_DESKTOP_STOP_TIMEOUT_MS') || DEFAULT_STOP_TIMEOUT_MS);
        proc.once('exit', () => {
            clearTimeout(timer);
            resolve();
        });
    });
    try {
        await requestGracefulShutdown(currentServerPort, ensureToken());
    }
    catch (err) {
        console.warn(`[webui] graceful shutdown request failed: ${err instanceof Error ? err.message : String(err)}`);
        killProcessTree(proc);
    }
    await Promise.race([exited, forceAfter]);
}
//# sourceMappingURL=webui-server.js.map