"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDesktopUpdateState = getDesktopUpdateState;
exports.downloadDesktopUpdate = downloadDesktopUpdate;
exports.cancelDesktopUpdateDownload = cancelDesktopUpdateDownload;
exports.stopOtherWindowsAppInstances = stopOtherWindowsAppInstances;
exports.installDesktopUpdate = installDesktopUpdate;
exports.initAutoUpdater = initAutoUpdater;
exports.checkForDesktopUpdates = checkForDesktopUpdates;
const electron_1 = require("electron");
const electron_updater_1 = require("electron-updater");
const node_child_process_1 = require("node:child_process");
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const node_util_1 = require("node:util");
const desktop_i18n_1 = require("./desktop-i18n");
const updater_helpers_1 = require("./updater-helpers");
const updater_cancellation_1 = require("./updater-cancellation");
const updater_source_1 = require("./updater-source");
let cancelInstallGate;
let initialized = false;
let checking = false;
let downloadedUpdate = null;
let pendingRecovery = null;
let checkInProgress = false;
let downloadPromptOpen = false;
let installPromptOpen = false;
let availableUpdate = null;
let activeDownload = null;
let updateState = {
    revision: 0, status: 'idle', version: '', percent: null,
    transferred: 0, total: 0, bytesPerSecond: 0,
};
const execFileAsync = (0, node_util_1.promisify)(node_child_process_1.execFile);
let options = {};
function getDesktopUpdateState() {
    return { ...updateState };
}
function publishUpdateState(patch) {
    updateState = { ...updateState, ...patch, revision: updateState.revision + 1 };
    // Renderer delivery must never abort a download, cancellation, or installation.
    try {
        options.onStateChange?.(getDesktopUpdateState());
    }
    catch (err) {
        console.warn('[updater] failed to publish update state:', err);
    }
}
function reportDownloadFailure(err) {
    console.error('[updater] update download failed:', err);
    const wasInstalling = updateState.status === 'installing';
    electron_updater_1.autoUpdater.autoInstallOnAppQuit = false;
    cancelInstallGate?.();
    cancelInstallGate = undefined;
    downloadedUpdate = null;
    publishUpdateState({ status: 'error', bytesPerSecond: 0 });
    const notice = electron_1.dialog.showMessageBox({
        type: 'error',
        title: (0, desktop_i18n_1.t)(wasInstalling ? 'update.installFailedTitle' : 'desktop.downloadFailed'),
        message: (0, desktop_i18n_1.t)(wasInstalling ? 'update.installFailedMessage' : 'update.downloadFailedMessage'),
        buttons: [(0, desktop_i18n_1.t)('common.ok')],
    }).catch(() => undefined);
    if (wasInstalling) {
        // Local services may already have stopped. Restore the app instead of
        // leaving an unusable window with a retry button backed by a dead server.
        void notice.then(() => options.onInstallFailure?.()).catch(recoveryError => {
            console.error('[updater] failed to restore app after installation failure:', recoveryError);
        });
    }
}
function downloadDesktopUpdate() {
    if (!electron_1.app.isPackaged || !availableUpdate)
        throw new Error('No desktop update is available to download');
    if (activeDownload || downloadedUpdate || updateState.status === 'installing')
        return getDesktopUpdateState();
    if (checkInProgress && !downloadPromptOpen)
        throw new Error('Please wait for the update check to finish');
    let finishNative;
    const nativeReady = new Promise(resolve => { finishNative = resolve; });
    const task = {
        token: new electron_updater_1.CancellationToken(), version: availableUpdate.version,
        info: null, error: null, nativeReady, finishNative,
    };
    activeDownload = task;
    // A cached update may finish after cancellation. Only an accepted completion
    // may re-enable installation on quit.
    electron_updater_1.autoUpdater.autoInstallOnAppQuit = false;
    publishUpdateState({
        status: 'downloading', version: task.version, percent: null,
        transferred: 0, total: 0, bytesPerSecond: 0,
    });
    void (async () => {
        let releaseRequests;
        try {
            if (pendingRecovery)
                await pendingRecovery;
            if (task.token.cancelled)
                return;
            releaseRequests = (0, updater_cancellation_1.bindUpdateRequestCancellation)(electron_updater_1.autoUpdater, task.token);
            await electron_updater_1.autoUpdater.downloadUpdate(task.token);
            if (task.token.cancelled)
                return;
            if (task.error)
                throw task.error;
            if (!task.info)
                throw new Error('Update download completed without an installable update');
            // On macOS, electron-updater's event only means the ZIP is ready for
            // Squirrel. Wait for Electron's native event (including signature checks)
            // before offering a restart or shutting down Studio's local services.
            if (process.platform === 'darwin') {
                // autoInstallOnAppQuit remains false. Explicitly stage/verify with
                // Squirrel without enabling any implicit quit-time installation.
                const nativeError = (error) => { task.error = error; task.finishNative(); };
                electron_1.autoUpdater.once('error', nativeError);
                try {
                    electron_1.autoUpdater.checkForUpdates();
                    await task.nativeReady;
                }
                finally {
                    electron_1.autoUpdater.removeListener('error', nativeError);
                }
            }
            if (task.error)
                throw task.error;
            downloadedUpdate = task.info;
        }
        catch (err) {
            if (!task.token.cancelled) {
                electron_updater_1.autoUpdater.autoInstallOnAppQuit = false;
                await recoverFailedPendingUpdate(err);
                reportDownloadFailure(err);
            }
        }
        finally {
            releaseRequests?.();
            if (activeDownload === task) {
                activeDownload = null;
                if (task.token.cancelled)
                    publishUpdateState({ status: 'cancelled', bytesPerSecond: 0 });
            }
        }
        if (downloadedUpdate && updateState.status === 'preparing') {
            publishUpdateState({ status: 'downloaded', percent: 100, bytesPerSecond: 0 });
            installDesktopUpdate().catch(err => {
                console.error('[updater] failed to install downloaded update:', err);
            });
        }
    })();
    return getDesktopUpdateState();
}
function cancelDesktopUpdateDownload() {
    if (activeDownload && updateState.status === 'downloading') {
        electron_updater_1.autoUpdater.autoInstallOnAppQuit = false;
        publishUpdateState({ status: 'cancelling', bytesPerSecond: 0 });
        activeDownload.token.cancel();
    }
    return getDesktopUpdateState();
}
function configureUpdateFeed(url) {
    electron_updater_1.autoUpdater.setFeedURL({
        provider: 'generic',
        url,
        channel: (0, updater_source_1.desktopUpdateChannel)(),
    });
}
async function checkForUpdatesWithFallback() {
    const source = (0, updater_source_1.readDesktopUpdateSource)(electron_1.app.getAppPath());
    configureUpdateFeed(source.url);
    if (source.channel === 'test') {
        console.log(`[updater] using packaged test update feed: ${source.url}`);
        await electron_updater_1.autoUpdater.checkForUpdates();
        return;
    }
    try {
        await electron_updater_1.autoUpdater.checkForUpdates();
    }
    catch (err) {
        console.warn(`[updater] Cloudflare update feed failed, trying GitHub: ${err instanceof Error ? err.message : String(err)}`);
        configureUpdateFeed(source.fallbackUrl);
        await electron_updater_1.autoUpdater.checkForUpdates();
    }
}
function showUpToDate(info) {
    const version = info?.version || electron_1.app.getVersion();
    electron_1.dialog.showMessageBox({
        type: 'info',
        title: (0, desktop_i18n_1.t)('update.upToDateTitle'),
        message: (0, desktop_i18n_1.t)('update.upToDateMessage'),
        detail: (0, desktop_i18n_1.t)('update.currentVersion', { version }),
        buttons: [(0, desktop_i18n_1.t)('common.ok')],
    }).catch(() => undefined);
}
function showUpdateCheckFailed() {
    electron_1.dialog.showMessageBox({
        type: 'error',
        title: (0, desktop_i18n_1.t)('update.failedTitle'),
        message: (0, desktop_i18n_1.t)('update.failedMessage'),
        buttons: [(0, desktop_i18n_1.t)('common.ok')],
    }).catch(() => undefined);
}
async function clearPendingUpdateDirectories() {
    if (process.platform !== 'win32')
        return;
    const dirs = (0, updater_helpers_1.pendingUpdateDirectories)({
        appDataPath: electron_1.app.getPath('appData'),
        localAppData: process.env.LOCALAPPDATA,
        appName: electron_1.app.getName(),
    });
    await Promise.all(dirs.map(async (dir) => {
        try {
            await (0, promises_1.rm)(dir, { recursive: true, force: true });
            console.warn(`[updater] cleared pending update directory: ${dir}`);
        }
        catch (err) {
            console.warn(`[updater] failed to clear pending update directory ${dir}: ${err instanceof Error ? err.message : String(err)}`);
        }
    }));
}
function recoverFailedPendingUpdate(err) {
    if (pendingRecovery)
        return pendingRecovery;
    if (process.platform !== 'win32' || !(0, updater_helpers_1.isWindowsUpdaterLockError)(err))
        return Promise.resolve();
    pendingRecovery = clearPendingUpdateDirectories().catch(cleanupErr => {
        console.warn('[updater] pending update recovery failed:', cleanupErr);
    }).finally(() => { pendingRecovery = null; });
    return pendingRecovery;
}
async function stopOtherWindowsAppInstances(execPath = process.execPath, currentPid = process.pid) {
    if (process.platform !== 'win32')
        return;
    const normalizedExecPath = execPath.trim();
    if (!normalizedExecPath)
        return;
    const script = `
$ErrorActionPreference = 'SilentlyContinue'
$target = [System.IO.Path]::GetFullPath($env:HERMES_STUDIO_UPDATE_EXE)
$current = [int]$env:HERMES_STUDIO_UPDATE_PID
function Get-HermesStudioProcess {
  Get-CimInstance Win32_Process | Where-Object {
    try {
      $_.ProcessId -ne $current -and $_.ExecutablePath -and ([System.IO.Path]::GetFullPath($_.ExecutablePath) -ieq $target)
    } catch {
      $false
    }
  }
}
Get-HermesStudioProcess | ForEach-Object {
  try {
    $process = Get-Process -Id $_.ProcessId
    if ($process) { $process.CloseMainWindow() | Out-Null }
  } catch {}
}
Start-Sleep -Milliseconds 750
Get-HermesStudioProcess | ForEach-Object {
  try { Stop-Process -Id $_.ProcessId -Force } catch {}
}
`.trim();
    try {
        await execFileAsync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', script], {
            env: {
                ...process.env,
                HERMES_STUDIO_UPDATE_EXE: normalizedExecPath,
                HERMES_STUDIO_UPDATE_PID: String(currentPid),
            },
            timeout: 30_000,
            windowsHide: true,
        });
        console.log(`[updater] stopped other ${(0, node_path_1.basename)(normalizedExecPath)} instances before update install`);
    }
    catch (err) {
        console.warn(`[updater] failed to stop other app instances before update install: ${err instanceof Error ? err.message : String(err)}`);
    }
}
async function quitAndInstallDownloadedUpdate(release) {
    if (!downloadedUpdate || updateState.status !== 'installing')
        return;
    try {
        await options.beforeQuitAndInstall?.();
        if (!downloadedUpdate || updateState.status !== 'installing') {
            release?.();
            return;
        }
        cancelInstallGate = release;
        electron_updater_1.autoUpdater.quitAndInstall();
    }
    catch (error) {
        cancelInstallGate = undefined;
        release?.();
        throw error;
    }
}
async function installDesktopUpdate() {
    if (!downloadedUpdate || installPromptOpen || updateState.status === 'installing')
        return getDesktopUpdateState();
    installPromptOpen = true;
    try {
        await promptInstallDownloadedUpdate(downloadedUpdate);
    }
    catch (err) {
        if (getDesktopUpdateState().status === 'installing')
            reportDownloadFailure(err);
        else if (downloadedUpdate)
            publishUpdateState({ status: 'downloaded' });
        throw err;
    }
    finally {
        installPromptOpen = false;
    }
    return getDesktopUpdateState();
}
async function promptInstallDownloadedUpdate(info) {
    const { response } = await electron_1.dialog.showMessageBox({
        type: 'info',
        title: (0, desktop_i18n_1.t)('update.readyTitle'),
        message: (0, desktop_i18n_1.t)('update.readyMessage', { version: info.version }),
        detail: (0, desktop_i18n_1.t)('update.readyDetail'),
        buttons: [(0, desktop_i18n_1.t)('update.restartNow'), (0, desktop_i18n_1.t)('update.later')],
        defaultId: 0,
        cancelId: 1,
    });
    // Native preparation can fail while the confirmation dialog is still open.
    if (response === 0 && downloadedUpdate === info && updateState.status === 'downloaded') {
        // Acquire before changing state or stopping services. A busy installation
        // leaves the downloaded update and this running window intact.
        const release = await options.acquireInstall?.(info.version);
        if (downloadedUpdate !== info || updateState.status !== 'downloaded') {
            release?.();
            return;
        }
        publishUpdateState({ status: 'installing', bytesPerSecond: 0 });
        await quitAndInstallDownloadedUpdate(release);
    }
}
async function promptDownloadAvailableUpdate(info) {
    if (downloadPromptOpen || activeDownload || downloadedUpdate)
        return;
    downloadPromptOpen = true;
    try {
        const { response } = await electron_1.dialog.showMessageBox({
            type: 'info',
            title: (0, desktop_i18n_1.t)('update.availableTitle'),
            message: (0, desktop_i18n_1.t)('update.availableMessage', { version: info.version }),
            detail: (0, desktop_i18n_1.t)('update.availableDetail'),
            buttons: [(0, desktop_i18n_1.t)('update.download'), (0, desktop_i18n_1.t)('update.later')],
            defaultId: 0,
            cancelId: 1,
        });
        if (response === 0)
            downloadDesktopUpdate();
    }
    finally {
        downloadPromptOpen = false;
    }
}
function initAutoUpdater(nextOptions = {}) {
    options = { ...options, ...nextOptions };
    if (initialized)
        return;
    initialized = true;
    if (!electron_1.app.isPackaged)
        return; // dev mode: skip
    electron_updater_1.autoUpdater.autoDownload = false;
    electron_updater_1.autoUpdater.autoInstallOnAppQuit = false;
    if (process.platform === 'darwin') {
        electron_1.autoUpdater.on('update-downloaded', () => {
            if (activeDownload?.info && !activeDownload.token.cancelled && !activeDownload.error) {
                activeDownload.finishNative();
            }
        });
    }
    electron_updater_1.autoUpdater.on('update-available', info => {
        console.log(`[updater] update available: ${info.version}`);
        availableUpdate = info;
        promptDownloadAvailableUpdate(info).catch(err => {
            console.error('[updater] update download failed:', err);
            showUpdateCheckFailed();
        });
    });
    electron_updater_1.autoUpdater.on('update-not-available', info => {
        console.log('[updater] up to date');
        availableUpdate = null;
        if (!activeDownload && !downloadedUpdate && updateState.status !== 'idle') {
            publishUpdateState({ status: 'idle', version: '', percent: null, transferred: 0, total: 0, bytesPerSecond: 0 });
        }
        if (checking)
            showUpToDate(info);
    });
    electron_updater_1.autoUpdater.on('error', err => {
        if (activeDownload?.token.cancelled)
            return;
        console.error('[updater] error:', err);
        if (activeDownload) {
            electron_updater_1.autoUpdater.autoInstallOnAppQuit = false;
            activeDownload.error = err;
            activeDownload.finishNative();
            return;
        }
        // Check/download promises report their final failure once, after fallback
        // or cancellation has been resolved. Native installation errors may arrive later.
        if (!checkInProgress && downloadedUpdate) {
            void recoverFailedPendingUpdate(err);
            reportDownloadFailure(err);
        }
    });
    electron_updater_1.autoUpdater.on('download-progress', (info) => {
        if (!activeDownload || activeDownload.token.cancelled || updateState.status !== 'downloading')
            return;
        console.log(`[updater] download ${Math.round(info.percent)}%`);
        const positive = (value) => Number.isFinite(value) ? Math.max(0, value) : 0;
        const total = positive(info.total);
        publishUpdateState({
            percent: total > 0 && Number.isFinite(info.percent) ? Math.max(0, Math.min(100, info.percent)) : null,
            transferred: positive(info.transferred), total, bytesPerSecond: positive(info.bytesPerSecond),
        });
    });
    electron_updater_1.autoUpdater.on('update-downloaded', (info) => {
        if (!activeDownload || activeDownload.token.cancelled || activeDownload.error || info.version !== activeDownload.version)
            return;
        activeDownload.info = info;
        electron_updater_1.autoUpdater.autoInstallOnAppQuit = false;
        publishUpdateState({ status: 'preparing', percent: 100, bytesPerSecond: 0 });
    });
    if (process.env.HERMES_DESKTOP_ENABLE_AUTO_UPDATE !== 'false') {
        checkForDesktopUpdates(false).catch(err => {
            console.error('[updater] initial check failed:', err);
        });
    }
}
async function checkForDesktopUpdates(manual) {
    if (!electron_1.app.isPackaged) {
        if (manual) {
            await electron_1.dialog.showMessageBox({
                type: 'info',
                title: (0, desktop_i18n_1.t)('update.checkingTitle'),
                message: (0, desktop_i18n_1.t)('update.packagedOnlyMessage'),
                buttons: [(0, desktop_i18n_1.t)('common.ok')],
            });
        }
        return;
    }
    if (downloadedUpdate) {
        if (manual)
            await installDesktopUpdate();
        return;
    }
    if (activeDownload) {
        if (manual)
            options.onShowProgress?.();
        return;
    }
    if (checkInProgress || downloadPromptOpen)
        return;
    checkInProgress = true;
    try {
        if (manual) {
            await electron_1.dialog.showMessageBox({
                type: 'info',
                title: (0, desktop_i18n_1.t)('update.checkingTitle'),
                message: (0, desktop_i18n_1.t)('update.checkingMessage'),
                buttons: [(0, desktop_i18n_1.t)('common.ok')],
            });
        }
        checking = manual;
        await checkForUpdatesWithFallback();
    }
    catch (err) {
        if (manual)
            showUpdateCheckFailed();
        throw err;
    }
    finally {
        checking = false;
        checkInProgress = false;
    }
}
//# sourceMappingURL=updater.js.map