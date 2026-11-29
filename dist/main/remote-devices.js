"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DesktopRemoteDevices = void 0;
const node_crypto_1 = require("node:crypto");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const remote_server_1 = require("./remote-server");
function fail(code) {
    throw new Error(`REMOTE_DEVICE_${code}`);
}
// Desktop-owned state: never store this list or local credentials on a remote server.
class DesktopRemoteDevices {
    options;
    file;
    settings;
    switching = false;
    constructor(options) {
        this.options = options;
        this.file = (0, node_path_1.join)(options.home, remote_server_1.REMOTE_SERVER_SETTINGS_NAME);
        this.settings = this.read();
        // Import the legacy single URL and the current environment override, so both
        // remain available after the first switch back to the local device.
        for (const url of [this.settings.serverUrl, options.activeServerUrl]) {
            if (url && !this.settings.devices.some(device => device.serverUrl === url)) {
                this.settings.devices.push({ id: (0, node_crypto_1.randomUUID)(), name: new URL(url).host, serverUrl: url });
            }
        }
    }
    read() {
        let raw;
        try {
            raw = (0, node_fs_1.readFileSync)(this.file, 'utf8');
        }
        catch (error) {
            if (error.code === 'ENOENT')
                return { serverUrl: null, devices: [] };
            return fail('LOAD_FAILED');
        }
        try {
            const data = JSON.parse(raw);
            if (!data || typeof data !== 'object' || Array.isArray(data))
                return fail('LOAD_FAILED');
            const devices = [];
            if (data.devices !== undefined && !Array.isArray(data.devices))
                return fail('LOAD_FAILED');
            for (const device of data.devices || []) {
                const serverUrl = (0, remote_server_1.normalizeRemoteServerUrl)(device?.serverUrl);
                if (!serverUrl || typeof device.id !== 'string' || !device.id
                    || typeof device.name !== 'string' || !device.name.trim()
                    || devices.some(row => row.id === device.id || row.serverUrl === serverUrl))
                    return fail('LOAD_FAILED');
                devices.push({ id: device.id, name: device.name, serverUrl });
            }
            return { devices, serverUrl: (0, remote_server_1.normalizeRemoteServerUrl)(data.serverUrl) };
        }
        catch {
            return fail('LOAD_FAILED');
        }
    }
    persist(settings) {
        const temporary = `${this.file}.${(0, node_crypto_1.randomUUID)()}.tmp`;
        try {
            (0, node_fs_1.mkdirSync)((0, node_path_1.dirname)(this.file), { recursive: true, mode: 0o700 });
            (0, node_fs_1.writeFileSync)(temporary, `${JSON.stringify(settings, null, 2)}\n`, { mode: 0o600, flag: 'wx' });
            (0, node_fs_1.renameSync)(temporary, this.file);
            this.settings = settings;
        }
        catch {
            return fail('SAVE_FAILED');
        }
        finally {
            try {
                (0, node_fs_1.rmSync)(temporary, { force: true });
            }
            catch { /* preserve the original persistence error */ }
        }
    }
    state() {
        return {
            devices: this.settings.devices.map(device => ({ ...device })),
            activeDeviceId: this.settings.devices.find(device => device.serverUrl === this.options.activeServerUrl)?.id ?? null,
            activeServerUrl: this.options.activeServerUrl,
        };
    }
    add(input) {
        if (this.switching)
            return fail('BUSY');
        const value = input;
        const name = typeof value?.name === 'string' ? value.name.trim() : '';
        if (!name || name.length > 80)
            return fail('INVALID_NAME');
        const serverUrl = (0, remote_server_1.normalizeRemoteServerUrl)(value?.serverUrl);
        if (!serverUrl || serverUrl.length > 2048)
            return fail('INVALID_URL');
        const parsed = new URL(value.serverUrl);
        if (parsed.username || parsed.password)
            return fail('INVALID_URL');
        (0, remote_server_1.requireRemoteServerRootUrl)(serverUrl);
        if (this.settings.devices.some(device => device.serverUrl === serverUrl))
            return fail('DUPLICATE');
        if (this.settings.devices.length >= 50)
            return fail('LIMIT');
        this.persist({ ...this.settings, devices: [...this.settings.devices, { id: (0, node_crypto_1.randomUUID)(), name, serverUrl }] });
        return this.state();
    }
    remove(id) {
        if (this.switching)
            return fail('BUSY');
        const device = this.settings.devices.find(row => row.id === id);
        if (!device)
            return fail('NOT_FOUND');
        if (device.serverUrl === this.options.activeServerUrl)
            return fail('ACTIVE');
        const devices = this.settings.devices.filter(row => row !== device);
        this.persist({ devices, serverUrl: this.settings.serverUrl === device.serverUrl ? null : this.settings.serverUrl });
        return this.state();
    }
    async openInNewInstance(id) {
        if (this.switching)
            return fail('BUSY');
        const device = id === null ? null : this.settings.devices.find(row => row.id === id);
        if (device === undefined)
            return fail('NOT_FOUND');
        if (!this.options.openInstance)
            return fail('RESTART_FAILED');
        const url = device?.serverUrl ?? null;
        if (url) {
            (0, remote_server_1.requireRemoteServerRootUrl)(url);
            try {
                await this.options.checkReady(url);
            }
            catch {
                return fail('UNREACHABLE');
            }
        }
        try {
            await this.options.openInstance(url, this.state().devices);
        }
        catch {
            return fail('RESTART_FAILED');
        }
    }
    async switchTo(id) {
        if (this.switching)
            return fail('BUSY');
        const device = id === null ? null : this.settings.devices.find(row => row.id === id);
        if (device === undefined)
            return fail('NOT_FOUND');
        const serverUrl = device?.serverUrl ?? null;
        if (serverUrl === this.options.activeServerUrl)
            return;
        if (this.options.focusInstance && await this.options.focusInstance(serverUrl))
            return 'focused';
        // A fixed device process must not mutate its identity directory into a
        // different device. Route to that device owner instead.
        if (this.options.immutableDevice) {
            await this.openInNewInstance(id);
            return 'focused';
        }
        if (serverUrl)
            (0, remote_server_1.requireRemoteServerRootUrl)(serverUrl);
        this.switching = true;
        try {
            if (serverUrl) {
                try {
                    await this.options.checkReady(serverUrl);
                }
                catch {
                    return fail('UNREACHABLE');
                }
            }
            const previous = this.settings;
            const envOverride = this.options.env[remote_server_1.REMOTE_SERVER_URL_ENV];
            this.persist({ ...this.settings, serverUrl });
            // A one-off environment launch must not pin the next UI-requested restart
            // to the old server. Fresh automated launches can still override the file.
            delete this.options.env[remote_server_1.REMOTE_SERVER_URL_ENV];
            try {
                if (!this.options.restart())
                    return fail('RESTART_FAILED');
            }
            catch (error) {
                if (envOverride !== undefined)
                    this.options.env[remote_server_1.REMOTE_SERVER_URL_ENV] = envOverride;
                this.persist(previous);
                throw error;
            }
        }
        catch (error) {
            this.switching = false;
            throw error;
        }
    }
}
exports.DesktopRemoteDevices = DesktopRemoteDevices;
//# sourceMappingURL=remote-devices.js.map