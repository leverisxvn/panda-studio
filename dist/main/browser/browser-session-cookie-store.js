"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BrowserSessionCookieStore = void 0;
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const SNAPSHOT_SCHEMA = 1;
const SNAPSHOT_FILE = '.hermes-session-cookies.json';
const LEGACY_ENCRYPTED_SNAPSHOT_FILE = '.hermes-session-cookies.enc';
const MAX_SNAPSHOT_BYTES = 4 * 1024 * 1024;
function isSameSite(value) {
    return value === 'unspecified' || value === 'no_restriction' || value === 'lax' || value === 'strict';
}
function storedCookie(value) {
    if (!value || typeof value !== 'object')
        return null;
    const cookie = value;
    if (typeof cookie.name !== 'string' || typeof cookie.value !== 'string' || typeof cookie.domain !== 'string')
        return null;
    if (typeof cookie.path !== 'string' || !isSameSite(cookie.sameSite))
        return null;
    return {
        name: cookie.name,
        value: cookie.value,
        domain: cookie.domain,
        path: cookie.path,
        hostOnly: cookie.hostOnly === true,
        httpOnly: cookie.httpOnly === true,
        secure: cookie.secure === true,
        sameSite: cookie.sameSite,
        ...(typeof cookie.expirationDate === 'number' && Number.isFinite(cookie.expirationDate)
            ? { expirationDate: cookie.expirationDate }
            : {}),
    };
}
function cookieDetails(cookie) {
    if (cookie.expirationDate !== undefined && cookie.expirationDate <= Date.now() / 1_000)
        return null;
    const hostname = cookie.domain.trim().replace(/^\./, '');
    if (!hostname)
        return null;
    const path = cookie.path.startsWith('/') ? cookie.path : '/';
    let url;
    try {
        url = new URL(`${cookie.secure ? 'https' : 'http'}://${hostname}${path}`).toString();
    }
    catch {
        return null;
    }
    return {
        url,
        name: cookie.name,
        value: cookie.value,
        ...(cookie.hostOnly ? {} : { domain: cookie.domain }),
        path,
        secure: cookie.secure,
        httpOnly: cookie.httpOnly,
        sameSite: cookie.sameSite,
        ...(cookie.expirationDate === undefined ? {} : { expirationDate: cookie.expirationDate }),
    };
}
class BrowserSessionCookieStore {
    filePath(sessionPath) {
        return (0, node_path_1.join)(sessionPath, SNAPSHOT_FILE);
    }
    async restore(sessionPath, cookies) {
        const pathname = this.filePath(sessionPath);
        let serialized;
        try {
            const info = await (0, promises_1.stat)(pathname);
            if (info.size > MAX_SNAPSHOT_BYTES)
                throw new Error('Session cookie snapshot is too large');
            serialized = await (0, promises_1.readFile)(pathname, 'utf8');
        }
        catch (error) {
            if (error.code === 'ENOENT')
                return { restored: 0, failed: 0 };
            throw error;
        }
        const snapshot = JSON.parse(serialized);
        if (snapshot.schema !== SNAPSHOT_SCHEMA || !Array.isArray(snapshot.cookies)) {
            throw new Error('Session cookie snapshot has an unsupported format');
        }
        const details = snapshot.cookies.map(storedCookie).filter((cookie) => cookie !== null)
            .map(cookieDetails).filter((cookie) => cookie !== null);
        const results = await Promise.allSettled(details.map(cookie => cookies.set(cookie)));
        return {
            restored: results.filter(result => result.status === 'fulfilled').length,
            failed: results.filter(result => result.status === 'rejected').length,
        };
    }
    async persist(sessionPath, cookies) {
        const current = await cookies.get({});
        const sessionCookies = current.filter(cookie => !!cookie.domain).map(cookie => ({
            name: cookie.name,
            value: cookie.value,
            domain: cookie.domain || '',
            path: cookie.path || '/',
            hostOnly: cookie.hostOnly === true,
            httpOnly: cookie.httpOnly === true,
            secure: cookie.secure === true,
            sameSite: cookie.sameSite,
            ...(typeof cookie.expirationDate === 'number' && Number.isFinite(cookie.expirationDate)
                ? { expirationDate: cookie.expirationDate }
                : {}),
        }));
        const pathname = this.filePath(sessionPath);
        await (0, promises_1.rm)((0, node_path_1.join)(sessionPath, LEGACY_ENCRYPTED_SNAPSHOT_FILE), { force: true });
        if (sessionCookies.length === 0) {
            await (0, promises_1.rm)(pathname, { force: true });
            return;
        }
        const tempPath = `${pathname}.${process.pid}.tmp`;
        await (0, promises_1.mkdir)(sessionPath, { recursive: true, mode: 0o700 });
        try {
            await (0, promises_1.writeFile)(tempPath, `${JSON.stringify({
                schema: SNAPSHOT_SCHEMA,
                cookies: sessionCookies,
            })}\n`, { mode: 0o600 });
            await (0, promises_1.rename)(tempPath, pathname);
            await (0, promises_1.chmod)(pathname, 0o600);
        }
        catch (error) {
            await (0, promises_1.rm)(tempPath, { force: true }).catch(() => undefined);
            throw error;
        }
    }
    async clear(sessionPath) {
        await Promise.all([
            (0, promises_1.rm)(this.filePath(sessionPath), { force: true }),
            (0, promises_1.rm)((0, node_path_1.join)(sessionPath, LEGACY_ENCRYPTED_SNAPSHOT_FILE), { force: true }),
        ]);
    }
}
exports.BrowserSessionCookieStore = BrowserSessionCookieStore;
//# sourceMappingURL=browser-session-cookie-store.js.map