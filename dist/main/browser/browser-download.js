"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.downloadBrowserFile = downloadBrowserFile;
const electron_1 = require("electron");
const browser_url_1 = require("./browser-url");
const browser_files_1 = require("./browser-files");
/** session.fetch rejects redirect:'manual' in Electron rather than returning 3xx.
 * ClientRequest exposes each redirect before following it, preserving both the
 * tab Session's cookies/proxy and the per-hop address policy. */
function downloadBrowserFile(browserSession, url, referer) {
    if (!(0, browser_url_1.isAllowedBrowserRequest)(url))
        return Promise.reject(new Error('This address is blocked by the browser security policy'));
    return new Promise((resolve, reject) => {
        const request = electron_1.net.request({ url, session: browserSession, redirect: 'manual', useSessionCookies: true });
        let settled = false;
        let currentUrl = url;
        let redirects = 0;
        const fail = (error) => {
            if (settled)
                return;
            settled = true;
            clearTimeout(timer);
            reject(error);
            request.abort();
        };
        const timer = setTimeout(() => fail(new Error('Download timed out')), 120_000);
        if (referer)
            request.setHeader('Referer', referer);
        request.on('error', fail);
        request.on('redirect', (_status, _method, nextUrl) => {
            if (settled)
                return;
            if (++redirects > 5)
                return fail(new Error('Download redirected too many times'));
            if (!(0, browser_url_1.isAllowedBrowserRequest)(nextUrl))
                return fail(new Error('This address is blocked by the browser security policy'));
            currentUrl = nextUrl;
            request.followRedirect();
        });
        request.on('response', response => {
            if (settled)
                return;
            if (response.statusCode < 200 || response.statusCode >= 300)
                return fail(new Error(`Download failed with HTTP ${response.statusCode}`));
            const header = (name) => {
                const value = response.headers[name];
                return Array.isArray(value) ? value[0] || '' : value || '';
            };
            if (Number(header('content-length')) > browser_files_1.MAX_BROWSER_DOWNLOAD_BYTES)
                return fail(new Error('Download exceeds the 20 MB limit'));
            const chunks = [];
            let size = 0;
            response.on('error', fail);
            response.on('aborted', () => fail(new Error('Download was aborted')));
            response.on('data', (chunk) => {
                if (settled)
                    return;
                size += chunk.length;
                if (size > browser_files_1.MAX_BROWSER_DOWNLOAD_BYTES)
                    return fail(new Error('Download exceeds the 20 MB limit'));
                chunks.push(Buffer.from(chunk));
            });
            response.on('end', () => {
                if (settled)
                    return;
                settled = true;
                clearTimeout(timer);
                resolve({ data: Buffer.concat(chunks, size), url: currentUrl,
                    contentDisposition: header('content-disposition'), mimeType: header('content-type').split(';')[0] });
            });
        });
        request.end();
    });
}
//# sourceMappingURL=browser-download.js.map