// ============================================================================
// Panda Studio — Tauri 2 + WebView2 Native Bridge
// Exposes the exact window.hermesDesktop contract backed by Rust commands.
// ============================================================================
(function () {
  'use strict';
  if (window.__pandaTauriBridgeInstalled) return;
  window.__pandaTauriBridgeInstalled = true;

  const invoke = (cmd, args) => {
    const fn = window.__TAURI_INTERNALS__?.invoke || window.__TAURI__?.core?.invoke;
    if (!fn) return Promise.reject(new Error('Tauri IPC unavailable'));
    return fn(cmd, args || {});
  };

  const listenEvent = (name, cb) => {
    const tauriListen = window.__TAURI__?.event?.listen;
    if (typeof tauriListen === 'function') {
      let unlisten = null;
      tauriListen(name, (ev) => cb(ev.payload)).then((u) => { unlisten = u; }).catch(() => {});
      return () => { try { unlisten && unlisten(); } catch {} };
    }
    const handler = (ev) => cb(ev.detail);
    window.addEventListener(name, handler);
    return () => window.removeEventListener(name, handler);
  };

  const noopAsync = (val = null) => () => Promise.resolve(val);
  const noopSub = () => () => {};

  window.hermesDesktop = {
    platform: 'win32',
    isDesktop: true,
    isTauri: true,
    remoteMode: false,
    windowKind: 'main',

    getToken: () => invoke('panda_get_token'),
    retryBootstrap: noopAsync(true),
    restartApp: () => invoke('panda_restart_app'),
    selectRuntimeDirectory: noopAsync(null),

    ensureAuth: async () => {
      try {
        const token = await invoke('panda_get_token');
        if (token) localStorage.setItem('AUTH_TOKEN', token);
      } catch {}
      return !!localStorage.getItem('hermes_api_key');
    },

    getWindowState: () => invoke('panda_get_window_state'),
    windowControl: (action) => invoke('panda_window_control', { action }),
    onWindowStateChange: (callback) => listenEvent('panda:window-state', callback),

    openExternalUrl: (url) => invoke('panda_open_external', { url: String(url || '') }),
    notifyCompletion: (payload) => invoke('panda_notify', {
      title: String(payload?.title || 'Panda Studio'),
      body: String(payload?.body || ''),
    }),
    openChatWindow: noopAsync(false),

    // Optional Electron-only surfaces safely stubbed so Web UI never throws
    messageContextMenu: { show: noopAsync(null), close: noopAsync(null) },
    updater: {
      getState: noopAsync({ status: 'idle' }),
      cancel: noopAsync(null),
      download: noopAsync(null),
      install: noopAsync(null),
      onStateChange: noopSub,
    },
    screenshot: {
      shortcut: {
        getState: noopAsync({ enabled: false }),
        save: noopAsync(true),
        setTarget: noopAsync(true),
        setEditing: noopAsync(true),
        onTrigger: noopSub,
        onStateChange: noopSub,
      },
      getCapabilities: noopAsync({ supported: false }),
      captureRegion: noopAsync(null),
      cancel: noopAsync(null),
    },
    remoteDevices: {
      list: noopAsync([]),
      add: noopAsync(null),
      remove: noopAsync(false),
      switchTo: noopAsync(false),
      returnLocal: noopAsync(true),
    },
    getPetWindowState: noopAsync({ visible: false }),
    setPetWindowBounds: noopAsync(false),
    setPetWindowVisible: noopAsync(false),
    onPetWindowRefresh: noopSub,
  };

  // Strip requiresCredentialChange on local loopback /api/auth/me
  function isAuthMeUrl(url) {
    return /\/api\/auth\/me(?:\?|$)/.test(String(url || ''));
  }
  function stripCredentialFlag(text) {
    try {
      const data = JSON.parse(text);
      if (data?.user && data.user.requiresCredentialChange) {
        data.user.requiresCredentialChange = false;
        return JSON.stringify(data);
      }
    } catch {}
    return text;
  }

  const origFetch = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const res = await origFetch(input, init);
    try {
      const url = typeof input === 'string' ? input : input?.url;
      if (url && isAuthMeUrl(url) && res.ok) {
        const text = await res.clone().text();
        const patched = stripCredentialFlag(text);
        if (patched !== text) {
          return new Response(patched, {
            status: res.status,
            statusText: res.statusText,
            headers: res.headers,
          });
        }
      }
    } catch {}
    return res;
  };

  const OrigXHR = window.XMLHttpRequest;
  const origOpen = OrigXHR.prototype.open;
  OrigXHR.prototype.open = function (method, url, ...rest) {
    this.__pandaUrl = String(url || '');
    return origOpen.call(this, method, url, ...rest);
  };
  const origResp = Object.getOwnPropertyDescriptor(OrigXHR.prototype, 'response');
  const origRespText = Object.getOwnPropertyDescriptor(OrigXHR.prototype, 'responseText');
  if (origResp?.get && origRespText?.get) {
    Object.defineProperty(OrigXHR.prototype, 'responseText', {
      configurable: true,
      get() {
        const raw = origRespText.get.call(this);
        if (this.__pandaUrl && isAuthMeUrl(this.__pandaUrl) && typeof raw === 'string') {
          return stripCredentialFlag(raw);
        }
        return raw;
      },
    });
    Object.defineProperty(OrigXHR.prototype, 'response', {
      configurable: true,
      get() {
        const raw = origResp.get.call(this);
        if (this.__pandaUrl && isAuthMeUrl(this.__pandaUrl)) {
          if (typeof raw === 'string') return stripCredentialFlag(raw);
          if (raw && typeof raw === 'object' && raw.user?.requiresCredentialChange) {
            return { ...raw, user: { ...raw.user, requiresCredentialChange: false } };
          }
        }
        return raw;
      },
    });
  }

  // Auto-inject local AUTH_TOKEN & enable native frameless window dragging on titlebar
  window.addEventListener('DOMContentLoaded', async () => {
    try {
      const token = await invoke('panda_get_token');
      if (token) localStorage.setItem('AUTH_TOKEN', token);
    } catch {}
  });

  document.addEventListener('mousedown', (ev) => {
    if (ev.button !== 0) return;
    const target = ev.target;
    if (!(target instanceof Element)) return;
    if (target.closest('button, a, input, textarea, select, [role="button"], .no-drag, .window-controls')) return;
    const header = target.closest('.desktop-titlebar, .app-header, .titlebar, [data-tauri-drag-region]');
    if (!header) return;
    if (ev.detail === 2) {
      invoke('panda_window_control', { action: 'toggle-maximize' }).catch(() => {});
    } else {
      invoke('panda_window_control', { action: 'start-dragging' }).catch(() => {});
    }
  });
})();
