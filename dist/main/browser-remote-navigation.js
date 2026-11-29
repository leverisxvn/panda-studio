"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.browserRelayDocument = browserRelayDocument;
exports.revokesRemoteBrowserGrant = revokesRemoteBrowserGrant;
const window_open_policy_1 = require("./window-open-policy");
/** Both local and remote Studio use the authenticated main renderer relay. */
function browserRelayDocument(frameUrl, studioUrl, mainFrame) {
    if (!mainFrame || !studioUrl || !(0, window_open_policy_1.isTrustedDesktopAppUrl)(frameUrl, studioUrl)) {
        throw new Error('Desktop browser sharing requires the main Studio document');
    }
    return studioUrl;
}
/** Router/hash and child-frame changes do not replace the consented document. */
function revokesRemoteBrowserGrant(inPlace, mainFrame) {
    return mainFrame && !inPlace;
}
//# sourceMappingURL=browser-remote-navigation.js.map