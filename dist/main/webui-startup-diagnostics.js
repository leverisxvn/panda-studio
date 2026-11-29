"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebUiStartupDiagnostics = void 0;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const node_string_decoder_1 = require("node:string_decoder");
const OUTPUT_TAIL_LENGTH = 8_192;
const LOG_TAIL_LENGTH = 65_536;
class WebUiStartupDiagnostics {
    logFile;
    context;
    stdout = '';
    stderr = '';
    stdoutDecoder = new node_string_decoder_1.StringDecoder('utf8');
    stderrDecoder = new node_string_decoder_1.StringDecoder('utf8');
    constructor(logFile, context) {
        this.logFile = logFile;
        this.context = context;
    }
    observeStdout(chunk) {
        this.stdout = (this.stdout + this.stdoutDecoder.write(chunk)).slice(-OUTPUT_TAIL_LENGTH);
    }
    observeStderr(chunk) {
        this.stderr = (this.stderr + this.stderrDecoder.write(chunk)).slice(-OUTPUT_TAIL_LENGTH);
    }
    failure(reason) {
        this.stdout = (this.stdout + this.stdoutDecoder.end()).slice(-OUTPUT_TAIL_LENGTH);
        this.stderr = (this.stderr + this.stderrDecoder.end()).slice(-OUTPUT_TAIL_LENGTH);
        const message = reason instanceof Error ? reason.message : String(reason);
        const output = [
            this.stdout.trim() && `stdout:\n${this.stdout.trim()}`,
            this.stderr.trim() && `stderr:\n${this.stderr.trim()}`,
        ].filter(Boolean).join('\n\n');
        const detail = [message, output].filter(Boolean).join('\n\n');
        try {
            (0, node_fs_1.mkdirSync)((0, node_path_1.dirname)(this.logFile), { recursive: true });
            let previous = '';
            try {
                if ((0, node_fs_1.statSync)(this.logFile).size <= LOG_TAIL_LENGTH * 4) {
                    previous = (0, node_fs_1.readFileSync)(this.logFile, 'utf8');
                }
            }
            catch { /* first failure */ }
            const record = `\n[${new Date().toISOString()}]\n${this.context}\n${detail}\n`;
            // Preserve both the active and bundled Web UI failures, with bounded history.
            (0, node_fs_1.writeFileSync)(this.logFile, (previous + record).slice(-LOG_TAIL_LENGTH), { mode: 0o600 });
            return new Error(`${detail}\n\nStartup log: ${this.logFile}`, { cause: reason });
        }
        catch (error) {
            // Diagnostic IO must not hide the original server failure.
            const logError = error instanceof Error ? error.message : String(error);
            return new Error(`${detail}\n\nUnable to write startup log: ${logError}`, { cause: reason });
        }
    }
}
exports.WebUiStartupDiagnostics = WebUiStartupDiagnostics;
//# sourceMappingURL=webui-startup-diagnostics.js.map