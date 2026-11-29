"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const mcp_cli_1 = require("./mcp-cli");
// Already-running Gateways can retain MCP definitions from before Node mode
// was persisted. Route those invocations before loading any GUI or updater code.
const mcpArgs = electron_1.app.isPackaged ? (0, mcp_cli_1.parseBundledMcpArgs)(process.argv, process.resourcesPath) : null;
if (mcpArgs) {
    electron_1.app.dock?.hide();
    (0, mcp_cli_1.runBundledMcpCli)(mcpArgs).then(code => electron_1.app.exit(code)).catch(error => {
        console.error(error);
        electron_1.app.exit(1);
    });
}
else {
    require('./index');
}
//# sourceMappingURL=entry.js.map