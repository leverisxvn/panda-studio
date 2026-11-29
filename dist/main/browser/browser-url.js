"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redactBrowserText = redactBrowserText;
exports.redactBrowserContent = redactBrowserContent;
exports.publicBrowserUrl = publicBrowserUrl;
exports.normalizeBrowserUrl = normalizeBrowserUrl;
exports.isBlockedBrowserHost = isBlockedBrowserHost;
exports.isAllowedBrowserRequest = isAllowedBrowserRequest;
exports.isAllowedBrowserSubresource = isAllowedBrowserSubresource;
const node_net_1 = require("node:net");
const BLOCKED_HOSTS = new Set([
    '169.254.169.254',
    'metadata.google.internal',
    'metadata.azure.internal',
    '100.100.100.200',
]);
const SENSITIVE_QUERY_KEY = /^(?:access[_-]?token|refresh[_-]?token|id[_-]?token|token|api[_-]?key|secret|password|authorization|auth|code|session)$/i;
function redactBrowserSecrets(input) {
    return String(input ?? '')
        .replace(/\bAuthorization\s*([:=])\s*Bearer\s+[A-Za-z0-9._~+\/-]+=*/gi, 'Authorization$1 Bearer [redacted]')
        .replace(/\b(access[_-]?token|refresh[_-]?token|id[_-]?token|api[_-]?key|password|secret)\s*([:=])\s*([^\s&,;]+)/gi, '$1$2[redacted]')
        .replace(/\bBearer\s+[A-Za-z0-9._~+\/-]+=*/gi, 'Bearer [redacted]')
        .replace(/\bAuthorization\s*([:=])\s*(?!Bearer\s+\[redacted\])(?:Basic\s+)?[^\s&,;]+/gi, 'Authorization$1[redacted]');
}
function redactBrowserText(input, limit = 500) {
    return redactBrowserSecrets(input)
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, limit);
}
function redactBrowserContent(input, limit) {
    return redactBrowserSecrets(input).slice(0, limit);
}
function publicBrowserUrl(input) {
    try {
        const parsed = new URL(input);
        for (const key of [...parsed.searchParams.keys()]) {
            if (SENSITIVE_QUERY_KEY.test(key))
                parsed.searchParams.set(key, '[redacted]');
        }
        if (/(?:access[_-]?token|id[_-]?token|token|api[_-]?key|secret|password|authorization|auth|code)=/i.test(parsed.hash)) {
            parsed.hash = '#[redacted]';
        }
        return parsed.toString();
    }
    catch {
        return redactBrowserText(input, 2048);
    }
}
function normalizeBrowserUrl(input, options = {}) {
    const raw = String(input || '').trim();
    if (!raw && options.allowBlank)
        return 'about:blank';
    if (!raw)
        throw new Error('URL is required');
    if (raw === 'about:blank' && options.allowBlank)
        return raw;
    const candidate = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('Only HTTP and HTTPS URLs are allowed');
    }
    if (parsed.username || parsed.password)
        throw new Error('URLs containing credentials are not allowed');
    if (isBlockedBrowserHost(parsed.hostname))
        throw new Error('This address is blocked by the browser security policy');
    return parsed.toString();
}
function isBlockedBrowserHost(hostname) {
    const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (BLOCKED_HOSTS.has(host))
        return true;
    if (host.startsWith('169.254.'))
        return true;
    if ((0, node_net_1.isIP)(host) === 6) {
        return host === '::1' ? false : host.startsWith('fe80:');
    }
    return false;
}
function isAllowedBrowserRequest(input) {
    try {
        const parsed = new URL(input);
        if (parsed.protocol === 'about:' && parsed.href === 'about:blank')
            return true;
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')
            return false;
        return !isBlockedBrowserHost(parsed.hostname);
    }
    catch {
        return false;
    }
}
function isAllowedBrowserSubresource(input) {
    try {
        const parsed = new URL(input);
        if (parsed.protocol === 'data:' || parsed.protocol === 'blob:')
            return true;
        if (parsed.protocol === 'ws:' || parsed.protocol === 'wss:')
            return !isBlockedBrowserHost(parsed.hostname);
        return isAllowedBrowserRequest(input);
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=browser-url.js.map