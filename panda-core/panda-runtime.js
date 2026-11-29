// ============================================================================
// Panda Studio — Native Runtime (Appearance, Pixel Panda Rig, Motion & VFX)
// - 100% standalone Panda Studio identity (zero legacy branding)
// - 4 Panda Palettes + 5 Accents + macOS Sequoia Appearance Control Sheet
// - State-Driven Pixel Panda Mascots (Pao & Mochi)
// - CPU-optimized: throttled Specular Rim, ~14fps Pixel Panda, 0% when hidden
// - Hotkeys: Ctrl+Shift+P (Appearance Sheet), Ctrl+Shift+R (Reload UI)
// ============================================================================
(function () {
  'use strict';
  if (window.__pandaStudioRuntime) return;

  const STORAGE_KEY = 'panda_studio_appearance_v1';
  const DEFAULTS = {
    palette: 'bamboo-ink',     // bamboo-ink | midnight-panda | sakura-night | jade-mist | warm-paper | sakura-blossom
    accent: 'bamboo',          // bamboo | ink | sakura | amber | glacier
    windowControls: 'macos',   // macos | default
    effortVfx: 'jade',         // jade | fire | lightning | off
    pandaMode: 'duo',          // duo | solo | off
    sakuraBg: 'auto',          // auto | on | off
    cards: true,
    prismRim: true,
    smoothCaret: true,
    streamEffects: true,
    ligatures: true,
    voiceEnabled: true,
    voiceAuto: false,
    voiceEngine: 'edge',       // edge | gemini
    voiceId: 'auto',
    geminiVoice: 'Kore',
    geminiTtsKey: '',
    voiceRate: 1.0,
  };

  function loadCfg() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return { ...DEFAULTS, ...(raw && typeof raw === 'object' ? raw : {}) };
    } catch {
      return { ...DEFAULTS };
    }
  }
  function saveCfg(c) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(c)); } catch {}
  }

  let cfg = loadCfg();

  // --------------------------------------------------------------------------
  // 1. ROOT ATTRIBUTE SYNC
  // --------------------------------------------------------------------------
  function isLightMode() {
    return cfg.palette === 'jade-mist' || cfg.palette === 'warm-paper' || cfg.palette === 'sakura-blossom';
  }

  function syncRootAttrs() {
    const html = document.documentElement;
    const light = isLightMode();
    const basePalette = cfg.palette === 'warm-paper' ? 'warm' : 'obsidian';
    const lightPreset = cfg.palette === 'warm-paper' ? 'alabaster' : 'crystal';

    html.setAttribute('data-ag-cs-style', '1');
    html.setAttribute('data-ag-cs-palette', basePalette);
    html.setAttribute('data-ag-cs-theme', light ? 'light' : 'dark');
    html.setAttribute('data-ag-cs-light-preset', lightPreset);
    html.setAttribute('data-ag-cs-accent', cfg.accent === 'ink' ? 'mono' : (cfg.accent || 'bamboo'));
    html.setAttribute('data-ag-cs-corners', 'balanced');
    html.setAttribute('data-ag-cs-ligatures', cfg.ligatures ? '1' : '0');
    html.setAttribute('data-ag-cs-ambient', '1');
    html.setAttribute('data-ag-cs-motion', 'ultra');

    html.setAttribute('data-panda-palette', cfg.palette || 'bamboo-ink');
    html.setAttribute('data-panda-accent', cfg.accent || 'bamboo');
    html.setAttribute('data-ps-win-controls', cfg.windowControls || 'macos');
    html.setAttribute('data-ps-cards', cfg.cards ? '1' : '0');
    html.setAttribute('data-ps-caret', cfg.smoothCaret ? '1' : '0');
    html.setAttribute('data-ps-stream', cfg.streamEffects ? '1' : '0');
    html.setAttribute('data-ps-effort-vfx', cfg.effortVfx || 'jade');
    html.classList.toggle('dark', !light);

    if (document.title !== 'Panda Studio' && /studio/i.test(document.title)) {
      document.title = 'Panda Studio';
    }
  }

  function findComposerHost() {
    return (
      document.querySelector('.chat-input-area .input-wrapper') ||
      document.querySelector('.input-wrapper') ||
      document.querySelector('.chat-input-area .n-input') ||
      document.querySelector('.chat-input-area')
    );
  }

  // --------------------------------------------------------------------------
  // 2. CPU-OPTIMIZED SPECULAR RIM CANVAS CONTROLLER
  // --------------------------------------------------------------------------
  let rimCtl = null;
  let rimPointerBound = false;
  let lastPointerMoveAt = 0;

  function syncSpecularRim() {
    const composer = findComposerHost();
    if (!cfg.prismRim) {
      document.querySelectorAll('[data-ag-cs-prism-box="1"]').forEach((el) => el.removeAttribute('data-ag-cs-prism-box'));
      if (rimCtl) { try { rimCtl.teardown(); } catch {} rimCtl = null; }
      return;
    }
    if (composer && composer.getAttribute('data-ag-cs-prism-box') !== '1') {
      composer.setAttribute('data-ag-cs-prism-box', '1');
    }
    if (!rimCtl && window.__agPrismRimCanvas?.createPrismRimCanvasController) {
      rimCtl = window.__agPrismRimCanvas.createPrismRimCanvasController({
        isDestroyed: () => !cfg.prismRim,
        isDarkTheme: () => !isLightMode(),
        motionReduced: () => document.hidden,
        getMinFrameGapMs: () => {
          if (document.hidden) return 1000;
          return (performance.now() - lastPointerMoveAt < 1200) ? 33 : 240;
        },
        getAmbientIntensity: () => 0.92,
        getAccentTone: () => (cfg.accent === 'ink' ? 'mono' : (cfg.accent || 'bamboo')),
        canMountRealCanvas: () => true,
        setAttrIfChanged: (el, k, v) => { if (el && el.getAttribute(k) !== v) el.setAttribute(k, v); },
        runGuardedMut: (fn) => { try { fn(); } catch {} },
      });
    }
    if (!rimPointerBound) {
      rimPointerBound = true;
      window.addEventListener('pointermove', (ev) => {
        lastPointerMoveAt = performance.now();
        if (rimCtl && cfg.prismRim && !document.hidden) {
          try { rimCtl.onPointerMove(ev); } catch {}
        }
      }, { passive: true, capture: true });
    }
    try { rimCtl?.rescanNow?.(); } catch {}
  }

  // --------------------------------------------------------------------------
  // 3. PIXEL PANDA MASCOT STAGE (Pao & Mochi)
  // --------------------------------------------------------------------------
  let pandaHost = null;
  let pandaRig = null;
  let pandaAnchor = null;

  function teardownPandas() {
    if (pandaRig) { try { pandaRig.destroy(); } catch {} pandaRig = null; }
    if (pandaHost) { pandaHost.remove(); pandaHost = null; }
    pandaAnchor = null;
  }

  function syncPandas() {
    if (cfg.pandaMode === 'off') { teardownPandas(); return; }
    const composer = findComposerHost();
    if (!composer || !window.__pandaMascotEngine?.mount) return;

    if (pandaAnchor === composer && pandaHost && pandaHost.isConnected && pandaRig) {
      pandaRig.setMode(cfg.pandaMode || 'duo');
      pandaRig.setLight(isLightMode());
      pandaRig.setAccent?.(cfg.accent || 'bamboo');
      return;
    }

    teardownPandas();
    pandaAnchor = composer;
    pandaHost = document.createElement('div');
    pandaHost.className = 'panda-mascot-host';
    composer.appendChild(pandaHost);
    pandaRig = window.__pandaMascotEngine.mount(pandaHost, {
      mode: cfg.pandaMode || 'duo',
      isLight: isLightMode(),
      accent: cfg.accent || 'bamboo',
    });
  }

  // --------------------------------------------------------------------------
  // 4. REASONING EFFORT SLIDER — 28px CAPSULE (Jade Flame | Fire | Lightning)
  // --------------------------------------------------------------------------
  function createEffortVfxEngine() {
    let activePop = null, clipEl = null, cv = null, ctx = null, glCv = null, lightningGl = null;
    let raf = 0, lastFrame = 0;

    const FW = 128, FH = 32;
    let heatBuf = new Float32Array(FW * FH);
    let heatNext = new Float32Array(FW * FH);
    let fireOff = null, fireOffCtx = null, fireImg = null, sparks = [];

    const fireLut = new Uint8ClampedArray(256 * 4);
    const jadeLut = new Uint8ClampedArray(256 * 4);
    const sakuraLut = new Uint8ClampedArray(256 * 4);

    for (let i = 0; i < 256; i++) {
      const v = i / 255;
      let r = 0, g = 0, b = 0, a = 0;
      if (v >= 0.08) {
        if (v < 0.34) { const k = (v - 0.08) / 0.26; r = Math.round(90 + k * 125); g = Math.round(8 + k * 24); b = Math.round(4 + k * 8); a = Math.round(k * 225); }
        else if (v < 0.66) { const k = (v - 0.34) / 0.32; r = Math.round(215 + k * 40); g = Math.round(32 + k * 130); b = Math.round(12 + k * 10); a = 245; }
        else if (v < 0.88) { const k = (v - 0.66) / 0.22; r = 255; g = Math.round(162 + k * 78); b = Math.round(22 + k * 90); a = 255; }
        else { const k = (v - 0.88) / 0.12; r = 255; g = Math.round(240 + k * 15); b = Math.round(112 + k * 135); a = 255; }
      }
      fireLut[i * 4] = r; fireLut[i * 4 + 1] = g; fireLut[i * 4 + 2] = b; fireLut[i * 4 + 3] = a;

      let jr = 0, jg = 0, jb = 0, ja = 0;
      if (v >= 0.08) {
        if (v < 0.34) { const k = (v - 0.08) / 0.26; jr = Math.round(4 + k * 10); jg = Math.round(62 + k * 88); jb = Math.round(44 + k * 56); ja = Math.round(k * 225); }
        else if (v < 0.66) { const k = (v - 0.34) / 0.32; jr = Math.round(14 + k * 38); jg = Math.round(150 + k * 68); jb = Math.round(100 + k * 58); ja = 245; }
        else if (v < 0.88) { const k = (v - 0.66) / 0.22; jr = Math.round(52 + k * 112); jg = Math.round(218 + k * 30); jb = Math.round(158 + k * 62); ja = 255; }
        else { const k = (v - 0.88) / 0.12; jr = Math.round(164 + k * 88); jg = Math.round(248 + k * 7); jb = Math.round(220 + k * 35); ja = 255; }
      }
      jadeLut[i * 4] = jr; jadeLut[i * 4 + 1] = jg; jadeLut[i * 4 + 2] = jb; jadeLut[i * 4 + 3] = ja;

      let sr = 0, sg = 0, sb = 0, sa = 0;
      if (v >= 0.08) {
        if (v < 0.34) { const k = (v - 0.08) / 0.26; sr = Math.round(92 + k * 96); sg = Math.round(10 + k * 22); sb = Math.round(52 + k * 56); sa = Math.round(k * 225); }
        else if (v < 0.66) { const k = (v - 0.34) / 0.32; sr = Math.round(188 + k * 56); sg = Math.round(32 + k * 82); sb = Math.round(108 + k * 74); sa = 245; }
        else if (v < 0.88) { const k = (v - 0.66) / 0.22; sr = 255; sg = Math.round(114 + k * 90); sb = Math.round(182 + k * 48); sa = 255; }
        else { const k = (v - 0.88) / 0.12; sr = 255; sg = Math.round(220 + k * 32); sb = Math.round(238 + k * 17); sa = 255; }
      }
      sakuraLut[i * 4] = sr; sakuraLut[i * 4 + 1] = sg; sakuraLut[i * 4 + 2] = sb; sakuraLut[i * 4 + 3] = sa;
    }

    const ensureFireBuffer = () => {
      if (!fireOff) {
        fireOff = document.createElement('canvas');
        fireOff.width = FW; fireOff.height = FH;
        fireOffCtx = fireOff.getContext('2d');
        fireImg = fireOffCtx.createImageData(FW, FH);
      }
    };

    const detach = () => {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (lightningGl) { try { lightningGl.destroy(); } catch {} lightningGl = null; }
      if (clipEl) { clipEl.remove(); clipEl = null; }
      cv = null; ctx = null; glCv = null; activePop = null;
      heatBuf.fill(0); sparks = [];
    };

    const readRatio = (pop) => {
      const rail = pop.querySelector('.n-slider-rail');
      const fill = pop.querySelector('.n-slider-rail__fill');
      const handle = pop.querySelector('.n-slider-handle-wrapper') || pop.querySelector('.n-slider-handle');
      if (!rail) return null;
      const rr = rail.getBoundingClientRect();
      if (rr.width < 12) return null;
      let ratio = 0;
      if (fill && fill.style.width && fill.style.width.endsWith('%')) ratio = Math.max(0, Math.min(1, parseFloat(fill.style.width) / 100));
      else if (fill) ratio = Math.max(0, Math.min(1, fill.getBoundingClientRect().width / rr.width));
      else if (handle) { const hr = handle.getBoundingClientRect(); ratio = Math.max(0, Math.min(1, (hr.left + hr.width * 0.5 - rr.left) / rr.width)); }
      return { ratio, width: rr.width, height: rr.height };
    };

    const applyDynamicCss = (pop, mode, t) => {
      const strong = pop.querySelector('strong');
      if (mode === 'jade') {
        pop.style.setProperty('--ps-effort-rail-bg', 'linear-gradient(180deg, #07110e 0%, #0e1c17 100%)');
        pop.style.setProperty('--ps-effort-fill', t < 0.3
          ? 'linear-gradient(90deg, #064e3b 0%, #059669 75%, #10b981 100%)'
          : 'linear-gradient(90deg, #022c22 0%, #047857 42%, #10b981 78%, #34d399 100%)');
        pop.style.setProperty('--ps-effort-glow', `0 0 ${Math.round(8 + t * 18)}px rgba(16, 185, 129, ${(0.18 + t * 0.46).toFixed(2)})`);
        pop.style.setProperty('--ps-effort-thumb-glow', `0 0 ${Math.round(8 + t * 14)}px rgba(110, 231, 183, ${(0.35 + t * 0.5).toFixed(2)})`);
        pop.style.boxShadow = `0 12px 32px rgba(0,0,0,0.52), 0 0 ${Math.round(4 + t * 18)}px rgba(16, 185, 129, ${(0.06 + t * 0.24).toFixed(2)})`;
        if (strong) {
          strong.style.color = t > 0.72 ? '#6ee7b7' : t > 0.4 ? '#34d399' : '#10b981';
          strong.style.textShadow = t > 0.4 ? `0 0 ${Math.round(6 + t * 8)}px rgba(52, 211, 153, 0.55)` : 'none';
        }
      } else if (mode === 'sakura') {
        pop.style.setProperty('--ps-effort-rail-bg', 'linear-gradient(180deg, #160912 0%, #24101d 100%)');
        pop.style.setProperty('--ps-effort-fill', t < 0.3
          ? 'linear-gradient(90deg, #500724 0%, #be185d 70%, #f472b6 100%)'
          : 'linear-gradient(90deg, #500724 0%, #9d174d 38%, #db2777 72%, #f9a8d4 100%)');
        pop.style.setProperty('--ps-effort-glow', `0 0 ${Math.round(8 + t * 18)}px rgba(244, 114, 182, ${(0.22 + t * 0.50).toFixed(2)})`);
        pop.style.setProperty('--ps-effort-thumb-glow', `0 0 ${Math.round(8 + t * 14)}px rgba(251, 207, 232, ${(0.38 + t * 0.50).toFixed(2)})`);
        pop.style.boxShadow = `0 12px 32px rgba(0,0,0,0.52), 0 0 ${Math.round(4 + t * 18)}px rgba(244, 114, 182, ${(0.08 + t * 0.26).toFixed(2)})`;
        if (strong) {
          strong.style.color = t > 0.72 ? '#fbcfe8' : t > 0.4 ? '#f9a8d4' : '#f472b6';
          strong.style.textShadow = t > 0.4 ? `0 0 ${Math.round(6 + t * 8)}px rgba(244, 114, 182, 0.58)` : 'none';
        }
      } else if (mode === 'fire') {
        pop.style.setProperty('--ps-effort-rail-bg', 'linear-gradient(180deg, #0d0a0c 0%, #171216 100%)');
        pop.style.setProperty('--ps-effort-fill', t < 0.3
          ? 'linear-gradient(90deg, #1e293b 0%, #7c2d12 70%, #ea580c 100%)'
          : 'linear-gradient(90deg, #450a0a 0%, #991b1b 35%, #dc2626 68%, #f97316 100%)');
        pop.style.setProperty('--ps-effort-glow', `0 0 ${Math.round(8 + t * 18)}px rgba(220, 38, 38, ${(0.18 + t * 0.48).toFixed(2)})`);
        pop.style.setProperty('--ps-effort-thumb-glow', `0 0 ${Math.round(8 + t * 14)}px rgba(251, 146, 60, ${(0.35 + t * 0.5).toFixed(2)})`);
        pop.style.boxShadow = `0 12px 32px rgba(0,0,0,0.52), 0 0 ${Math.round(4 + t * 18)}px rgba(220, 38, 38, ${(0.05 + t * 0.24).toFixed(2)})`;
        if (strong) {
          strong.style.color = t > 0.72 ? '#ff5a36' : t > 0.4 ? '#fb923c' : '#fbbf24';
          strong.style.textShadow = t > 0.4 ? `0 0 ${Math.round(6 + t * 8)}px rgba(239, 68, 68, 0.55)` : 'none';
        }
      } else if (mode === 'lightning') {
        pop.style.setProperty('--ps-effort-rail-bg', 'linear-gradient(180deg, #0b0d1a 0%, #14172b 100%)');
        pop.style.setProperty('--ps-effort-fill', t < 0.3
          ? 'linear-gradient(90deg, #0c4a6e 0%, #0284c7 65%, #38bdf8 100%)'
          : 'linear-gradient(90deg, #1e1045 0%, #4c1d95 35%, #7c3aed 72%, #a855f7 100%)');
        pop.style.setProperty('--ps-effort-glow', `0 0 ${Math.round(8 + t * 18)}px rgba(124, 58, 237, ${(0.2 + t * 0.52).toFixed(2)})`);
        pop.style.setProperty('--ps-effort-thumb-glow', `0 0 ${Math.round(8 + t * 14)}px rgba(167, 139, 250, ${(0.35 + t * 0.55).toFixed(2)})`);
        pop.style.boxShadow = `0 12px 32px rgba(0,0,0,0.52), 0 0 ${Math.round(4 + t * 20)}px rgba(124, 58, 237, ${(0.06 + t * 0.26).toFixed(2)})`;
        if (strong) {
          strong.style.color = t > 0.72 ? '#c084fc' : t > 0.4 ? '#818cf8' : '#38bdf8';
          strong.style.textShadow = t > 0.4 ? `0 0 ${Math.round(6 + t * 8)}px rgba(139, 92, 246, 0.65)` : 'none';
        }
      }
    };

    const renderCellularFlame = (m, now, dt, flameKind) => {
      ensureFireBuffer();
      const t = m.ratio;
      const activeCols = Math.max(10, Math.min(FW - 1, Math.round(FW * Math.max(0.08, t))));

      for (let x = 0; x < FW; x++) {
        const idx0 = (FH - 1) * FW + x, idx1 = (FH - 2) * FW + x;
        if (x <= activeCols) {
          const edgeFade = x > activeCols - 6 ? Math.max(0, (activeCols - x) / 6) : 1;
          const posBoost = 0.78 + 0.35 * (x / Math.max(1, activeCols));
          const flicker = Math.sin(x * 0.42 + now * 0.015) * 0.12 + (Math.random() - 0.35) * 0.55;
          const baseFuel = (0.58 + t * 0.52) * posBoost * edgeFade;
          heatBuf[idx0] = Math.max(0, Math.min(1, baseFuel + flicker));
          heatBuf[idx1] = Math.max(0, Math.min(1, (baseFuel + flicker * 0.7) * 0.92));
        } else {
          heatBuf[idx0] *= 0.65; heatBuf[idx1] *= 0.65;
        }
      }

      const baseCool = 0.068 - t * 0.036;
      const windBias = Math.sin(now * 0.004) * 0.25;
      for (let y = 0; y < FH - 2; y++) {
        for (let x = 0; x < FW; x++) {
          const sx = Math.max(0, Math.min(FW - 1, x + Math.round((Math.random() - 0.5) * 1.45 + windBias)));
          const avg = heatBuf[(y + 1) * FW + sx] * 0.46 + heatBuf[(y + 2) * FW + x] * 0.24 +
            heatBuf[(y + 1) * FW + Math.max(0, x - 1)] * 0.15 + heatBuf[(y + 1) * FW + Math.min(FW - 1, x + 1)] * 0.15;
          heatNext[y * FW + x] = Math.max(0, avg - baseCool * (0.65 + Math.random() * 0.85));
        }
      }
      for (let x = 0; x < FW; x++) {
        heatNext[(FH - 1) * FW + x] = heatBuf[(FH - 1) * FW + x];
        heatNext[(FH - 2) * FW + x] = heatBuf[(FH - 2) * FW + x];
      }
      const tmp = heatBuf; heatBuf = heatNext; heatNext = tmp;

      const lut = flameKind === 'jade' ? jadeLut : flameKind === 'sakura' ? sakuraLut : fireLut;
      const data = fireImg.data;
      const heatBoost = 0.82 + t * 0.32;
      for (let i = 0; i < FW * FH; i++) {
        const val = Math.max(0, Math.min(255, Math.round(heatBuf[i] * heatBoost * 255)));
        const p = i * 4, lp = val * 4;
        data[p] = lut[lp]; data[p + 1] = lut[lp + 1]; data[p + 2] = lut[lp + 2]; data[p + 3] = lut[lp + 3];
      }
      fireOffCtx.putImageData(fireImg, 0, 0);

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(fireOff, 0, 0, m.width, m.height);

      const fillPx = m.width * Math.max(0.08, t);
      if (Math.random() < 0.25 + t * 0.55) {
        sparks.push({
          x: Math.random() * fillPx, y: m.height - 3,
          vx: (Math.random() - 0.35) * (16 + t * 24),
          vy: -(22 + Math.random() * (28 + t * 35)),
          size: 0.9 + Math.random() * 1.0, life: 0, maxLife: 0.3 + Math.random() * 0.32,
        });
      }
      if (sparks.length > 30) sparks.splice(0, sparks.length - 30);

      const nextSp = [];
      for (const s of sparks) {
        s.life += dt;
        if (s.life >= s.maxLife) continue;
        s.x += s.vx * dt; s.y += s.vy * dt;
        const a = (1 - s.life / s.maxLife) * 0.95;
        ctx.fillStyle = flameKind === 'jade'
          ? `rgba(180, 255, 224, ${a})`
          : flameKind === 'sakura'
          ? `rgba(255, 220, 240, ${a})`
          : `rgba(255, 245, 195, ${a})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2); ctx.fill();
        nextSp.push(s);
      }
      sparks = nextSp;
      ctx.restore();
    };

    const renderFrame = (now) => {
      raf = 0;
      if (!activePop || !activePop.isConnected || !clipEl || !clipEl.isConnected || cfg.effortVfx === 'off') {
        detach(); return;
      }
      const mode = cfg.effortVfx || 'jade';
      const dt = Math.min(0.05, Math.max(0.008, (now - (lastFrame || now)) / 1000));
      lastFrame = now;

      const m = readRatio(activePop);
      if (!m) { raf = requestAnimationFrame(renderFrame); return; }

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      applyDynamicCss(activePop, mode, m.ratio);

      if (mode === 'lightning') {
        if (cv) cv.style.display = 'none';
        if (glCv) glCv.style.display = 'block';
        if (!lightningGl && glCv && window.__epReactBitsLightning?.createLightningRenderer) {
          lightningGl = window.__epReactBitsLightning.createLightningRenderer(glCv);
        }
        if (lightningGl) lightningGl.render(dt, m.width, m.height, dpr, m.ratio);
      } else {
        if (glCv) glCv.style.display = 'none';
        if (cv) cv.style.display = 'block';
        const cw = Math.max(10, Math.round(m.width * dpr));
        const ch = Math.max(10, Math.round(m.height * dpr));
        if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
        ctx.clearRect(0, 0, cw, ch);
        ctx.save(); ctx.scale(dpr, dpr);
        renderCellularFlame(m, now, dt, mode);
        ctx.restore();
      }
      raf = requestAnimationFrame(renderFrame);
    };

    const scan = () => {
      if (cfg.effortVfx === 'off') { detach(); return; }
      const pop = document.querySelector('.reasoning-effort-slider-popover');
      const rail = pop?.querySelector('.n-slider-rail');
      if (!pop || !rail) { if (activePop) detach(); return; }
      if (activePop === pop && clipEl && clipEl.isConnected && clipEl.parentElement === rail) return;

      detach();
      activePop = pop;
      clipEl = document.createElement('div');
      clipEl.className = 'ps-effort-pill-clip';

      cv = document.createElement('canvas');
      cv.className = 'ps-effort-vfx-canvas';
      cv.setAttribute('aria-hidden', 'true');

      glCv = document.createElement('canvas');
      glCv.className = 'ps-effort-vfx-canvas';
      glCv.setAttribute('aria-hidden', 'true');
      glCv.style.display = 'none';

      const dots = document.createElement('div');
      dots.className = 'ps-effort-dots';
      for (let i = 0; i < 5; i++) dots.appendChild(document.createElement('i'));

      clipEl.append(cv, glCv, dots);
      const handles = rail.querySelector('.n-slider-handles');
      if (handles) rail.insertBefore(clipEl, handles);
      else rail.appendChild(clipEl);

      ctx = cv.getContext('2d');
      lastFrame = performance.now();
      raf = requestAnimationFrame(renderFrame);
    };

    return { scan, detach };
  }

  const effortVfx = createEffortVfxEngine();

  // --------------------------------------------------------------------------
  // 5. ULTRA-SNAPPY APPLE SMOOTH CARET (~35ms glide, 0% CPU idle)
  // --------------------------------------------------------------------------
  const caretEl = document.createElement('div');
  caretEl.className = 'ps-smooth-caret';
  const trailEl = document.createElement('div');
  trailEl.className = 'ps-smooth-caret-trail';
  const mirror = document.createElement('div');
  mirror.style.cssText = 'position:fixed;top:-9999px;left:-9999px;visibility:hidden;pointer-events:none;white-space:pre-wrap;word-wrap:break-word;overflow-wrap:break-word;';
  document.body.append(trailEl, caretEl, mirror);

  let caretRaf = 0, caretIdleTimer = 0, activeInput = null;
  let cachedMirrorEl = null, cachedMirrorW = 0, cachedLh = 20, caretLastT = 0;
  const csPhys = { x: 0, y: 0, tx: 0, ty: 0, h: 19, th: 19, txTrail: 0, tyTrail: 0, visible: false, init: false };

  function hideSpringCaret() {
    csPhys.visible = false; csPhys.init = false;
    caretEl.style.opacity = '0'; trailEl.style.opacity = '0';
    caretEl.classList.remove('ps-caret-idle', 'ps-caret-typing');
    if (activeInput) { activeInput.classList.remove('ps-caret-active-input'); activeInput = null; }
    if (caretRaf) { cancelAnimationFrame(caretRaf); caretRaf = 0; }
  }

  function stepSpringCaret(now) {
    caretRaf = 0;
    if (!csPhys.visible || !cfg.smoothCaret) { caretEl.style.opacity = '0'; trailEl.style.opacity = '0'; return; }
    const dt = Math.min(0.032, Math.max(0.004, (now - (caretLastT || now)) / 1000));
    caretLastT = now;

    const alpha = 1 - Math.exp(-dt * 48);
    const trailAlpha = 1 - Math.exp(-dt * 24);
    const dx = csPhys.tx - csPhys.x, dy = csPhys.ty - csPhys.y;

    csPhys.x += dx * alpha; csPhys.y += dy * alpha;
    csPhys.h += (csPhys.th - csPhys.h) * Math.min(1, dt * 36);
    csPhys.txTrail += (csPhys.x - csPhys.txTrail) * trailAlpha;
    csPhys.tyTrail += (csPhys.y - csPhys.tyTrail) * trailAlpha;

    const tilt = Math.max(-4.5, Math.min(4.5, dx * 0.22));
    caretEl.style.height = `${csPhys.h.toFixed(1)}px`;
    caretEl.style.transform = `translate3d(${csPhys.x.toFixed(2)}px, ${csPhys.y.toFixed(2)}px, 0) skewX(${(-tilt).toFixed(2)}deg)`;
    caretEl.style.opacity = '1';

    const trailDist = Math.hypot(csPhys.x - csPhys.txTrail, csPhys.y - csPhys.tyTrail);
    if (trailDist > 1.8) {
      trailEl.style.height = `${csPhys.h.toFixed(1)}px`;
      trailEl.style.transform = `translate3d(${csPhys.txTrail.toFixed(2)}px, ${csPhys.tyTrail.toFixed(2)}px, 0)`;
      trailEl.style.opacity = String(Math.min(0.40, trailDist * 0.034));
    } else {
      trailEl.style.opacity = '0';
    }

    if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15 || trailDist > 0.4) {
      caretRaf = requestAnimationFrame(stepSpringCaret);
    } else {
      csPhys.x = csPhys.tx; csPhys.y = csPhys.ty;
      caretEl.style.transform = `translate3d(${csPhys.x.toFixed(2)}px, ${csPhys.y.toFixed(2)}px, 0)`;
      trailEl.style.opacity = '0';
    }
  }

  function syncMirrorStyles(el, rectWidth) {
    if (cachedMirrorEl === el && Math.abs(cachedMirrorW - rectWidth) < 1) return;
    cachedMirrorEl = el; cachedMirrorW = rectWidth;
    const cs = getComputedStyle(el);
    for (const p of ['boxSizing','fontFamily','fontSize','fontWeight','fontStyle','letterSpacing','lineHeight','paddingTop','paddingRight','paddingBottom','paddingLeft','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','textIndent','tabSize']) {
      mirror.style[p] = cs[p];
    }
    mirror.style.width = `${rectWidth}px`;
    cachedLh = Math.min(24, parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4 || 20);
  }

  function measureCaretTarget(el) {
    const rect = el.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return null;
    if (el.tagName === 'TEXTAREA') {
      const pos = el.selectionEnd;
      if (pos == null) return null;
      syncMirrorStyles(el, rect.width);
      mirror.textContent = el.value.slice(0, pos);
      const span = document.createElement('span');
      span.textContent = '\u200b';
      mirror.appendChild(span);
      const mr = span.getBoundingClientRect(), br = mirror.getBoundingClientRect();
      const x = rect.left + (mr.left - br.left) - el.scrollLeft;
      const y = rect.top + (mr.top - br.top) - el.scrollTop;
      if (y < rect.top - 2 || y > rect.bottom - 4 || x < rect.left - 2 || x > rect.right + 2) return null;
      return { x, y, h: cachedLh };
    }
    if (el.isContentEditable) {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && sel.isCollapsed) {
        const r = sel.getRangeAt(0).getBoundingClientRect();
        if (r.height > 0 && r.top >= rect.top - 2 && r.bottom <= rect.bottom + 4) {
          return { x: r.left, y: r.top, h: Math.min(r.height, 24) };
        }
      }
    }
    return null;
  }

  function updateTaCaret(isTypingEvent = false) {
    if (!cfg.smoothCaret) { hideSpringCaret(); return; }
    const el = document.activeElement;
    if (!el || (el.tagName !== 'TEXTAREA' && !el.isContentEditable)) { hideSpringCaret(); return; }
    if (activeInput !== el) {
      if (activeInput) activeInput.classList.remove('ps-caret-active-input');
      activeInput = el;
      activeInput.classList.add('ps-caret-active-input');
      csPhys.init = false;
    }
    const target = measureCaretTarget(el);
    if (!target) { caretEl.style.opacity = '0'; trailEl.style.opacity = '0'; return; }

    csPhys.tx = target.x; csPhys.ty = target.y; csPhys.th = target.h;
    if (!csPhys.init) {
      csPhys.x = csPhys.txTrail = target.x; csPhys.y = csPhys.tyTrail = target.y; csPhys.h = target.h;
      csPhys.init = true;
    }
    csPhys.visible = true;

    caretEl.classList.remove('ps-caret-idle');
    if (isTypingEvent) caretEl.classList.add('ps-caret-typing');
    clearTimeout(caretIdleTimer);
    caretIdleTimer = setTimeout(() => {
      caretEl.classList.remove('ps-caret-typing');
      caretEl.classList.add('ps-caret-idle');
    }, 520);

    if (!caretRaf) { caretLastT = performance.now(); caretRaf = requestAnimationFrame(stepSpringCaret); }
  }

  window.addEventListener('input', () => updateTaCaret(true), true);
  window.addEventListener('keydown', () => setTimeout(() => updateTaCaret(true), 0), true);
  for (const evName of ['click', 'focusin', 'scroll']) window.addEventListener(evName, () => updateTaCaret(false), true);
  window.addEventListener('resize', () => { cachedMirrorEl = null; }, { passive: true });
  window.addEventListener('blur', hideSpringCaret);

  // --------------------------------------------------------------------------
  // 6. APPLE STAGGERED CASCADE & DOM OBSERVER
  // --------------------------------------------------------------------------
  const CASCADE_SEL = '.message, .message-bubble, .group-message, .group-run-bubble, .task-plan-card, .run-card, .n-card, .model-card, .provider-card, .mcp-card, .job-card, .stat-card, .settings-card';
  const STREAM_BLOCK_SEL = 'p, li, pre, blockquote, h1, h2, h3, h4, table, .hljs-code-block';
  let scanTimer = 0;

  const domMo = new MutationObserver((muts) => {
    let changed = false, staggerIdx = 0, streamIdx = 0;
    for (const m of muts) {
      if (m.addedNodes?.length || m.removedNodes?.length) {
        changed = true;
        if (cfg.streamEffects && m.addedNodes?.length) {
          for (const node of m.addedNodes) {
            if (node.nodeType !== 1) continue;
            if (node.matches?.(CASCADE_SEL) && !node.dataset.psSeen) {
              node.dataset.psSeen = '1';
              const delay = Math.min(200, staggerIdx * 26); staggerIdx++;
              node.style.setProperty('--ps-stagger', `${delay}ms`);
              node.classList.add('ps-enter');
              setTimeout(() => { node.classList.remove('ps-enter'); node.style.removeProperty('--ps-stagger'); }, 360 + delay);
            } else if (
              node.matches?.(STREAM_BLOCK_SEL) && !node.dataset.psSeen &&
              node.closest?.('.message, .msg-content, .group-run-bubble, .virtual-message-list')
            ) {
              node.dataset.psSeen = '1';
              const delay = Math.min(110, streamIdx * 20); streamIdx++;
              node.style.setProperty('--ps-stagger', `${delay}ms`);
              node.classList.add('ps-stream-block');
              setTimeout(() => { node.classList.remove('ps-stream-block'); node.style.removeProperty('--ps-stagger'); }, 290 + delay);
            }
          }
        }
      }
    }
    if (changed && !scanTimer) {
      scanTimer = setTimeout(() => {
        scanTimer = 0;
        syncSpecularRim();
        syncPandas();
        syncSakura();
        effortVfx.scan();
        voiceCtl?.scanButtons();
        voiceCtl?.checkAutoRead();
      }, 80);
    }
  });

  const htmlMo = new MutationObserver(() => {
    const wantDark = !isLightMode();
    if (document.documentElement.classList.contains('dark') !== wantDark) {
      document.documentElement.classList.toggle('dark', wantDark);
    }
  });
  htmlMo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  if (document.body) domMo.observe(document.body, { childList: true, subtree: true });

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && (e.key === 'P' || e.key === 'p')) {
      e.preventDefault(); openSheet();
    } else if (e.ctrlKey && e.shiftKey && (e.key === 'R' || e.key === 'r')) {
      e.preventDefault(); window.location.reload();
    }
  }, true);

  // --------------------------------------------------------------------------
  // 7. macOS SEQUOIA APPEARANCE & MOTION CONTROL SHEET
  // --------------------------------------------------------------------------
  const PALETTES = [
    { id: 'bamboo-ink', name: 'Bamboo Ink', side: '#090c0b', main: '#121715', bar: '#34d399' },
    { id: 'midnight-panda', name: 'Midnight', side: '#070709', main: '#141418', bar: '#e4e4e7' },
    { id: 'sakura-night', name: 'Sakura Night', side: '#0c070b', main: '#1c1018', bar: '#f472b6' },
    { id: 'jade-mist', name: 'Jade Mist', side: '#e7efe9', main: '#ffffff', bar: '#059669' },
    { id: 'warm-paper', name: 'Warm Paper', side: '#ebe5d8', main: '#fffdf9', bar: '#d97706' },
    { id: 'sakura-blossom', name: 'Sakura Day', side: '#f6e7ee', main: '#ffffff', bar: '#db2777' },
  ];
  const SAKURA_MODES = [
    { id: 'auto', label: 'Auto (Sakura)' },
    { id: 'on', label: 'Always On' },
    { id: 'off', label: 'Off' },
  ];
  const sakuraCtl = window.__pandaSakuraEngine?.create
    ? window.__pandaSakuraEngine.create(() => ({ isLight: isLightMode(), palette: cfg.palette, accent: cfg.accent }))
    : null;

  function syncSakura() {
    if (!sakuraCtl) return;
    const mode = cfg.sakuraBg || 'auto';
    const isSakuraTheme = cfg.palette === 'sakura-night' || cfg.palette === 'sakura-blossom' || cfg.accent === 'sakura';
    sakuraCtl.setEnabled(mode === 'on' || (mode === 'auto' && isSakuraTheme));
  }
  const ACCENTS = [
    { id: 'bamboo', label: 'Bamboo', color: '#34d399' },
    { id: 'ink', label: 'Ink Mono', color: '#e4e4e7' },
    { id: 'sakura', label: 'Sakura', color: '#f472b6' },
    { id: 'amber', label: 'Amber', color: '#f59e0b' },
    { id: 'glacier', label: 'Glacier', color: '#38bdf8' },
  ];
  const WIN_CONTROLS = [
    { id: 'macos', label: 'macOS Traffic Lights' },
    { id: 'default', label: 'Windows (− □ ×)' },
  ];
  const PANDA_MODES = [
    { id: 'duo', label: 'Pao & Mochi' },
    { id: 'solo', label: 'Pao Solo' },
    { id: 'off', label: 'Off' },
  ];
  const EFFORT_VFX = [
    { id: 'jade', label: 'Jade Flame' },
    { id: 'sakura', label: 'Sakura' },
    { id: 'fire', label: 'Fire' },
    { id: 'lightning', label: 'Lightning' },
    { id: 'off', label: 'Off' },
  ];
  const MODULES = [
    { key: 'cards', label: 'Optical Specular Cards', sub: 'Apple-style glass cards & elevation depth' },
    { key: 'prismRim', label: 'Composer Specular Rim', sub: 'Pointer-aware light edge (auto-throttles idle)' },
    { key: 'smoothCaret', label: 'Fluid Typing Caret', sub: 'Ultra-snappy 35ms glide cursor with soft trail' },
    { key: 'streamEffects', label: 'Apple Motion & Cascade', sub: 'Spring popovers, sheets & smooth block entry' },
    { key: 'ligatures', label: 'Code Ligatures', sub: 'Enhanced monospace glyph shaping in code blocks' },
    { key: 'voiceEnabled', label: 'Panda Voice Buttons', sub: 'Show Play Voice pill on every AI reply' },
    { key: 'voiceAuto', label: 'Auto-Read Replies', sub: 'Speak automatically when AI finishes answering' },
  ];

  const voiceCtl = window.__pandaVoiceEngine?.create
    ? window.__pandaVoiceEngine.create(() => cfg, (patch) => applyAll(patch))
    : null;

  const fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'ps-fab';
  fab.title = 'Panda Studio Appearance (Ctrl+Shift+P · Reload: Ctrl+Shift+R)';
  fab.innerHTML = `<span class="ps-fab-mark"><img src="/panda-core/panda-logo.svg" alt="" /></span><span>Panda</span>`;
  fab.addEventListener('click', () => openSheet());
  document.body.appendChild(fab);

  function applyAll(patch) {
    const prevAccent = cfg.accent;
    const prevPalette = cfg.palette;
    if (patch) { cfg = { ...cfg, ...patch }; saveCfg(cfg); }
    syncRootAttrs();
    // Force specular rim gradient cache refresh immediately when accent or palette changes!
    if ((prevAccent !== cfg.accent || prevPalette !== cfg.palette) && rimCtl) {
      try { rimCtl.teardown(); } catch {}
      rimCtl = null;
    }
    syncSpecularRim();
    syncPandas();
    syncSakura();
    if (!cfg.smoothCaret) hideSpringCaret();
    else updateTaCaret(false);
    effortVfx.scan();
    voiceCtl?.scanButtons();
  }

  function openSheet() {
    document.querySelector('.ps-scrim')?.remove();
    const scrim = document.createElement('div');
    scrim.className = 'ps-scrim';
    const sheet = document.createElement('div');
    sheet.className = 'ps-sheet';
    sheet.addEventListener('click', (e) => e.stopPropagation());

    const head = document.createElement('div');
    head.className = 'ps-sheet-head';
    head.innerHTML = `
      <div class="ps-sheet-brand">
        <img src="/panda-core/panda-logo.svg" alt="Panda Studio" />
        <div>
          <h3>Panda Studio</h3>
          <p>Appearance, Pixel Mascots &amp; Motion · Ctrl+Shift+P</p>
        </div>
      </div>`;
    const closeBtn = document.createElement('button');
    closeBtn.className = 'ps-close';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => scrim.remove());
    head.appendChild(closeBtn);

    const body = document.createElement('div');
    body.className = 'ps-sheet-body';

    const render = () => {
      body.innerHTML = '';

      const syncControlsState = () => {
        pGrid.querySelectorAll('.ps-pal-card').forEach((btn, idx) => {
          btn.dataset.active = PALETTES[idx].id === cfg.palette ? '1' : '0';
        });
        aRow.querySelectorAll('.ps-dot-btn').forEach((btn, idx) => {
          btn.dataset.active = ACCENTS[idx].id === cfg.accent ? '1' : '0';
        });
        grp.querySelectorAll('.ps-row').forEach((btn, idx) => {
          btn.dataset.on = cfg[MODULES[idx].key] ? '1' : '0';
        });
      };

      // 1. Visual Theme Palette Thumbnails
      const pSec = document.createElement('div');
      pSec.innerHTML = '<div class="ps-sec-head">Theme Palette</div>';
      const pGrid = document.createElement('div');
      pGrid.className = 'ps-pal-grid';
      for (const p of PALETTES) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'ps-pal-card';
        b.dataset.active = cfg.palette === p.id ? '1' : '0';
        b.innerHTML = `
          <div class="ps-pal-thumb">
            <div class="ps-pal-thumb-side" style="background:${p.side}"></div>
            <div class="ps-pal-thumb-main" style="background:${p.main}">
              <div class="ps-pal-thumb-bar" style="background:${p.bar}"></div>
              <div class="ps-pal-thumb-bar2" style="background:${p.bar}"></div>
            </div>
          </div>
          <span>${p.name}</span>`;
        b.addEventListener('click', () => {
          const patch = { palette: p.id };
          if ((p.id === 'sakura-night' || p.id === 'sakura-blossom') && cfg.accent !== 'sakura') {
            patch.accent = 'sakura';
          }
          applyAll(patch);
          syncControlsState();
        });
        pGrid.appendChild(b);
      }
      pSec.appendChild(pGrid);
      body.appendChild(pSec);

      // 2. Circular macOS Accent Dots
      const aSec = document.createElement('div');
      aSec.innerHTML = '<div class="ps-sec-head">Accent Color</div>';
      const aRow = document.createElement('div');
      aRow.className = 'ps-accent-dots';
      for (const a of ACCENTS) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'ps-dot-btn';
        b.dataset.active = cfg.accent === a.id ? '1' : '0';
        b.innerHTML = `<span class="ps-dot-swatch" style="background:${a.color}"></span><span>${a.label}</span>`;
        b.addEventListener('click', () => { applyAll({ accent: a.id }); syncControlsState(); });
        aRow.appendChild(b);
      }
      aSec.appendChild(aRow);
      body.appendChild(aSec);

      // Helper for iOS/macOS Gliding-Pill Segmented Controls (zero DOM wipe so thumb glides smoothly!)
      const addSeg = (title, items, getActiveId, onPick) => {
        const w = document.createElement('div');
        w.innerHTML = `<div class="ps-sec-head">${title}</div>`;
        const seg = document.createElement('div');
        seg.className = 'ps-seg';
        const thumb = document.createElement('span');
        thumb.className = 'ps-seg-thumb';
        seg.appendChild(thumb);

        const btns = [];
        const positionThumb = (instant = false) => {
          const activeId = getActiveId();
          const activeBtn = btns.find((x) => x.id === activeId)?.el || btns[0]?.el;
          if (!activeBtn) return;
          if (instant) thumb.style.transition = 'none';
          thumb.style.width = `${activeBtn.offsetWidth}px`;
          thumb.style.transform = `translate3d(${activeBtn.offsetLeft}px, 0, 0)`;
          if (instant) {
            void thumb.offsetWidth;
            thumb.style.transition = '';
          }
          for (const x of btns) x.el.dataset.active = x.id === activeId ? '1' : '0';
        };

        for (const it of items) {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'ps-seg-btn';
          b.dataset.active = getActiveId() === it.id ? '1' : '0';
          b.textContent = it.label;
          b.addEventListener('click', () => {
            onPick(it.id);
            positionThumb(false);
          });
          btns.push({ id: it.id, el: b });
          seg.appendChild(b);
        }
        w.appendChild(seg);
        body.appendChild(w);
        requestAnimationFrame(() => positionThumb(true));
      };

      addSeg('Pixel Panda Companions (Click to Pet · Double-Click for Bamboo)', PANDA_MODES, () => cfg.pandaMode || 'duo', (id) => applyAll({ pandaMode: id }));
      addSeg('Sakura Background Petals', SAKURA_MODES, () => cfg.sakuraBg || 'auto', (id) => applyAll({ sakuraBg: id }));
      addSeg('Reasoning Effort VFX', EFFORT_VFX, () => cfg.effortVfx || 'jade', (id) => applyAll({ effortVfx: id }));
      addSeg('Window Controls', WIN_CONTROLS, () => cfg.windowControls || 'macos', (id) => applyAll({ windowControls: id }));

      if (voiceCtl) {
        addSeg('Voice Engine', voiceCtl.ENGINES, () => cfg.voiceEngine || 'edge', (id) => {
          applyAll({ voiceEngine: id });
          renderVoicePicker();
        });

        const vSec = document.createElement('div');
        const vHead = document.createElement('div');
        vHead.className = 'ps-sec-head';
        vSec.appendChild(vHead);
        const vDots = document.createElement('div');
        vDots.className = 'ps-accent-dots';
        vSec.appendChild(vDots);

        const gKeyWrap = document.createElement('div');
        gKeyWrap.className = 'ps-gemini-key-row';
        gKeyWrap.innerHTML = `
          <input type="password" class="ps-key-input" placeholder="Dán Gemini API Key (tùy chọn cho Gemini 2.5 Flash TTS)..." />
          <button type="button" class="ps-test-voice-btn">Nghe thử</button>
        `;
        const gInput = gKeyWrap.querySelector('.ps-key-input');
        gInput.value = cfg.geminiTtsKey || '';
        gInput.addEventListener('change', () => applyAll({ geminiTtsKey: gInput.value.trim() }));
        gKeyWrap.querySelector('.ps-test-voice-btn').addEventListener('click', () => {
          voiceCtl.playText('Xin chào, đây là giọng nói tự nhiên của Panda Studio.');
        });
        vSec.appendChild(gKeyWrap);
        body.appendChild(vSec);

        const renderVoicePicker = () => {
          const isGem = (cfg.voiceEngine || 'edge') === 'gemini';
          vHead.textContent = isGem ? 'Gemini 2.5 Flash Voice' : 'Edge Neural Voice (Tiếng Việt / EN / ZH)';
          gInput.style.display = isGem ? 'block' : 'none';
          vDots.innerHTML = '';
          const list = isGem ? voiceCtl.GEMINI_VOICES : voiceCtl.VOICES;
          const activeKey = isGem ? 'geminiVoice' : 'voiceId';
          const fallbackVal = isGem ? 'Kore' : 'auto';
          const curVal = cfg[activeKey] || fallbackVal;
          const btns = [];
          for (const v of list) {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'ps-dot-btn';
            b.dataset.active = curVal === v.id ? '1' : '0';
            b.textContent = v.label;
            b.addEventListener('click', () => {
              applyAll({ [activeKey]: v.id });
              for (const x of btns) x.el.dataset.active = x.id === v.id ? '1' : '0';
            });
            btns.push({ id: v.id, el: b });
            vDots.appendChild(b);
          }
        };
        renderVoicePicker();

        addSeg(
          'Voice Speed',
          voiceCtl.SPEEDS.map((s) => ({ id: String(s), label: `${s.toFixed(s % 1 === 0 ? 1 : 2).replace(/0$/, '')}×` })),
          () => String(cfg.voiceRate || 1.0),
          (id) => applyAll({ voiceRate: parseFloat(id) })
        );
      }

      // 3. Apple Grouped Inset Switch List
      const mSec = document.createElement('div');
      mSec.innerHTML = '<div class="ps-sec-head">Surface &amp; Motion</div>';
      const grp = document.createElement('div');
      grp.className = 'ps-group';
      for (const m of MODULES) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'ps-row';
        b.dataset.on = cfg[m.key] ? '1' : '0';
        b.innerHTML = `<span><strong>${m.label}</strong><span class="ps-row-sub">${m.sub}</span></span><span class="ps-switch"></span>`;
        b.addEventListener('click', () => { applyAll({ [m.key]: !cfg[m.key] }); syncControlsState(); });
        grp.appendChild(b);
      }
      mSec.appendChild(grp);
      body.appendChild(mSec);
    };

    render();
    sheet.append(head, body);
    scrim.appendChild(sheet);
    scrim.addEventListener('click', () => scrim.remove());
    const onEsc = (ev) => { if (ev.key === 'Escape') { scrim.remove(); window.removeEventListener('keydown', onEsc, true); } };
    window.addEventListener('keydown', onEsc, true);
    document.body.appendChild(scrim);
  }

  const boot = () => {
    applyAll(null);
    setTimeout(() => applyAll(null), 650);
    setTimeout(() => applyAll(null), 1800);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();

  window.__pandaStudioRuntime = {
    openSettings: openSheet,
    setConfig: applyAll,
    getConfig: () => ({ ...cfg }),
  };
})();
