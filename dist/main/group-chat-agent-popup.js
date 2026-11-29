"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GROUP_CHAT_AGENT_LINK_FRAME = void 0;
exports.isGroupChatAgentLinkPopup = isGroupChatAgentLinkPopup;
exports.groupChatAgentLinkPopupResponse = groupChatAgentLinkPopupResponse;
exports.GROUP_CHAT_AGENT_LINK_FRAME = 'hermes-group-chat-agent-link';
function isGroupChatAgentLinkPopup(url, frameName) {
    if (frameName !== exports.GROUP_CHAT_AGENT_LINK_FRAME)
        return false;
    try {
        const parsed = new URL(url);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')
            return false;
        if (parsed.username || parsed.password)
            return false;
        if (parsed.pathname !== '/')
            return false;
        if (parsed.searchParams.size !== 1 || parsed.searchParams.get('groupChatAgentLink') !== '1')
            return false;
        return parsed.hash === '#/group-chat-link' || parsed.hash.startsWith('#/group-chat-link?');
    }
    catch {
        return false;
    }
}
function groupChatAgentLinkPopupResponse(url, frameName) {
    if (!isGroupChatAgentLinkPopup(url, frameName))
        return null;
    return {
        action: 'allow',
        overrideBrowserWindowOptions: {
            width: 540,
            height: 720,
            minWidth: 480,
            minHeight: 600,
            title:'Panda Studio',
            backgroundColor: '#0b0e0d',
            autoHideMenuBar: true,
            show: true,
            webPreferences: {
                contextIsolation: true,
                nodeIntegration: false,
                sandbox: true,
                webSecurity: true,
                allowRunningInsecureContent: false,
            },
        },
    };
}
//# sourceMappingURL=group-chat-agent-popup.js.map