"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runtimePlatformKey = void 0;
exports.isPackaged = isPackaged;
exports.defaultWebuiDir = defaultWebuiDir;
exports.recordRuntimeActivationError = recordRuntimeActivationError;
exports.recordRuntimeSelectionResult = recordRuntimeSelectionResult;
exports.clearActiveWebUiDirectory = clearActiveWebUiDirectory;
exports.webuiServerEntryFor = webuiServerEntryFor;
exports.webuiDir = webuiDir;
exports.webuiServerEntry = webuiServerEntry;
exports.desktopRuntimeVersion = desktopRuntimeVersion;
exports.targetDesktopRuntimeDir = targetDesktopRuntimeDir;
exports.runtimeStorageRoot = runtimeStorageRoot;
exports.desktopRuntimeDir = desktopRuntimeDir;
exports.runtimeResourceDir = runtimeResourceDir;
exports.pythonDir = pythonDir;
exports.pythonEnvironmentDir = pythonEnvironmentDir;
exports.nodeDir = nodeDir;
exports.nodeBinDir = nodeBinDir;
exports.bundledNode = bundledNode;
exports.gitDir = gitDir;
exports.gitPathDirs = gitPathDirs;
exports.bundledGit = bundledGit;
exports.bundledAgentBrowserHome = bundledAgentBrowserHome;
exports.bundledBrowserExecutable = bundledBrowserExecutable;
exports.pythonBinDir = pythonBinDir;
exports.bundledPython = bundledPython;
exports.hermesBin = hermesBin;
exports.hermesBinExists = hermesBinExists;
exports.desktopIcon = desktopIcon;
exports.desktopWindowsTrayIcon = desktopWindowsTrayIcon;
exports.desktopMacTrayIcon = desktopMacTrayIcon;
exports.desktopLinuxTrayIcon = desktopLinuxTrayIcon;
exports.webUiHome = webUiHome;
exports.hermesHome = hermesHome;
exports.tokenFile = tokenFile;
const electron_1 = require("electron");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const node_os_1 = require("node:os");
const runtime_paths_1 = require("./runtime-paths");
Object.defineProperty(exports, "runtimePlatformKey", { enumerable: true, get: function () { return runtime_paths_1.runtimePlatformKey; } });
const runtime_version_1 = require("./runtime-version");
const isWin = (0, node_os_1.platform)() === 'win32';
const DEFAULT_HERMES_AGENT_VERSION = '0.22.5';
const PACKAGED_RUNTIME_RELEASE_NAME = 'runtime-release.json';
const ACTIVE_RUNTIME_VERSION_NAME = 'active-version.json';
let incompleteActiveWebUiWarningPath = '';
function isPackaged() {
    return !!electron_1.app?.isPackaged;
}
function defaultWebuiDir() {
    if (isPackaged())
        return (0, node_path_1.resolve)(process.resourcesPath, 'webui');
    if (process.env.HERMES_WEB_UI_DIR?.trim()) return process.env.HERMES_WEB_UI_DIR.trim();
    const localWebui = (0, node_path_1.resolve)(electron_1.app?.getAppPath?.() || process.cwd(), 'webui');
    return (0, node_fs_1.existsSync)((0, node_path_1.join)(localWebui, 'dist', 'server', 'index.js')) ? localWebui : (0, node_path_1.resolve)(electron_1.app?.getAppPath?.() || (0, node_path_1.resolve)(process.cwd(), 'packages', 'desktop'), '..', '..');
}
function runtimeRequiredFileGroups(root) {
    const sourceRoot = (0, node_path_1.join)(root, 'python');
    const environmentRoot = runtimePythonEnvironmentRoot(sourceRoot);
    const python = runtimePythonExecutable(environmentRoot);
    const hermes = isWin
        ? [
            (0, node_path_1.join)(environmentRoot, 'Scripts', 'hermes.cmd'),
            (0, node_path_1.join)(environmentRoot, 'Scripts', 'hermes.exe'),
        ]
        : [(0, node_path_1.join)(environmentRoot, 'bin', 'hermes')];
    const node = isWin ? (0, node_path_1.join)(root, 'node', 'node.exe') : (0, node_path_1.join)(root, 'node', 'bin', 'node');
    const groups = [
        [python],
        hermes,
        [node],
    ];
    if (isWin)
        groups.push([(0, node_path_1.join)(root, 'git', 'cmd', 'git.exe')]);
    return groups;
}
function missingRuntimeFiles(root) {
    return runtimeRequiredFileGroups(root)
        .filter(files => !files.some(node_fs_1.existsSync))
        .map(files => files.map(file => (0, node_path_1.relative)(root, file)).join(' or '));
}
function runtimeDirectoryReady(root) {
    return missingRuntimeFiles(root).length === 0;
}
function readRuntimeManifestVersion(runtimeDir) {
    try {
        const manifest = JSON.parse((0, node_fs_1.readFileSync)((0, node_path_1.join)(runtimeDir, 'runtime-manifest.json'), 'utf-8'));
        if (typeof manifest.hermesAgentVersion === 'string' && manifest.hermesAgentVersion.trim()) {
            return manifest.hermesAgentVersion.trim();
        }
        const assetName = typeof manifest.asset?.name === 'string' ? manifest.asset.name : '';
        const match = assetName.match(/hermes-agent-([^-]+)-/);
        return match?.[1] || null;
    }
    catch {
        return null;
    }
}
function installedRuntimeDirectories() {
    const root = (0, node_path_1.join)(runtimeStorageRoot(), 'hermes');
    const currentPlatform = (0, runtime_paths_1.runtimePlatformKey)();
    if (!(0, node_fs_1.existsSync)(root))
        return [];
    const failedDirectories = new Set((readActiveRuntimeVersion()?.runtimeValidationFailures || [])
        .map(failure => (0, node_path_1.resolve)(failure.directory)));
    const runtimes = [];
    try {
        for (const versionEntry of (0, node_fs_1.readdirSync)(root, { withFileTypes: true })) {
            if (!versionEntry.isDirectory())
                continue;
            const platformDir = (0, node_path_1.join)(root, versionEntry.name, currentPlatform);
            if (failedDirectories.has((0, node_path_1.resolve)(platformDir)))
                continue;
            if (!runtimeDirectoryReady(platformDir))
                continue;
            runtimes.push({
                directory: platformDir,
                version: readRuntimeManifestVersion(platformDir) || versionEntry.name,
            });
        }
    }
    catch {
        return [];
    }
    return runtimes.sort((left, right) => right.version.localeCompare(left.version, undefined, { numeric: true }));
}
function activeRuntimeVersionFile() {
    return (0, node_path_1.join)(webUiHome(), 'desktop-runtime', ACTIVE_RUNTIME_VERSION_NAME);
}
function readActiveRuntimeVersion() {
    const file = activeRuntimeVersionFile();
    if (!(0, node_fs_1.existsSync)(file))
        return null;
    try {
        return JSON.parse((0, node_fs_1.readFileSync)(file, 'utf-8'));
    }
    catch {
        return null;
    }
}
function recordRuntimeActivationError(error) {
    const active = readActiveRuntimeVersion();
    if (!active)
        return;
    const file = activeRuntimeVersionFile();
    if (active.runtimeActivationError === error)
        return;
    try {
        (0, node_fs_1.writeFileSync)(file, JSON.stringify({
            ...active,
            runtimeActivationError: error,
            updatedAt: new Date().toISOString(),
        }, null, 2) + '\n');
    }
    catch (err) {
        console.warn(`[runtime] failed to persist Runtime activation error: `
            + `${err instanceof Error ? err.message : String(err)}`);
    }
}
function recordRuntimeSelectionResult(failures, selected) {
    if (failures.length === 0)
        return;
    const active = readActiveRuntimeVersion() || { schema: 1 };
    const detail = failures
        .map(failure => `Runtime "${failure.directory}" failed: ${failure.reason}`)
        .join(' ');
    const failedAt = new Date().toISOString();
    const failedDirectories = new Set(failures.map(failure => (0, node_path_1.resolve)(failure.directory)));
    const selectedDirectory = selected ? (0, node_path_1.resolve)(selected.directory) : '';
    const runtimeValidationFailures = [
        ...(active.runtimeValidationFailures || []).filter(failure => {
            const directory = (0, node_path_1.resolve)(failure.directory);
            return directory !== selectedDirectory && !failedDirectories.has(directory);
        }),
        ...failures.map(failure => ({
            version: failure.version || (0, node_path_1.basename)((0, node_path_1.dirname)(failure.directory)),
            platform: (0, runtime_paths_1.runtimePlatformKey)(),
            directory: failure.directory,
            reason: failure.reason,
            failedAt,
        })),
    ];
    const next = {
        ...active,
        schema: 1,
        runtimeActivationError: selected
            ? `${detail} Using fallback Runtime "${selected.directory}".`
            : `${detail} No usable installed Runtime was found.`,
        runtimeValidationFailures,
        updatedAt: failedAt,
    };
    if (selected) {
        next.runtimeDirectory = selected.directory;
        next.hermesRuntimeVersion = selected.version;
        next.platform = (0, runtime_paths_1.runtimePlatformKey)();
    }
    else {
        delete next.runtimeDirectory;
        delete next.hermesRuntimeVersion;
    }
    const file = activeRuntimeVersionFile();
    try {
        (0, node_fs_1.mkdirSync)((0, node_path_1.dirname)(file), { recursive: true });
        (0, node_fs_1.writeFileSync)(file, JSON.stringify(next, null, 2) + '\n');
    }
    catch (err) {
        console.warn(`[runtime] failed to persist Runtime selection result: `
            + `${err instanceof Error ? err.message : String(err)}`);
    }
}
function clearActiveWebUiDirectory(expectedDirectory) {
    const file = activeRuntimeVersionFile();
    const active = readActiveRuntimeVersion();
    if (!active || typeof active !== 'object')
        return;
    const currentDirectory = typeof active.webUiDirectory === 'string' ? active.webUiDirectory.trim() : '';
    const currentVersion = typeof active.webUiVersion === 'string'
        ? active.webUiVersion.trim().replace(/^v/, '')
        : '';
    if (!currentDirectory && !currentVersion)
        return;
    const derivedDirectory = currentVersion
        ? (0, node_path_1.join)(runtimeStorageRoot(), 'webui', currentVersion)
        : currentDirectory;
    if (expectedDirectory && (0, node_path_1.resolve)(derivedDirectory) !== (0, node_path_1.resolve)(expectedDirectory))
        return;
    const next = { ...active };
    delete next.webUiDirectory;
    delete next.webUiVersion;
    try {
        (0, node_fs_1.writeFileSync)(file, JSON.stringify(next, null, 2) + '\n');
    }
    catch (err) {
        console.warn('[desktop] failed to clear active Web UI directory:', err instanceof Error ? err.message : String(err));
    }
}
// Bundled web-ui directory.
// dev:  <repo root> (or HERMES_WEB_UI_DIR)
// prod: <resources>/webui
function webuiServerEntryFor(root) {
    return (0, node_path_1.join)(root, 'dist', 'server', 'index.js');
}
function webuiDirectoryReady(root) {
    return (0, node_fs_1.existsSync)(webuiServerEntryFor(root));
}
// active-version.json pins a Web UI version; its directory is derived from desktop runtime storage.
function webuiDir() {
    const override = process.env.HERMES_WEB_UI_DIR?.trim();
    if (override)
        return (0, node_path_1.resolve)(override);
    const active = readActiveRuntimeVersion();
    const activeWebUiVersion = typeof active?.webUiVersion === 'string'
        ? active.webUiVersion.trim().replace(/^v/, '')
        : '';
    const activeWebUiDirectory = activeWebUiVersion
        ? (0, node_path_1.join)(runtimeStorageRoot(), 'webui', activeWebUiVersion)
        : '';
    if (active?.platform === (0, runtime_paths_1.runtimePlatformKey)()
        && activeWebUiDirectory
        && webuiDirectoryReady(activeWebUiDirectory)) {
        return (0, node_path_1.resolve)(activeWebUiDirectory);
    }
    if (active?.platform === (0, runtime_paths_1.runtimePlatformKey)()
        && activeWebUiDirectory
        && (0, node_fs_1.existsSync)(activeWebUiDirectory)
        && incompleteActiveWebUiWarningPath !== activeWebUiDirectory) {
        incompleteActiveWebUiWarningPath = activeWebUiDirectory;
        console.warn(`[desktop] ignored incomplete active Web UI directory ${activeWebUiDirectory}; missing ${webuiServerEntryFor(activeWebUiDirectory)}`);
        clearActiveWebUiDirectory();
    }
    else if (active?.platform === (0, runtime_paths_1.runtimePlatformKey)() && activeWebUiVersion && !(0, node_fs_1.existsSync)(activeWebUiDirectory)) {
        console.warn(`[desktop] active Web UI ${activeWebUiVersion} was not found in desktop runtime storage; using bundled Web UI`);
        clearActiveWebUiDirectory();
    }
    return defaultWebuiDir();
}
function webuiServerEntry() {
    return webuiServerEntryFor(webuiDir());
}
function runtimeReleaseMetadata() {
    const candidates = isPackaged()
        ? [(0, node_path_1.join)(process.resourcesPath, 'build', PACKAGED_RUNTIME_RELEASE_NAME)]
        : [(0, node_path_1.join)(electron_1.app?.getAppPath?.() || (0, node_path_1.resolve)(process.cwd(), 'packages', 'desktop'), 'build', PACKAGED_RUNTIME_RELEASE_NAME)];
    for (const candidate of candidates) {
        if (!(0, node_fs_1.existsSync)(candidate))
            continue;
        try {
            const metadata = JSON.parse((0, node_fs_1.readFileSync)(candidate, 'utf-8'));
            return {
                tag: typeof metadata.tag === 'string' && metadata.tag.trim() ? metadata.tag.trim() : undefined,
                hermesAgentVersion: typeof metadata.hermesAgentVersion === 'string' && metadata.hermesAgentVersion.trim()
                    ? metadata.hermesAgentVersion.trim()
                    : undefined,
            };
        }
        catch { }
    }
    return null;
}
function desktopRuntimeVersion() {
    const releaseTag = process.env.HERMES_DESKTOP_RUNTIME_RELEASE_TAG?.trim();
    const versionFromTag = (0, runtime_version_1.hermesAgentVersionFromRuntimeTag)(releaseTag);
    if (versionFromTag)
        return versionFromTag;
    const metadata = runtimeReleaseMetadata();
    if (metadata?.hermesAgentVersion)
        return metadata.hermesAgentVersion;
    const versionFromMetadataTag = (0, runtime_version_1.hermesAgentVersionFromRuntimeTag)(metadata?.tag);
    if (versionFromMetadataTag)
        return versionFromMetadataTag;
    const versionOverride = process.env.HERMES_VERSION?.trim();
    if (versionOverride)
        return versionOverride;
    return DEFAULT_HERMES_AGENT_VERSION;
}
function targetDesktopRuntimeDir() {
    const override = process.env.HERMES_DESKTOP_RUNTIME_DIR?.trim();
    if (override)
        return (0, node_path_1.resolve)(override);
    return (0, node_path_1.join)(runtimeStorageRoot(), 'hermes', desktopRuntimeVersion(), (0, runtime_paths_1.runtimePlatformKey)());
}
function runtimeStorageRoot() {
    const active = readActiveRuntimeVersion();
    const configured = typeof active?.runtimeRootDirectory === 'string'
        ? active.runtimeRootDirectory.trim()
        : '';
    return configured ? (0, node_path_1.resolve)(configured) : (0, node_path_1.join)(webUiHome(), 'desktop-runtime');
}
function desktopRuntimeDir() {
    const override = process.env.HERMES_DESKTOP_RUNTIME_DIR?.trim();
    if (override)
        return (0, node_path_1.resolve)(override);
    const active = readActiveRuntimeVersion();
    const currentPlatform = (0, runtime_paths_1.runtimePlatformKey)();
    const activeDirectory = typeof active?.runtimeDirectory === 'string'
        ? active.runtimeDirectory.trim()
        : '';
    let activationError = '';
    if (activeDirectory) {
        if (active?.platform !== currentPlatform) {
            activationError = `Selected Runtime "${activeDirectory}" targets ${String(active?.platform || 'an unknown platform')}; expected ${currentPlatform}.`;
        }
        else {
            const missing = missingRuntimeFiles(activeDirectory);
            if (missing.length === 0)
                return (0, node_path_1.resolve)(activeDirectory);
            activationError = `Selected Runtime "${activeDirectory}" is incomplete; missing: ${missing.join(', ')}.`;
        }
    }
    const installed = installedRuntimeDirectories();
    const fallback = installed[0]?.directory;
    if (active && activationError) {
        const detail = fallback
            ? `${activationError} Falling back to "${fallback}".`
            : `${activationError} No usable installed Runtime was found.`;
        console.warn(`[runtime] ${detail}`);
        recordRuntimeActivationError(detail);
    }
    if (fallback)
        return (0, node_path_1.resolve)(fallback);
    return targetDesktopRuntimeDir();
}
function desktopAppPath() {
    return electron_1.app?.getAppPath?.() || (0, node_path_1.resolve)(process.cwd(), 'packages', 'desktop');
}
function runtimeResourceDir(name, packaged, appPath = desktopAppPath()) {
    if (process.env.HERMES_DESKTOP_RUNTIME_DIR?.trim()) {
        return (0, node_path_1.join)(desktopRuntimeDir(), name);
    }
    return (0, runtime_paths_1.resolveRuntimeResourceDir)(name, packaged, appPath, desktopRuntimeDir(), (0, runtime_paths_1.runtimePlatformKey)());
}
// dev:  packages/desktop/resources/python/<os>-<arch>
// prod: downloaded runtime cache under Web UI home.
function pythonDir() {
    return runtimeResourceDir('python', isPackaged());
}
function pythonEnvironmentDir() {
    return runtimePythonEnvironmentRoot(pythonDir());
}
function runtimePythonEnvironmentRoot(sourceRoot) {
    const venvRoot = (0, node_path_1.join)(sourceRoot, 'venv');
    const venvPythons = isWin
        ? [(0, node_path_1.join)(venvRoot, 'Scripts', 'python.exe'), (0, node_path_1.join)(venvRoot, 'python.exe')]
        : [(0, node_path_1.join)(venvRoot, 'bin', 'python3')];
    return venvPythons.some(node_fs_1.existsSync) ? venvRoot : sourceRoot;
}
function runtimePythonExecutable(environmentRoot) {
    if (!isWin)
        return (0, node_path_1.join)(environmentRoot, 'bin', 'python3');
    const standardVenvPython = (0, node_path_1.join)(environmentRoot, 'Scripts', 'python.exe');
    return (0, node_fs_1.existsSync)(standardVenvPython)
        ? standardVenvPython
        : (0, node_path_1.join)(environmentRoot, 'python.exe');
}
function windowsHermesLauncher(environmentRoot) {
    const scriptsRoot = (0, node_path_1.join)(environmentRoot, 'Scripts');
    const commandWrapper = (0, node_path_1.join)(scriptsRoot, 'hermes.cmd');
    const executable = (0, node_path_1.join)(scriptsRoot, 'hermes.exe');
    return (0, node_fs_1.existsSync)(commandWrapper) || !(0, node_fs_1.existsSync)(executable)
        ? commandWrapper
        : executable;
}
function nodeDir() {
    return runtimeResourceDir('node', isPackaged());
}
function nodeBinDir() {
    const dir = nodeDir();
    return isWin ? dir : (0, node_path_1.join)(dir, 'bin');
}
function bundledNode() {
    return isWin ? (0, node_path_1.join)(nodeDir(), 'node.exe') : (0, node_path_1.join)(nodeBinDir(), 'node');
}
function gitDir() {
    return runtimeResourceDir('git', isPackaged());
}
function gitPathDirs() {
    if (!isWin)
        return [];
    const dir = gitDir();
    return [
        (0, node_path_1.join)(dir, 'cmd'),
        (0, node_path_1.join)(dir, 'mingw64', 'bin'),
        (0, node_path_1.join)(dir, 'clangarm64', 'bin'),
        // Do not expose Git for Windows' Unix toolchain on PATH. Its usr/bin
        // includes GNU tools like du.exe/find.exe, which can be picked up by
        // Hermes or subprocesses and recursively scan Windows profile/AppData
        // trees. We pass git.exe explicitly via HERMES_AGENT_GIT instead.
    ].filter(node_fs_1.existsSync);
}
function bundledGit() {
    if (!isWin)
        return undefined;
    const git = (0, node_path_1.join)(gitDir(), 'cmd', 'git.exe');
    return (0, node_fs_1.existsSync)(git) ? git : undefined;
}
function bundledAgentBrowserHome() {
    return (0, node_path_1.join)(pythonDir(), 'agent-browser');
}
function browserExecutableNames() {
    if (isWin)
        return new Set(['chrome.exe']);
    if ((0, node_os_1.platform)() === 'darwin')
        return new Set(['Google Chrome for Testing', 'Google Chrome', 'Chromium', 'chrome']);
    return new Set(['chrome', 'chromium', 'chromium-browser']);
}
function bundledBrowserExecutable() {
    const names = browserExecutableNames();
    const stack = [(0, node_path_1.join)(bundledAgentBrowserHome(), 'browsers'), bundledAgentBrowserHome()].filter(node_fs_1.existsSync);
    const visited = new Set();
    while (stack.length > 0) {
        const dir = stack.pop();
        if (!dir || visited.has(dir))
            continue;
        visited.add(dir);
        let entries;
        try {
            entries = (0, node_fs_1.readdirSync)(dir, { withFileTypes: true });
        }
        catch {
            continue;
        }
        for (const entry of entries) {
            const path = (0, node_path_1.join)(dir, entry.name);
            if (entry.isFile() && names.has(entry.name))
                return path;
            if (entry.isDirectory())
                stack.push(path);
        }
    }
    return undefined;
}
function pythonBinDir() {
    const dir = pythonEnvironmentDir();
    return isWin ? (0, node_path_1.join)(dir, 'Scripts') : (0, node_path_1.join)(dir, 'bin');
}
function bundledPython() {
    const dir = pythonEnvironmentDir();
    return runtimePythonExecutable(dir);
}
function hermesBin() {
    return isWin ? windowsHermesLauncher(pythonEnvironmentDir()) : (0, node_path_1.join)(pythonBinDir(), 'hermes');
}
function hermesBinExists() {
    return (0, node_fs_1.existsSync)(hermesBin());
}
function desktopIcon() {
    const filename = process.platform === 'linux' ? 'iconLinux.png' : 'icon.png';
    if (isPackaged())
        return (0, node_path_1.resolve)(process.resourcesPath, 'build', filename);
    return (0, node_path_1.resolve)(desktopAppPath(), 'build', filename);
}
function desktopWindowsTrayIcon() {
    if (isPackaged())
        return (0, node_path_1.resolve)(process.resourcesPath, 'build', 'trayWindows.png');
    return (0, node_path_1.resolve)(desktopAppPath(), 'build', 'trayWindows.png');
}
function desktopMacTrayIcon() {
    if (isPackaged())
        return (0, node_path_1.resolve)(process.resourcesPath, 'build', 'trayMac.png');
    return (0, node_path_1.resolve)(desktopAppPath(), 'build', 'trayMac.png');
}
function desktopLinuxTrayIcon() {
    if (isPackaged())
        return (0, node_path_1.resolve)(process.resourcesPath, 'build', 'trayLinux.png');
    return (0, node_path_1.resolve)(desktopAppPath(), 'build', 'trayLinux.png');
}
function webUiHome() {
    return process.env.HERMES_WEB_UI_HOME?.trim() || (0, node_path_1.resolve)((0, node_os_1.homedir)(), '.hermes-web-ui');
}
function hermesHome() {
    const override = process.env.HERMES_HOME?.trim();
    if (override)
        return (0, node_path_1.resolve)(override);
    const userHome = isWin ? process.env.USERPROFILE?.trim() || (0, node_os_1.homedir)() : (0, node_os_1.homedir)();
    return (0, node_path_1.resolve)(userHome, '.hermes');
}
function tokenFile() {
    return (0, node_path_1.join)(webUiHome(), '.token');
}
//# sourceMappingURL=paths.js.map