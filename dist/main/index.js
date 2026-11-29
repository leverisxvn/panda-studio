"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("./desktop-storage-bootstrap");
const device_window_activation_1 = require("./device-window-activation");
const installation_coordinator_1 = require("./installation-coordinator");
const device_window_owner_1 = require("./device-window-owner");
const node_child_process_1 = require("node:child_process");
const device_instance_1 = require("./device-instance");
const browser_remote_navigation_1 = require("./browser-remote-navigation");
const electron_1 = require("electron");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const webui_server_1 = require("./webui-server");
const paths_1 = require("./paths");
const updater_1 = require("./updater");
const updater_types_1 = require("./updater-types");
const desktop_i18n_1 = require("./desktop-i18n");
const desktop_login_reset_1 = require("./desktop-login-reset");
const cli_shim_1 = require("./cli-shim");
const hermes_cli_1 = require("./hermes-cli");
const selection_context_menu_1 = require("./selection-context-menu");
const screenshot_1 = require("./screenshot");
const screenshot_windows_1 = require("./screenshot-windows");
const screenshot_shortcut_1 = require("./screenshot-shortcut");
const screenshot_platform_1 = require("./screenshot-platform");
const computer_use_permissions_1 = require("./computer-use-permissions");
const group_chat_agent_popup_1 = require("./group-chat-agent-popup");
const window_open_policy_1 = require("./window-open-policy");
const remote_server_1 = require("./remote-server");
const remote_devices_1 = require("./remote-devices");
const native_device_switcher_1 = require("./native-device-switcher");
const remote_devices_ipc_1 = require("./remote-devices-ipc");
const desktop_device_storage_1 = require("./desktop-device-storage");
const runtime_manager_1 = require("./runtime-manager");
const browser_manager_1 = require("./browser/browser-manager");
const browser_broker_1 = require("./browser/browser-broker");
const legacy_windows_data_migration_1 = require("./legacy-windows-data-migration");
const app_lifecycle_1 = require("./app-lifecycle");
const desktop_identity_1 = require("./desktop-identity");
const login_item_migration_1 = require("./login-item-migration");
const login_item_settings_1 = require("./login-item-settings");
const provider_import_1 = require("./provider-import");
(0, desktop_identity_1.configureDesktopIdentity)(electron_1.app);
const PORT = process.env.HERMES_DESKTOP_PORT === '0' ? 0 : Number(process.env.HERMES_DESKTOP_PORT) || 8748;
const START_HIDDEN = process.argv.includes('--hidden');
const QUIT_EXISTING = process.argv.includes('--quit');
const APP_USER_MODEL_ID='com.pandastudio.desktop'; 
const PET_WINDOW_DEFAULT_WIDTH = 300;
const PET_WINDOW_DEFAULT_HEIGHT = 320;
const PET_WINDOW_MIN_SIZE = 72;
const PET_WINDOW_MAX_SIZE = 1200;
const PET_WINDOW_REFRESH_CHANNEL = 'hermes-desktop:pet-window-refresh';
const WINDOW_STATE_CHANGE_CHANNEL = 'hermes-desktop:window-state-change';
const BROWSER_STATE_CHANGE_CHANNEL = 'hermes-desktop:browser-state-change';
const BROWSER_ANNOTATION_REQUEST_CHANNEL = 'hermes-desktop:browser-annotation-request';
const DESKTOP_DISABLED_CHROMIUM_FEATURES = ['CompressionDictionaryTransport', 'CompressionDictionaryTransportBackend'];
const FAILURE_RECOVERY_WINDOW_MS = 60_000;
let mainWindow = null;
let petWindow = null;
let petWindowLoadPromise = null;
const chatWindows = new Map();
let serverUrl = null;
let pendingProviderImport = null;
// Resolved once at startup so createWindow can flag remote mode into the main
// window's preload; bootstrap() re-resolves it on every (re)start attempt.
let activeRemoteServerUrl = (0, remote_server_1.resolveRemoteServerUrl)();
let remoteDevices = null;
let nativeDeviceSwitcher = null;
let serviceFailurePageUrl = null;
let tray = null;
let appShutdownPromise = null;
let isBootstrapping = false;
let isResettingLogin = false;
let windowFadeTimer = null;
let browserManager = null;
let browserBroker = null;
const activeNotifications = new Set();
let unexpectedWebUiExitCount = 0;
let unexpectedWebUiExitWindowStartedAt = 0;
let rendererRecoveryCount = 0;
let rendererRecoveryWindowStartedAt = 0;
const appLifecycle = (0, app_lifecycle_1.createDesktopAppLifecycle)(electron_1.app);
const screenshotShortcutTargets = new screenshot_shortcut_1.ScreenshotShortcutTargets();
const screenshotShortcutOwners = new Set();
const screenshotShortcut = new screenshot_shortcut_1.ScreenshotShortcutManager({
    file: (0, node_path_1.join)((0, paths_1.webUiHome)(), 'desktop-screenshot-shortcut.json'),
    shortcuts: electron_1.globalShortcut,
    trigger: hideWindows => {
        const windows = [mainWindow, ...chatWindows.values()].filter((window) => !!window
            && !window.isDestroyed() && !window.webContents.isDestroyed()
            && (0, window_open_policy_1.isTrustedDesktopAppUrl)(window.webContents.getURL(), serverUrl));
        const target = screenshotShortcutTargets.pick(windows.map(window => window.webContents.id), electron_1.BrowserWindow.getFocusedWindow()?.webContents.id);
        const window = windows.find(window => window.webContents.id === target?.owner);
        if (window && target)
            window.webContents.send('hermes-desktop:screenshot-shortcut-trigger', { targetId: target.targetId, hideWindows });
    },
    changed: state => {
        for (const window of [mainWindow, ...chatWindows.values()]) {
            if (window && !window.isDestroyed() && !window.webContents.isDestroyed()
                && (0, window_open_policy_1.isTrustedDesktopAppUrl)(window.webContents.getURL(), serverUrl))
                window.webContents.send('hermes-desktop:screenshot-shortcut-state', state);
        }
    },
});
// Custom Session paths do not need Chromium's optional compression-dictionary
// disk cache; disabling it leaves the normal HTTP cache enabled and isolated.
const existingDisabledFeatures = electron_1.app.commandLine.getSwitchValue('disable-features')
    .split(',')
    .map(value => value.trim())
    .filter(Boolean);
electron_1.app.commandLine.appendSwitch('disable-features', [...new Set([...existingDisabledFeatures, ...DESKTOP_DISABLED_CHROMIUM_FEATURES])].join(','));
if (process.platform === 'linux') {
    const enabled = electron_1.app.commandLine.getSwitchValue('enable-features').split(',').filter(Boolean);
    electron_1.app.commandLine.appendSwitch('enable-features', [...new Set([...enabled, 'GlobalShortcutsPortal'])].join(','));
}
if (process.platform === 'win32') {
    electron_1.app.setAppUserModelId(APP_USER_MODEL_ID);
}
function cancelWindowFade() {
    if (windowFadeTimer) {
        clearInterval(windowFadeTimer);
        windowFadeTimer = null;
    }
}
function showWindowWithFade(focus = true) {
    if (!mainWindow || mainWindow.isDestroyed())
        return;
    if (mainWindow.isMinimized())
        mainWindow.restore();
    cancelWindowFade();
    if (process.platform !== 'win32' || mainWindow.isVisible()) {
        mainWindow.setOpacity(1);
        mainWindow.show();
        if (focus)
            (0, device_window_activation_1.activateDeviceWindow)(mainWindow);
        return;
    }
    const durationMs = 180;
    const startedAt = Date.now();
    mainWindow.setOpacity(0);
    mainWindow.show();
    if (focus)
        (0, device_window_activation_1.activateDeviceWindow)(mainWindow);
    windowFadeTimer = setInterval(() => {
        if (!mainWindow || mainWindow.isDestroyed()) {
            cancelWindowFade();
            return;
        }
        const progress = Math.min(1, (Date.now() - startedAt) / durationMs);
        mainWindow.setOpacity(progress);
        if (progress >= 1) {
            mainWindow.setOpacity(1);
            cancelWindowFade();
        }
    }, 16);
}
function showMainWindow() {
    if (!mainWindow) {
        void createWindow();
    }
    if (!mainWindow)
        return;
    showWindowWithFade(true);
    // Cross-process focus requests can precede the sender closing its owned
    // confirmation dialog. Activate again after that native focus transfer.
    const requestedWindow = mainWindow;
    const timer = setTimeout(() => {
        if (mainWindow === requestedWindow && !requestedWindow.isDestroyed())
            (0, device_window_activation_1.activateDeviceWindow)(requestedWindow);
    }, 150);
    timer.unref?.();
}
function quitApp() {
    appLifecycle.quit();
}
function scheduleAppRestart(delayMs = 100) {
    return appLifecycle.scheduleRestart(delayMs);
}
function desktopRemoteDevices() {
    return remoteDevices ??= new remote_devices_1.DesktopRemoteDevices({
        home: (0, paths_1.webUiHome)(),
        activeServerUrl: activeRemoteServerUrl,
        env: process.env,
        checkReady: url => (0, remote_server_1.waitForRemoteServerReady)(url, (0, remote_server_1.remoteReadyTimeoutMs)()),
        restart: () => scheduleAppRestart(250),
        immutableDevice: Boolean(process.env[device_instance_1.DEVICE_INSTANCE_ENV]),
        focusInstance: url => (0, device_window_owner_1.focusDeviceWindow)((0, device_window_owner_1.deviceWindowEndpoint)(process.env.EKKO_STUDIO_DEVICE_ROOT || (0, paths_1.webUiHome)(), url)),
        openInstance: async (serverUrl, devices) => {
            if (await (0, device_window_owner_1.focusDeviceWindow)((0, device_window_owner_1.deviceWindowEndpoint)(process.env.EKKO_STUDIO_DEVICE_ROOT || (0, paths_1.webUiHome)(), serverUrl)))
                return;
            const launch = (0, device_instance_1.deviceInstanceLaunch)({ home: (0, paths_1.webUiHome)(), userData: electron_1.app.getPath('userData'),
                serverUrl, devices, env: process.env, argv: process.argv, packaged: electron_1.app.isPackaged });
            // Let the child HTTP server bind port zero itself (no probe/close race).
            launch.env.HERMES_DESKTOP_PORT = '0';
            (0, device_instance_1.prepareDeviceInstance)(launch);
            await new Promise((resolve, reject) => {
                const child = (0, node_child_process_1.spawn)(process.execPath, launch.args, { env: launch.env, detached: true, stdio: 'ignore' });
                child.once('error', reject);
                child.once('spawn', () => { child.unref(); resolve(); });
            });
        },
    });
}
async function prepareAppShutdown() {
    appLifecycle.prepareShutdown();
    if (!appShutdownPromise) {
        appShutdownPromise = (async () => {
            cancelWindowFade();
            screenshotShortcut.dispose();
            await showShutdownSplash();
            revokeRemoteBrowserGrant();
            await browserBroker?.stop().catch(() => undefined);
            await browserManager?.destroy().catch(() => undefined);
            browserBroker = null;
            browserManager = null;
            const windowSession = (0, desktop_device_storage_1.desktopWindowSession)((0, paths_1.webUiHome)(), activeRemoteServerUrl);
            windowSession.flushStorageData();
            await windowSession.cookies.flushStore().catch(() => undefined);
            await (0, webui_server_1.stopWebUiServer)().catch(() => undefined);
        })();
    }
    await appShutdownPromise;
}
function defaultPetWindowBounds() {
    const { workArea } = electron_1.screen.getPrimaryDisplay();
    return {
        x: Math.round(workArea.x + workArea.width - PET_WINDOW_DEFAULT_WIDTH - 28),
        y: Math.round(workArea.y + workArea.height - PET_WINDOW_DEFAULT_HEIGHT - 28),
        width: PET_WINDOW_DEFAULT_WIDTH,
        height: PET_WINDOW_DEFAULT_HEIGHT,
    };
}
function petWindowState() {
    const target = petWindow && !petWindow.isDestroyed() ? petWindow : null;
    return {
        bounds: target?.getBounds() || defaultPetWindowBounds(),
        visible: !!target?.isVisible(),
    };
}
function sanitizePetWindowBounds(input) {
    if (!input || typeof input !== 'object')
        return null;
    const value = input;
    const x = Number(value.x);
    const y = Number(value.y);
    const width = Number(value.width);
    const height = Number(value.height);
    if (![x, y, width, height].every(Number.isFinite))
        return null;
    return {
        x: Math.round(x),
        y: Math.round(y),
        width: Math.round(Math.min(PET_WINDOW_MAX_SIZE, Math.max(PET_WINDOW_MIN_SIZE, width))),
        height: Math.round(Math.min(PET_WINDOW_MAX_SIZE, Math.max(PET_WINDOW_MIN_SIZE, height))),
    };
}
function webUiHashUrl(hashPath) {
    if (!serverUrl)
        return null;
    const normalizedHash = hashPath.startsWith('/') ? hashPath : `/${hashPath}`;
    return `${serverUrl.replace(/#.*$/, '').replace(/\/$/, '')}/#${normalizedHash}`;
}
function mainRouteUrl() {
    return webUiHashUrl('/home');
}
async function openPendingProviderImport(bootstrapped = false) {
    if (!pendingProviderImport || !serverUrl || !mainWindow || mainWindow.isDestroyed()
        || (isBootstrapping && !bootstrapped))
        return;
    const data = pendingProviderImport;
    pendingProviderImport = null;
    try {
        await mainWindow.loadURL((0, provider_import_1.providerImportTarget)(serverUrl, data));
        showMainWindow();
    }
    catch {
        // loadURL errors can include their URL. Do not expose the credential fragment.
        console.warn('[desktop] provider import page could not be opened');
    }
}
function petRouteUrl() {
    return webUiHashUrl('/desktop-pet');
}
function chatRouteUrl(sessionId, profile) {
    const query = profile ? `?profile=${encodeURIComponent(profile)}` : '';
    return webUiHashUrl(`/desktop-chat/${encodeURIComponent(sessionId)}${query}`);
}
function ensurePetWindow() {
    if (petWindow && !petWindow.isDestroyed())
        return petWindow;
    petWindow = new electron_1.BrowserWindow({
        ...defaultPetWindowBounds(),
        title: 'Hermes Pet',
        frame: false,
        transparent: true,
        backgroundColor: '#00000000',
        hasShadow: false,
        ...(process.platform === 'darwin' ? { roundedCorners: false } : {}),
        ...(process.platform === 'win32' ? { thickFrame: false } : {}),
        resizable: false,
        maximizable: false,
        minimizable: false,
        fullscreenable: false,
        skipTaskbar: true,
        show: false,
        acceptFirstMouse: true,
        autoHideMenuBar: true,
        alwaysOnTop: true,
        webPreferences: {
            preload: (0, node_path_1.join)(__dirname, '..', 'preload', 'index.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false,
            additionalArguments: (0, remote_server_1.desktopPreloadArguments)('pet', !!activeRemoteServerUrl),
            session: (0, desktop_device_storage_1.desktopWindowSession)((0, paths_1.webUiHome)(), activeRemoteServerUrl),
        },
    });
    petWindow.setBackgroundColor('#00000000');
    petWindow.setHasShadow(false);
    petWindow.setAlwaysOnTop(true, process.platform === 'darwin' ? 'floating' : 'normal');
    if (process.platform === 'darwin') {
        petWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
    }
    petWindow.on('closed', () => {
        petWindow = null;
        petWindowLoadPromise = null;
    });
    petWindow.webContents.setWindowOpenHandler(({ url }) => {
        if ((0, window_open_policy_1.isTrustedDesktopAppUrl)(url, serverUrl)) {
            return { action: 'allow' };
        }
        electron_1.shell.openExternal(url).catch(() => undefined);
        return { action: 'deny' };
    });
    return petWindow;
}
async function loadPetWindowRoute() {
    const url = petRouteUrl();
    if (!url)
        return;
    const target = ensurePetWindow();
    if (target.webContents.getURL() === url)
        return;
    if (!petWindowLoadPromise) {
        petWindowLoadPromise = target.loadURL(url)
            .catch(err => {
            console.warn('[desktop-pet] failed to load pet window:', err);
        })
            .finally(() => {
            petWindowLoadPromise = null;
        });
    }
    await petWindowLoadPromise;
}
function windowState(target = mainWindow) {
    return {
        isMaximized: !!target && !target.isDestroyed() && target.isMaximized(),
    };
}
function notifyWindowStateChanged(target) {
    if (!target || target.isDestroyed())
        return;
    target.webContents.send(WINDOW_STATE_CHANGE_CHANNEL, windowState(target));
}
function handleWindowControl(target, action) {
    if (!target || target.isDestroyed())
        return windowState(target);
    if (action === 'minimize') {
        target.minimize();
    }
    else if (action === 'toggle-maximize') {
        if (target.isMaximized())
            target.unmaximize();
        else
            target.maximize();
    }
    else if (action === 'close') {
        target.close();
    }
    return windowState(target);
}
function hasQuitRequest(data) {
    return typeof data === 'object'
        && data !== null
        && data.quit === true;
}
function getOpenAtLogin() {
    try {
        return (0, login_item_settings_1.getOpenAtLogin)(electron_1.app);
    }
    catch (error) {
        console.warn('[tray] failed to read the login item:', error);
        return false;
    }
}
function setOpenAtLogin(openAtLogin) {
    if (process.env[device_instance_1.DEVICE_INSTANCE_ENV])
        throw new Error('Manage startup from the primary Desktop instance');
    (0, login_item_settings_1.setOpenAtLogin)(electron_1.app, openAtLogin);
}
async function clearWebLoginSession() {
    if (!mainWindow || mainWindow.isDestroyed())
        return;
    await mainWindow.webContents.executeJavaScript(`
    try {
      localStorage.removeItem('hermes_api_key');
      sessionStorage.clear();
      window.location.hash = '#/login';
    } catch {
      window.location.hash = '#/login';
    }
  `).catch(() => undefined);
}
function showDesktopMessageBox(options) {
    if (mainWindow && !mainWindow.isDestroyed())
        return electron_1.dialog.showMessageBox(mainWindow, options);
    return electron_1.dialog.showMessageBox(options);
}
async function handleResetDefaultLogin() {
    if (isResettingLogin || activeRemoteServerUrl || (isBootstrapping && !serverUrl))
        return;
    const choice = await showDesktopMessageBox({
        type: 'warning',
        buttons: [(0, desktop_i18n_1.t)('tray.resetLogin'), (0, desktop_i18n_1.t)('common.cancel')],
        defaultId: 0,
        cancelId: 1,
        title: (0, desktop_i18n_1.t)('loginReset.confirmTitle'),
        message: (0, desktop_i18n_1.t)('loginReset.confirmMessage'),
        detail: (0, desktop_i18n_1.t)('loginReset.confirmDetail'),
    });
    if (choice.response !== 0)
        return;
    isResettingLogin = true;
    updateTrayMenu();
    showMainWindow();
    try {
        await clearWebLoginSession();
        if (mainWindow && !mainWindow.isDestroyed()) {
            await mainWindow.loadURL(splashHtml((0, desktop_i18n_1.t)('loginReset.resetting')));
        }
        await (0, webui_server_1.stopWebUiServer)();
        serverUrl = null;
        const credentials = await (0, desktop_login_reset_1.resetDesktopDefaultLogin)();
        const url = await (0, webui_server_1.startWebUiServer)(PORT);
        serverUrl = url;
        if (mainWindow && !mainWindow.isDestroyed())
            await mainWindow.loadURL(url);
        await loadPetWindowRoute();
        await clearWebLoginSession();
        await showDesktopMessageBox({
            type: 'info',
            buttons: [(0, desktop_i18n_1.t)('common.ok')],
            defaultId: 0,
            title: (0, desktop_i18n_1.t)('loginReset.successTitle'),
            message: (0, desktop_i18n_1.t)('loginReset.successMessage', credentials),
        });
    }
    catch (err) {
        console.error('[desktop-login-reset] failed:', err);
        await showDesktopMessageBox({
            type: 'error',
            buttons: [(0, desktop_i18n_1.t)('common.ok')],
            defaultId: 0,
            title: (0, desktop_i18n_1.t)('loginReset.failedTitle'),
            message: (0, desktop_i18n_1.t)('loginReset.failedMessage'),
            detail: err instanceof Error ? err.message : String(err),
        });
    }
    finally {
        isResettingLogin = false;
        updateTrayMenu();
    }
}
function updateTrayMenu() {
    if (!tray)
        return;
    const isVisible = !!mainWindow && mainWindow.isVisible();
    const menu = electron_1.Menu.buildFromTemplate([
        {
            label: isVisible ? (0, desktop_i18n_1.t)('tray.hide') : (0, desktop_i18n_1.t)('tray.show'),
            click: () => {
                if (mainWindow?.isVisible()) {
                    mainWindow.hide();
                }
                else {
                    showMainWindow();
                }
                updateTrayMenu();
            },
        },
        {
            label: (0, desktop_i18n_1.t)('tray.checkForUpdates'),
            enabled: !process.env[device_instance_1.DEVICE_INSTANCE_ENV],
            click: () => {
                (0, updater_1.checkForDesktopUpdates)(true).catch(err => {
                    console.error('[tray] update check failed:', err);
                });
            },
        },
        {
            label: isResettingLogin ? (0, desktop_i18n_1.t)('loginReset.resetting') : (0, desktop_i18n_1.t)('tray.resetLogin'),
            enabled: !isResettingLogin && !activeRemoteServerUrl && (!isBootstrapping || !!serverUrl),
            click: () => {
                handleResetDefaultLogin().catch(err => {
                    console.error('[tray] reset login failed:', err);
                });
            },
        },
        {
            label: (0, desktop_i18n_1.t)('desktop.returnLocal'),
            visible: !!activeRemoteServerUrl,
            enabled: !isBootstrapping && !appLifecycle.isQuitting,
            click: async () => {
                try {
                    await desktopRemoteDevices().switchTo(null);
                }
                catch {
                    electron_1.dialog.showErrorBox('Panda Studio',(0, desktop_i18n_1.t)('desktop.switchDeviceFailed'));
                }
            },
        },
        {
            label: (0, desktop_i18n_1.t)('tray.openAtLogin'),
            type: 'checkbox',
            enabled: process.platform !== 'linux' || electron_1.app.isPackaged,
            checked: getOpenAtLogin(),
            click: (item) => {
                try {
                    setOpenAtLogin(item.checked);
                }
                catch (error) {
                    console.error('[tray] failed to change the login item:', error);
                    electron_1.dialog.showErrorBox((0, desktop_i18n_1.t)('tray.openAtLoginFailedTitle'), `${(0, desktop_i18n_1.t)('tray.openAtLoginFailedMessage')}\n\n${String(error instanceof Error ? error.message : error)}`);
                }
                finally {
                    updateTrayMenu();
                }
            },
        },
        { type: 'separator' },
        {
            label: (0, desktop_i18n_1.t)('tray.quit'),
            click: quitApp,
        },
    ]);
    tray.setContextMenu(menu);
}
function createTray() {
    if (tray)
        return;
    const source = process.platform === 'darwin'
        ? (0, paths_1.desktopMacTrayIcon)()
        : process.platform === 'win32'
            ? (0, paths_1.desktopWindowsTrayIcon)()
            : (0, paths_1.desktopLinuxTrayIcon)();
    const sourceIcon = electron_1.nativeImage.createFromPath(source);
    const icon = process.platform === 'darwin'
        ? sourceIcon
        : sourceIcon.resize({
            width: process.platform === 'win32' ? 24 : 16,
            height: process.platform === 'win32' ? 24 : 16,
            quality: 'best',
        });
    tray = new electron_1.Tray(icon);
    tray.setToolTip('Panda Studio')
    tray.on('click', () => {
        showMainWindow();
        updateTrayMenu();
    });
    updateTrayMenu();
}
async function createWindow() {
    mainWindow = new electron_1.BrowserWindow({
        width: 1280,
        height: 820,
        minWidth: 769,
        minHeight: 600,
        title:'Panda Studio',
        backgroundColor: '#0b0e0d',
        autoHideMenuBar: true,
        show: false,
        ...(process.platform === 'darwin'
            ? {
                titleBarStyle: 'hiddenInset',
                // Keep all three native buttons above the 64px navigation rail avatar.
                trafficLightPosition: { x: 8, y: 12 },
            }
            : process.platform === 'win32'
                ? {
                    ...((electron_1.nativeTheme.themeSource = 'dark'), {}),
                    titleBarStyle: 'hidden',
                    roundedCorners: true,
                    icon: (0, paths_1.desktopIcon)(),                                                                            
                }
                : process.platform === 'linux'
                    ? { frame: false }
                    : {}),
        ...(process.platform === 'linux' ? { icon: (0, paths_1.desktopIcon)() } : {}),
        webPreferences: {
            preload: (0, node_path_1.join)(__dirname, '..', 'preload', 'index.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false,
            additionalArguments: (0, remote_server_1.desktopPreloadArguments)('main', !!activeRemoteServerUrl),
            session: (0, desktop_device_storage_1.desktopWindowSession)((0, paths_1.webUiHome)(), activeRemoteServerUrl),
        },
    });
    nativeDeviceSwitcher = new native_device_switcher_1.NativeDeviceSwitcher(mainWindow, desktopRemoteDevices, process.platform, () => appLifecycle.isQuitting);
    mainWindow.once('ready-to-show', () => {
        if (!START_HIDDEN)
            showWindowWithFade(true);
    });
    mainWindow.webContents.on('render-process-gone', (_event, details) => {
        if (appLifecycle.isQuitting || !mainWindow || mainWindow.isDestroyed())
            return;
        console.error(`[desktop] main renderer exited reason=${details.reason} code=${details.exitCode}`);
        const now = Date.now();
        if (now - rendererRecoveryWindowStartedAt > FAILURE_RECOVERY_WINDOW_MS) {
            rendererRecoveryWindowStartedAt = now;
            rendererRecoveryCount = 0;
        }
        rendererRecoveryCount += 1;
        if (rendererRecoveryCount > 1) {
            void loadServiceFailurePage(new Error(`Desktop renderer repeatedly exited (${details.reason})`));
            return;
        }
        setTimeout(() => {
            if (!mainWindow || mainWindow.isDestroyed() || appLifecycle.isQuitting)
                return;
            mainWindow.reload();
        }, 250).unref?.();
    });
    mainWindow.on('close', (event) => {
        if (appLifecycle.isQuitting)
            return;
        event.preventDefault();
        cancelWindowFade();
        mainWindow?.hide();
        updateTrayMenu();
    });
    mainWindow.on('show', updateTrayMenu);
    mainWindow.on('hide', updateTrayMenu);
    mainWindow.on('maximize', () => notifyWindowStateChanged(mainWindow));
    mainWindow.on('unmaximize', () => notifyWindowStateChanged(mainWindow));
    mainWindow.on('restore', () => notifyWindowStateChanged(mainWindow));
    (0, selection_context_menu_1.installSelectionContextMenu)(mainWindow);
    // External links → system browser
    mainWindow.webContents.setWindowOpenHandler(({ url, frameName }) => {
        const agentLinkPopup = (0, group_chat_agent_popup_1.groupChatAgentLinkPopupResponse)(url, frameName);
        if (agentLinkPopup)
            return agentLinkPopup;
        if ((0, window_open_policy_1.isTrustedDesktopAppUrl)(url, serverUrl)) {
            return { action: 'allow' };
        }
        electron_1.shell.openExternal(url).catch(() => undefined);
        return { action: 'deny' };
    });
    // If the Web UI server is already up (re-opening window after close on
    // macOS), go straight to it. Otherwise show a loading splash; bootstrap()
    // will swap in the real URL once the server is ready.
    if (serverUrl) {
        await mainWindow.loadURL(mainRouteUrl() || serverUrl);
        await openPendingProviderImport();
    }
    else {
        await mainWindow.loadURL(splashHtml((0, desktop_i18n_1.t)('runtime.checking')));
    }
    updateTrayMenu();
}
function normalizeChatWindowValue(value, maxLength) {
    if (typeof value !== 'string')
        return null;
    const normalized = value.trim();
    if (!normalized || normalized.length > maxLength || /[\u0000-\u001f\u007f]/.test(normalized))
        return null;
    return normalized;
}
async function openChatWindow(sessionIdInput, profileInput) {
    const sessionId = normalizeChatWindowValue(sessionIdInput, 512);
    if (!sessionId)
        throw new Error('Invalid chat session ID');
    const profile = profileInput == null ? undefined : normalizeChatWindowValue(profileInput, 200) || undefined;
    const windowKey = `${profile || ''}\u0000${sessionId}`;
    const existing = chatWindows.get(windowKey);
    if (existing && !existing.isDestroyed()) {
        if (existing.isMinimized())
            existing.restore();
        existing.show();
        existing.focus();
        return;
    }
    const url = chatRouteUrl(sessionId, profile);
    if (!url)
        throw new Error('Desktop Web UI is not ready');
    const chatWindow = new electron_1.BrowserWindow({
        width: 620,
        height: 760,
        minWidth: 620,
        minHeight: 480,
        title:'Panda Studio',
        backgroundColor: '#0b0e0d',
        autoHideMenuBar: true,
        show: false,
        ...(process.platform === 'darwin'
            ? {
                titleBarStyle: 'hiddenInset',
                trafficLightPosition: { x: 20, y: 16 },
            }
            : process.platform === 'win32'
                ? {
                    titleBarStyle: 'hidden',
                    titleBarOverlay: { height: 46 },
                }
                : {}),
        ...(process.platform === 'linux' ? { icon: (0, paths_1.desktopIcon)() } : {}),
        webPreferences: {
            preload: (0, node_path_1.join)(__dirname, '..', 'preload', 'index.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false,
            additionalArguments: (0, remote_server_1.desktopPreloadArguments)('chat', !!activeRemoteServerUrl),
            session: (0, desktop_device_storage_1.desktopWindowSession)((0, paths_1.webUiHome)(), activeRemoteServerUrl),
        },
    });
    chatWindows.set(windowKey, chatWindow);
    chatWindow.once('ready-to-show', () => {
        if (chatWindow.isDestroyed())
            return;
        chatWindow.show();
        chatWindow.focus();
    });
    chatWindow.on('maximize', () => notifyWindowStateChanged(chatWindow));
    chatWindow.on('unmaximize', () => notifyWindowStateChanged(chatWindow));
    chatWindow.on('restore', () => notifyWindowStateChanged(chatWindow));
    chatWindow.on('closed', () => {
        if (chatWindows.get(windowKey) === chatWindow)
            chatWindows.delete(windowKey);
    });
    (0, selection_context_menu_1.installSelectionContextMenu)(chatWindow);
    chatWindow.webContents.setWindowOpenHandler(({ url: targetUrl, frameName }) => {
        const agentLinkPopup = (0, group_chat_agent_popup_1.groupChatAgentLinkPopupResponse)(targetUrl, frameName);
        if (agentLinkPopup)
            return agentLinkPopup;
        if (/^(https?:|mailto:)/i.test(targetUrl)) {
            electron_1.shell.openExternal(targetUrl).catch(() => undefined);
        }
        return { action: 'deny' };
    });
    await chatWindow.loadURL(url);
}
async function initializeDesktopBrowser() {
    if (!mainWindow || mainWindow.isDestroyed() || browserManager)
        return;
    const brokerRoot = (0, node_path_1.join)((0, paths_1.webUiHome)(), 'desktop-browser');
    const { browserRoot } = (0, desktop_device_storage_1.desktopDeviceStoragePaths)((0, paths_1.webUiHome)(), activeRemoteServerUrl);
    const manager = new browser_manager_1.BrowserManager(mainWindow, browserRoot, {
        selectElementLabel: (0, desktop_i18n_1.t)('browser.selectElement'),
        selectRegionLabel: (0, desktop_i18n_1.t)('browser.selectRegion'),
        onAnnotationRequest: (tabId, mode) => {
            browserBroker?.revokeTab(tabId);
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send(BROWSER_ANNOTATION_REQUEST_CHANNEL, { tabId, mode });
            }
        },
    });
    const broker = new browser_broker_1.BrowserBroker(manager, brokerRoot);
    try {
        await manager.initialize();
        manager.onStateChange(state => {
            nativeDeviceSwitcher?.raise();
            if (mainWindow && !mainWindow.isDestroyed())
                mainWindow.webContents.send(BROWSER_STATE_CHANGE_CHANNEL, state);
        });
        await broker.start();
        browserManager = manager;
        browserBroker = broker;
    }
    catch (error) {
        await broker.stop().catch(() => undefined);
        await manager.destroy();
        throw error;
    }
}
function installMicrophonePermissionHandler() {
    (0, desktop_device_storage_1.desktopWindowSession)((0, paths_1.webUiHome)(), activeRemoteServerUrl).setPermissionRequestHandler((webContents, permission, callback, details) => {
        const isMainRenderer = !!mainWindow
            && !mainWindow.isDestroyed()
            && webContents === mainWindow.webContents;
        const isChatRenderer = [...chatWindows.values()].some(window => (!window.isDestroyed() && webContents === window.webContents));
        const isTrustedRenderer = isMainRenderer || isChatRenderer;
        if (permission !== 'media') {
            callback(isTrustedRenderer);
            return;
        }
        const mediaTypes = ('mediaTypes' in details ? details.mediaTypes : undefined) ?? [];
        const requestsAudio = mediaTypes.length ? mediaTypes.includes('audio') : true;
        if (!isTrustedRenderer || !requestsAudio) {
            callback(false);
            return;
        }
        if (process.platform !== 'darwin') {
            callback(true);
            return;
        }
        const status = electron_1.systemPreferences.getMediaAccessStatus('microphone');
        if (status === 'granted') {
            callback(true);
            return;
        }
        if (status === 'denied' || status === 'restricted') {
            callback(false);
            return;
        }
        void electron_1.systemPreferences.askForMediaAccess('microphone')
            .then(granted => callback(granted))
            .catch(() => callback(false));
    });
}
function splashHtml(label = (0, desktop_i18n_1.t)('desktop.startingLocalServices')) {
    const startingLabel = escapeHtml(label);
    const pageBackground = process.platform === 'win32' ? 'transparent' : '#1a1a1a';
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Panda Studio</title>
<style>
  html,body{margin:0;height:100%;background:${pageBackground};color:#e5e5e5;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif;-webkit-app-region:drag;}
  .surface{height:100%;background:#1a1a1a}
  .wrap{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:20px}
  .dot{width:10px;height:10px;border-radius:50%;background:#888;animation:pulse 1.2s ease-in-out infinite}
  @keyframes pulse{0%,100%{opacity:.3}50%{opacity:1}}
  .row{display:flex;gap:8px}
  .row .dot:nth-child(2){animation-delay:.2s}.row .dot:nth-child(3){animation-delay:.4s}
  .label{font-size:14px;color:#b8b8b8}
  .detail{min-height:18px;font-size:12px;color:#7f7f7f}
  .progress{width:320px;height:6px;border-radius:999px;background:#2b2b2b;overflow:hidden}
  .bar{width:0;height:100%;background:#d8d8d8;transition:width .18s ease}
  .bar.indeterminate{width:40%;animation:progress 1.2s ease-in-out infinite;transition:none}
  @keyframes progress{0%{transform:translateX(-110%)}100%{transform:translateX(360%)}}
  h1{font-weight:500;margin:0;font-size:18px}
</style></head><body><main class="surface"><div class="wrap">
<h1>Panda Studio</h1>
<div class="row"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>
<div id="label" class="label">${startingLabel}</div>
<div class="progress"><div id="bar" class="bar indeterminate"></div></div>
<div id="detail" class="detail"></div>
</div></main></body></html>`;
    return 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
}
async function showShutdownSplash() {
    if (!mainWindow || mainWindow.isDestroyed())
        return;
    cancelWindowFade();
    try {
        await mainWindow.loadURL(splashHtml((0, desktop_i18n_1.t)('desktop.shuttingDown')));
        if (mainWindow.isMinimized())
            mainWindow.restore();
        mainWindow.setOpacity(1);
        mainWindow.show();
        updateTrayMenu();
    }
    catch {
        /* best effort during app shutdown */
    }
}
function escapeHtml(value) {
    return value.replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    }[char] || char));
}
function resolveRuntimeSourceLogo() {
    const candidates = [
        (0, node_path_1.join)((0, paths_1.webuiDir)(), 'dist', 'client', 'logo.png'),
        (0, node_path_1.join)((0, paths_1.webuiDir)(), 'packages', 'client', 'public', 'logo.png'),
        (0, node_path_1.join)((0, paths_1.webuiDir)(), 'logo.png'),
        (0, paths_1.desktopIcon)(),
    ];
    return candidates.find(candidate => (0, node_fs_1.existsSync)(candidate)) || (0, paths_1.desktopIcon)();
}
function runtimeSourceLogoDataUri() {
    const logoPath = resolveRuntimeSourceLogo();
    try {
        const image = electron_1.nativeImage.createFromPath(logoPath);
        if (image.isEmpty())
            return '';
        return image.resize({ width: 68, height: 68, quality: 'best' }).toDataURL();
    }
    catch {
        return '';
    }
}
function runtimeSourceHtml(errorMessage) {
    const safeError = errorMessage ? escapeHtml(errorMessage) : '';
    const logoUrl = runtimeSourceLogoDataUri();
    const pageBackground = process.platform === 'win32' ? 'transparent' : '#191919';
    const errorBlock = safeError
        ? `<section class="error" aria-live="polite">
        <div class="error-title">${escapeHtml((0, desktop_i18n_1.t)('desktop.downloadFailed'))}</div>
        <pre>${safeError}</pre>
       </section>`
        : '';
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Panda Studio</title>
<style>
  :root{color-scheme:dark}
  *{box-sizing:border-box}
  html,body{margin:0;width:100%;height:100%;background:${pageBackground};color:#f1f1f1;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif;}
  body{min-height:100%;-webkit-app-region:drag;}
  .surface{width:100%;height:100%;display:grid;place-items:center;padding:32px;background:#191919}
  .wrap{width:min(720px,100%);display:flex;flex-direction:column;align-items:center;gap:22px;text-align:center}
  .brand{display:flex;align-items:center;gap:10px;color:#f6f6f6}
  .mark{width:34px;height:34px;border-radius:8px;object-fit:contain;display:block}
  h1{font-weight:560;margin:0;font-size:22px;line-height:1.25}
  .label{max-width:520px;font-size:14px;line-height:1.6;color:#b9b9b9;margin:0}
  .actions{width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  button{min-height:86px;border:1px solid #4c4c4c;border-radius:8px;background:#242424;color:#f2f2f2;cursor:pointer;padding:16px;text-align:left;display:flex;flex-direction:column;gap:7px;transition:background .14s ease,border-color .14s ease,transform .14s ease;-webkit-app-region:no-drag}
  button:hover{background:#2d2d2d;border-color:#747474;transform:translateY(-1px)}
  button:active{transform:translateY(0)}
  button:focus-visible{outline:2px solid #dcdcdc;outline-offset:3px}
  .button-title{font-size:15px;font-weight:650;line-height:1.2}
  .button-detail{font-size:12px;line-height:1.45;color:#aaaaaa}
  .error{width:100%;text-align:left;background:#241b1b;border:1px solid #6b3939;border-radius:8px;padding:14px}
  .error-title{font-size:13px;font-weight:650;color:#ffc3c3;margin-bottom:8px}
  pre{width:100%;max-height:180px;overflow:auto;white-space:pre-wrap;margin:0;color:#ffaaaa;font:12px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;-webkit-app-region:no-drag}
  @media (max-width:560px){
    .surface{padding:24px}
    .actions{grid-template-columns:1fr}
    button{min-height:78px}
  }
</style></head><body><main class="surface"><div class="wrap">
<div class="brand">${logoUrl ? `<img class="mark" src="${logoUrl}" alt="Panda Studio">`:''}<h1>Panda Studio</h1></div>
<p class="label">${escapeHtml((0, desktop_i18n_1.t)('desktop.selectRuntimeSource'))}</p>
${errorBlock}
<div class="actions">
  <button id="cf">
    <span class="button-title">${escapeHtml((0, desktop_i18n_1.t)('desktop.downloadCloudflareTitle'))}</span>
    <span class="button-detail">${escapeHtml((0, desktop_i18n_1.t)('desktop.downloadCloudflareDetail'))}</span>
  </button>
  <button id="github">
    <span class="button-title">${escapeHtml((0, desktop_i18n_1.t)('desktop.downloadGithubTitle'))}</span>
    <span class="button-detail">${escapeHtml((0, desktop_i18n_1.t)('desktop.downloadGithubDetail'))}</span>
  </button>
</div>
<script>
  document.getElementById('cf')?.addEventListener('click', () => {
    window.hermesDesktop?.retryBootstrap?.('cf')
  })
  document.getElementById('github')?.addEventListener('click', () => {
    window.hermesDesktop?.retryBootstrap?.('github')
  })
</script>
</div></main></body></html>`;
    return 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
}
function envRuntimeDownloadSource() {
    const source = process.env.HERMES_DESKTOP_RUNTIME_SOURCE?.trim().toLowerCase();
    return source === 'cf' || source === 'github' ? source : undefined;
}
function formatBytes(bytes) {
    if (bytes < 1024)
        return `${bytes} B`;
    const units = ['KB', 'MB', 'GB'];
    let value = bytes / 1024;
    let unit = units[0];
    for (let i = 1; i < units.length && value >= 1024; i += 1) {
        value /= 1024;
        unit = units[i];
    }
    return `${value.toFixed(value >= 100 ? 0 : 1)} ${unit}`;
}
function updateSplash(progress) {
    if (!mainWindow || mainWindow.isDestroyed())
        return;
    const label = progress.message;
    const percent = typeof progress.percent === 'number' ? Math.round(progress.percent) : null;
    let detail = progress.detail || '';
    if (progress.receivedBytes && progress.totalBytes) {
        detail = `${formatBytes(progress.receivedBytes)} / ${formatBytes(progress.totalBytes)}`;
        if (percent !== null)
            detail += ` (${percent}%)`;
    }
    else if (percent !== null) {
        detail = `${percent}%`;
    }
    mainWindow.webContents.executeJavaScript(`
    {
      const label = document.getElementById('label');
      const detail = document.getElementById('detail');
      const bar = document.getElementById('bar');
      if (label) label.textContent = ${JSON.stringify(label)};
      if (detail) detail.textContent = ${JSON.stringify(detail)};
      if (bar) {
        bar.classList.toggle('indeterminate', ${JSON.stringify(percent === null)});
        bar.style.width = ${JSON.stringify(percent === null ? '' : `${percent}%`)};
      }
    }
  `).catch(() => undefined);
}
async function installPackagedCommandShims() {
    if (!electron_1.app.isPackaged)
        return;
    const installs = [
        (0, cli_shim_1.installHermesStudioCliShim)({
            nodePath: (0, paths_1.bundledNode)(),
            runtimeVersion: (0, paths_1.desktopRuntimeVersion)(),
            webUiScriptPath: (0, node_path_1.join)((0, paths_1.webuiDir)(), 'bin', 'hermes-web-ui.mjs'),
        }),
        (0, cli_shim_1.installHermesStudioMcpShim)({
            nodePath: (0, paths_1.bundledNode)(),
            scriptPath: (0, node_path_1.join)((0, paths_1.webuiDir)(), 'bin', 'ekko-studio-mcp.mjs'),
            webUiUrl: `http://127.0.0.1:${PORT}`,
        }),
    ];
    const results = await Promise.allSettled(installs);
    for (const result of results) {
        if (result.status === 'rejected') {
            console.warn(`[cli-shim] failed installing Panda Studio command:`
                + `${result.reason instanceof Error ? result.reason.message : String(result.reason)}`);
            continue;
        }
        if (result.value.status === 'skipped') {
            console.warn(`[cli-shim] ${result.value.reason}: ${result.value.shimPath}`);
        }
    }
}
async function bootstrap(source) {
    if (isBootstrapping)
        return;
    isBootstrapping = true;
    const remoteUrl = (0, remote_server_1.resolveRemoteServerUrl)();
    activeRemoteServerUrl = remoteUrl;
    if (remoteUrl) {
        // Remote mode: the Web UI is served by an external deployment (for
        // example a Docker container). Skip all local runtime and server
        // bootstrap work and point the windows straight at it.
        console.log(`[desktop] remote Web UI mode: ${remoteUrl}`);
        try {
            updateSplash({ stage: 'resolve', message: (0, desktop_i18n_1.t)('desktop.connectingRemoteServices') });
            await (0, remote_server_1.waitForRemoteServerReady)(remoteUrl, (0, remote_server_1.remoteReadyTimeoutMs)());
            serverUrl = remoteUrl;
            updateTrayMenu();
            if (mainWindow)
                await mainWindow.loadURL(mainRouteUrl() || remoteUrl);
            if (!START_HIDDEN)
                showMainWindow();
            await openPendingProviderImport(true);
            await loadPetWindowRoute();
        }
        catch (err) {
            console.error(`[desktop] failed to connect to the remote Web UI at ${remoteUrl}:`, err);
            serverUrl = null;
            await loadServiceFailurePage(err, (0, desktop_i18n_1.t)('desktop.failedConnectRemote'));
        }
        finally {
            isBootstrapping = false;
            updateTrayMenu();
        }
        return;
    }
    try {
        const legacyMigration = await (0, legacy_windows_data_migration_1.migratePendingLegacyWindowsData)();
        if (legacyMigration.completed) {
            console.log('[desktop] migrated legacy Windows Hermes data before starting local services');
        }
        else if (legacyMigration.retryPending) {
            console.warn(`[desktop] legacy Windows Hermes data migration will retry on the next launch: ${legacyMigration.error || 'unknown error'}`);
        }
        await (0, runtime_manager_1.migratePendingRuntimeRoot)(updateSplash);
        (0, runtime_manager_1.repairUpdatedDesktopRuntimeLaunchers)();
        const selectedSource = source || envRuntimeDownloadSource();
        const runtimeUrlOverride = !!process.env.HERMES_DESKTOP_RUNTIME_URL?.trim();
        const manifestOverride = !!process.env.HERMES_DESKTOP_RUNTIME_MANIFEST_URL?.trim();
        const forceUpdate = !!process.env.HERMES_DESKTOP_RUNTIME_FORCE_UPDATE;
        const runtimeReady = (0, runtime_manager_1.isDesktopRuntimeReady)();
        const needsRuntimeWork = !runtimeReady || forceUpdate || runtimeUrlOverride || manifestOverride;
        const explicitRuntimeRequest = !!selectedSource || forceUpdate || runtimeUrlOverride || manifestOverride;
        // Runtime setup is managed in Studio now. A normal desktop launch must
        // reach the Web UI first so it can detect an existing CLI before offering
        // the Runtime manager. Preserve explicit automation overrides for builds
        // and unattended installations.
        if (needsRuntimeWork && explicitRuntimeRequest) {
            await (0, runtime_manager_1.ensureDesktopRuntime)(updateSplash, selectedSource);
        }
        if ((0, runtime_manager_1.isDesktopRuntimeReady)()) {
            (0, runtime_manager_1.writeActiveRuntimeVersion)();
            await installPackagedCommandShims();
        }
    }
    catch (err) {
        console.error('Failed to prepare Hermes runtime:', err);
        // Keep Studio available so Runtime recovery can happen from Agent Manager.
    }
    try {
        updateSplash({ stage: 'resolve', message: (0, desktop_i18n_1.t)('desktop.startingLocalServices') });
        const url = await (0, webui_server_1.startWebUiServer)(PORT);
        serverUrl = url;
        updateTrayMenu();
        if (mainWindow)
            await mainWindow.loadURL(mainRouteUrl() || url);
        if (!START_HIDDEN)
            showMainWindow();
        await openPendingProviderImport(true);
        await loadPetWindowRoute();
    }
    catch (err) {
        console.error('Failed to start Web UI server:', err);
        serverUrl = null;
        await loadServiceFailurePage(err);
    }
    finally {
        isBootstrapping = false;
    }
}
async function loadServiceFailurePage(error, title = (0, desktop_i18n_1.t)('desktop.failedStartServices')) {
    if (!mainWindow || mainWindow.isDestroyed())
        return;
    const msg = escapeHtml(String(error instanceof Error ? error.message : error));
    const pageBackground = process.platform === 'win32' ? 'transparent' : '#1a1a1a';
    // Electron can retain the splash screen's drag region across navigation.
    const html = `<html><head><style>
    button {
      padding: 8px 14px;
      cursor: pointer;
      -webkit-app-region: no-drag;
    }
  </style></head><body style="margin:0;font-family:system-ui;background:${pageBackground};color:#eee">
    <main style="min-height:100vh;padding:32px;background:#1a1a1a;box-sizing:border-box">
      <h2>${escapeHtml(title)}</h2>
      <pre style="white-space:pre-wrap;color:#f88">${msg}</pre>
      <button id="retry">Retry</button>
      ${activeRemoteServerUrl ? `<button id="return-local">${escapeHtml((0, desktop_i18n_1.t)('desktop.returnLocal'))}</button><p id="switch-error"></p>` : ''}
      <script>
        document.getElementById('retry').addEventListener('click', async function () {
          this.disabled = true
          try { await window.hermesDesktop.retryBootstrap() } finally { this.disabled = false }
        })
        document.getElementById('return-local')?.addEventListener('click', async function () {
          this.disabled = true
          try { await window.hermesDesktop.remoteDevices.returnLocal() }
          catch {
            document.getElementById('switch-error').textContent = ${JSON.stringify((0, desktop_i18n_1.t)('desktop.switchDeviceFailed'))}
            this.disabled = false
          }
        })
      </script>
    </main>
  </body></html>`;
    serviceFailurePageUrl = 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
    await mainWindow.loadURL(serviceFailurePageUrl).catch(loadError => {
        console.error('[desktop] failed to display Web UI failure page:', loadError);
    });
    nativeDeviceSwitcher?.setVisible(true);
}
async function recoverUnexpectedWebUiExit(details) {
    if (appLifecycle.isQuitting)
        return;
    serverUrl = null;
    updateTrayMenu();
    const now = Date.now();
    if (now - unexpectedWebUiExitWindowStartedAt > FAILURE_RECOVERY_WINDOW_MS) {
        unexpectedWebUiExitWindowStartedAt = now;
        unexpectedWebUiExitCount = 0;
    }
    unexpectedWebUiExitCount += 1;
    const error = new Error(`Web UI server exited unexpectedly code=${details.code} signal=${details.signal}`);
    if (unexpectedWebUiExitCount > 1 || isBootstrapping) {
        await loadServiceFailurePage(error);
        return;
    }
    console.warn('[desktop] restarting Web UI once after an unexpected exit');
    await new Promise(resolveDelay => setTimeout(resolveDelay, 500));
    await bootstrap();
    if (!serverUrl)
        await loadServiceFailurePage(error);
}
electron_1.ipcMain.handle('hermes-desktop:get-token', () => {
    // The shared token authorizes the locally spawned server only. Never hand
    // it to a remote page: it is useless there and would leak desktop state.
    return activeRemoteServerUrl ? '' : (0, webui_server_1.getToken)();
});
electron_1.ipcMain.handle('hermes-desktop:restart-app', event => {
    requireDesktopUpdaterSender(event);
    if (activeRemoteServerUrl)
        throw new Error('Remote service restarts must be requested from the remote server');
    if (!mainWindow || mainWindow.isDestroyed() || event.sender !== mainWindow.webContents) {
        throw new Error('Desktop restart can only be requested from the main window');
    }
    return scheduleAppRestart();
});
(0, remote_devices_ipc_1.registerRemoteDevicesIpc)(desktopRemoteDevices, () => ({
    mainContents: mainWindow && !mainWindow.isDestroyed() ? mainWindow.webContents : null,
    serverUrl,
    recoveryUrl: serviceFailurePageUrl,
    onChanged: () => nativeDeviceSwitcher?.refresh(),
}));
electron_1.ipcMain.handle('hermes-desktop:open-chat-window', (event, sessionId, profile) => {
    if (!mainWindow || mainWindow.isDestroyed() || event.sender !== mainWindow.webContents) {
        throw new Error('Chat windows can only be opened from the main window');
    }
    return openChatWindow(sessionId, profile);
});
function isTrustedDesktopWindowSender(sender) {
    const windows = [mainWindow, petWindow, ...chatWindows.values()];
    return windows.some(window => window && !window.isDestroyed() && window.webContents === sender);
}
function requireDesktopUpdaterSender(event) {
    if (!isTrustedDesktopWindowSender(event.sender)
        || event.senderFrame !== event.sender.mainFrame
        || !(0, window_open_policy_1.isTrustedDesktopAppUrl)(event.senderFrame?.url || '', serverUrl)) {
        throw new Error('Desktop updates can only be controlled from a Studio window');
    }
}
function studioChatWindow(event) {
    const target = electron_1.BrowserWindow.fromWebContents(event.sender);
    if (!target || (target !== mainWindow && ![...chatWindows.values()].includes(target))
        || event.senderFrame !== event.sender.mainFrame
        || !(0, window_open_policy_1.isTrustedDesktopAppUrl)(event.senderFrame?.url || '', serverUrl)) {
        throw new Error('This operation requires a Studio chat window');
    }
    return target;
}
(0, selection_context_menu_1.registerMessageSelectionContextMenuIpc)(studioChatWindow);
(0, computer_use_permissions_1.registerComputerUsePermissionsIpc)(event => {
    studioChatWindow(event);
    if (activeRemoteServerUrl)
        throw new Error('Computer Use permissions belong to the remote host');
});
electron_1.ipcMain.handle('hermes-desktop:screenshot-capture-region', (event, request) => {
    const target = studioChatWindow(event);
    const parsed = (0, screenshot_1.parseScreenshotRequest)(request);
    const windows = [mainWindow, petWindow, ...chatWindows.values()].filter((window) => !!window);
    return (0, screenshot_1.captureRegionScreenshot)(target, parsed, windows, () => {
        if (windowFadeTimer) {
            cancelWindowFade();
            if (mainWindow && !mainWindow.isDestroyed())
                mainWindow.setOpacity(1);
        }
    });
});
electron_1.ipcMain.handle('hermes-desktop:screenshot-cancel', (event, requestId) => {
    studioChatWindow(event);
    return typeof requestId === 'string' && (0, screenshot_1.cancelRegionScreenshot)(event.sender.id, requestId);
});
electron_1.ipcMain.handle('hermes-desktop:screenshot-capabilities', event => {
    studioChatWindow(event);
    return (0, screenshot_1.getScreenshotCapabilities)();
});
function screenshotShortcutTargetId(value) {
    if (typeof value !== 'string' || !/^[a-zA-Z0-9-]{1,100}$/.test(value))
        throw new Error('Invalid screenshot shortcut target');
    return value;
}
electron_1.ipcMain.handle('hermes-desktop:screenshot-shortcut-get', event => {
    studioChatWindow(event);
    return screenshotShortcut.getState();
});
electron_1.ipcMain.handle('hermes-desktop:screenshot-shortcut-save', (event, input) => {
    studioChatWindow(event);
    return screenshotShortcut.save(input, (0, screenshot_platform_1.screenshotEnvironment)().hideWindows);
});
electron_1.ipcMain.handle('hermes-desktop:screenshot-shortcut-target', (event, id, active) => {
    studioChatWindow(event);
    const targetId = screenshotShortcutTargetId(id);
    if (active !== true && active !== false && active !== null)
        throw new Error('Invalid screenshot shortcut target state');
    const owner = event.sender.id;
    if (!screenshotShortcutOwners.has(owner)) {
        screenshotShortcutOwners.add(owner);
        const clear = () => { screenshotShortcutTargets.release(owner); screenshotShortcut.releaseOwner(owner); };
        event.sender.on('render-process-gone', clear);
        event.sender.on('did-start-navigation', (_event, _url, inPlace, mainFrame) => { if (mainFrame && !inPlace)
            clear(); });
        event.sender.once('destroyed', () => { clear(); screenshotShortcutOwners.delete(owner); });
    }
    if (active === null) {
        screenshotShortcutTargets.release(owner, targetId);
        screenshotShortcut.setEditing(`${owner}:${targetId}`, false);
    }
    else
        screenshotShortcutTargets.claim(owner, targetId, active);
    return true;
});
electron_1.ipcMain.handle('hermes-desktop:screenshot-shortcut-editing', (event, id, editing) => {
    studioChatWindow(event);
    if (typeof editing !== 'boolean')
        throw new Error('Invalid screenshot shortcut editor state');
    return screenshotShortcut.setEditing(`${event.sender.id}:${screenshotShortcutTargetId(id)}`, editing);
});
electron_1.ipcMain.handle('hermes-desktop:update-get-state', event => {
    requireDesktopUpdaterSender(event);
    return (0, updater_1.getDesktopUpdateState)();
});
electron_1.ipcMain.handle('hermes-desktop:update-cancel', event => {
    requireDesktopUpdaterSender(event);
    return (0, updater_1.cancelDesktopUpdateDownload)();
});
electron_1.ipcMain.handle('hermes-desktop:update-download', event => {
    requireDesktopUpdaterSender(event);
    if (process.env[device_instance_1.DEVICE_INSTANCE_ENV])
        throw new Error('Update from the primary Desktop instance');
    return (0, updater_1.downloadDesktopUpdate)();
});
electron_1.ipcMain.handle('hermes-desktop:update-install', event => {
    requireDesktopUpdaterSender(event);
    if (process.env[device_instance_1.DEVICE_INSTANCE_ENV])
        throw new Error('Update from the primary Desktop instance');
    return (0, updater_1.installDesktopUpdate)();
});
function broadcastDesktopUpdateState(state) {
    for (const target of [mainWindow, ...chatWindows.values()]) {
        if (!target || target.isDestroyed() || target.webContents.isDestroyed())
            continue;
        try {
            target.webContents.send(updater_types_1.DESKTOP_UPDATE_STATE_CHANNEL, state);
        }
        catch (err) {
            console.warn('[updater] failed to notify desktop window:', err);
        }
    }
}
electron_1.ipcMain.handle('hermes-desktop:open-external-url', async (event, url) => {
    if (!isTrustedDesktopWindowSender(event.sender)) {
        throw new Error('External URLs can only be opened from a Hermes desktop window');
    }
    const externalUrl = (0, window_open_policy_1.normalizeExternalHttpUrl)(url);
    if (!externalUrl)
        return false;
    try {
        await electron_1.shell.openExternal(externalUrl);
        return true;
    }
    catch {
        return false;
    }
});
function browserForEvent(event) {
    if (!mainWindow || mainWindow.isDestroyed() || event.sender !== mainWindow.webContents)
        throw new Error('Desktop browser IPC is only available to the main window');
    if (!browserManager)
        throw new Error('Desktop browser is still starting');
    return browserManager;
}
// The authenticated main renderer gets a capability in local and remote mode,
// never the local broker's secrets. Server-side user/Profile checks select it.
let remoteBrowserGrantCleanup = null;
let remoteBrowserGrantGeneration = 0;
let remoteBrowserGrant = null;
function revokeRemoteBrowserGrant(notify = true) {
    remoteBrowserGrantCleanup?.();
    remoteBrowserGrantCleanup = null;
    remoteBrowserGrantGeneration++;
    if (remoteBrowserGrant)
        browserBroker?.revokeClient(remoteBrowserGrant.clientId);
    remoteBrowserGrant = null;
    if (notify && mainWindow && !mainWindow.webContents.isDestroyed())
        mainWindow.webContents.send('hermes-desktop:browser-remote-control-state', false);
}
electron_1.ipcMain.handle('hermes-desktop:browser-remote-control', async (event, enable) => {
    browserForEvent(event);
    const studioUrl = (0, browser_remote_navigation_1.browserRelayDocument)(event.senderFrame?.url || '', serverUrl, event.senderFrame === event.sender.mainFrame);
    if (enable !== true) {
        revokeRemoteBrowserGrant();
        return false;
    }
    if (!browserBroker || !mainWindow)
        throw new Error('Desktop browser is unavailable');
    revokeRemoteBrowserGrant(false);
    const generation = remoteBrowserGrantGeneration;
    const owner = mainWindow.webContents;
    const remoteUrl = activeRemoteServerUrl;
    // The authenticated renderer owns this connection. Do not prompt twice.
    if (owner.isDestroyed())
        return false;
    // Hash/router changes and subframe navigation do not replace the trusted
    // Studio document. Revoke only when its top-level document is replaced.
    const navigation = (_event, _url, inPlace, mainFrame) => {
        if ((0, browser_remote_navigation_1.revokesRemoteBrowserGrant)(inPlace, mainFrame))
            revokeRemoteBrowserGrant();
    };
    owner.on('did-start-navigation', navigation);
    const gone = () => revokeRemoteBrowserGrant();
    owner.once('render-process-gone', gone);
    owner.once('destroyed', gone);
    remoteBrowserGrantCleanup = () => { owner.removeListener('did-start-navigation', navigation); owner.removeListener('render-process-gone', gone); owner.removeListener('destroyed', gone); };
    const descriptor = await browserBroker.start();
    const url = new URL(descriptor.endpoint);
    url.pathname = '/v1/session';
    const registration = await fetch(url, {
        method: 'POST', headers: { Authorization: `Bearer ${descriptor.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ client: 'remote-device-relay' }), signal: AbortSignal.timeout(5000),
    });
    const session = await registration.json();
    if (!registration.ok || !session.client_id || !session.session_token)
        throw new Error('Browser relay registration failed');
    if (generation !== remoteBrowserGrantGeneration || owner.isDestroyed() || mainWindow?.webContents !== owner || activeRemoteServerUrl !== remoteUrl || serverUrl !== studioUrl) {
        browserBroker?.revokeClient(session.client_id);
        return false;
    }
    remoteBrowserGrant = { clientId: session.client_id, token: session.session_token, endpoint: descriptor.endpoint, studioUrl };
    return true;
});
electron_1.ipcMain.handle('hermes-desktop:browser-remote-request', async (event, input) => {
    browserForEvent(event);
    const studioUrl = (0, browser_remote_navigation_1.browserRelayDocument)(event.senderFrame?.url || '', serverUrl, event.senderFrame === event.sender.mainFrame);
    const grant = remoteBrowserGrant;
    if (!grant || grant.studioUrl !== studioUrl)
        throw new Error('Desktop browser remote control has not been authorized');
    const response = await fetch(grant.endpoint, {
        method: 'POST', headers: { Authorization: `Bearer ${grant.token}`, 'Content-Type': 'application/json', 'X-Hermes-Browser-Client': grant.clientId },
        body: JSON.stringify(input), signal: AbortSignal.timeout(300_000),
    });
    const result = await response.json();
    if (grant !== remoteBrowserGrant)
        throw new Error('Desktop browser permission was revoked');
    if (!response.ok)
        throw new Error(result.error || 'Browser request failed');
    return result;
});
electron_1.ipcMain.handle('hermes-desktop:browser-set-color-scheme', async (event, scheme) => {
    const manager = browserForEvent(event);
    if (scheme !== 'light' && scheme !== 'dark')
        throw new Error('Invalid browser color scheme');
    await manager.setColorScheme(scheme);
});
electron_1.ipcMain.handle('hermes-desktop:browser-get-state', event => browserForEvent(event).state());
electron_1.ipcMain.handle('hermes-desktop:browser-set-viewport', (event, bounds, visible) => {
    const input = bounds && typeof bounds === 'object' ? bounds : {};
    const sanitized = {
        x: Number.isFinite(input.x) ? Number(input.x) : 0,
        y: Number.isFinite(input.y) ? Number(input.y) : 0,
        width: Number.isFinite(input.width) ? Number(input.width) : 1,
        height: Number.isFinite(input.height) ? Number(input.height) : 1,
    };
    return browserForEvent(event).setViewport(sanitized, visible === true);
});
electron_1.ipcMain.handle('hermes-desktop:browser-create-tab', (event, url, activate) => browserForEvent(event).createTab(typeof url === 'string' ? url : 'about:blank', activate !== false));
electron_1.ipcMain.handle('hermes-desktop:browser-create-html-preview-tab', (event, html, title, activate) => (browserForEvent(event).createHtmlPreviewTab(typeof html === 'string' ? html : '', typeof title === 'string' ? title : '', activate !== false)));
electron_1.ipcMain.handle('hermes-desktop:browser-close-tab', (event, tabId) => browserForEvent(event).closeTab(String(tabId || '')));
electron_1.ipcMain.handle('hermes-desktop:browser-activate-tab', (event, tabId) => browserForEvent(event).activateTab(String(tabId || '')));
electron_1.ipcMain.handle('hermes-desktop:browser-navigate', (event, tabId, url) => {
    const manager = browserForEvent(event);
    browserBroker?.revokeTab(String(tabId || ''));
    return manager.navigate(String(tabId || ''), String(url || ''));
});
electron_1.ipcMain.handle('hermes-desktop:browser-navigation-action', (event, tabId, action) => {
    if (action !== 'back' && action !== 'forward' && action !== 'reload' && action !== 'stop')
        throw new Error('Invalid browser navigation action');
    const manager = browserForEvent(event);
    browserBroker?.revokeTab(String(tabId || ''));
    return manager.navigationAction(String(tabId || ''), action);
});
electron_1.ipcMain.handle('hermes-desktop:browser-create-profile', (event, input) => {
    const value = input && typeof input === 'object' ? input : {};
    const proxyMode = value.proxyMode === 'direct' || value.proxyMode === 'system' || value.proxyMode === 'fixed_servers' ? value.proxyMode : 'system';
    return browserForEvent(event).createProfile({
        name: String(value.name || ''),
        rootDirectory: String(value.rootDirectory || ''),
        proxyMode,
        proxyRules: String(value.proxyRules || ''),
    });
});
electron_1.ipcMain.handle('hermes-desktop:browser-choose-profile-root-directory', (event, defaultPath) => (browserForEvent(event).chooseProfileRootDirectory(typeof defaultPath === 'string' ? defaultPath : undefined)));
electron_1.ipcMain.handle('hermes-desktop:browser-rename-profile', (event, profileId, name) => browserForEvent(event).renameProfile(String(profileId || ''), String(name || '')));
electron_1.ipcMain.handle('hermes-desktop:browser-profile-switch-impact', event => browserForEvent(event).profileSwitchImpact());
electron_1.ipcMain.handle('hermes-desktop:browser-switch-profile', (event, profileId, force) => {
    const manager = browserForEvent(event);
    browserBroker?.revokeAll();
    return manager.switchProfile(String(profileId || ''), force === true);
});
electron_1.ipcMain.handle('hermes-desktop:browser-update-profile', (event, profileId, input) => {
    const value = input && typeof input === 'object' ? input : {};
    return browserForEvent(event).updateProfile(String(profileId || ''), {
        ...(typeof value.rootDirectory === 'string' ? { rootDirectory: value.rootDirectory } : {}),
        ...(value.proxyMode === 'direct' || value.proxyMode === 'system' || value.proxyMode === 'fixed_servers'
            ? { proxyMode: value.proxyMode }
            : {}),
        ...(typeof value.proxyRules === 'string' ? { proxyRules: value.proxyRules } : {}),
        ...(typeof value.askBeforeDownload === 'boolean' ? { askBeforeDownload: value.askBeforeDownload } : {}),
        ...(value.downloadConflictPolicy === 'ask' || value.downloadConflictPolicy === 'uniquify'
            ? { downloadConflictPolicy: value.downloadConflictPolicy }
            : {}),
    });
});
electron_1.ipcMain.handle('hermes-desktop:browser-delete-profile', (event, profileId) => browserForEvent(event).deleteProfile(String(profileId || '')));
electron_1.ipcMain.handle('hermes-desktop:browser-clear-profile-data', (event, profileId, kind) => {
    if (kind !== 'cache' && kind !== 'site-data' && kind !== 'permission-audit')
        throw new Error('Invalid browser data type');
    const manager = browserForEvent(event);
    browserBroker?.revokeAll();
    return manager.clearProfileData(String(profileId || ''), kind);
});
electron_1.ipcMain.handle('hermes-desktop:browser-cancel-download', (event, downloadId) => (browserForEvent(event).cancelDownload(String(downloadId || ''))));
electron_1.ipcMain.handle('hermes-desktop:browser-refresh-downloads', event => browserForEvent(event).refreshDownloads());
electron_1.ipcMain.handle('hermes-desktop:browser-download-action', (event, downloadId, action) => {
    if (typeof downloadId !== 'string' || !['open', 'reveal', 'remove', 'trash'].includes(String(action)))
        throw new Error('Invalid download action');
    return browserForEvent(event).downloadAction(downloadId, action);
});
electron_1.ipcMain.handle('hermes-desktop:browser-take-over', (event, tabId) => {
    browserForEvent(event);
    browserBroker?.revokeTab(String(tabId || ''));
    return true;
});
electron_1.ipcMain.handle('hermes-desktop:browser-annotate', (event, tabId, mode) => {
    if (mode !== 'element' && mode !== 'region')
        throw new Error('Invalid browser annotation mode');
    const manager = browserForEvent(event);
    browserBroker?.revokeTab(String(tabId || ''));
    return manager.annotate(String(tabId || ''), mode);
});
electron_1.ipcMain.handle('hermes-desktop:browser-cancel-annotation', (event, tabId) => browserForEvent(event).cancelAnnotation(String(tabId || '')));
electron_1.ipcMain.handle('hermes-desktop:browser-update-annotation-note', (event, tabId, marker, note) => {
    const value = Number(marker);
    if (!Number.isSafeInteger(value) || value < 1)
        throw new Error('Invalid browser annotation marker');
    return browserForEvent(event).updateAnnotationNote(String(tabId || ''), value, String(note || '').slice(0, 500));
});
electron_1.ipcMain.handle('hermes-desktop:browser-capture-annotations', (event, tabId) => browserForEvent(event).captureAnnotations(String(tabId || '')));
electron_1.ipcMain.handle('hermes-desktop:browser-clear-annotations', (event, tabId) => browserForEvent(event).clearAnnotations(String(tabId || '')));
electron_1.ipcMain.handle('hermes-desktop:browser-remove-annotation', (event, tabId, marker) => browserForEvent(event).removeAnnotation(String(tabId || ''), Number(marker)));
electron_1.ipcMain.handle('hermes-desktop:select-runtime-directory', async (event, defaultPath) => {
    requireDesktopUpdaterSender(event);
    if (activeRemoteServerUrl)
        throw new Error('Runtime directories belong to the remote host');
    const options = {
        properties: ['openDirectory'],
        defaultPath: typeof defaultPath === 'string' && defaultPath.trim()
            ? defaultPath.trim()
            : (0, paths_1.runtimeStorageRoot)(),
    };
    const result = mainWindow && !mainWindow.isDestroyed()
        ? await electron_1.dialog.showOpenDialog(mainWindow, options)
        : await electron_1.dialog.showOpenDialog(options);
    return result.canceled ? null : result.filePaths[0] || null;
});
electron_1.ipcMain.handle('hermes-desktop:get-window-state', event => {
    return windowState(electron_1.BrowserWindow.fromWebContents(event.sender));
});
electron_1.ipcMain.handle('hermes-desktop:window-control', (event, action) => {
    const target = electron_1.BrowserWindow.fromWebContents(event.sender);
    if (action !== 'minimize' && action !== 'toggle-maximize' && action !== 'close')
        return windowState(target);
    return handleWindowControl(target, action);
});
electron_1.ipcMain.handle('hermes-desktop:get-pet-window-state', () => petWindowState());
electron_1.ipcMain.handle('hermes-desktop:set-pet-window-bounds', (_event, bounds) => {
    const nextBounds = sanitizePetWindowBounds(bounds);
    if (!nextBounds)
        return petWindowState();
    const target = ensurePetWindow();
    target.setBounds(nextBounds, false);
    return petWindowState();
});
electron_1.ipcMain.handle('hermes-desktop:set-pet-window-visible', async (_event, visible) => {
    if (visible === false) {
        if (!petWindow || petWindow.isDestroyed())
            return petWindowState();
        petWindow.hide();
        return petWindowState();
    }
    const fromPetWindow = !!petWindow && !petWindow.isDestroyed() && _event.sender === petWindow.webContents;
    await loadPetWindowRoute();
    const target = ensurePetWindow();
    if (!fromPetWindow)
        target.webContents.send(PET_WINDOW_REFRESH_CHANNEL);
    target.showInactive();
    return petWindowState();
});
function resolveNotificationIcon(icon) {
    if (typeof icon !== 'string')
        return (0, paths_1.desktopIcon)();
    const normalized = icon.trim().replace(/^\/+/, '');
    if (!normalized || normalized.includes('..'))
        return (0, paths_1.desktopIcon)();
    const candidates = [
        (0, node_path_1.join)((0, paths_1.webuiDir)(), 'dist', 'client', normalized),
        (0, node_path_1.join)((0, paths_1.webuiDir)(), 'dist', normalized),
        (0, node_path_1.join)((0, paths_1.webuiDir)(), 'packages', 'client', 'public', normalized),
        (0, node_path_1.join)((0, paths_1.webuiDir)(), normalized),
    ];
    return candidates.find(candidate => (0, node_fs_1.existsSync)(candidate)) || (0, paths_1.desktopIcon)();
}
function safeNotificationClickUrl(value) {
    if (typeof value !== 'string')
        return null;
    return (value === '/person' || value.startsWith('/hermes/')) && !value.includes('..') && !value.includes('\\') ? value : null;
}
electron_1.ipcMain.handle('hermes-desktop:notify-completion', (_event, payload) => {
    const supported = electron_1.Notification.isSupported();
    if (!supported) {
        console.warn('[desktop-notification] Electron notifications are not supported on this system');
        return false;
    }
    const title = typeof payload?.title === 'string' && payload.title.trim()
        ? payload.title.trim()
       : 'Panda Studio';
    const body = typeof payload?.body === 'string' ? payload.body.trim().slice(0, 240) : '';
    const icon = resolveNotificationIcon(payload?.icon);
    const clickUrl = safeNotificationClickUrl(payload?.clickUrl);
    const notification = new electron_1.Notification({
        title,
        body,
        icon,
        silent: false,
    });
    activeNotifications.add(notification);
    const releaseNotification = () => {
        activeNotifications.delete(notification);
    };
    notification.on('click', () => {
        releaseNotification();
        if (clickUrl && mainWindow && !mainWindow.isDestroyed()) {
            const target = webUiHashUrl(clickUrl);
            if (target) {
                void mainWindow.loadURL(target)
                    .catch(error => console.warn('[desktop-notification] failed to open notification target', error))
                    .finally(showMainWindow);
            }
            else
                showMainWindow();
            return;
        }
        showMainWindow();
    });
    notification.on('close', releaseNotification);
    notification.on('failed', (_event, error) => {
        console.warn('[desktop-notification] notification failed', error);
        releaseNotification();
    });
    notification.show();
    return true;
});
electron_1.ipcMain.handle('hermes-desktop:retry-bootstrap', async (_event, source) => {
    if (serverUrl) {
        await mainWindow?.loadURL(mainRouteUrl() || serverUrl);
        return;
    }
    const selectedSource = source === 'cf' || source === 'github' ? source : undefined;
    await mainWindow?.loadURL(splashHtml((0, desktop_i18n_1.t)('runtime.downloading')));
    await bootstrap(selectedSource);
});
let installationCoordinator = null;
async function runDesktopApp() {
    if (QUIT_EXISTING) {
        // The installer waits for this control process. It must notify the
        // existing instance without joining or recovering the installation.
        electron_1.app.requestSingleInstanceLock({ quit: true });
        quitApp();
        return;
    }
    installationCoordinator = new installation_coordinator_1.InstallationCoordinator(process.execPath);
    try {
        installationCoordinator.register(electron_1.app.getVersion());
    }
    catch (error) {
        if (!(error instanceof Error) || error.message !== 'DESKTOP_INSTALLATION_IN_PROGRESS')
            throw error;
        await electron_1.app.whenReady();
        const choice = await electron_1.dialog.showMessageBox({ type: 'warning', title:'Panda Studio',
            message: (0, desktop_i18n_1.t)('update.interrupted'), buttons: [(0, desktop_i18n_1.t)('common.cancel'), (0, desktop_i18n_1.t)('update.recoverInterrupted')], defaultId: 0, cancelId: 0 });
        if (choice.response !== 1) {
            electron_1.app.quit();
            return;
        }
        installationCoordinator.recoverInterruptedInstall();
        installationCoordinator.register(electron_1.app.getVersion());
    }
    electron_1.app.once('will-quit', () => installationCoordinator?.release());
    pendingProviderImport = (0, provider_import_1.providerImportFromArgs)(process.argv);
    electron_1.app.on('open-url', (event, url) => {
        const data = (0, provider_import_1.providerImportPayload)(url);
        if (!data)
            return;
        event.preventDefault();
        pendingProviderImport = data;
        if (electron_1.app.isReady() && (!mainWindow || mainWindow.isDestroyed()))
            void createWindow();
        else
            void openPendingProviderImport();
    });
    (0, webui_server_1.setWebUiRestartRequestHandler)(() => {
        // Leave enough time for the authenticated relay HTTP request to flush its 202 response.
        scheduleAppRestart(250);
    });
    (0, webui_server_1.setWebUiUnexpectedExitHandler)(details => {
        void recoverUnexpectedWebUiExit(details);
    });
    const gotLock = electron_1.app.requestSingleInstanceLock();
    if (!gotLock) {
        quitApp();
        return;
    }
    electron_1.app.on('second-instance', (_event, argv, _workingDirectory, additionalData) => {
        if (argv.includes('--quit') || hasQuitRequest(additionalData)) {
            quitApp();
            return;
        }
        const data = (0, provider_import_1.providerImportFromArgs)(argv);
        if (data) {
            pendingProviderImport = data;
            void openPendingProviderImport();
        }
        showMainWindow();
    });
    // Preserve Electron's same-userData delivery of --quit and provider imports.
    // The device guard additionally deduplicates different userData directories.
    const releaseDevice = await (0, device_window_owner_1.ownDeviceWindow)((0, device_window_owner_1.deviceWindowEndpoint)(process.env.EKKO_STUDIO_DEVICE_ROOT || (0, paths_1.webUiHome)(), activeRemoteServerUrl), () => { if (mainWindow)
        showMainWindow();
    else
        electron_1.app.once('browser-window-created', () => setTimeout(showMainWindow, 100)); });
    if (!releaseDevice) {
        electron_1.app.quit();
        return;
    }
    electron_1.app.once('will-quit', releaseDevice);
    electron_1.app.whenReady().then(async () => {
        if (electron_1.app.isPackaged && !process.env[device_instance_1.DEVICE_INSTANCE_ENV]) {
            try {
                if (!electron_1.app.setAsDefaultProtocolClient(provider_import_1.PROVIDER_IMPORT_SCHEME)) {
                    console.warn('[desktop] provider import protocol registration was unavailable');
                }
            }
            catch {
                console.warn('[desktop] provider import protocol registration failed');
            }
        }
        // Drop the default File/Edit/View/Window menu on Windows/Linux. The web
        // UI provides its own in-page controls, so the native menu bar is just
        // visual clutter. macOS keeps a menu (system requirement) but Electron's
        // default is fine there.
        if (process.platform !== 'darwin')
            electron_1.Menu.setApplicationMenu(null);
        try {
            if (!process.env[device_instance_1.DEVICE_INSTANCE_ENV])
                (0, login_item_migration_1.migrateWindowsLoginItem)(electron_1.app, APP_USER_MODEL_ID);
        }
        catch (error) {
            console.warn('[desktop] failed to migrate the Windows login item:', error);
        }
        try {
            if (!process.env[device_instance_1.DEVICE_INSTANCE_ENV])
                (0, login_item_settings_1.refreshLinuxLoginItem)(electron_1.app);
        }
        catch (error) {
            console.warn('[desktop] failed to refresh the Linux login item:', error);
        }
        installMicrophonePermissionHandler();
        createTray();
        await createWindow();
        if (!process.env[device_instance_1.DEVICE_INSTANCE_ENV])
            screenshotShortcut.restore((0, screenshot_platform_1.screenshotEnvironment)().hideWindows);
        void (0, screenshot_windows_1.warmScreenshotEditor)().catch(error => console.warn('[screenshot] could not preload editor:', error));
        electron_1.app.once('will-quit', screenshot_windows_1.disposeScreenshotOverlays);
        electron_1.app.once('will-quit', () => screenshotShortcut.dispose());
        await initializeDesktopBrowser().catch(error => {
            console.error('[desktop-browser] failed to initialize:', error);
        });
        void bootstrap();
        if (!process.env[device_instance_1.DEVICE_INSTANCE_ENV])
            (0, updater_1.initAutoUpdater)({
                acquireInstall: targetVersion => {
                    if (!installationCoordinator)
                        throw new Error('Desktop installation coordination is unavailable');
                    try {
                        return installationCoordinator.beginInstall(targetVersion);
                    }
                    catch (error) {
                        if (error instanceof Error && error.message === 'DESKTOP_OTHER_DEVICE_WINDOWS_OPEN')
                            throw new Error((0, desktop_i18n_1.t)('update.otherDevicesOpen'));
                        throw error;
                    }
                },
                beforeQuitAndInstall: prepareAppShutdown,
                onInstallFailure: async () => {
                    await prepareAppShutdown();
                    electron_1.app.relaunch();
                    appLifecycle.finalizeExit(0);
                },
                onStateChange: broadcastDesktopUpdateState,
                onShowProgress: showMainWindow,
            });
        electron_1.app.on('activate', () => {
            if (!mainWindow || mainWindow.isDestroyed()) {
                void createWindow();
            }
            else if (mainWindow) {
                showMainWindow();
            }
        });
    }).catch(error => {
        console.error('[desktop] failed during Electron startup:', error);
        electron_1.dialog.showErrorBox('Panda Studio',String(error instanceof Error ? error.message : error));
        quitApp();
    });
    electron_1.app.on('window-all-closed', () => {
        if (appLifecycle.isQuitting && process.platform !== 'darwin')
            electron_1.app.quit();
    });
    electron_1.app.on('before-quit', async (e) => {
        if (!appLifecycle.isQuitting && process.platform !== 'darwin') {
            e.preventDefault();
            mainWindow?.hide();
            updateTrayMenu();
            return;
        }
        e.preventDefault();
        try {
            await prepareAppShutdown();
        }
        finally {
            appLifecycle.finalizeExit(0);
        }
    });
}
const hermesCliArgs = (0, hermes_cli_1.parseHermesCliArgs)(process.argv);
if (hermesCliArgs) {
    (0, hermes_cli_1.runBundledHermesCli)(hermesCliArgs)
        .then(code => electron_1.app.exit(code))
        .catch(err => {
        console.error(`Failed to run bundled Hermes CLI: ${err instanceof Error ? err.message : String(err)}`);
        electron_1.app.exit(1);
    });
}
else {
    void runDesktopApp().catch(error => { console.error(error); electron_1.app.quit(); });
}
//# sourceMappingURL=index.js.map