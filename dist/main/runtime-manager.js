"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isDesktopRuntimeReady = isDesktopRuntimeReady;
exports.repairUpdatedDesktopRuntimeLaunchers = repairUpdatedDesktopRuntimeLaunchers;
exports.cachedRuntimeNeedsPackagedReleaseUpdate = cachedRuntimeNeedsPackagedReleaseUpdate;
exports.migratePendingRuntimeRoot = migratePendingRuntimeRoot;
exports.writeActiveRuntimeVersion = writeActiveRuntimeVersion;
exports.ensureDesktopRuntime = ensureDesktopRuntime;
const node_crypto_1 = require("node:crypto");
const node_fs_1 = require("node:fs");
const promises_1 = require("node:fs/promises");
const node_http_1 = require("node:http");
const node_https_1 = require("node:https");
const node_os_1 = require("node:os");
const node_path_1 = require("node:path");
const electron_1 = require("electron");
const paths_1 = require("./paths");
const runtime_version_1 = require("./runtime-version");
const runtime_archive_1 = require("./runtime-archive");
const runtime_relocation_1 = require("./runtime-relocation");
const desktop_i18n_1 = require("./desktop-i18n");
const DEFAULT_RUNTIME_BASE_URL = 'https://download.ekkolearnai.com';
const DEFAULT_RUNTIME_GITHUB_REPO = 'EKKOLearnAI/ekko-studio';
const RUNTIME_MANIFEST_NAME = 'runtime-manifest.json';
const PACKAGED_RUNTIME_RELEASE_NAME = 'runtime-release.json';
const ACTIVE_RUNTIME_VERSION_NAME = 'active-version.json';
function runtimeDownloadSource(source) {
    if (source)
        return source;
    const value = process.env.HERMES_DESKTOP_RUNTIME_SOURCE?.trim().toLowerCase();
    if (value === 'github' || value === 'cf')
        return value;
    return null;
}
function requiredRuntimeFiles(root) {
    const pythonRoot = runtimePythonEnvironmentRoot(root);
    const pythonBin = runtimePythonExecutable(pythonRoot);
    const hermesBin = process.platform === 'win32'
        ? (0, node_path_1.join)(pythonRoot, 'Scripts', 'hermes.cmd')
        : (0, node_path_1.join)(pythonRoot, 'bin', 'hermes');
    const nodeBin = process.platform === 'win32'
        ? (0, node_path_1.join)(root, 'node', 'node.exe')
        : (0, node_path_1.join)(root, 'node', 'bin', 'node');
    const files = [
        pythonBin,
        hermesBin,
        (0, node_path_1.join)(root, 'python', 'run_agent.py'),
        (0, node_path_1.join)(root, 'python', 'cli.py'),
        nodeBin,
        (0, node_path_1.join)(root, RUNTIME_MANIFEST_NAME),
    ];
    if (process.platform === 'win32')
        files.push((0, node_path_1.join)(root, 'git', 'cmd', 'git.exe'));
    return files;
}
function runtimePythonEnvironmentRoot(runtimeRoot) {
    const sourceRoot = (0, node_path_1.join)(runtimeRoot, 'python');
    const venvRoot = (0, node_path_1.join)(sourceRoot, 'venv');
    const venvPythons = process.platform === 'win32'
        ? [(0, node_path_1.join)(venvRoot, 'Scripts', 'python.exe'), (0, node_path_1.join)(venvRoot, 'python.exe')]
        : [(0, node_path_1.join)(venvRoot, 'bin', 'python3')];
    return venvPythons.some(node_fs_1.existsSync) ? venvRoot : sourceRoot;
}
function runtimePythonExecutable(environmentRoot) {
    if (process.platform !== 'win32')
        return (0, node_path_1.join)(environmentRoot, 'bin', 'python3');
    const standardVenvPython = (0, node_path_1.join)(environmentRoot, 'Scripts', 'python.exe');
    return (0, node_fs_1.existsSync)(standardVenvPython)
        ? standardVenvPython
        : (0, node_path_1.join)(environmentRoot, 'python.exe');
}
function missingRuntimeFiles(root) {
    return requiredRuntimeFiles(root).filter(file => !(0, node_fs_1.existsSync)(file));
}
function requiredWebUiFiles(root) {
    return [
        (0, node_path_1.join)(root, 'package.json'),
        (0, node_path_1.join)(root, 'bin', 'hermes-web-ui.mjs'),
        (0, node_path_1.join)(root, 'dist', 'server', 'index.js'),
    ];
}
function validateWebUiVersion(root, version) {
    const missing = requiredWebUiFiles(root).filter(file => !(0, node_fs_1.existsSync)(file));
    if (missing.length > 0) {
        throw new Error(`Web UI ${version} is missing required files: ${missing.map(file => (0, node_path_1.relative)(root, file)).join(', ')}`);
    }
}
function webUiVersionReady(root) {
    return requiredWebUiFiles(root).every(file => (0, node_fs_1.existsSync)(file));
}
function validateWebUiVersions(root) {
    if (!(0, node_fs_1.existsSync)(root))
        return;
    for (const entry of (0, node_fs_1.readdirSync)(root, { withFileTypes: true })) {
        if (!entry.isDirectory())
            continue;
        const versionRoot = (0, node_path_1.join)(root, entry.name);
        validateWebUiVersion(versionRoot, entry.name);
    }
}
function validateRuntimeDirectory(root, label) {
    const missing = missingRuntimeFiles(root);
    if (missing.length > 0) {
        throw new Error(`${label} is missing required files: ${missing.map(file => (0, node_path_1.relative)(root, file)).join(', ')}`);
    }
    const manifest = readCachedRuntimeManifest(root);
    if (!manifest) {
        throw new Error(`${label} has an invalid ${RUNTIME_MANIFEST_NAME}`);
    }
    if (manifest.platform && manifest.platform !== (0, paths_1.runtimePlatformKey)()) {
        throw new Error(`Runtime platform mismatch: expected ${(0, paths_1.runtimePlatformKey)()}, received ${manifest.platform}`);
    }
    if (manifest.schema >= 2) {
        const sourceFiles = [
            (0, node_path_1.join)(root, 'python', '.git', 'HEAD'),
            (0, node_path_1.join)(root, 'python', 'pyproject.toml'),
        ];
        const missingSourceFiles = sourceFiles.filter(file => !(0, node_fs_1.existsSync)(file));
        if (missingSourceFiles.length > 0) {
            throw new Error(`${label} is missing updateable Hermes source files: `
                + missingSourceFiles.map(file => (0, node_path_1.relative)(root, file)).join(', '));
        }
        if (manifest.hermesSource?.installMethod !== 'git'
            || !manifest.hermesSource.repository
            || !manifest.hermesSource.ref
            || !/^[0-9a-f]{40}$/i.test(manifest.hermesSource.commit || '')) {
            throw new Error(`${label} has invalid Hermes Git source metadata`);
        }
    }
}
function runtimeDirectoryReadyForMigration(root) {
    try {
        validateRuntimeDirectory(root, 'Runtime');
        return true;
    }
    catch {
        return false;
    }
}
function runtimeReady() {
    return rootRuntimeReady((0, paths_1.desktopRuntimeDir)());
}
function rootRuntimeReady(root) {
    const pythonRoot = runtimePythonEnvironmentRoot(root);
    const gitPath = process.platform === 'win32' ? (0, node_path_1.join)(root, 'git', 'cmd', 'git.exe') : null;
    const hermesPath = process.platform === 'win32'
        ? [
            (0, node_path_1.join)(pythonRoot, 'Scripts', 'hermes.cmd'),
            (0, node_path_1.join)(pythonRoot, 'Scripts', 'hermes.exe'),
        ].find(node_fs_1.existsSync)
        : (0, node_path_1.join)(pythonRoot, 'bin', 'hermes');
    return (0, node_fs_1.existsSync)(runtimePythonExecutable(pythonRoot))
        && Boolean(hermesPath)
        && (0, node_fs_1.existsSync)(process.platform === 'win32' ? (0, node_path_1.join)(root, 'node', 'node.exe') : (0, node_path_1.join)(root, 'node', 'bin', 'node'))
        && (!gitPath || (0, node_fs_1.existsSync)(gitPath));
}
function isDesktopRuntimeReady() {
    return runtimeReady();
}
function repairUpdatedDesktopRuntimeLaunchers() {
    if (process.platform !== 'win32')
        return false;
    const runtimeRoot = (0, paths_1.desktopRuntimeDir)();
    if (!(0, runtime_relocation_1.windowsRuntimeNeedsRelocationRepair)(runtimeRoot))
        return false;
    try {
        const repair = (0, runtime_relocation_1.repairMovedHermesRuntime)(runtimeRoot, runtimeRoot, runtimeRoot);
        const repaired = !(0, runtime_relocation_1.windowsRuntimeNeedsRelocationRepair)(runtimeRoot)
            && (repair.editableFilesRewritten > 0 || repair.launchersRewritten > 0);
        if (repaired) {
            console.log(`[runtime] repaired cached Windows Runtime: `
                + `${repair.editableFilesRewritten} path reference(s), `
                + `${repair.launchersRewritten} launcher(s)`);
        }
        return repaired;
    }
    catch (err) {
        console.warn(`[runtime] failed to repair cached Windows Runtime: `
            + `${err instanceof Error ? err.message : String(err)}`);
        return false;
    }
}
function releaseTagCandidates() {
    const override = process.env.HERMES_DESKTOP_RUNTIME_RELEASE_TAG?.trim();
    if (override)
        return [override];
    const version = electron_1.app.getVersion();
    const candidates = [packagedRuntimeReleaseTag(), version, `v${version}`, 'latest'];
    return Array.from(new Set(candidates.filter((tag) => typeof tag === 'string' && tag.length > 0)));
}
function packagedRuntimeReleaseMetadata() {
    const candidates = electron_1.app.isPackaged
        ? [(0, node_path_1.join)(process.resourcesPath, 'build', PACKAGED_RUNTIME_RELEASE_NAME)]
        : [(0, node_path_1.join)(electron_1.app.getAppPath(), 'build', PACKAGED_RUNTIME_RELEASE_NAME)];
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
function packagedRuntimeReleaseTag() {
    const metadata = packagedRuntimeReleaseMetadata();
    if (metadata?.tag)
        return metadata.tag;
    return null;
}
function cachedRuntimeNeedsPackagedReleaseUpdate() {
    const metadata = packagedRuntimeReleaseMetadata();
    const expectedVersion = process.env.HERMES_DESKTOP_RUNTIME_RELEASE_TAG
        ? (0, runtime_version_1.hermesAgentVersionFromRuntimeTag)(process.env.HERMES_DESKTOP_RUNTIME_RELEASE_TAG)
        : metadata?.hermesAgentVersion || (0, runtime_version_1.hermesAgentVersionFromRuntimeTag)(metadata?.tag);
    if (!expectedVersion)
        return false;
    const manifest = readCachedRuntimeManifest((0, paths_1.desktopRuntimeDir)());
    const assetVersion = typeof manifest?.asset?.name === 'string'
        ? manifest.asset.name.match(/hermes-agent-([^-]+)-/)?.[1]
        : undefined;
    const cachedVersion = manifest?.hermesAgentVersion || assetVersion;
    const comparison = (0, runtime_version_1.compareHermesAgentVersions)(cachedVersion, expectedVersion);
    if (comparison !== null)
        return comparison < 0;
    const match = (0, runtime_version_1.runtimeManifestMatchesHermesAgentVersion)(manifest, expectedVersion);
    return match === false;
}
function runtimeAssetUrl(assetName, tag, source) {
    if (source === 'github') {
        const repo = process.env.HERMES_DESKTOP_RUNTIME_REPO?.trim() || DEFAULT_RUNTIME_GITHUB_REPO;
        if (tag === 'latest') {
            return `https://github.com/${repo}/releases/latest/download/${encodeURIComponent(assetName)}`;
        }
        return `https://github.com/${repo}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(assetName)}`;
    }
    const template = process.env.HERMES_DESKTOP_RUNTIME_BASE_URL?.trim() || DEFAULT_RUNTIME_BASE_URL;
    if (template.includes('{asset}') || template.includes('{tag}')) {
        return template
            .replace(/\{asset\}/g, encodeURIComponent(assetName))
            .replace(/\{tag\}/g, encodeURIComponent(tag));
    }
    return `${template.replace(/\/$/, '')}/${encodeURIComponent(tag)}/${encodeURIComponent(assetName)}`;
}
async function fetchJson(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`GET ${url} returned ${response.status}`);
        }
        return await response.json();
    }
    catch (err) {
        if (err instanceof Error && err.message.startsWith(`GET ${url}`))
            throw err;
        throw new Error(`GET ${url} failed: ${err instanceof Error ? err.message : String(err)}`);
    }
}
async function resolveRuntimeDescriptor(source) {
    const directUrl = process.env.HERMES_DESKTOP_RUNTIME_URL?.trim();
    if (directUrl) {
        return { name: (0, node_path_1.basename)(new URL(directUrl).pathname) || 'hermes-runtime.tar.gz', url: directUrl };
    }
    const downloadSource = runtimeDownloadSource(source);
    const platformManifestName = `hermes-runtime-${(0, paths_1.runtimePlatformKey)()}.json`;
    const manifestOverride = process.env.HERMES_DESKTOP_RUNTIME_MANIFEST_URL?.trim();
    if (!downloadSource && !manifestOverride) {
        throw new Error('Hermes runtime download source is not selected');
    }
    const candidates = manifestOverride
        ? [{ tag: '', url: manifestOverride }]
        : releaseTagCandidates().map(tag => ({ tag, url: runtimeAssetUrl(platformManifestName, tag, downloadSource) }));
    let lastError = null;
    for (const candidate of candidates) {
        try {
            console.log(`[runtime] resolving Hermes runtime from ${downloadSource || 'custom'}: ${candidate.url}`);
            const manifest = await fetchJson(candidate.url);
            if (!manifest.asset?.name) {
                throw new Error(`runtime manifest is missing asset.name: ${candidate.url}`);
            }
            if (!manifest.asset.url && !downloadSource) {
                throw new Error(`runtime manifest is missing asset.url and no download source was selected: ${candidate.url}`);
            }
            return {
                name: manifest.asset.name,
                url: manifest.asset.url || runtimeAssetUrl(manifest.asset.name, candidate.tag, downloadSource),
                sha256: manifest.asset.sha256,
                hermesAgentVersion: manifest.hermesAgentVersion,
            };
        }
        catch (err) {
            lastError = err instanceof Error ? err : new Error(String(err));
        }
    }
    throw lastError || new Error('Unable to resolve Hermes desktop runtime package');
}
function readCachedRuntimeManifest(root) {
    const file = (0, node_path_1.join)(root, RUNTIME_MANIFEST_NAME);
    if (!(0, node_fs_1.existsSync)(file))
        return null;
    try {
        return JSON.parse((0, node_fs_1.readFileSync)(file, 'utf-8'));
    }
    catch {
        return null;
    }
}
function webUiVersion() {
    const packageJson = (0, node_path_1.join)((0, paths_1.webuiDir)(), 'package.json');
    try {
        const metadata = JSON.parse((0, node_fs_1.readFileSync)(packageJson, 'utf-8'));
        if (typeof metadata.version === 'string' && metadata.version.trim())
            return metadata.version.trim();
    }
    catch { }
    return electron_1.app.getVersion();
}
function activeVersionPath() {
    return (0, node_path_1.join)((0, paths_1.webUiHome)(), 'desktop-runtime', ACTIVE_RUNTIME_VERSION_NAME);
}
function readActiveRuntimeVersion() {
    const file = activeVersionPath();
    if (!(0, node_fs_1.existsSync)(file))
        return null;
    try {
        return JSON.parse((0, node_fs_1.readFileSync)(file, 'utf-8'));
    }
    catch {
        return null;
    }
}
function writeActiveRuntimeManifest(active) {
    const file = activeVersionPath();
    (0, node_fs_1.mkdirSync)((0, node_path_1.dirname)(file), { recursive: true });
    (0, node_fs_1.writeFileSync)(file, JSON.stringify(active, null, 2) + '\n');
}
async function copyTreeForMigration(source, destination) {
    // Hermes/uv can add directory symlinks after an update. Recreating them
    // requires elevated Windows privileges, so make the migrated copy self-contained.
    const materializeLinks = process.platform === 'win32';
    await (0, promises_1.cp)(source, destination, {
        recursive: true,
        force: true,
        dereference: materializeLinks,
        verbatimSymlinks: !materializeLinks,
    });
}
async function migratePendingRuntimeRoot(onProgress) {
    const active = readActiveRuntimeVersion();
    const pendingRoot = active?.pendingRuntimeRootDirectory?.trim();
    if (!active || !pendingRoot)
        return { migrated: false, error: '' };
    const sourceRuntime = (0, paths_1.desktopRuntimeDir)();
    const sourceRoot = (0, paths_1.runtimeStorageRoot)();
    const sourceWebUiRoot = (0, node_path_1.join)(sourceRoot, 'webui');
    const targetRoot = (0, node_path_1.resolve)(pendingRoot);
    const manifest = readCachedRuntimeManifest(sourceRuntime);
    const version = manifest?.hermesAgentVersion || active.hermesRuntimeVersion || (0, paths_1.desktopRuntimeVersion)();
    const targetRuntime = (0, node_path_1.join)(targetRoot, 'hermes', version, (0, paths_1.runtimePlatformKey)());
    const targetWebUiRoot = (0, node_path_1.join)(targetRoot, 'webui');
    const tempRuntime = (0, node_path_1.join)((0, node_path_1.dirname)(targetRuntime), `.runtime-migration-${process.pid}-${Date.now()}`);
    const tempWebUiRoot = (0, node_path_1.join)(targetRoot, `.webui-migration-${process.pid}-${Date.now()}`);
    try {
        const relativeTarget = (0, node_path_1.relative)((0, node_path_1.resolve)(sourceRuntime), targetRoot);
        if (relativeTarget === ''
            || (relativeTarget !== '..' && !relativeTarget.startsWith(`..${node_path_1.sep}`) && !(0, node_path_1.isAbsolute)(relativeTarget))) {
            throw new Error('Runtime migration destination cannot be inside the current Runtime directory');
        }
        if ((0, node_path_1.resolve)(sourceRuntime) === (0, node_path_1.resolve)(targetRuntime)) {
            const next = {
                ...active,
                runtimeRootDirectory: targetRoot,
                runtimeMigrationError: '',
                updatedAt: new Date().toISOString(),
            };
            delete next.pendingRuntimeRootDirectory;
            delete next.webUiDirectory;
            writeActiveRuntimeManifest(next);
            return { migrated: true, error: '' };
        }
        const shouldCopyRuntime = !runtimeDirectoryReadyForMigration(targetRuntime);
        if (shouldCopyRuntime && !rootRuntimeReady(sourceRuntime)) {
            throw new Error(`Current Runtime is incomplete: ${sourceRuntime}`);
        }
        const shouldMergeWebUi = (0, node_fs_1.existsSync)(sourceWebUiRoot)
            && (0, node_path_1.resolve)(sourceWebUiRoot) !== (0, node_path_1.resolve)(targetWebUiRoot);
        const webUiVersionsToCopy = [];
        if (shouldMergeWebUi) {
            const sourceVersions = (0, node_fs_1.readdirSync)(sourceWebUiRoot, { withFileTypes: true })
                .filter(entry => entry.isDirectory())
                .map(entry => entry.name);
            const sourceVersionSet = new Set(sourceVersions);
            if ((0, node_fs_1.existsSync)(targetWebUiRoot)) {
                for (const entry of (0, node_fs_1.readdirSync)(targetWebUiRoot, { withFileTypes: true })) {
                    if (entry.isDirectory() && !sourceVersionSet.has(entry.name)) {
                        validateWebUiVersion((0, node_path_1.join)(targetWebUiRoot, entry.name), entry.name);
                    }
                }
            }
            for (const webUiVersion of sourceVersions) {
                const targetVersion = (0, node_path_1.join)(targetWebUiRoot, webUiVersion);
                if (webUiVersionReady(targetVersion))
                    continue;
                validateWebUiVersion((0, node_path_1.join)(sourceWebUiRoot, webUiVersion), webUiVersion);
                webUiVersionsToCopy.push(webUiVersion);
            }
        }
        if (shouldCopyRuntime || webUiVersionsToCopy.length > 0) {
            onProgress?.({
                stage: 'extract',
                message: (0, desktop_i18n_1.t)('runtime.migrating'),
                detail: targetRoot,
            });
        }
        if (shouldCopyRuntime) {
            await (0, promises_1.mkdir)((0, node_path_1.dirname)(targetRuntime), { recursive: true });
            await (0, promises_1.rm)(tempRuntime, { recursive: true, force: true });
            await copyTreeForMigration(sourceRuntime, tempRuntime);
            const relocation = (0, runtime_relocation_1.repairMovedHermesRuntime)(tempRuntime, sourceRuntime, targetRuntime);
            if (relocation.editableFilesRewritten || relocation.launchersRewritten) {
                console.log(`[runtime] repaired migrated Hermes runtime: `
                    + `${relocation.editableFilesRewritten} editable reference(s), `
                    + `${relocation.launchersRewritten} launcher(s)`);
            }
            validateRuntimeDirectory(tempRuntime, 'Migrated Runtime');
        }
        if (webUiVersionsToCopy.length > 0) {
            await (0, promises_1.rm)(tempWebUiRoot, { recursive: true, force: true });
            await (0, promises_1.mkdir)(tempWebUiRoot, { recursive: true });
            for (const webUiVersion of webUiVersionsToCopy) {
                const stagedVersion = (0, node_path_1.join)(tempWebUiRoot, webUiVersion);
                await copyTreeForMigration((0, node_path_1.join)(sourceWebUiRoot, webUiVersion), stagedVersion);
                validateWebUiVersion(stagedVersion, webUiVersion);
            }
            validateWebUiVersions(tempWebUiRoot);
        }
        if (shouldCopyRuntime) {
            await (0, promises_1.rm)(targetRuntime, { recursive: true, force: true });
            await (0, promises_1.rename)(tempRuntime, targetRuntime);
        }
        if (webUiVersionsToCopy.length > 0) {
            await (0, promises_1.mkdir)(targetWebUiRoot, { recursive: true });
            for (const webUiVersion of webUiVersionsToCopy) {
                const targetVersion = (0, node_path_1.join)(targetWebUiRoot, webUiVersion);
                await (0, promises_1.rm)(targetVersion, { recursive: true, force: true });
                await (0, promises_1.rename)((0, node_path_1.join)(tempWebUiRoot, webUiVersion), targetVersion);
            }
            await (0, promises_1.rm)(tempWebUiRoot, { recursive: true, force: true });
        }
        const next = {
            ...active,
            schema: 1,
            hermesRuntimeVersion: version,
            runtimeDirectory: targetRuntime,
            runtimeRootDirectory: targetRoot,
            runtimeMigrationError: '',
            platform: (0, paths_1.runtimePlatformKey)(),
            updatedAt: new Date().toISOString(),
        };
        delete next.pendingRuntimeRootDirectory;
        delete next.webUiDirectory;
        writeActiveRuntimeManifest(next);
        console.log(`[runtime] switched desktop runtime storage to ${targetRoot}; `
            + `${shouldCopyRuntime ? 'copied' : 'reused'} Runtime, copied ${webUiVersionsToCopy.length} Web UI version(s); `
            + `previous storage retained at ${sourceRoot}`);
        return { migrated: true, error: '' };
    }
    catch (err) {
        await Promise.allSettled([
            (0, promises_1.rm)(tempRuntime, { recursive: true, force: true }),
            (0, promises_1.rm)(tempWebUiRoot, { recursive: true, force: true }),
        ]);
        const error = err instanceof Error ? err.message : String(err);
        const next = {
            ...active,
            runtimeMigrationError: error,
            updatedAt: new Date().toISOString(),
        };
        delete next.pendingRuntimeRootDirectory;
        delete next.webUiDirectory;
        try {
            writeActiveRuntimeManifest(next);
        }
        catch (writeErr) {
            console.warn(`[runtime] failed to persist desktop runtime storage migration error: ${writeErr instanceof Error ? writeErr.message : String(writeErr)}`);
        }
        console.warn(`[runtime] failed to migrate desktop runtime storage: ${error}`);
        return { migrated: false, error };
    }
}
function writeActiveRuntimeVersion(runtimeRoot = (0, paths_1.desktopRuntimeDir)(), options = {}) {
    const manifest = readCachedRuntimeManifest(runtimeRoot);
    const hermesRuntimeVersion = manifest?.hermesAgentVersion || (0, paths_1.desktopRuntimeVersion)();
    const selectedWebUiDirectory = (0, paths_1.webuiDir)();
    const active = readActiveRuntimeVersion();
    const desktopAppVersion = electron_1.app.getVersion().trim();
    const previousDesktopAppVersion = active?.desktopAppVersion?.trim() || '';
    const desktopAppVersionChanged = Boolean(active
        && desktopAppVersion
        && previousDesktopAppVersion !== desktopAppVersion);
    const activeWebUiVersion = active?.webUiVersion?.trim().replace(/^v/, '') || '';
    const expectedWebUiDirectory = activeWebUiVersion
        ? (0, node_path_1.join)((0, paths_1.runtimeStorageRoot)(), 'webui', activeWebUiVersion)
        : '';
    const hasWebUiOverride = !!process.env.HERMES_WEB_UI_DIR?.trim();
    const usingDownloadedWebUi = !!expectedWebUiDirectory
        && (0, node_path_1.resolve)(selectedWebUiDirectory) === (0, node_path_1.resolve)(expectedWebUiDirectory);
    const next = {
        ...(active || {}),
        schema: 1,
        desktopAppVersion,
        hermesRuntimeVersion,
        runtimeDirectory: runtimeRoot,
        platform: (0, paths_1.runtimePlatformKey)(),
        updatedAt: new Date().toISOString(),
    };
    next.runtimeValidationFailures = (active?.runtimeValidationFailures || [])
        .filter(failure => (0, node_path_1.resolve)(failure.directory) !== (0, node_path_1.resolve)(runtimeRoot));
    if (desktopAppVersionChanged) {
        delete next.webUiVersion;
        if (activeWebUiVersion) {
            console.log(`[runtime] desktop updated from ${previousDesktopAppVersion || 'a legacy version'} `
                + `to ${desktopAppVersion}; using bundled Web UI`);
        }
    }
    else if (hasWebUiOverride) {
        // Development overrides are temporary and must not replace the persisted downloaded version.
    }
    else if (usingDownloadedWebUi) {
        next.webUiVersion = webUiVersion();
    }
    else {
        delete next.webUiVersion;
    }
    delete next.webUiDirectory;
    if (options.clearRuntimeActivationError)
        delete next.runtimeActivationError;
    writeActiveRuntimeManifest(next);
}
function cachedRuntimeMatches(root, descriptor) {
    if (!rootRuntimeReady(root))
        return false;
    const manifest = readCachedRuntimeManifest(root);
    if (!manifest?.asset?.name)
        return true;
    return manifest.asset.name === descriptor.name;
}
function downloadFile(url, target, onProgress, redirects = 5) {
    return new Promise((resolve, reject) => {
        const parsed = new URL(url);
        const getter = parsed.protocol === 'http:' ? node_http_1.get : node_https_1.get;
        const req = getter(parsed, response => {
            const status = response.statusCode || 0;
            const location = response.headers.location;
            if (status >= 300 && status < 400 && location && redirects > 0) {
                response.resume();
                downloadFile(new URL(location, url).toString(), target, onProgress, redirects - 1).then(resolve, reject);
                return;
            }
            if (status < 200 || status >= 300) {
                response.resume();
                reject(new Error(`GET ${url} returned ${status}`));
                return;
            }
            const totalBytes = Number(response.headers['content-length']) || undefined;
            let receivedBytes = 0;
            response.on('data', chunk => {
                receivedBytes += Buffer.isBuffer(chunk) ? chunk.length : Buffer.byteLength(chunk);
                onProgress?.({
                    stage: 'download',
                    message: (0, desktop_i18n_1.t)('runtime.downloading'),
                    percent: totalBytes ? Math.min(100, (receivedBytes / totalBytes) * 100) : undefined,
                    receivedBytes,
                    totalBytes,
                });
            });
            const file = (0, node_fs_1.createWriteStream)(target);
            response.pipe(file);
            file.on('finish', () => file.close(() => resolve()));
            file.on('error', reject);
        });
        req.on('error', err => {
            reject(new Error(`GET ${url} failed: ${err instanceof Error ? err.message : String(err)}`));
        });
    });
}
async function sha256File(file) {
    const hash = (0, node_crypto_1.createHash)('sha256');
    await new Promise((resolve, reject) => {
        const stream = (0, node_fs_1.createReadStream)(file);
        stream.on('data', chunk => hash.update(chunk));
        stream.on('end', resolve);
        stream.on('error', reject);
    });
    return hash.digest('hex');
}
async function extractRuntimeArchive(archive, targetRoot) {
    const parent = (0, node_path_1.dirname)(targetRoot);
    const tempRoot = (0, node_path_1.join)(parent, `.runtime-${process.pid}-${Date.now()}`);
    (0, node_fs_1.rmSync)(tempRoot, { recursive: true, force: true });
    (0, node_fs_1.mkdirSync)(tempRoot, { recursive: true });
    try {
        await (0, runtime_archive_1.extractTarGzipArchive)(archive, tempRoot);
        (0, runtime_relocation_1.repairMovedHermesRuntime)(tempRoot, tempRoot, targetRoot);
        validateRuntimeDirectory(tempRoot, 'Runtime archive');
        (0, node_fs_1.rmSync)(targetRoot, { recursive: true, force: true });
        (0, node_fs_1.mkdirSync)(parent, { recursive: true });
        (0, node_fs_1.renameSync)(tempRoot, targetRoot);
    }
    catch (err) {
        (0, node_fs_1.rmSync)(tempRoot, { recursive: true, force: true });
        throw err;
    }
}
async function ensureDesktopRuntime(onProgress, source) {
    const runtimeRoot = (0, paths_1.targetDesktopRuntimeDir)();
    (0, node_fs_1.mkdirSync)(runtimeRoot, { recursive: true });
    let descriptor;
    try {
        onProgress?.({ stage: 'resolve', message: (0, desktop_i18n_1.t)('runtime.checking') });
        descriptor = await resolveRuntimeDescriptor(source);
    }
    catch (err) {
        if (runtimeReady() && !process.env.HERMES_DESKTOP_RUNTIME_FORCE_UPDATE) {
            console.warn(`[runtime] using cached Hermes runtime because update check failed: ${err instanceof Error ? err.message : String(err)}`);
            return;
        }
        throw err;
    }
    if (cachedRuntimeMatches(runtimeRoot, descriptor) && !process.env.HERMES_DESKTOP_RUNTIME_FORCE_UPDATE)
        return;
    const downloadTempDir = (0, node_fs_1.mkdtempSync)((0, node_path_1.join)((0, node_os_1.tmpdir)(), 'hermes-runtime-download-'));
    const archive = (0, node_path_1.join)(downloadTempDir, `${descriptor.name}.download`);
    console.log(`[runtime] downloading Hermes runtime ${descriptor.name}`);
    onProgress?.({ stage: 'download', message: (0, desktop_i18n_1.t)('runtime.downloadingPackage', { name: descriptor.name }) });
    let archiveSize = 0;
    try {
        await downloadFile(descriptor.url, archive, onProgress);
        archiveSize = (0, node_fs_1.statSync)(archive).size;
        if (descriptor.sha256) {
            onProgress?.({ stage: 'verify', message: (0, desktop_i18n_1.t)('runtime.verifying') });
            const actual = await sha256File(archive);
            if (actual !== descriptor.sha256) {
                throw new Error(`Runtime checksum mismatch for ${descriptor.name}`);
            }
        }
        onProgress?.({ stage: 'extract', message: (0, desktop_i18n_1.t)('runtime.extracting') });
        await extractRuntimeArchive(archive, runtimeRoot);
    }
    finally {
        (0, node_fs_1.rmSync)(archive, { force: true });
        (0, node_fs_1.rmSync)(downloadTempDir, { recursive: true, force: true });
    }
    const manifestPath = (0, node_path_1.join)(runtimeRoot, RUNTIME_MANIFEST_NAME);
    if (!(0, node_fs_1.existsSync)(manifestPath)) {
        (0, node_fs_1.writeFileSync)(manifestPath, JSON.stringify({
            schema: 1,
            platform: (0, paths_1.runtimePlatformKey)(),
            hermesAgentVersion: descriptor.hermesAgentVersion,
            asset: {
                name: descriptor.name,
                sha256: descriptor.sha256,
                size: archiveSize,
            },
        }, null, 2));
    }
    onProgress?.({ stage: 'ready', message: (0, desktop_i18n_1.t)('runtime.ready') });
    writeActiveRuntimeVersion(runtimeRoot, { clearRuntimeActivationError: true });
    console.log(`[runtime] Hermes runtime ready at ${runtimeRoot}`);
}
//# sourceMappingURL=runtime-manager.js.map