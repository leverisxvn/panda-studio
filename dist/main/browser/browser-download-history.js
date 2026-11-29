"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BrowserDownloadHistory = void 0;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const node_crypto_1 = require("node:crypto");
const MAX_RECORDS = 2000;
const MAX_BYTES = 8 * 1024 * 1024;
/** Local to the Desktop device's browser state root, never the remote Web UI or a shared profile path. */
class BrowserDownloadHistory {
    root;
    file;
    constructor(root) {
        this.root = root;
        this.file = (0, node_path_1.join)(root, 'download-history.json');
    }
    load(profileIds) {
        let parsed;
        try {
            if ((0, node_fs_1.statSync)(this.file).size > MAX_BYTES)
                throw new Error('Download history is too large');
            parsed = JSON.parse((0, node_fs_1.readFileSync)(this.file, 'utf8'));
        }
        catch (error) {
            if (error.code !== 'ENOENT')
                console.warn('[desktop-browser] unable to read download history:', error);
            return [];
        }
        if (!parsed || typeof parsed !== 'object' || parsed.schema !== 1
            || !Array.isArray(parsed.records))
            return [];
        const result = [], seen = new Set();
        for (const entry of parsed.records.slice(0, MAX_RECORDS)) {
            if (!entry || typeof entry !== 'object')
                continue;
            const { download: value, identity } = entry;
            if (!value || typeof value !== 'object')
                continue;
            const d = value;
            if (typeof d.id !== 'string' || !d.id || d.id.length > 200 || seen.has(d.id)
                || !profileIds.has(d.profileId) || typeof d.fileName !== 'string' || d.fileName.length > 4096
                || typeof d.sourceUrl !== 'string' || d.sourceUrl.length > 16384
                || !['blocked', 'progressing', 'completed', 'cancelled', 'interrupted'].includes(d.state)
                || typeof d.startedAt !== 'string' || !Number.isFinite(Date.parse(d.startedAt))
                || !Number.isFinite(d.receivedBytes) || d.receivedBytes < 0 || !Number.isFinite(d.totalBytes) || d.totalBytes < 0
                || (d.savePath !== undefined && (typeof d.savePath !== 'string' || !(0, node_path_1.isAbsolute)(d.savePath))))
                continue;
            const record = { download: {
                    id: d.id, profileId: d.profileId, fileName: d.fileName, sourceUrl: d.sourceUrl,
                    savePath: d.savePath, receivedBytes: d.receivedBytes, totalBytes: d.totalBytes,
                    state: d.state === 'progressing' ? 'interrupted' : d.state, startedAt: d.startedAt,
                } };
            const i = identity;
            if (i && ['dev', 'ino', 'size', 'mtimeMs'].every(key => typeof i[key] === 'number'
                && Number.isFinite(i[key]))) {
                record.identity = { dev: i.dev, ino: i.ino, size: i.size, mtimeMs: i.mtimeMs };
            }
            // Without the original completion identity, no persisted path may acquire file-action authority.
            if (record.download.state === 'completed' && !record.identity)
                record.download.fileAvailable = false;
            seen.add(d.id);
            result.push(record);
        }
        return result;
    }
    save(downloads, identities) {
        const records = [];
        let bytes = 0;
        for (const d of downloads.slice(0, MAX_RECORDS)) {
            const identity = identities.get(d.id);
            const record = { download: { ...d }, identity: identity
                    ? { dev: identity.dev, ino: identity.ino, size: identity.size, mtimeMs: identity.mtimeMs } : undefined };
            const size = Buffer.byteLength(JSON.stringify(record));
            if (bytes + size > MAX_BYTES - 1024)
                break;
            bytes += size;
            records.push(record);
        }
        (0, node_fs_1.mkdirSync)(this.root, { recursive: true, mode: 0o700 });
        const temporary = `${this.file}.${(0, node_crypto_1.randomUUID)()}.tmp`;
        try {
            (0, node_fs_1.writeFileSync)(temporary, JSON.stringify({ schema: 1, records }), { mode: 0o600 });
            (0, node_fs_1.renameSync)(temporary, this.file);
            (0, node_fs_1.chmodSync)(this.file, 0o600);
        }
        finally {
            (0, node_fs_1.rmSync)(temporary, { force: true });
        }
    }
}
exports.BrowserDownloadHistory = BrowserDownloadHistory;
//# sourceMappingURL=browser-download-history.js.map