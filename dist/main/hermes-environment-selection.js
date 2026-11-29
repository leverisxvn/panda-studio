"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveDesktopHermesInstallationEnvironment = resolveDesktopHermesInstallationEnvironment;
exports.resolveDesktopHermesSelection = resolveDesktopHermesSelection;
exports.withDesktopHermesSelection = withDesktopHermesSelection;
const node_child_process_1 = require("node:child_process");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const node_util_1 = require("node:util");
const execFileAsync = (0, node_util_1.promisify)(node_child_process_1.execFile);
const DEFAULT_PROBE_TIMEOUT_MS = 5_000;
const HERMES_VERSION_PROBE = [
    'import sys',
    // Match source-launcher imports without invoking bootstrap's install/repair
    // path during discovery. The root is an argv value, never Python source.
    'if sys.argv[1]: sys.path.insert(0, sys.argv[1])',
    'import importlib.util, hermes_cli',
    "assert importlib.util.find_spec('hermes_cli.main')",
    'try:',
    '    from hermes_cli.version_info import get_version_info',
    'except ModuleNotFoundError as exc:',
    "    if exc.name != 'hermes_cli.version_info': raise",
    '    version = hermes_cli.__version__',
    'else:',
    '    version = get_version_info().display_version',
    'print(version)',
].join('\n');
const HERMES_ENVIRONMENT_KEYS = [
    'HERMES_BIN',
    'HERMES_AGENT_BRIDGE_PYTHON',
    'HERMES_AGENT_CLI_PYTHON',
    'HERMES_AGENT_ROOT',
    'VIRTUAL_ENV',
    'UV_PROJECT_ENVIRONMENT',
    'UV_PYTHON',
    'UV_SYSTEM_PYTHON',
    'HERMES_RUNTIME_SELECTION_LOCKED',
    'HERMES_RUNTIME_SOURCE',
    'HERMES_RUNTIME_VERSION',
    'HERMES_MANAGED_RUNTIME_VERSION',
];
function canonicalPath(path) {
    try {
        return (0, node_fs_1.realpathSync)(path);
    }
    catch {
        return (0, node_path_1.resolve)(path);
    }
}
function comparablePath(path) {
    const canonical = canonicalPath(path);
    return process.platform === 'win32' ? canonical.toLowerCase() : canonical;
}
function isPathWithin(path, root) {
    const rel = (0, node_path_1.relative)(canonicalPath(root), canonicalPath(path));
    return rel === ''
        || (rel !== '..' && !rel.startsWith(`..${node_path_1.sep}`) && !(0, node_path_1.isAbsolute)(rel));
}
function firstExisting(candidates) {
    return candidates.find(candidate => Boolean(candidate) && (0, node_fs_1.existsSync)(candidate));
}
function isPythonExecutable(command) {
    return /^(?:python|pypy)(?:\d+(?:\.\d+)*)?(?:\.exe)?$/i.test((0, node_path_1.basename)(command));
}
function shellExecTarget(contents) {
    // Read only the executable token; do not evaluate shell expansions or the
    // Python bootstrap passed as later arguments.
    for (const line of contents.split(/\r?\n/)) {
        const command = line.match(/^\s*exec\s+(.+)$/)?.[1];
        if (!command)
            continue;
        let target = '';
        let quote = '';
        for (let i = 0; i < command.length; i += 1) {
            const char = command[i];
            if (quote === "'") {
                if (char === "'")
                    quote = '';
                else
                    target += char;
            }
            else if (char === quote) {
                quote = '';
            }
            else if (char === '\\' && (!quote || /["\\$`]/.test(command[i + 1] || ''))) {
                target += command[++i] || '';
            }
            else if (!quote && (char === '"' || char === "'")) {
                quote = char;
            }
            else if (!quote && /\s/.test(char)) {
                break;
            }
            else {
                target += char;
            }
        }
        if (!quote && (0, node_path_1.isAbsolute)(target))
            return target;
    }
    return undefined;
}
function launcherScripts(hermesBin) {
    const scripts = [];
    const seen = new Set();
    let current = hermesBin;
    // User-bin wrappers forward to <checkout>/.hermes/bin/hermes, whose exec
    // target is an unquoted store Python. Stop before reading native interpreters.
    for (let depth = 0; current && depth < 4; depth += 1) {
        const path = canonicalPath(current);
        if (seen.has(path))
            break;
        seen.add(path);
        try {
            const stat = (0, node_fs_1.statSync)(path);
            if (!stat.isFile() || stat.size > 1024 * 1024)
                break;
            const contents = (0, node_fs_1.readFileSync)(path, 'utf8');
            scripts.push({ path, contents });
            const target = shellExecTarget(contents);
            if (!target || isPythonExecutable(target))
                break;
            current = target;
        }
        catch {
            break;
        }
    }
    return scripts;
}
function resolveFromPath(command, env) {
    if ((0, node_path_1.isAbsolute)(command))
        return (0, node_fs_1.existsSync)(command) ? command : undefined;
    const pathValue = env.PATH || env.Path || '';
    const extensions = process.platform === 'win32' && !/\.[A-Za-z0-9]+$/.test(command)
        ? (env.PATHEXT || '.COM;.EXE;.BAT;.CMD').split(';')
        : [''];
    for (const directory of pathValue.split(node_path_1.delimiter)) {
        if (!directory)
            continue;
        for (const extension of extensions) {
            const candidate = (0, node_path_1.join)(directory, process.platform === 'win32' ? `${command}${extension}` : command);
            if ((0, node_fs_1.existsSync)(candidate))
                return candidate;
        }
    }
    return undefined;
}
function pythonFromLauncher(hermesBin, env) {
    for (const { contents } of launcherScripts(hermesBin)) {
        const firstLine = contents.split(/\r?\n/, 1)[0] || '';
        const shebang = firstLine.match(/^#!\s*(.+)$/)?.[1]?.trim() || '';
        const shebangParts = shebang.split(/\s+/).filter(Boolean);
        const interpreter = shebangParts[0] || '';
        if (isPythonExecutable(interpreter)) {
            const resolved = resolveFromPath(interpreter, env);
            if (resolved)
                return resolved;
        }
        if (/^env(?:\.exe)?$/i.test((0, node_path_1.basename)(interpreter))) {
            const envPython = shebangParts.slice(1).find(part => !part.startsWith('-'));
            if (envPython && isPythonExecutable(envPython)) {
                const resolved = resolveFromPath(envPython, env);
                if (resolved)
                    return resolved;
            }
        }
        const execTarget = shellExecTarget(contents);
        if (execTarget && isPythonExecutable(execTarget) && (0, node_fs_1.existsSync)(execTarget))
            return execTarget;
        for (const match of contents.matchAll(/["']([^"'\r\n]+)["']/g)) {
            const candidate = match[1];
            if ((0, node_path_1.isAbsolute)(candidate) && isPythonExecutable(candidate) && (0, node_fs_1.existsSync)(candidate)) {
                return candidate;
            }
        }
    }
    return undefined;
}
function agentRootCandidates(hermesBin, hermesHome) {
    const binCandidates = [hermesBin, ...launcherScripts(hermesBin).map(script => script.path)];
    try {
        const real = (0, node_fs_1.realpathSync)(hermesBin);
        if (real !== hermesBin)
            binCandidates.push(real);
    }
    catch { }
    const candidates = [];
    for (const candidate of binCandidates) {
        const binDir = (0, node_path_1.dirname)(candidate);
        candidates.push((0, node_path_1.resolve)(binDir, '..'), (0, node_path_1.resolve)(binDir, '..', '..'), (0, node_path_1.resolve)(binDir, '..', 'hermes-agent'), (0, node_path_1.resolve)(binDir, '..', 'lib', 'hermes-agent'), (0, node_path_1.resolve)(binDir, '..', '..', 'hermes-agent'));
    }
    candidates.push((0, node_path_1.join)(hermesHome, 'hermes-agent'));
    if ((0, node_path_1.basename)((0, node_path_1.dirname)(hermesHome)) === 'profiles') {
        candidates.push((0, node_path_1.join)((0, node_path_1.resolve)(hermesHome, '..', '..'), 'hermes-agent'));
    }
    return [...new Set(candidates)];
}
function pythonCandidates(agentRoot, hermesBin, env) {
    const binDir = (0, node_path_1.dirname)(hermesBin);
    const candidates = [
        pythonFromLauncher(hermesBin, env) || '',
        ...(process.platform === 'win32'
            ? [(0, node_path_1.join)(binDir, 'python.exe'), (0, node_path_1.join)(binDir, 'python3.exe'), (0, node_path_1.join)(binDir, '..', 'python.exe')]
            : [(0, node_path_1.join)(binDir, 'python3'), (0, node_path_1.join)(binDir, 'python')]),
    ];
    if (agentRoot) {
        candidates.push(...(process.platform === 'win32'
            ? [
                (0, node_path_1.join)(agentRoot, 'venv', 'Scripts', 'python.exe'),
                (0, node_path_1.join)(agentRoot, '.venv', 'Scripts', 'python.exe'),
                (0, node_path_1.join)(agentRoot, 'venv', 'python.exe'),
            ]
            : [
                (0, node_path_1.join)(agentRoot, 'venv', 'bin', 'python3'),
                (0, node_path_1.join)(agentRoot, 'venv', 'bin', 'python'),
                (0, node_path_1.join)(agentRoot, '.venv', 'bin', 'python3'),
                (0, node_path_1.join)(agentRoot, '.venv', 'bin', 'python'),
            ]));
    }
    return candidates;
}
function environmentRootFromPython(python) {
    if (!python)
        return undefined;
    const scriptsRoot = (0, node_path_1.dirname)(python);
    return /^(?:bin|scripts)$/i.test((0, node_path_1.basename)(scriptsRoot))
        ? (0, node_path_1.dirname)(scriptsRoot)
        : (0, node_path_1.dirname)(python);
}
function resolveDesktopHermesInstallationEnvironment(hermesBin, hermesHome, env) {
    const launcherPython = firstExisting(pythonCandidates(undefined, hermesBin, env));
    const pythonEnvironmentRoot = environmentRootFromPython(launcherPython);
    const pythonRoot = pythonEnvironmentRoot && /^(?:venv|\.venv)$/i.test((0, node_path_1.basename)(pythonEnvironmentRoot))
        ? (0, node_path_1.dirname)(pythonEnvironmentRoot)
        : undefined;
    const agentRoot = [
        ...(pythonRoot ? [pythonRoot] : []),
        ...agentRootCandidates(hermesBin, hermesHome),
    ].find(candidate => (0, node_fs_1.existsSync)((0, node_path_1.join)(candidate, 'run_agent.py')));
    const python = launcherPython || firstExisting(pythonCandidates(agentRoot, hermesBin, env));
    return {
        ...(python ? { python, environmentRoot: environmentRootFromPython(python) } : {}),
        ...(agentRoot ? { agentRoot } : {}),
    };
}
function commandNames(env) {
    if (process.platform !== 'win32')
        return ['hermes'];
    const extensions = (env.PATHEXT || '.COM;.EXE;.BAT;.CMD')
        .split(';')
        .map(extension => extension.trim())
        .filter(Boolean);
    return ['hermes', ...extensions.map(extension => `hermes${extension}`)];
}
function findHermesCommands(searchPath, env) {
    const commands = [];
    for (const directory of searchPath.split(node_path_1.delimiter)) {
        if (!directory)
            continue;
        for (const name of commandNames(env)) {
            const candidate = (0, node_path_1.join)(directory, name);
            if ((0, node_fs_1.existsSync)(candidate))
                commands.push(candidate);
        }
    }
    return [...new Map(commands.map(command => [comparablePath(command), command])).values()];
}
function normalizeVersion(raw) {
    const version = raw
        .split(/\r?\n/)[0]
        ?.replace(/^Hermes(?: Agent)?\s+/i, '')
        .trim() || '';
    return /^(?:v?0\.0\.0|unknown)$/i.test(version) ? '' : version;
}
function probeFailureMessage(error, timeout) {
    const detail = error;
    const stderr = typeof detail?.stderr === 'string'
        ? detail.stderr.trim()
        : Buffer.isBuffer(detail?.stderr)
            ? detail.stderr.toString('utf8').trim()
            : '';
    if (detail?.killed || detail?.code === 'ETIMEDOUT') {
        return `Hermes CLI import probe timed out after ${timeout}ms${stderr ? `: ${stderr}` : ''}`;
    }
    const code = detail?.code !== undefined ? ` (${String(detail.code)})` : '';
    const message = error instanceof Error ? error.message.replace(/^Error:\s*/, '').trim() : String(error);
    return `Hermes CLI import probe failed${code}: ${stderr || message || 'unknown error'}`;
}
async function probeHermesVersion(selection, env, timeout, source) {
    if (!selection.pythonPath)
        return { ok: false, error: 'Python path is not configured' };
    if (!selection.agentRoot)
        return { ok: false, error: 'Agent Root is not configured' };
    if (!selection.environmentRoot)
        return { ok: false, error: 'Python environment root is not configured' };
    const probeEnv = withDesktopHermesSelection(env, {
        ...selection,
        source,
        version: '',
    });
    try {
        const { stdout } = await execFileAsync(selection.pythonPath, ['-c', HERMES_VERSION_PROBE, selection.agentRoot], {
            encoding: 'utf8',
            timeout,
            windowsHide: true,
            env: probeEnv,
        });
        const version = normalizeVersion(String(stdout || ''));
        return version
            ? { ok: true, version }
            : { ok: false, error: 'Hermes CLI import probe returned an empty version' };
    }
    catch (error) {
        return { ok: false, error: probeFailureMessage(error, timeout) };
    }
}
function managedRuntimePreflightError(runtime) {
    if (runtime.validationError)
        return runtime.validationError;
    if (!(0, node_fs_1.existsSync)(runtime.path))
        return `Hermes executable is missing: ${runtime.path}`;
    if (!(0, node_fs_1.existsSync)(runtime.pythonPath))
        return `Python executable is missing: ${runtime.pythonPath}`;
    return '';
}
function missingManagedRuntimeAgentFiles(runtime) {
    return ['run_agent.py', 'cli.py']
        .map(name => (0, node_path_1.join)(runtime.agentRoot, name))
        .filter(file => !(0, node_fs_1.existsSync)(file));
}
function completeUserCliSelection(path, hermesHome, env) {
    const installation = resolveDesktopHermesInstallationEnvironment(path, hermesHome, env);
    if (!installation.python || !installation.agentRoot || !installation.environmentRoot)
        return null;
    return {
        path,
        pythonPath: installation.python,
        agentRoot: installation.agentRoot,
        environmentRoot: installation.environmentRoot,
    };
}
async function resolveDesktopHermesSelection(options) {
    const baseEnv = { ...(options.env || process.env) };
    const pathKey = Object.keys(baseEnv).find(key => key.toLowerCase() === 'path')
        || (process.platform === 'win32' ? 'Path' : 'PATH');
    baseEnv[pathKey] = options.searchPath;
    const explicitCommand = baseEnv.HERMES_BIN?.trim();
    const managedRuntimes = options.managedRuntimes?.length
        ? options.managedRuntimes
        : options.managedRuntime ? [options.managedRuntime] : [];
    const managedRoots = managedRuntimes.map(runtime => runtime.directory).filter(Boolean);
    const commands = [
        ...(explicitCommand && (0, node_fs_1.existsSync)(explicitCommand) ? [explicitCommand] : []),
        ...findHermesCommands(options.searchPath, baseEnv),
    ];
    const userCommands = [...new Map(commands
            .filter(command => !managedRoots.some(root => isPathWithin(command, root)))
            .map(command => [comparablePath(command), command])).values()];
    const timeout = options.probeTimeoutMs || DEFAULT_PROBE_TIMEOUT_MS;
    const userCandidates = userCommands
        .map(command => completeUserCliSelection(command, options.hermesHome, baseEnv))
        .filter((candidate) => Boolean(candidate));
    for (const candidate of userCandidates) {
        const probe = await probeHermesVersion(candidate, baseEnv, timeout, 'user-cli');
        if (probe.ok) {
            return {
                ...candidate,
                source: 'user-cli',
                version: probe.version,
            };
        }
    }
    const managedRuntimeFailures = [];
    for (const managed of managedRuntimes) {
        const preflightError = managedRuntimePreflightError(managed);
        if (preflightError) {
            managedRuntimeFailures.push({
                directory: managed.directory,
                version: managed.managedRuntimeVersion || '',
                reason: preflightError,
            });
            continue;
        }
        const managedEnv = { ...baseEnv };
        if (managed.probePath)
            managedEnv[pathKey] = managed.probePath;
        const probe = await probeHermesVersion(managed, managedEnv, timeout, 'managed-runtime');
        if (probe.ok) {
            const missingAgentFiles = missingManagedRuntimeAgentFiles(managed);
            if (missingAgentFiles.length > 0) {
                managedRuntimeFailures.push({
                    directory: managed.directory,
                    version: managed.managedRuntimeVersion || '',
                    reason: `Runtime Agent files are missing: ${missingAgentFiles.join(', ')}`,
                });
                continue;
            }
            return {
                ...managed,
                source: 'managed-runtime',
                version: probe.version,
                ...(managedRuntimeFailures.length > 0 ? { managedRuntimeFailures } : {}),
            };
        }
        managedRuntimeFailures.push({
            directory: managed.directory,
            version: managed.managedRuntimeVersion || '',
            reason: probe.error,
        });
    }
    return {
        source: 'none',
        path: '',
        version: '',
        ...(managedRuntimeFailures.length > 0 ? { managedRuntimeFailures } : {}),
    };
}
function withDesktopHermesSelection(baseEnv, selection) {
    const env = { ...baseEnv };
    for (const name of HERMES_ENVIRONMENT_KEYS)
        delete env[name];
    env.HERMES_RUNTIME_SELECTION_LOCKED = 'true';
    env.HERMES_RUNTIME_SOURCE = selection.source;
    env.HERMES_RUNTIME_VERSION = selection.version;
    if (selection.source === 'none')
        return env;
    env.HERMES_BIN = selection.path;
    if (selection.pythonPath) {
        env.HERMES_AGENT_BRIDGE_PYTHON = selection.pythonPath;
        env.HERMES_AGENT_CLI_PYTHON = selection.pythonPath;
        env.UV_PYTHON = selection.pythonPath;
        if (process.platform !== 'win32')
            env.UV_SYSTEM_PYTHON = '1';
    }
    if (selection.agentRoot)
        env.HERMES_AGENT_ROOT = selection.agentRoot;
    if (selection.environmentRoot) {
        env.VIRTUAL_ENV = selection.environmentRoot;
        env.UV_PROJECT_ENVIRONMENT = selection.environmentRoot;
    }
    if (selection.managedRuntimeVersion) {
        env.HERMES_MANAGED_RUNTIME_VERSION = selection.managedRuntimeVersion;
    }
    return env;
}
//# sourceMappingURL=hermes-environment-selection.js.map