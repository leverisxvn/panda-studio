"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isTrustedDesktopAppUrl = isTrustedDesktopAppUrl;
exports.normalizeExternalHttpUrl = normalizeExternalHttpUrl;
function isTrustedDesktopAppUrl(url, webUiUrl) {
    if (!webUiUrl)
        return false;
    try {
        const candidate = new URL(url);
        const webUi = new URL(webUiUrl);
        if (webUi.protocol !== 'http:' && webUi.protocol !== 'https:')
            return false;
        if (candidate.protocol !== webUi.protocol)
            return false;
        return candidate.origin === webUi.origin;
    }
    catch {
        return false;
    }
}
function normalizeExternalHttpUrl(url) {
    if (typeof url !== 'string')
        return null;
    const trimmed = url.trim();
    if (!trimmed)
        return null;
    try {
        const candidate = new URL(trimmed);
        if (candidate.protocol !== 'http:' && candidate.protocol !== 'https:')
            return null;
        return candidate.href;
    }
    catch {
        return null;
    }
}
//# sourceMappingURL=window-open-policy.js.map