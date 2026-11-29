"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InstallationCoordinator = void 0;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const node_crypto_1 = require("node:crypto");
const node_os_1 = require("node:os");
const node_sqlite_1 = require("node:sqlite");
const alive = (pid) => {
    if (!Number.isSafeInteger(pid) || pid < 1)
        return true;
    try {
        process.kill(pid, 0);
        return true;
    }
    catch (e) {
        return e.code !== 'ESRCH';
    }
};
/** SQLite owns the short transaction lock; killed processes cannot strand it. */
class InstallationCoordinator {
    db;
    installing = false;
    constructor(executable, root = (0, node_path_1.join)((0, node_os_1.homedir)(), '.ekko-desktop-installations')) {
        const canonical = (0, node_fs_1.realpathSync)(executable);
        const directory = (0, node_path_1.join)(root, (0, node_crypto_1.createHash)('sha256').update(canonical).digest('hex'));
        (0, node_fs_1.mkdirSync)(directory, { recursive: true, mode: 0o700 });
        this.db = new node_sqlite_1.DatabaseSync((0, node_path_1.join)(directory, 'coordination.sqlite'));
        this.db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS members(pid INTEGER PRIMARY KEY); CREATE TABLE IF NOT EXISTS installation(id INTEGER PRIMARY KEY CHECK(id=1), pid INTEGER NOT NULL, version TEXT NOT NULL);');
    }
    transaction(operation) {
        this.db.exec('BEGIN IMMEDIATE');
        try {
            const value = operation();
            this.db.exec('COMMIT');
            return value;
        }
        catch (error) {
            this.db.exec('ROLLBACK');
            throw error;
        }
    }
    members() {
        return this.db.prepare('SELECT pid FROM members').all().flatMap(row => {
            const pid = Number(row.pid);
            if (alive(pid))
                return [pid];
            this.db.prepare('DELETE FROM members WHERE pid=?').run(pid);
            return [];
        });
    }
    register(installedVersion) {
        this.transaction(() => {
            const record = this.db.prepare('SELECT pid,version FROM installation WHERE id=1').get();
            if (record) {
                if (record.version === installedVersion && !alive(Number(record.pid)))
                    this.db.exec('DELETE FROM installation');
                else
                    throw new Error('DESKTOP_INSTALLATION_IN_PROGRESS');
            }
            this.members();
            this.db.prepare('INSERT OR IGNORE INTO members VALUES(?)').run(process.pid);
        });
    }
    /** Only call following explicit user confirmation; never time out an installer. */
    recoverInterruptedInstall() {
        this.transaction(() => {
            const record = this.db.prepare('SELECT pid FROM installation WHERE id=1').get();
            if (record && alive(Number(record.pid)))
                throw new Error('DESKTOP_INSTALLATION_IN_PROGRESS');
            this.db.exec('DELETE FROM installation');
        });
    }
    beginInstall(targetVersion) {
        this.transaction(() => {
            if (this.members().some(pid => pid !== process.pid))
                throw new Error('DESKTOP_OTHER_DEVICE_WINDOWS_OPEN');
            this.db.prepare('INSERT INTO installation VALUES(1,?,?)').run(process.pid, targetVersion);
            this.installing = true;
        });
        return () => this.transaction(() => {
            if (this.installing) {
                this.db.exec('DELETE FROM installation');
                this.installing = false;
            }
        });
    }
    close() { this.db.close(); }
    release() {
        this.db.prepare('DELETE FROM members WHERE pid=?').run(process.pid);
        this.db.close();
    }
}
exports.InstallationCoordinator = InstallationCoordinator;
//# sourceMappingURL=installation-coordinator.js.map