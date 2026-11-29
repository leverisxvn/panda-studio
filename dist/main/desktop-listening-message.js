"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.desktopListeningPort = desktopListeningPort;
function desktopListeningPort(message) {
    if (!message || typeof message !== 'object')
        return null;
    const value = message;
    return value.type === 'hermes-desktop:listening' && Number.isInteger(value.port)
        && Number(value.port) > 0 && Number(value.port) <= 65535 ? Number(value.port) : null;
}
//# sourceMappingURL=desktop-listening-message.js.map