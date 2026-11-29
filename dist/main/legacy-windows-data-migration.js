"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LEGACY_WINDOWS_DATA_MIGRATION_BACKUP = exports.LEGACY_WINDOWS_DATA_MIGRATION_STAGING = exports.LEGACY_WINDOWS_DATA_MIGRATION_MARKER = void 0;
exports.migratePendingLegacyWindowsData = migratePendingLegacyWindowsData;
const promises_1 = require("node:fs/promises");
const node_os_1 = require("node:os");
const node_path_1 = require("node:path");
const paths_1 = require("./paths");
exports.LEGACY_WINDOWS_DATA_MIGRATION_MARKER = '.studio-windows-appdata-migration.json';
exports.LEGACY_WINDOWS_DATA_MIGRATION_STAGING = '.hermes.studio-windows-appdata-migration-staging';
exports.LEGACY_WINDOWS_DATA_MIGRATION_BACKUP = '.hermes.studio-windows-appdata-migration-backup';
const GATEWAY_RUNTIME_FILES = new Set(['gateway.pid', 'gateway.lock', 'gateway_state.json']);
const LEGACY_PROFILE_FILES = new Set([
    '.cursorrules',
    '.env',
    'AGENTS.md',
    'CLAUDE.md',
    'MEMORY.md',
    'SOUL.md',
    'USER.md',
    '.anthropic_oauth.json',
    'auth.json',
    'channel_directory.json',
    'config.yaml',
    'system_prompt.md',
    'todo.json',
]);
const LEGACY_PROFILE_DIRECTORIES = new Set(['knowledge', 'memories', 'preferences', 'skills']);
const LEGACY_ROOT_FILES = new Set([...LEGACY_PROFILE_FILES, 'active_profile']);
const LEGACY_SHARED_FILES = new Set(['nous_auth.json']);
const VERIFIED_CONFIGURATION_FILES = new Set([...LEGACY_ROOT_FILES, ...LEGACY_SHARED_FILES]);
const STATE_DATABASE_FILES = ['state.db', 'state.db-wal', 'state.db-shm', 'state.db-journal'];
const STATE_DATABASE_STAGING = '.studio-windows-appdata-state-db-staging';
const STATE_DATABASE_BACKUP = '.studio-windows-appdata-state-db-backup';
const STATE_DATABASE_TRANSACTION = 'transaction.json';
function environment(options) {
    const env = options.env || process.env;
    const platform = options.platform || process.platform;
    const userHome = (0, node_path_1.resolve)(options.userHome || (platform === 'win32' ? env.USERPROFILE?.trim() || (0, node_os_1.homedir)() : (0, node_os_1.homedir)()));
    return {
        platform,
        env,
        userHome,
        hermesHome: (0, node_path_1.resolve)(options.hermesHome || (0, paths_1.hermesHome)()),
        now: options.now || (() => new Date()),
        fs: {
            copyFilePath: options.copyFilePath || promises_1.copyFile,
            isProcessAlive: options.isProcessAlive || defaultIsProcessAlive,
            renamePath: options.renamePath || promises_1.rename,
        },
    };
}
function defaultIsProcessAlive(pid) {
    try {
        process.kill(pid, 0);
        return true;
    }
    catch {
        return false;
    }
}
function migrationPaths(userHome) {
    const target = (0, node_path_1.resolve)(userHome, '.hermes');
    return {
        target,
        marker: (0, node_path_1.join)(target, exports.LEGACY_WINDOWS_DATA_MIGRATION_MARKER),
        staging: (0, node_path_1.resolve)(userHome, exports.LEGACY_WINDOWS_DATA_MIGRATION_STAGING),
        backup: (0, node_path_1.resolve)(userHome, exports.LEGACY_WINDOWS_DATA_MIGRATION_BACKUP),
    };
}
function sameWindowsPath(left, right) {
    return (0, node_path_1.resolve)(left).toLocaleLowerCase('en-US') === (0, node_path_1.resolve)(right).toLocaleLowerCase('en-US');
}
async function isDirectory(path) {
    try {
        return (await (0, promises_1.lstat)(path)).isDirectory();
    }
    catch {
        return false;
    }
}
function isMigrationDecision(value) {
    if (!value || typeof value !== 'object')
        return false;
    const decision = value;
    return decision.schema === 1
        && (decision.action === 'migrate' || decision.action === 'decline')
        && (decision.state === 'completed' || decision.state === 'failed' || decision.state === 'pending')
        && typeof decision.sourceDirectory === 'string'
        && typeof decision.targetDirectory === 'string'
        && typeof decision.decidedAt === 'string';
}
async function readMarker(markerPath) {
    try {
        const value = JSON.parse(await (0, promises_1.readFile)(markerPath, 'utf8'));
        return isMigrationDecision(value) ? value : null;
    }
    catch {
        return null;
    }
}
async function writeMarker(markerPath, marker) {
    await (0, promises_1.mkdir)((0, node_path_1.dirname)(markerPath), { recursive: true });
    await (0, promises_1.writeFile)(markerPath, `${JSON.stringify(marker, null, 2)}\n`, 'utf8');
}
function allowedLegacySources(env) {
    return [env.LOCALAPPDATA, env.APPDATA]
        .map(value => value?.trim())
        .filter((value) => Boolean(value))
        .map(value => (0, node_path_1.resolve)(value, 'hermes'));
}
function validateAcceptedMarker(marker, env, paths) {
    if (marker.action !== 'migrate' || (marker.state !== 'pending' && marker.state !== 'failed')) {
        throw new Error('Legacy Windows data migration is not pending');
    }
    if (!sameWindowsPath(marker.targetDirectory, paths.target)) {
        throw new Error('Legacy Windows data migration target no longer matches the active Hermes directory');
    }
    if (!allowedLegacySources(env.env).some(candidate => sameWindowsPath(candidate, marker.sourceDirectory))) {
        throw new Error('Legacy Windows data migration source is not an AppData Hermes directory');
    }
}
function isStateDatabaseTransaction(value) {
    if (!value || typeof value !== 'object')
        return false;
    const transaction = value;
    return transaction.schema === 1
        && (transaction.phase === 'staged' || transaction.phase === 'activating')
        && typeof transaction.sourceDirectory === 'string'
        && typeof transaction.targetDirectory === 'string'
        && Array.isArray(transaction.sourceFiles)
        && transaction.sourceFiles.every(name => STATE_DATABASE_FILES.includes(name))
        && Array.isArray(transaction.originalFiles)
        && transaction.originalFiles.every(name => STATE_DATABASE_FILES.includes(name));
}
async function isFile(path) {
    try {
        return (await (0, promises_1.lstat)(path)).isFile();
    }
    catch {
        return false;
    }
}
async function readStateDatabaseTransaction(directory) {
    try {
        const value = JSON.parse(await (0, promises_1.readFile)((0, node_path_1.join)(directory, STATE_DATABASE_TRANSACTION), 'utf8'));
        return isStateDatabaseTransaction(value) ? value : null;
    }
    catch {
        return null;
    }
}
async function writeStateDatabaseTransaction(directory, transaction) {
    await (0, promises_1.mkdir)(directory, { recursive: true });
    await (0, promises_1.writeFile)((0, node_path_1.join)(directory, STATE_DATABASE_TRANSACTION), `${JSON.stringify(transaction, null, 2)}\n`, 'utf8');
}
async function recoverStateDatabaseTransaction(targetDirectory, fs) {
    const staging = (0, node_path_1.join)(targetDirectory, STATE_DATABASE_STAGING);
    const backup = (0, node_path_1.join)(targetDirectory, STATE_DATABASE_BACKUP);
    const stagingExists = await isDirectory(staging);
    const backupExists = await isDirectory(backup);
    if (!stagingExists && !backupExists)
        return;
    const transaction = await readStateDatabaseTransaction(backup)
        || await readStateDatabaseTransaction(staging);
    if (!transaction || !sameWindowsPath(transaction.targetDirectory, targetDirectory)) {
        throw new Error(`Refusing to recover unrecognized Hermes state database migration in: ${targetDirectory}`);
    }
    if (transaction.phase === 'activating') {
        for (const name of STATE_DATABASE_FILES) {
            await (0, promises_1.rm)((0, node_path_1.join)(targetDirectory, name), { force: true });
        }
        for (const name of transaction.originalFiles) {
            const backupFile = (0, node_path_1.join)(backup, name);
            if (await isFile(backupFile))
                await fs.copyFilePath(backupFile, (0, node_path_1.join)(targetDirectory, name));
        }
    }
    await (0, promises_1.rm)(staging, { recursive: true, force: true });
    await (0, promises_1.rm)(backup, { recursive: true, force: true });
}
async function copyStateDatabase(sourceDirectory, targetDirectory, fs, summary) {
    if (!(await isFile((0, node_path_1.join)(sourceDirectory, 'state.db'))))
        return;
    await (0, promises_1.mkdir)(targetDirectory, { recursive: true });
    await recoverStateDatabaseTransaction(targetDirectory, fs);
    const sourceFiles = [];
    const originalFiles = [];
    for (const name of STATE_DATABASE_FILES) {
        if (await isFile((0, node_path_1.join)(sourceDirectory, name)))
            sourceFiles.push(name);
        if (await isFile((0, node_path_1.join)(targetDirectory, name)))
            originalFiles.push(name);
    }
    const staging = (0, node_path_1.join)(targetDirectory, STATE_DATABASE_STAGING);
    const backup = (0, node_path_1.join)(targetDirectory, STATE_DATABASE_BACKUP);
    const staged = {
        schema: 1,
        phase: 'staged',
        sourceDirectory,
        targetDirectory,
        sourceFiles,
        originalFiles,
    };
    await writeStateDatabaseTransaction(staging, staged);
    await writeStateDatabaseTransaction(backup, staged);
    try {
        for (const name of sourceFiles) {
            await fs.copyFilePath((0, node_path_1.join)(sourceDirectory, name), (0, node_path_1.join)(staging, name));
        }
        for (const name of originalFiles) {
            await fs.copyFilePath((0, node_path_1.join)(targetDirectory, name), (0, node_path_1.join)(backup, name));
        }
        const activating = { ...staged, phase: 'activating' };
        await writeStateDatabaseTransaction(staging, activating);
        await writeStateDatabaseTransaction(backup, activating);
        for (const name of STATE_DATABASE_FILES) {
            if (!sourceFiles.includes(name))
                await (0, promises_1.rm)((0, node_path_1.join)(targetDirectory, name), { force: true });
        }
        for (const name of sourceFiles) {
            await fs.copyFilePath((0, node_path_1.join)(staging, name), (0, node_path_1.join)(targetDirectory, name));
            const [sourceStat, targetStat] = await Promise.all([
                (0, promises_1.stat)((0, node_path_1.join)(sourceDirectory, name)),
                (0, promises_1.stat)((0, node_path_1.join)(targetDirectory, name)),
            ]);
            if (sourceStat.size !== targetStat.size) {
                throw new Error(`Legacy Windows Hermes state database verification failed: ${(0, node_path_1.join)(targetDirectory, name)}`);
            }
            summary.copiedFiles.push({
                source: (0, node_path_1.join)(sourceDirectory, name),
                target: (0, node_path_1.join)(targetDirectory, name),
            });
        }
    }
    catch (error) {
        await recoverStateDatabaseTransaction(targetDirectory, fs).catch(() => undefined);
        throw error;
    }
    await (0, promises_1.rm)(staging, { recursive: true, force: true });
    await (0, promises_1.rm)(backup, { recursive: true, force: true });
}
async function copyEntry(source, target, sourceRoot, fs, summary) {
    const sourceStat = await (0, promises_1.lstat)(source);
    if (sourceStat.isSymbolicLink()) {
        // Directory links in old packaged runtimes require Windows Developer Mode
        // to recreate. Runtime directories are not selected for migration, and a
        // user-data directory link should not make config/auth migration fail.
        try {
            if ((await (0, promises_1.stat)(source)).isFile()) {
                await (0, promises_1.mkdir)((0, node_path_1.dirname)(target), { recursive: true });
                await fs.copyFilePath(source, target);
                summary.copiedFiles.push({ source, target });
                return;
            }
        }
        catch { }
        summary.skippedSymlinks.push((0, node_path_1.relative)(sourceRoot, source).replace(/\\/g, '/'));
        return;
    }
    if (sourceStat.isDirectory()) {
        try {
            const targetStat = await (0, promises_1.lstat)(target);
            if (!targetStat.isDirectory() || targetStat.isSymbolicLink()) {
                await (0, promises_1.rm)(target, { recursive: true, force: true });
            }
        }
        catch { }
        await (0, promises_1.mkdir)(target, { recursive: true });
        for (const entry of await (0, promises_1.readdir)(source)) {
            if (GATEWAY_RUNTIME_FILES.has(entry))
                continue;
            await copyEntry((0, node_path_1.join)(source, entry), (0, node_path_1.join)(target, entry), sourceRoot, fs, summary);
        }
        return;
    }
    await (0, promises_1.mkdir)((0, node_path_1.dirname)(target), { recursive: true });
    await fs.copyFilePath(source, target);
    summary.copiedFiles.push({ source, target });
}
async function copySelectedProfileData(source, target, sourceRoot, fs, summary) {
    if (!(await isDirectory(source)))
        return;
    for (const entry of await (0, promises_1.readdir)(source)) {
        if (!LEGACY_PROFILE_FILES.has(entry) && !LEGACY_PROFILE_DIRECTORIES.has(entry))
            continue;
        await copyEntry((0, node_path_1.join)(source, entry), (0, node_path_1.join)(target, entry), sourceRoot, fs, summary);
    }
    await copyStateDatabase(source, target, fs, summary);
}
async function copySelectedFiles(source, target, sourceRoot, names, fs, summary) {
    if (!(await isDirectory(source)))
        return;
    for (const entry of await (0, promises_1.readdir)(source)) {
        if (!names.has(entry))
            continue;
        await copyEntry((0, node_path_1.join)(source, entry), (0, node_path_1.join)(target, entry), sourceRoot, fs, summary);
    }
}
async function copyLegacyUserData(source, target, fs) {
    const summary = { copiedFiles: [], skippedSymlinks: [] };
    await (0, promises_1.mkdir)(target, { recursive: true });
    for (const entry of await (0, promises_1.readdir)(source)) {
        if (!LEGACY_ROOT_FILES.has(entry) && !LEGACY_PROFILE_DIRECTORIES.has(entry))
            continue;
        await copyEntry((0, node_path_1.join)(source, entry), (0, node_path_1.join)(target, entry), source, fs, summary);
    }
    await copyStateDatabase(source, target, fs, summary);
    const profilesSource = (0, node_path_1.join)(source, 'profiles');
    if (await isDirectory(profilesSource)) {
        for (const profile of await (0, promises_1.readdir)(profilesSource, { withFileTypes: true })) {
            if (!profile.isDirectory() || profile.isSymbolicLink())
                continue;
            await copySelectedProfileData((0, node_path_1.join)(profilesSource, profile.name), (0, node_path_1.join)(target, 'profiles', profile.name), source, fs, summary);
        }
    }
    await copySelectedFiles((0, node_path_1.join)(source, 'shared'), (0, node_path_1.join)(target, 'shared'), source, LEGACY_SHARED_FILES, fs, summary);
    return summary;
}
async function verifyCopiedConfiguration(summary) {
    for (const copied of summary.copiedFiles) {
        if (!VERIFIED_CONFIGURATION_FILES.has((0, node_path_1.basename)(copied.source)))
            continue;
        const [sourceValue, targetValue] = await Promise.all([
            (0, promises_1.readFile)(copied.source),
            (0, promises_1.readFile)(copied.target),
        ]);
        if (!sourceValue.equals(targetValue)) {
            throw new Error(`Legacy Windows Hermes configuration verification failed: ${copied.target}`);
        }
    }
}
async function gatewayRuntimeDirectories(root) {
    const directories = [root];
    try {
        for (const entry of await (0, promises_1.readdir)((0, node_path_1.join)(root, 'profiles'), { withFileTypes: true })) {
            if (entry.isDirectory())
                directories.push((0, node_path_1.join)(root, 'profiles', entry.name));
        }
    }
    catch { }
    return directories;
}
async function readRuntimePid(path, fileName) {
    try {
        const data = JSON.parse(await (0, promises_1.readFile)(path, 'utf8'));
        if (fileName === 'gateway_state.json') {
            const state = String(data.gateway_state || '').toLowerCase();
            if (state && state !== 'running' && state !== 'starting')
                return null;
        }
        const pid = typeof data.pid === 'number' ? data.pid : Number.parseInt(String(data.pid || ''), 10);
        return Number.isFinite(pid) && pid > 0 ? pid : null;
    }
    catch {
        return null;
    }
}
async function activeGatewayPids(root, isProcessAlive) {
    const pids = new Set();
    for (const directory of await gatewayRuntimeDirectories(root)) {
        for (const fileName of GATEWAY_RUNTIME_FILES) {
            const pid = await readRuntimePid((0, node_path_1.join)(directory, fileName), fileName);
            if (pid && isProcessAlive(pid))
                pids.add(pid);
        }
    }
    return [...pids];
}
async function removeOwnedWorkingDirectory(directory, paths) {
    if (!(await isDirectory(directory)))
        return;
    const marker = await readMarker((0, node_path_1.join)(directory, exports.LEGACY_WINDOWS_DATA_MIGRATION_MARKER));
    if (!marker || marker.action !== 'migrate' || !sameWindowsPath(marker.targetDirectory, paths.target)) {
        throw new Error(`Refusing to remove unrecognized migration directory: ${directory}`);
    }
    await (0, promises_1.rm)(directory, { recursive: true, force: true });
}
async function recoverInterruptedSwap(env, paths) {
    let completedRecovery = false;
    let targetExists = await isDirectory(paths.target);
    const stagingExists = await isDirectory(paths.staging);
    let backupExists = await isDirectory(paths.backup);
    if (!targetExists && stagingExists) {
        const stagedMarker = await readMarker((0, node_path_1.join)(paths.staging, exports.LEGACY_WINDOWS_DATA_MIGRATION_MARKER));
        if (stagedMarker?.action === 'migrate'
            && stagedMarker.state === 'completed'
            && sameWindowsPath(stagedMarker.targetDirectory, paths.target)) {
            await env.fs.renamePath(paths.staging, paths.target);
            targetExists = true;
            completedRecovery = true;
            if (backupExists) {
                await removeOwnedWorkingDirectory(paths.backup, paths);
                backupExists = false;
            }
        }
    }
    if (!targetExists && backupExists) {
        await env.fs.renamePath(paths.backup, paths.target);
        targetExists = true;
        backupExists = false;
    }
    if (targetExists && backupExists) {
        const targetMarker = await readMarker(paths.marker);
        if (targetMarker?.action === 'migrate' && targetMarker.state === 'completed') {
            await removeOwnedWorkingDirectory(paths.backup, paths);
            backupExists = false;
            completedRecovery = true;
        }
        else {
            throw new Error(`Legacy Windows data migration backup requires manual recovery: ${paths.backup}`);
        }
    }
    if (targetExists && await isDirectory(paths.staging)) {
        await removeOwnedWorkingDirectory(paths.staging, paths);
    }
    return completedRecovery;
}
function completedMarker(marker, now, summary) {
    return {
        ...marker,
        state: 'completed',
        completedAt: now.toISOString(),
        failedAt: undefined,
        error: undefined,
        copiedFiles: summary.copiedFiles.length,
        skippedSymlinks: summary.skippedSymlinks,
    };
}
function failedMarker(marker, now, error) {
    return {
        ...marker,
        state: 'failed',
        completedAt: undefined,
        failedAt: now.toISOString(),
        error: error instanceof Error ? error.message : String(error),
    };
}
/**
 * Complete an accepted AppData migration before Desktop starts the Web UI
 * server or Hermes gateway. A failed attempt keeps the accepted marker and is
 * retried on the next launch without asking the user again.
 */
async function migratePendingLegacyWindowsData(options = {}) {
    const env = environment(options);
    const paths = migrationPaths(env.userHome);
    const supported = env.platform === 'win32' && sameWindowsPath(env.hermesHome, paths.target);
    if (!supported)
        return { supported: false, attempted: false, completed: false, retryPending: false };
    let completedRecovery = false;
    try {
        completedRecovery = await recoverInterruptedSwap(env, paths);
    }
    catch (error) {
        return {
            supported: true,
            attempted: true,
            completed: false,
            retryPending: true,
            error: error instanceof Error ? error.message : String(error),
        };
    }
    const marker = await readMarker(paths.marker);
    if (!marker || marker.action !== 'migrate' || marker.state === 'completed') {
        return {
            supported: true,
            attempted: completedRecovery,
            completed: completedRecovery,
            retryPending: false,
        };
    }
    try {
        validateAcceptedMarker(marker, env, paths);
        if (!(await isDirectory(marker.sourceDirectory))) {
            throw new Error(`Legacy Windows Hermes data directory is unavailable: ${marker.sourceDirectory}`);
        }
        const sourceGatewayPids = await activeGatewayPids(marker.sourceDirectory, env.fs.isProcessAlive);
        if (sourceGatewayPids.length > 0) {
            throw new Error(`Legacy Windows Hermes gateway is still using the source directory (PID: ${sourceGatewayPids.join(', ')})`);
        }
        const summary = await copyLegacyUserData(marker.sourceDirectory, paths.target, env.fs);
        if (summary.copiedFiles.length === 0) {
            throw new Error(`Legacy Windows Hermes data directory contains no migratable user data: ${marker.sourceDirectory}`);
        }
        await verifyCopiedConfiguration(summary);
        await writeMarker(paths.marker, completedMarker(marker, env.now(), summary));
        return { supported: true, attempted: true, completed: true, retryPending: false };
    }
    catch (error) {
        if (await isDirectory(paths.target)) {
            try {
                await writeMarker(paths.marker, failedMarker(marker, env.now(), error));
            }
            catch { }
            if (await isDirectory(paths.staging)) {
                try {
                    await removeOwnedWorkingDirectory(paths.staging, paths);
                }
                catch { }
            }
        }
        return {
            supported: true,
            attempted: true,
            completed: false,
            retryPending: true,
            error: error instanceof Error ? error.message : String(error),
        };
    }
}
//# sourceMappingURL=legacy-windows-data-migration.js.map