"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getOpenAtLogin = getOpenAtLogin;
exports.setOpenAtLogin = setOpenAtLogin;
exports.refreshLinuxLoginItem = refreshLinuxLoginItem;
const node_fs_1 = require("node:fs");
const node_os_1 = require("node:os");
const node_path_1 = require("node:path");
const AUTOSTART_FILENAME = 'com.hermeswebui.studio.desktop';
const MANAGED_KEY='X-Panda-Studio-Autostart'; 
function autostartPath(options) {
    const configHome = (options.env ?? process.env).XDG_CONFIG_HOME;
    const configDir = configHome && (0, node_path_1.isAbsolute)(configHome)
        ? configHome
        : (0, node_path_1.join)(options.homeDir ?? (0, node_os_1.homedir)(), '.config');
    return (0, node_path_1.join)(configDir, 'autostart', AUTOSTART_FILENAME);
}
function readAutostartEntry(options) {
    let contents;
    try {
        contents = (0, node_fs_1.readFileSync)(autostartPath(options), 'utf8');
    }
    catch (error) {
        if (error.code === 'ENOENT')
            return null;
        throw error;
    }
    const lines = contents.split(/\r?\n/);
    const keys = new Map();
    let inDesktopEntry = false;
    let execLine = -1;
    lines.forEach((rawLine, index) => {
        const line = rawLine.trim();
        if (line.startsWith('[')) {
            inDesktopEntry = line === '[Desktop Entry]';
        }
        else if (inDesktopEntry && !line.startsWith('#')) {
            const separator = line.indexOf('=');
            if (separator < 0)
                return;
            const key = line.slice(0, separator).trim();
            keys.set(key, line.slice(separator + 1).trim());
            if (key === 'Exec')
                execLine = index;
        }
    });
    return { lines, keys, execLine };
}
function isEnabled(entry) {
    return !!entry && entry.keys.get('Type') === 'Application'
        && !!entry.keys.get('Exec')
        && entry.keys.get('Hidden') !== 'true'
        && entry.keys.get('X-GNOME-Autostart-enabled') !== 'false';
}
function linuxExec(options) {
    const executable = (options.env ?? process.env).APPIMAGE || options.executablePath || process.execPath;
    if (!(0, node_path_1.isAbsolute)(executable) || /[\0\r\n=]/.test(executable)) {
        throw new Error('The login item requires an absolute executable path without line breaks or an equals sign.');
    }
    // Exec quoting is followed by desktop-entry string escaping, not shell quoting.
    // https://specifications.freedesktop.org/desktop-entry/latest/exec-variables.html
    const quoted = executable.replace(/(["`$\\])/g, '\\$1').replace(/%/g, '%%');
    // GIO validates the executable before expanding %% field codes. Keep a path
    // containing a literal percent in an argument so that validation can succeed.
    const launcher = executable.includes('%') ? '/usr/bin/env -- ' : '';
    return `${launcher}"${quoted.replace(/\\/g, '\\\\').replace(/\t/g, '\\t')}" --hidden`;
}
function writeAutostartEntry(options, contents) {
    const path = autostartPath(options);
    (0, node_fs_1.mkdirSync)((0, node_path_1.dirname)(path), { recursive: true });
    const temporaryPath = `${path}.${process.pid}.tmp`;
    try {
        (0, node_fs_1.writeFileSync)(temporaryPath, contents, { mode: 0o644 });
        (0, node_fs_1.renameSync)(temporaryPath, path);
    }
    finally {
        (0, node_fs_1.rmSync)(temporaryPath, { force: true });
    }
}
function nativeOptions(options) {
    return { path: options.executablePath ?? process.execPath, args: ['--hidden'] };
}
function getOpenAtLogin(app, options = {}) {
    if ((options.platform ?? process.platform) === 'linux') {
        return isEnabled(readAutostartEntry(options));
    }
    return app.getLoginItemSettings(nativeOptions(options)).openAtLogin;
}
function setOpenAtLogin(app, openAtLogin, options = {}) {
    if ((options.platform ?? process.platform) !== 'linux') {
        app.setLoginItemSettings({ ...nativeOptions(options), openAtLogin, openAsHidden: true });
        return;
    }
    if (!openAtLogin) {
        (0, node_fs_1.rmSync)(autostartPath(options), { force: true });
        return;
    }
    if (!app.isPackaged)
        throw new Error('Login items require a packaged Linux application.');
    const command = linuxExec(options);
    writeAutostartEntry(options, [
        '[Desktop Entry]',
        'Type=Application',
       'Name=Panda Studio',
        `Exec=${command}`,
        'Terminal=false',
        'StartupNotify=false',
        'X-GNOME-Autostart-enabled=true',
        `${MANAGED_KEY}=true`,
        '',
    ].join('\n'));
}
// AppImage updates may change the filename. Refresh only our enabled entry,
// preserving desktop settings and entries disabled outside the application.
function refreshLinuxLoginItem(app, options = {}) {
    if ((options.platform ?? process.platform) !== 'linux' || !app.isPackaged)
        return false;
    const entry = readAutostartEntry(options);
    if (!entry || !isEnabled(entry) || entry.keys.get(MANAGED_KEY) !== 'true')
        return false;
    const command = linuxExec(options);
    if (entry.keys.get('Exec') === command)
        return false;
    entry.lines[entry.execLine] = `Exec=${command}`;
    writeAutostartEntry(options, entry.lines.join('\n'));
    return true;
}
//# sourceMappingURL=login-item-settings.js.map