"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BrowserProfileStore = void 0;
const node_crypto_1 = require("node:crypto");
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const browser_types_1 = require("./browser-types");
function now() {
    return new Date().toISOString();
}
function isPathWithin(candidate, parent) {
    const rel = (0, node_path_1.relative)((0, node_path_1.resolve)(parent), (0, node_path_1.resolve)(candidate));
    return rel === '' || (!rel.startsWith('..') && !(0, node_path_1.isAbsolute)(rel));
}
function safeName(input) {
    const name = String(input || '').trim().replace(/[\u0000-\u001f]/g, '');
    if (!name)
        throw new Error('Profile name is required');
    if (name.length > 80)
        throw new Error('Profile name is too long');
    return name;
}
function safeProxyMode(input) {
    return input === 'direct' || input === 'system' || input === 'fixed_servers' ? input : 'system';
}
function safeProxyRules(input, mode) {
    const rules = String(input || '').trim().replace(/[\u0000-\u001f]/g, '');
    if (rules.length > 2_048)
        throw new Error('Proxy rules are too long');
    if (mode === 'fixed_servers' && !rules)
        throw new Error('Proxy server is required');
    return mode === 'fixed_servers' ? rules : '';
}
class BrowserProfileStore {
    root;
    profilesFile;
    document = null;
    persistQueue = Promise.resolve();
    constructor(root) {
        this.root = (0, node_path_1.resolve)(root);
        this.profilesFile = (0, node_path_1.join)(this.root, 'profiles.json');
    }
    async initialize() {
        await (0, promises_1.mkdir)(this.root, { recursive: true, mode: 0o700 });
        await (0, promises_1.chmod)(this.root, 0o700);
        await (0, promises_1.mkdir)((0, node_path_1.join)(this.root, 'profiles'), { recursive: true, mode: 0o700 });
        await (0, promises_1.chmod)((0, node_path_1.join)(this.root, 'profiles'), 0o700);
        this.document = await this.readDocument();
        for (const profile of this.document.profiles) {
            await (0, promises_1.mkdir)(profile.sessionPath, { recursive: true, mode: 0o700 });
            await (0, promises_1.mkdir)(profile.downloadPath, { recursive: true, mode: 0o700 });
        }
        await this.persist();
    }
    list() {
        return this.requireDocument().profiles.map(profile => ({ ...profile, tabs: [...profile.tabs] }));
    }
    active() {
        const document = this.requireDocument();
        return this.get(document.activeProfileId) || document.profiles[0];
    }
    get(profileId) {
        return this.requireDocument().profiles.find(profile => profile.id === profileId);
    }
    async create(input) {
        const document = this.requireDocument();
        const profileName = safeName(input.name);
        const profileRoot = await this.validateProfileRoot(input.rootDirectory);
        const proxyMode = safeProxyMode(input.proxyMode);
        const proxyRules = safeProxyRules(input.proxyRules, proxyMode);
        const id = (0, node_crypto_1.randomUUID)();
        const createdAt = now();
        const profile = {
            id,
            name: profileName,
            rootPath: profileRoot,
            sessionPath: (0, node_path_1.join)(profileRoot, 'data'),
            downloadPath: (0, node_path_1.join)(profileRoot, 'download'),
            proxyMode,
            proxyRules,
            askBeforeDownload: true,
            downloadConflictPolicy: 'uniquify',
            createdAt,
            lastUsedAt: createdAt,
            tabs: ['about:blank'],
        };
        await (0, promises_1.mkdir)(profile.sessionPath, { recursive: true, mode: 0o700 });
        await (0, promises_1.mkdir)(profile.downloadPath, { recursive: true, mode: 0o700 });
        document.profiles.push(profile);
        await this.persist();
        return { ...profile, tabs: [...profile.tabs] };
    }
    async renameProfile(profileId, name) {
        const profile = this.requireProfile(profileId);
        profile.name = safeName(name);
        await this.persist();
        return { ...profile, tabs: [...profile.tabs] };
    }
    async setActive(profileId) {
        const document = this.requireDocument();
        const profile = this.requireProfile(profileId);
        document.activeProfileId = profileId;
        profile.lastUsedAt = now();
        await this.persist();
        return { ...profile, tabs: [...profile.tabs] };
    }
    async setTabs(profileId, tabs) {
        const profile = this.requireProfile(profileId);
        profile.tabs = tabs.slice(-browser_types_1.MAX_BROWSER_TABS).map(url => String(url || 'about:blank'));
        await this.persist();
    }
    async rememberDownloadDirectory(profileId, directory) {
        if (!(0, node_path_1.isAbsolute)(directory))
            return;
        const profile = this.requireProfile(profileId);
        const normalized = (0, node_path_1.resolve)(directory);
        if (profile.lastDownloadDirectory === normalized)
            return;
        profile.lastDownloadDirectory = normalized;
        await this.persist();
    }
    async update(profileId, input) {
        const profile = this.requireProfile(profileId);
        const proxyMode = input.proxyMode === undefined ? profile.proxyMode : safeProxyMode(input.proxyMode);
        const proxyRules = input.proxyRules === undefined && proxyMode === profile.proxyMode
            ? profile.proxyRules
            : safeProxyRules(input.proxyRules, proxyMode);
        const requestedRoot = String(input.rootDirectory || profile.rootPath).trim();
        let profileRoot = profile.rootPath;
        if ((0, node_path_1.resolve)(requestedRoot) !== (0, node_path_1.resolve)(profile.rootPath)) {
            profileRoot = await this.validateProfileRoot(requestedRoot, profileId);
            await (0, promises_1.mkdir)((0, node_path_1.join)(profileRoot, 'data'), { recursive: true, mode: 0o700 });
            await (0, promises_1.mkdir)((0, node_path_1.join)(profileRoot, 'download'), { recursive: true, mode: 0o700 });
            profile.rootPath = profileRoot;
            profile.sessionPath = (0, node_path_1.join)(profileRoot, 'data');
            profile.downloadPath = (0, node_path_1.join)(profileRoot, 'download');
        }
        profile.proxyMode = proxyMode;
        profile.proxyRules = proxyRules;
        if (typeof input.askBeforeDownload === 'boolean')
            profile.askBeforeDownload = input.askBeforeDownload;
        if (input.downloadConflictPolicy === 'ask' || input.downloadConflictPolicy === 'uniquify') {
            profile.downloadConflictPolicy = input.downloadConflictPolicy;
        }
        await this.persist();
        return { ...profile, tabs: [...profile.tabs] };
    }
    async deleteProfile(profileId) {
        const document = this.requireDocument();
        if (document.profiles.length <= 1)
            throw new Error('At least one browser profile is required');
        const index = document.profiles.findIndex(profile => profile.id === profileId);
        if (index < 0)
            throw new Error('Browser profile not found');
        const [removed] = document.profiles.splice(index, 1);
        if (document.activeProfileId === profileId)
            document.activeProfileId = document.profiles[0].id;
        await this.persist();
        return removed;
    }
    async readDocument() {
        let raw;
        try {
            raw = await (0, promises_1.readFile)(this.profilesFile, 'utf8');
        }
        catch (error) {
            if (error.code === 'ENOENT')
                return this.firstDocument();
            throw error;
        }
        const parsed = JSON.parse(raw);
        if (parsed?.schema !== 1 || !Array.isArray(parsed.profiles)) {
            throw new Error('Unsupported browser profile index: ' + this.profilesFile);
        }
        const profiles = [];
        for (const profile of parsed.profiles) {
            try {
                if (!profile?.id || !profile.name)
                    throw new Error('Missing profile identity');
                const rootPath = (0, node_path_1.resolve)(String(profile.rootPath || (0, node_path_1.dirname)(profile.sessionPath)));
                const proxyMode = safeProxyMode(profile.proxyMode);
                profiles.push({
                    ...profile,
                    rootPath,
                    sessionPath: (0, node_path_1.join)(rootPath, 'data'),
                    downloadPath: (0, node_path_1.join)(rootPath, 'download'),
                    lastDownloadDirectory: typeof profile.lastDownloadDirectory === 'string' && (0, node_path_1.isAbsolute)(profile.lastDownloadDirectory)
                        ? (0, node_path_1.resolve)(profile.lastDownloadDirectory) : undefined,
                    proxyMode,
                    proxyRules: safeProxyRules(profile.proxyRules, proxyMode),
                    tabs: Array.isArray(profile.tabs) ? profile.tabs : ['about:blank'],
                });
            }
            catch {
                // Keep the other profiles accessible. Preserve the original before persisting repairs.
            }
        }
        if (profiles.length === 0)
            throw new Error('No readable browser profiles in ' + this.profilesFile);
        if (profiles.length !== parsed.profiles.length) {
            await (0, promises_1.writeFile)(this.profilesFile + '.' + (0, node_crypto_1.randomUUID)() + '.bak', raw, { flag: 'wx', mode: 0o600 });
        }
        const activeProfileId = profiles.some(profile => profile.id === parsed.activeProfileId) ? parsed.activeProfileId : profiles[0].id;
        return { schema: 1, profiles, activeProfileId };
    }
    firstDocument() {
        const id = (0, node_crypto_1.randomUUID)();
        const createdAt = now();
        return {
            schema: 1,
            activeProfileId: id,
            profiles: [{
                    id,
                    name: 'Default',
                    rootPath: (0, node_path_1.join)(this.root, 'profiles', id),
                    sessionPath: (0, node_path_1.join)(this.root, 'profiles', id, 'data'),
                    downloadPath: (0, node_path_1.join)(this.root, 'profiles', id, 'download'),
                    proxyMode: 'system',
                    proxyRules: '',
                    askBeforeDownload: true,
                    downloadConflictPolicy: 'uniquify',
                    createdAt,
                    lastUsedAt: createdAt,
                    tabs: ['about:blank'],
                }],
        };
    }
    async persist() {
        const write = this.persistQueue.catch(() => undefined).then(async () => {
            const tempPath = `${this.profilesFile}.${process.pid}.${(0, node_crypto_1.randomUUID)()}.tmp`;
            await (0, promises_1.mkdir)(this.root, { recursive: true, mode: 0o700 });
            await (0, promises_1.writeFile)(tempPath, `${JSON.stringify(this.requireDocument(), null, 2)}\n`, { mode: 0o600 });
            await (0, promises_1.rename)(tempPath, this.profilesFile);
            await (0, promises_1.chmod)(this.profilesFile, 0o600);
        });
        this.persistQueue = write;
        await write;
    }
    requireDocument() {
        if (!this.document)
            throw new Error('Browser profile store is not initialized');
        return this.document;
    }
    requireProfile(profileId) {
        const profile = this.get(profileId);
        if (!profile)
            throw new Error('Browser profile not found');
        return profile;
    }
    async validateProfileRoot(pathname, excludedProfileId) {
        const input = String(pathname || '').trim();
        if (!(0, node_path_1.isAbsolute)(input))
            throw new Error('Profile root directory must be an absolute path');
        const requested = (0, node_path_1.resolve)(input);
        let normalized;
        try {
            const info = await (0, promises_1.stat)(requested);
            if (!info.isDirectory())
                throw new Error('Selected profile path is not a directory');
            normalized = await (0, promises_1.realpath)(requested);
        }
        catch (error) {
            if (error.code === 'ENOENT')
                throw new Error('Selected profile directory does not exist');
            throw error;
        }
        if ((0, node_path_1.dirname)(normalized) === normalized)
            throw new Error('A filesystem root cannot be used as a browser profile directory');
        const browserRoot = await (0, promises_1.realpath)(this.root).catch(() => this.root);
        if (isPathWithin(normalized, browserRoot) || isPathWithin(browserRoot, normalized)) {
            throw new Error('The selected profile directory cannot overlap the browser data root');
        }
        for (const profile of this.requireDocument().profiles) {
            if (profile.id === excludedProfileId)
                continue;
            const otherRoot = await (0, promises_1.realpath)(profile.rootPath).catch(() => profile.rootPath);
            if (isPathWithin(normalized, otherRoot) || isPathWithin(otherRoot, normalized)) {
                throw new Error('Browser profile directories cannot overlap');
            }
        }
        if ((await (0, promises_1.readdir)(normalized)).length > 0)
            throw new Error('The selected profile directory must be empty');
        return normalized;
    }
}
exports.BrowserProfileStore = BrowserProfileStore;
//# sourceMappingURL=browser-profile-store.js.map