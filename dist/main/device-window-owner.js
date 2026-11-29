"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deviceWindowEndpoint = deviceWindowEndpoint;
exports.focusDeviceWindow = focusDeviceWindow;
exports.ownDeviceWindow = ownDeviceWindow;
const node_crypto_1 = require("node:crypto");
const node_net_1 = require("node:net");
const node_fs_1 = require("node:fs");
const node_os_1 = require("node:os");
const node_path_1 = require("node:path");
const node_sqlite_1 = require("node:sqlite");
function deviceWindowEndpoint(root, url) {
    const key = (0, node_crypto_1.createHash)('sha256').update(JSON.stringify([root, url])).digest('hex').slice(0, 40);
    return process.platform === 'win32' ? `\\\\.\\pipe\\ekko-device-${key}` : (0, node_path_1.join)(process.platform === 'darwin' ? '/tmp' : (0, node_os_1.tmpdir)(), `ekko-device-${key}.sock`);
}
async function focusDeviceWindow(endpoint) {
    return new Promise(resolve => {
        const socket = (0, node_net_1.createConnection)(endpoint);
        const timer = setTimeout(() => { socket.destroy(); resolve(false); }, 1500);
        socket.on('error', () => { clearTimeout(timer); resolve(false); });
        socket.on('connect', () => socket.write('focus\n'));
        socket.on('data', data => { clearTimeout(timer); socket.destroy(); resolve(String(data).trim() === 'ok'); });
    });
}
/** Hold an OS-backed SQLite transaction for the owner lifetime. Every binder
 * uses the same guard, so recovery cannot unlink a newly bound live socket.
 * Crash/kill rolls back the transaction automatically, without stale directories.
 */
async function ownDeviceWindow(endpoint, focus) {
    const locks = (0, node_path_1.join)((0, node_os_1.homedir)(), '.ekko-desktop-owners');
    (0, node_fs_1.mkdirSync)(locks, { recursive: true, mode: 0o700 });
    const lockPath = (0, node_path_1.join)(locks, (0, node_crypto_1.createHash)('sha256').update(endpoint).digest('hex') + '.sqlite');
    const db = new node_sqlite_1.DatabaseSync(lockPath);
    db.exec('PRAGMA busy_timeout=100');
    let acquired = false;
    try {
        db.exec('BEGIN EXCLUSIVE');
        acquired = true;
    }
    catch (error) {
        db.close();
        if (!/locked|busy/i.test(String(error)))
            throw error;
        if (await focusDeviceWindow(endpoint))
            return null;
        // Owner may be between acquiring its lock and binding its endpoint.
        for (let retry = 0; retry < 10; retry++) {
            await new Promise(resolve => setTimeout(resolve, 100));
            if (await focusDeviceWindow(endpoint))
                return null;
        }
        throw new Error('Device window owner is starting or unavailable; retry');
    }
    let released = false;
    const releaseLock = () => {
        if (released)
            return;
        released = true;
        if (acquired)
            db.exec('ROLLBACK');
        db.close();
    };
    const server = (0, node_net_1.createServer)(socket => {
        socket.setTimeout(1500, () => socket.destroy());
        socket.once('data', data => {
            if (String(data).trim() === 'focus') {
                focus();
                socket.end('ok\n');
            }
            else
                socket.destroy();
        });
    });
    try {
        if (process.platform !== 'win32') {
            let old;
            try {
                old = (0, node_fs_1.lstatSync)(endpoint);
            }
            catch (e) {
                if (e.code !== 'ENOENT')
                    throw e;
            }
            if (old) {
                if (!old.isSocket() || (process.getuid && old.uid !== process.getuid()))
                    throw new Error('Unexpected device socket owner');
                // This supports upgrading a previous candidate that had no SQLite guard.
                if (await focusDeviceWindow(endpoint)) {
                    releaseLock();
                    return null;
                }
                const refused = await new Promise(resolve => {
                    const probe = (0, node_net_1.createConnection)(endpoint);
                    probe.once('connect', () => { probe.destroy(); resolve(false); });
                    probe.once('error', (e) => resolve(e.code === 'ECONNREFUSED'));
                    probe.setTimeout(1500, () => { probe.destroy(); resolve(false); });
                });
                if (!refused)
                    throw new Error('Existing device socket is unavailable');
                const current = (0, node_fs_1.lstatSync)(endpoint);
                if (current.dev !== old.dev || current.ino !== old.ino)
                    throw new Error('Device socket changed during recovery');
                (0, node_fs_1.unlinkSync)(endpoint);
            }
        }
        await new Promise((resolve, reject) => { server.once('error', reject); server.listen(endpoint, resolve); });
        if (process.platform !== 'win32')
            (0, node_fs_1.chmodSync)(endpoint, 0o600);
        server.on('error', () => { });
        let closing = false;
        return () => {
            if (closing)
                return;
            closing = true;
            server.close(releaseLock);
        };
    }
    catch (error) {
        server.close();
        releaseLock();
        throw error;
    }
}
//# sourceMappingURL=device-window-owner.js.map