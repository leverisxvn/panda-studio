"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.configureDesktopIdentity = configureDesktopIdentity;
function configureDesktopIdentity(app) {
    // Electron derives this path from package.json's name, not the installer display
    // name. Pin the existing profile before changing the name used by the UI.
    const existingUserData = app.getPath('userData');
    app.setPath('userData', existingUserData);
   app.setName('Panda Studio');
}
//# sourceMappingURL=desktop-identity.js.map