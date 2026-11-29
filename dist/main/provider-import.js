"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROVIDER_IMPORT_SCHEME = void 0;
exports.providerImportPayload = providerImportPayload;
exports.providerImportFromArgs = providerImportFromArgs;
exports.providerImportTarget = providerImportTarget;
exports.PROVIDER_IMPORT_SCHEME = 'ekko-studio';
/** Accept only our import route. Never log incoming links: they may carry keys. */
function providerImportPayload(link) {
    if (link.length > 33_000)
        return null;
    try {
        const url = new URL(link);
        if (url.protocol !== `${exports.PROVIDER_IMPORT_SCHEME}:` || url.hostname !== 'import'
            || url.pathname !== '/provider' || url.username || url.password || url.port || url.hash)
            return null;
        const keys = [...url.searchParams.keys()];
        const data = url.searchParams.get('data') || '';
        return keys.length === 1 && keys[0] === 'data' && data.length <= 32_768
            && /^[A-Za-z0-9_-]+$/.test(data) ? data : null;
    }
    catch {
        return null;
    }
}
function providerImportFromArgs(args) {
    for (const arg of args) {
        const data = providerImportPayload(arg);
        if (data)
            return data;
    }
    return null;
}
function providerImportTarget(serverUrl, data) {
    if (!data || data.length > 32_768 || !/^[A-Za-z0-9_-]+$/.test(data))
        throw new Error('Invalid provider import');
    const target = new URL(serverUrl);
    if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password)
        throw new Error('Invalid Studio address');
    // The configured server origin and subpath are never supplied by the link.
    target.hash = `/hermes/models?importProvider=${data}`;
    return target.toString();
}
//# sourceMappingURL=provider-import.js.map