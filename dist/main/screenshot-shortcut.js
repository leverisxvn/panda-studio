"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScreenshotShortcutTargets = exports.ScreenshotShortcutManager = void 0;
exports.parseScreenshotShortcut = parseScreenshotShortcut;
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const modifiers = ['Control', 'Alt', 'Shift', 'Command', 'Super'];
const keyPattern = /^(?:[A-Z0-9]|F(?:[1-9]|1[0-9]|2[0-4])|Space|Enter|Escape|Tab|Backspace|Delete|Insert|Home|End|PageUp|PageDown|Up|Down|Left|Right|PrintScreen)$/;
function parseScreenshotShortcut(input) {
    if (!input || typeof input !== 'object')
        throw new Error('Invalid shortcut');
    const { accelerator, hideWindows } = input;
    if (typeof accelerator !== 'string' || accelerator.length > 100 || typeof hideWindows !== 'boolean')
        throw new Error('Invalid shortcut');
    if (!accelerator)
        return { accelerator: '', hideWindows };
    const parts = accelerator.split('+');
    const key = parts.pop();
    if (!keyPattern.test(key) || !parts.length || new Set(parts).size !== parts.length
        || parts.some(part => !modifiers.includes(part)) || !parts.some(part => part !== 'Shift'))
        throw new Error('Invalid shortcut');
    return { accelerator: [...modifiers.filter(part => parts.includes(part)), key].join('+'), hideWindows };
}
/** Own just the screenshot binding; an edit lease lets the recorder receive it. */
class ScreenshotShortcutManager {
    options;
    config = { accelerator: '', hideWindows: false };
    error = '';
    registered = '';
    editors = new Set();
    disposed = false;
    canHide = false;
    constructor(options) {
        this.options = options;
    }
    getState() {
        return { ...this.config, registered: !!this.registered, error: this.error };
    }
    restore(canHide) {
        this.canHide = canHide;
        try {
            this.config = parseScreenshotShortcut(JSON.parse((0, node_fs_1.readFileSync)(this.options.file, 'utf8')));
        }
        catch { /* Missing or malformed preferences leave the shortcut unset. */ }
        if (this.config.accelerator && this.config.hideWindows && !canHide)
            this.error = 'hideUnavailable';
        else
            this.resume();
        this.publish(this.error);
    }
    register(key) {
        try {
            return this.options.shortcuts.register(key, () => {
                if (!this.disposed && !this.editors.size && this.registered === key)
                    this.options.trigger(this.config.hideWindows);
            });
        }
        catch {
            return false;
        }
    }
    save(input, canHide) {
        this.canHide = canHide;
        let next;
        try {
            next = parseScreenshotShortcut(input);
        }
        catch {
            return this.publish('invalid');
        }
        if (next.accelerator && next.hideWindows && !canHide)
            return this.publish('hideUnavailable');
        const previous = this.registered;
        const needsRegistration = !!next.accelerator && next.accelerator !== previous;
        if (needsRegistration && !this.register(next.accelerator))
            return this.publish('conflict');
        const temporary = `${this.options.file}.tmp`;
        try {
            (0, node_fs_1.mkdirSync)((0, node_path_1.dirname)(this.options.file), { recursive: true });
            (0, node_fs_1.writeFileSync)(temporary, JSON.stringify(next), { mode: 0o600 });
            (0, node_fs_1.renameSync)(temporary, this.options.file);
        }
        catch {
            try {
                (0, node_fs_1.rmSync)(temporary, { force: true });
            }
            catch { /* Preserve the original save error. */ }
            if (needsRegistration)
                this.options.shortcuts.unregister(next.accelerator);
            return this.publish('saveFailed');
        }
        if (previous && previous !== next.accelerator)
            this.options.shortcuts.unregister(previous);
        this.config = next;
        this.registered = next.accelerator;
        if (this.editors.size && this.registered) {
            this.options.shortcuts.unregister(this.registered);
            this.registered = '';
        }
        return this.publish('');
    }
    setEditing(owner, editing) {
        if (editing) {
            this.editors.add(owner);
            if (this.registered)
                this.options.shortcuts.unregister(this.registered);
            this.registered = '';
        }
        else {
            this.editors.delete(owner);
            this.resume();
        }
        return this.publish(this.error);
    }
    releaseOwner(owner) {
        for (const editor of this.editors)
            if (editor.startsWith(`${owner}:`))
                this.editors.delete(editor);
        this.resume();
        this.publish(this.error);
    }
    resume() {
        if (this.disposed || this.editors.size || this.registered || !this.config.accelerator || (this.config.hideWindows && !this.canHide))
            return;
        if (this.register(this.config.accelerator)) {
            this.registered = this.config.accelerator;
            this.error = '';
        }
        else
            this.error = 'conflict';
    }
    publish(error) {
        this.error = error;
        const state = this.getState();
        this.options.changed(state);
        return state;
    }
    dispose() {
        this.disposed = true;
        if (this.registered)
            this.options.shortcuts.unregister(this.registered);
        this.registered = '';
        this.editors.clear();
    }
}
exports.ScreenshotShortcutManager = ScreenshotShortcutManager;
/** Route a global capture to one recently operated composer, never broadcast it. */
class ScreenshotShortcutTargets {
    targets = new Map();
    sequence = 0;
    claim(owner, id, activate) {
        const targets = this.targets.get(owner) ?? new Map();
        if (!targets.has(id) || activate)
            targets.set(id, ++this.sequence);
        this.targets.set(owner, targets);
    }
    release(owner, id) {
        if (id)
            this.targets.get(owner)?.delete(id);
        else
            this.targets.delete(owner);
    }
    pick(eligibleOwners, focusedOwner) {
        const candidates = eligibleOwners.flatMap(owner => [...(this.targets.get(owner) ?? [])].map(([targetId, sequence]) => ({ owner, targetId, sequence })));
        const focused = candidates.filter(target => target.owner === focusedOwner);
        return (focused.length ? focused : candidates).sort((a, b) => b.sequence - a.sequence)[0];
    }
}
exports.ScreenshotShortcutTargets = ScreenshotShortcutTargets;
//# sourceMappingURL=screenshot-shortcut.js.map