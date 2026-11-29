"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_SNAPSHOT_LIMIT = exports.DEFAULT_SNAPSHOT_LIMIT = void 0;
exports.snapshotOptions = snapshotOptions;
exports.filterSnapshotNodes = filterSnapshotNodes;
exports.DEFAULT_SNAPSHOT_LIMIT = 100;
exports.MAX_SNAPSHOT_LIMIT = 300;
const INTERACTIVE_ROLES = new Set(['button', 'link', 'tab', 'checkbox', 'radio', 'switch', 'textbox',
    'searchbox', 'combobox', 'listbox', 'option', 'menuitem', 'menuitemcheckbox', 'menuitemradio',
    'slider', 'spinbutton', 'treeitem']);
function snapshotOptions(input) {
    for (const field of ['snapshotId', 'selector', 'query']) {
        const value = input[field];
        if (value !== undefined && (typeof value !== 'string' || !value.trim() || value.length > 2000)) {
            throw new Error(`${field} must be 1-2000 characters`);
        }
    }
    for (const [field, min, max] of [['offset', 0, Number.MAX_SAFE_INTEGER], ['limit', 1, exports.MAX_SNAPSHOT_LIMIT]]) {
        const value = input[field];
        if (value !== undefined && (!Number.isSafeInteger(value) || value < min || value > max)) {
            throw new Error(`${field} must be an integer between ${min} and ${max}`);
        }
    }
    if (input.interactiveOnly !== undefined && typeof input.interactiveOnly !== 'boolean')
        throw new Error('interactive_only must be a boolean');
    if (input.snapshotId && (input.selector !== undefined || input.query !== undefined || input.interactiveOnly !== undefined)) {
        throw new Error('Do not change selector/query/interactive_only when continuing a snapshot; omit snapshot_id for a new search');
    }
    return { ...input, offset: input.offset ?? 0, limit: input.limit ?? exports.DEFAULT_SNAPSHOT_LIMIT };
}
const normalize = (value) => value.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, ' ').trim();
/** Deterministic search over the complete AX tree, before applying the response budget. */
function filterSnapshotNodes(nodes, options) {
    const query = options.query ? normalize(options.query) : '';
    return nodes.filter(node => (!options.interactiveOnly || INTERACTIVE_ROLES.has(node.role.toLowerCase()))
        && (!query || normalize(`${node.role} ${node.name} ${node.description || ''}`).includes(query)));
}
//# sourceMappingURL=browser-snapshot.js.map