"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.windowsRuntimeNeedsRelocationRepair = windowsRuntimeNeedsRelocationRepair;
exports.repairMovedHermesRuntime = repairMovedHermesRuntime;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const node_url_1 = require("node:url");
function sitePackagesDirectories(sourceRoot, platform) {
    const venvRoot = (0, node_path_1.join)(sourceRoot, 'venv');
    if (platform === 'win32') {
        const sitePackages = (0, node_path_1.join)(venvRoot, 'Lib', 'site-packages');
        return (0, node_fs_1.existsSync)(sitePackages) ? [sitePackages] : [];
    }
    const libRoot = (0, node_path_1.join)(venvRoot, 'lib');
    if (!(0, node_fs_1.existsSync)(libRoot))
        return [];
    return (0, node_fs_1.readdirSync)(libRoot, { withFileTypes: true })
        .filter(entry => entry.isDirectory() && /^python\d+\.\d+$/.test(entry.name))
        .map(entry => (0, node_path_1.join)(libRoot, entry.name, 'site-packages'))
        .filter(node_fs_1.existsSync);
}
function pathReplacementPairs(previousPath, finalPath) {
    const previous = (0, node_path_1.resolve)(previousPath);
    const final = (0, node_path_1.resolve)(finalPath);
    const pairs = [
        [(0, node_url_1.pathToFileURL)(previous).href, (0, node_url_1.pathToFileURL)(final).href],
        [previous, final],
        [previous.split(node_path_1.sep).join('/'), final.split(node_path_1.sep).join('/')],
    ];
    if (previous.includes('\\') || final.includes('\\')) {
        pairs.push([
            previous.replace(/\\/g, '\\\\'),
            final.replace(/\\/g, '\\\\'),
        ]);
    }
    return Array.from(new Map(pairs.filter(([from]) => from).map(pair => [pair[0], pair])).values())
        .sort((left, right) => right[0].length - left[0].length);
}
function rewriteTextFile(file, replacements) {
    const original = (0, node_fs_1.readFileSync)(file, 'utf-8');
    let updated = original;
    for (const [from, to] of replacements) {
        updated = updated.split(from).join(to);
    }
    if (updated === original)
        return false;
    (0, node_fs_1.writeFileSync)(file, updated);
    return true;
}
function isSameOrNestedPath(parent, candidate) {
    const rel = (0, node_path_1.relative)((0, node_path_1.resolve)(parent), (0, node_path_1.resolve)(candidate));
    return rel === '' || (rel !== '..' && !rel.startsWith(`..${node_path_1.sep}`) && !(0, node_path_1.isAbsolute)(rel));
}
function windowsVenvHomeIsValid(config, sourceRoot) {
    const homeLine = config
        .split(/\r?\n/)
        .find(line => /^\s*home\s*=/.test(line));
    const configuredHome = homeLine
        ? homeLine.replace(/^\s*home\s*=\s*/, '').trim()
        : '';
    return Boolean(configuredHome
        && (0, node_path_1.isAbsolute)(configuredHome)
        && isSameOrNestedPath(sourceRoot, configuredHome));
}
function windowsRuntimeNeedsRelocationRepair(runtimeRoot, platform = process.platform) {
    if (platform !== 'win32')
        return false;
    const sourceRoot = (0, node_path_1.join)(runtimeRoot, 'python');
    const venvRoot = (0, node_path_1.join)(sourceRoot, 'venv');
    if (!(0, node_fs_1.existsSync)(venvRoot))
        return false;
    const pyvenvConfig = (0, node_path_1.join)(venvRoot, 'pyvenv.cfg');
    if ((0, node_fs_1.existsSync)(pyvenvConfig)) {
        try {
            if (!windowsVenvHomeIsValid((0, node_fs_1.readFileSync)(pyvenvConfig, 'utf-8'), sourceRoot)) {
                return true;
            }
        }
        catch {
            return true;
        }
    }
    const scriptsRoot = (0, node_path_1.join)(venvRoot, 'Scripts');
    return ['hermes', 'hermes-agent', 'hermes-acp'].some(name => (0, node_fs_1.existsSync)((0, node_path_1.join)(scriptsRoot, `${name}.exe`))
        && !(0, node_fs_1.existsSync)((0, node_path_1.join)(scriptsRoot, `${name}.cmd`)));
}
function rewriteWindowsVenvConfig(file, previousSourceRoot, finalSourceRoot) {
    const original = (0, node_fs_1.readFileSync)(file, 'utf-8');
    let updated = original;
    for (const [from, to] of pathReplacementPairs(previousSourceRoot, finalSourceRoot)) {
        updated = updated.split(from).join(to);
    }
    const lines = updated.split(/\r?\n/);
    const homeIndex = lines.findIndex(line => /^\s*home\s*=/.test(line));
    const configuredHome = homeIndex >= 0
        ? lines[homeIndex].replace(/^\s*home\s*=\s*/, '').trim()
        : '';
    const home = windowsVenvHomeIsValid(updated, finalSourceRoot)
        ? configuredHome
        : (0, node_path_1.join)(finalSourceRoot, 'base');
    if (homeIndex >= 0) {
        lines[homeIndex] = `home = ${home}`;
    }
    else {
        lines.unshift(`home = ${home}`);
    }
    updated = lines.join('\r\n').replace(/(?:\r?\n)*$/, '\r\n');
    if (updated === original)
        return false;
    (0, node_fs_1.writeFileSync)(file, updated);
    return true;
}
function rewriteEditableReferences(stagedSourceRoot, previousSourceRoot, finalSourceRoot, platform) {
    const replacements = pathReplacementPairs(previousSourceRoot, finalSourceRoot);
    let rewritten = 0;
    const pyvenvConfig = (0, node_path_1.join)(stagedSourceRoot, 'venv', 'pyvenv.cfg');
    if ((0, node_fs_1.existsSync)(pyvenvConfig)) {
        if (platform === 'win32') {
            if (rewriteWindowsVenvConfig(pyvenvConfig, previousSourceRoot, finalSourceRoot))
                rewritten += 1;
        }
        else if (rewriteTextFile(pyvenvConfig, replacements)) {
            rewritten += 1;
        }
    }
    for (const sitePackages of sitePackagesDirectories(stagedSourceRoot, platform)) {
        for (const entry of (0, node_fs_1.readdirSync)(sitePackages, { withFileTypes: true })) {
            if (entry.isFile()
                && entry.name.startsWith('__editable__')
                && (entry.name.endsWith('.pth') || entry.name.endsWith('.py'))
                && rewriteTextFile((0, node_path_1.join)(sitePackages, entry.name), replacements)) {
                rewritten += 1;
            }
            if (!entry.isDirectory() || !/^hermes_agent-.*\.dist-info$/.test(entry.name))
                continue;
            const directUrl = (0, node_path_1.join)(sitePackages, entry.name, 'direct_url.json');
            if ((0, node_fs_1.existsSync)(directUrl) && rewriteTextFile(directUrl, replacements))
                rewritten += 1;
        }
    }
    return rewritten;
}
function rewriteHermesLaunchers(sourceRoot, platform) {
    const venvRoot = (0, node_path_1.join)(sourceRoot, 'venv');
    const modules = [
        ['hermes', 'hermes_cli.main'],
        ['hermes-agent', 'run_agent'],
        ['hermes-acp', 'acp_adapter.entry'],
    ];
    let rewritten = 0;
    if (platform === 'win32') {
        const scriptsRoot = (0, node_path_1.join)(venvRoot, 'Scripts');
        if (!(0, node_fs_1.existsSync)(scriptsRoot))
            return 0;
        for (const [name, module] of modules) {
            const cmd = (0, node_path_1.join)(scriptsRoot, `${name}.cmd`);
            const executable = (0, node_path_1.join)(scriptsRoot, `${name}.exe`);
            if (!(0, node_fs_1.existsSync)(cmd) && !(0, node_fs_1.existsSync)(executable))
                continue;
            (0, node_fs_1.writeFileSync)(cmd, [
                '@echo off',
                'set "PY=%~dp0python.exe"',
                'set "VIRTUAL_ENV=%~dp0.."',
                'set "UV_PROJECT_ENVIRONMENT=%VIRTUAL_ENV%"',
                'set "UV_PYTHON=%PY%"',
                `"%PY%" -m ${module} %*`,
                '',
            ].join('\r\n'));
            (0, node_fs_1.rmSync)(executable, { force: true });
            rewritten += 1;
        }
        return rewritten;
    }
    const binRoot = (0, node_path_1.join)(venvRoot, 'bin');
    if (!(0, node_fs_1.existsSync)(binRoot))
        return 0;
    for (const [name, module] of modules) {
        const launcher = (0, node_path_1.join)(binRoot, name);
        if (!(0, node_fs_1.existsSync)(launcher))
            continue;
        (0, node_fs_1.writeFileSync)(launcher, [
            '#!/bin/sh',
            'DIR="$(cd "$(dirname "$0")" && pwd)"',
            'VIRTUAL_ENV="$(cd "$DIR/.." && pwd)"',
            'export VIRTUAL_ENV',
            'export UV_PROJECT_ENVIRONMENT="$VIRTUAL_ENV"',
            'export UV_PYTHON="$DIR/python3"',
            'export UV_SYSTEM_PYTHON=1',
            `exec "$DIR/python3" -m ${module} "$@"`,
            '',
        ].join('\n'), { mode: 0o755 });
        (0, node_fs_1.chmodSync)(launcher, 0o755);
        rewritten += 1;
    }
    return rewritten;
}
/**
 * Repair paths generated by a user-run `hermes update` before a copied runtime
 * is moved into its final storage directory. Initial release archives already
 * use relative Python-home/editable paths and launchers; this handles later
 * upstream uv/pip installs, which may record the runtime's previous absolute
 * directory.
 */
function repairMovedHermesRuntime(stagedRuntime, previousRuntime, finalRuntime, platform = process.platform) {
    const stagedSourceRoot = (0, node_path_1.join)(stagedRuntime, 'python');
    const stagedVenv = (0, node_path_1.join)(stagedSourceRoot, 'venv');
    if (!(0, node_fs_1.existsSync)(stagedVenv)) {
        return { editableFilesRewritten: 0, launchersRewritten: 0 };
    }
    const editableFilesRewritten = rewriteEditableReferences(stagedSourceRoot, (0, node_path_1.join)(previousRuntime, 'python'), (0, node_path_1.join)(finalRuntime, 'python'), platform);
    const launchersRewritten = rewriteHermesLaunchers(stagedSourceRoot, platform);
    return { editableFilesRewritten, launchersRewritten };
}
//# sourceMappingURL=runtime-relocation.js.map