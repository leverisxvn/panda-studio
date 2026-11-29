"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeMessageSelectionContextMenu = closeMessageSelectionContextMenu;
exports.showMessageSelectionContextMenu = showMessageSelectionContextMenu;
exports.registerMessageSelectionContextMenuIpc = registerMessageSelectionContextMenuIpc;
exports.installSelectionContextMenu = installSelectionContextMenu;
const electron_1 = require("electron");
const messageMenus = new WeakMap();
function closeMessageSelectionContextMenu(targetWindow) {
    const pending = messageMenus.get(targetWindow);
    if (!pending)
        return;
    pending.finish(null);
    if (!targetWindow.isDestroyed())
        pending.menu.closePopup(targetWindow);
}
function showMessageSelectionContextMenu(targetWindow, request) {
    const input = request;
    if (!input || typeof input.label !== 'string' || !input.label.trim() || input.label.length > 200
        || typeof input.enabled !== 'boolean' || typeof input.hasSelection !== 'boolean') {
        throw new Error('Invalid message context menu request');
    }
    closeMessageSelectionContextMenu(targetWindow);
    if (targetWindow.isDestroyed())
        return Promise.resolve(null);
    const enabled = input.enabled;
    return new Promise(resolve => {
        const finish = (action) => {
            if (messageMenus.get(targetWindow)?.finish === finish)
                messageMenus.delete(targetWindow);
            resolve(action);
        };
        const template = input.hasSelection
            ? [{ role: 'copy' }, { type: 'separator' }]
            : [];
        template.push({ label: input.label, enabled, click: () => finish(enabled ? 'select-messages' : null) });
        const menu = electron_1.Menu.buildFromTemplate(template);
        messageMenus.set(targetWindow, { menu, finish });
        menu.popup({ window: targetWindow, callback: () => finish(null) });
    });
}
function registerMessageSelectionContextMenuIpc(windowForEvent) {
    electron_1.ipcMain.handle('hermes-desktop:message-context-menu-show', (event, request) => (showMessageSelectionContextMenu(windowForEvent(event), request)));
    electron_1.ipcMain.handle('hermes-desktop:message-context-menu-close', event => {
        closeMessageSelectionContextMenu(windowForEvent(event));
    });
}
function installSelectionContextMenu(targetWindow) {
    targetWindow.on('closed', () => closeMessageSelectionContextMenu(targetWindow));
    targetWindow.webContents.on('did-start-navigation', (_event, _url, _inPlace, isMainFrame) => {
        if (isMainFrame)
            closeMessageSelectionContextMenu(targetWindow);
    });
    targetWindow.webContents.on('render-process-gone', () => closeMessageSelectionContextMenu(targetWindow));
    targetWindow.webContents.on('context-menu', (_event, params) => {
        let template;
        if (params.isEditable) {
            template = [
                { role: 'cut', enabled: params.editFlags.canCut },
                { role: 'copy', enabled: params.editFlags.canCopy },
                { role: 'paste', enabled: params.editFlags.canPaste },
                { type: 'separator' },
                { role: 'selectAll', enabled: params.editFlags.canSelectAll },
            ];
        }
        else if (params.selectionText && params.editFlags.canCopy) {
            template = [{ role: 'copy' }];
        }
        else {
            return;
        }
        electron_1.Menu.buildFromTemplate(template).popup({ window: targetWindow });
    });
}
//# sourceMappingURL=selection-context-menu.js.map