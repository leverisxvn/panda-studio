"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveDesktopHermesCliInvocation = resolveDesktopHermesCliInvocation;
function resolveDesktopHermesCliInvocation(platform, hermesBin, python) {
    if (platform === 'win32') {
        return { command: python, argsPrefix: ['-m', 'hermes_cli.main'] };
    }
    return { command: hermesBin, argsPrefix: [] };
}
//# sourceMappingURL=hermes-cli-invocation.js.map