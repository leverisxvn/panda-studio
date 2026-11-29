// ============================================================================
// Panda Studio — State-Driven Pixel Panda Mascot Engine (Pao & Mochi)
// Ultra-lightweight (~14fps pixel cadence, 0% CPU when hidden)
// States: idle (+bamboo munch), typing (keystroke-synced paw tap),
//         thinking (coding glasses + glowing laptop), happy (bounce + hearts),
//         sleepy (curled loaf + floating zZz), pet (interactive click reaction)
// ============================================================================
(function () {
  'use strict';
  if (window.__pandaMascotEngine) return;

  // Color palette tokens (mapped per pixel character)
  // K = deep ink black, D = soft charcoal, W = crisp panda white, S = cool shadow white
  // P = rosy cheek, G = bamboo emerald, L = bright bamboo leaf, Y = warm highlight
  // C = visor cyan/emerald, H = heart pink, Z = sleepy zzz tint, B = laptop metal
  const COLORS_DARK = {
    K: '#121517',
    D: '#252a2e',
    W: '#f4f7f5',
    S: '#cfd8d3',
    E: '#ffffff',
    P: '#f48fb1',
    G: '#10b981',
    L: '#6ee7b7',
    Y: '#fde68a',
    C: '#34d399',
    H: '#fb7185',
    Z: '#94a3b8',
    B: '#475569',
    M: '#0f172a',
    O: '#1e293b',
  };

  const COLORS_LIGHT = {
    ...COLORS_DARK,
    K: '#181c1a',
    D: '#333b37',
    W: '#ffffff',
    S: '#dce4e0',
    Z: '#64748b',
  };

  // --------------------------------------------------------------------------
  // BIG PANDA "PAO" (18x16 pixel sprite matrices)
  // --------------------------------------------------------------------------
  const PAO_IDLE_0 = [
    '..KKK........KKK..',
    '.KKKKKWWWWWWKKKKK.',
    '.KKKWWWWWWWWWWKKK.',
    '..KWWWWWWWWWWWWK..',
    '..WWWWWWWWWWWWWW..',
    '.WWKKKWWWWWWKKKWW.',
    '.WKKKKWWWWWWKKKKW.',
    '.WKKKWKWWWWKKWKKW.',
    '.WWKKKWWKKWWKKKWW.',
    '..WWPWWWWWWWWPWW..',
    '...WWWWWWWWWWWW...',
    '..KKWWWWWWWWWWKK..',
    '.KKKWWWWWWWWWWKKK.',
    '.KK.WWWWWWWWWW.KK.',
    '....KKK....KKK....',
    '....KKK....KKK....',
  ];

  const PAO_BLINK = [
    '..KKK........KKK..',
    '.KKKKKWWWWWWKKKKK.',
    '.KKKWWWWWWWWWWKKK.',
    '..KWWWWWWWWWWWWK..',
    '..WWWWWWWWWWWWWW..',
    '.WWKKKWWWWWWKKKWW.',
    '.WKKKKWWWWWWKKKKW.',
    '.WKKKKWWWWWWKKKKW.',
    '.WWKKKWWKKWWKKKWW.',
    '..WWPWWWWWWWWPWW..',
    '...WWWWWWWWWWWW...',
    '..KKWWWWWWWWWWKK..',
    '.KKKWWWWWWWWWWKKK.',
    '.KK.WWWWWWWWWW.KK.',
    '....KKK....KKK....',
    '....KKK....KKK....',
  ];

  const PAO_HAPPY = [
    '..KKK........KKK..',
    '.KKKKKWWWWWWKKKKK.',
    '.KKKWWWWWWWWWWKKK.',
    '..KWWWWWWWWWWWWK..',
    '..WWWWWWWWWWWWWW..',
    '.WWKKKWWWWWWKKKWW.',
    '.WKWWKWWWWWWKWWKW.',
    '.WKKKKWWWWWWKKKKW.',
    '.WWKKKWWKKWWKKKWW.',
    '.WWPPWWWWWWWWPPWW.',
    'KK.WWWWWWWWWWWW.KK',
    'KKK.WWWWWWWWWW.KKK',
    '..KKWWWWWWWWWWKK..',
    '....WWWWWWWWWW....',
    '...KKK......KKK...',
    '..................',
  ];

  const PAO_TYPE_L = [
    '..KKK........KKK..',
    '.KKKKKWWWWWWKKKKK.',
    '.KKKWWWWWWWWWWKKK.',
    '..KWWWWWWWWWWWWK..',
    '..WWWWWWWWWWWWWW..',
    '.WWKKKWWWWWWKKKWW.',
    '.WKKWKWWWWWWKKWKW.',
    '.WKKKKWWWWWWKKKKW.',
    '.WWKKKWWKKWWKKKWW.',
    '..WWPWWWWWWWWPWW..',
    '...WWWWWWWWWWWW...',
    '.KKKWWWWWWWWWWKK..',
    'KKK.WWWWWWWWWWKKK.',
    '....WWWWWWWWWW.KK.',
    '....KKK....KKK....',
    '....KKK....KKK....',
  ];

  const PAO_TYPE_R = [
    '..KKK........KKK..',
    '.KKKKKWWWWWWKKKKK.',
    '.KKKWWWWWWWWWWKKK.',
    '..KWWWWWWWWWWWWK..',
    '..WWWWWWWWWWWWWW..',
    '.WWKKKWWWWWWKKKWW.',
    '.WKKWKWWWWWWKKWKW.',
    '.WKKKKWWWWWWKKKKW.',
    '.WWKKKWWKKWWKKKWW.',
    '..WWPWWWWWWWWPWW..',
    '...WWWWWWWWWWWW...',
    '..KKWWWWWWWWWWKKK.',
    '.KKKWWWWWWWWWW.KKK',
    '.KK.WWWWWWWWWW....',
    '....KKK....KKK....',
    '....KKK....KKK....',
  ];

  const PAO_CODE_0 = [
    '..KKK........KKK..',
    '.KKKKKWWWWWWKKKKK.',
    '.KKKWWWWWWWWWWKKK.',
    '..KWWWWWWWWWWWWK..',
    '..WWWWWWWWWWWWWW..',
    '.WCCCCCWWWWCCCCCW.',
    '.WCLLCCWWWWCCLLCW.',
    '.WCCCCCWWWWCCCCCW.',
    '.WWKKKWWKKWWKKKWW.',
    '..WWPWWWWWWWWPWW..',
    '...WWWWWWWWWWWW...',
    '.KKKWWBBBBBBWWKK..',
    'KKK.WWBCCCCBWWKKK.',
    '....WWBBBBBBWW.KK.',
    '....KKK....KKK....',
    '....KKK....KKK....',
  ];

  const PAO_CODE_1 = [
    '..KKK........KKK..',
    '.KKKKKWWWWWWKKKKK.',
    '.KKKWWWWWWWWWWKKK.',
    '..KWWWWWWWWWWWWK..',
    '..WWWWWWWWWWWWWW..',
    '.WCCCCCWWWWCCCCCW.',
    '.WCCLLCWWWWCLLCCW.',
    '.WCCCCCWWWWCCCCCW.',
    '.WWKKKWWKKWWKKKWW.',
    '..WWPWWWWWWWWPWW..',
    '...WWWWWWWWWWWW...',
    '..KKWWBBBBBBWWKKK.',
    '.KKKWWBCLLCBWW.KKK',
    '.KK.WWBBBBBBWW....',
    '....KKK....KKK....',
    '....KKK....KKK....',
  ];

  const PAO_SLEEP_0 = [
    '..................',
    '..................',
    '..................',
    '..................',
    '..................',
    '...KKK......KKK...',
    '..KKKKWWWWWWKKKK..',
    '.KKWWWWWWWWWWWWKK.',
    '.KWWKKKWWWWKKKWWK.',
    '.WWKKKKWWWWKKKKWW.',
    '.WWPWWWWKKWWWWPWW.',
    '.KKWWWWWWWWWWWWKK.',
    'KKKWWWWWWWWWWWWKKK',
    'KKKKWWWWWWWWWWKKKK',
    '.KKKKKKKKKKKKKKKK.',
    '..................',
  ];

  const PAO_SLEEP_1 = [
    '..................',
    '..................',
    '..................',
    '..................',
    '..................',
    '..................',
    '...KKK......KKK...',
    '..KKKKWWWWWWKKKK..',
    '.KKWWWWWWWWWWWWKK.',
    '.KWWKKKWWWWKKKWWK.',
    '.WWKKKKWWWWKKKKWW.',
    '.WWPWWWWKKWWWWPWW.',
    '.KKWWWWWWWWWWWWKK.',
    'KKKWWWWWWWWWWWWKKK',
    '.KKKKKKKKKKKKKKKK.',
    '..................',
  ];

  // --------------------------------------------------------------------------
  // BABY PANDA "MOCHI" (12x11 pixel sprite matrices)
  // --------------------------------------------------------------------------
  const MOCHI_IDLE = [
    '.KK......KK.',
    'KKKWWWWWWKKK',
    '.KWWWWWWWWK.',
    '.WKKWWWWKKW.',
    '.WKWWKKWWKW.',
    '.WPWWWWWWPW.',
    '..WWWWWWWW..',
    '.KKWWWWWWKK.',
    '.K.WWWWWW.K.',
    '...KK..KK...',
    '...KK..KK...',
  ];

  const MOCHI_HAPPY = [
    '.KK......KK.',
    'KKKWWWWWWKKK',
    '.KWWWWWWWWK.',
    '.WKKWWWWKKW.',
    '.WKKWWWWKKW.',
    '.WPPWWWWPPW.',
    'K..WWWWWW..K',
    'KK.WWWWWW.KK',
    '...WWWWWW...',
    '..KK....KK..',
    '............',
  ];

  const MOCHI_SLEEP = [
    '............',
    '............',
    '............',
    '............',
    '..KK....KK..',
    '.KKWWWWWWKK.',
    'KWKKWWWWKKWK',
    'KWWPWWWWPWWK',
    'KKWWWWWWWWKK',
    '.KKKKKKKKKK.',
    '............',
  ];

  // Bamboo shoot sprite (5x9)
  const BAMBOO_FULL = [
    '..LL.',
    '.LGL.',
    '..G..',
    '.LG..',
    '..G..',
    '..GL.',
    '..G..',
    '..G..',
    '..G..',
  ];
  const BAMBOO_HALF = [
    '.....',
    '.....',
    '.....',
    '.LG..',
    '..G..',
    '..GL.',
    '..G..',
    '..G..',
    '..G..',
  ];

  // Tiny pixel heart (5x5)
  const HEART_5 = [
    '.H.H.',
    'HHHHH',
    'HHHHH',
    '.HHH.',
    '..H..',
  ];

  // Tiny pixel leaf (4x3)
  const LEAF_4 = [
    '.LL.',
    'LGGL',
    '.GG.',
  ];

  // Tiny pixel Z (4x4)
  const Z_4 = [
    'ZZZZ',
    '..Z.',
    '.Z..',
    'ZZZZ',
  ];

  // Tiny pixel music note (4x5) for Panda Voice singing
  const NOTE_4 = [
    '..CC',
    '..C.',
    '..C.',
    'CCC.',
    'CCC.',
  ];

  function createPandaMascotStage(container, opts = {}) {
    const PIXEL_W = 74;
    const PIXEL_H = 26;
    const SCALE = 2;

    const wrap = document.createElement('div');
    wrap.className = 'panda-mascot-stage';
    wrap.setAttribute('role', 'button');
    wrap.setAttribute('tabindex', '-1');
    wrap.setAttribute('aria-label', 'Panda Studio mascots Pao and Mochi');

    const cv = document.createElement('canvas');
    cv.className = 'panda-mascot-canvas';
    cv.width = PIXEL_W * SCALE;
    cv.height = PIXEL_H * SCALE;
    wrap.appendChild(cv);

    const badge = document.createElement('div');
    badge.className = 'panda-mascot-bubble';
    wrap.appendChild(badge);

    container.appendChild(wrap);
    const ctx = cv.getContext('2d', { alpha: true });
    ctx.imageSmoothingEnabled = false;

    let mode = opts.mode || 'duo'; // 'duo' | 'solo'
    let isLight = Boolean(opts.isLight);
    let accent = opts.accent || 'bamboo';
    let destroyed = false;

    const ACCENT_TINTS = {
      bamboo: { C: '#34d399', L: '#6ee7b7', G: '#10b981' },
      sakura: { C: '#f472b6', L: '#fbcfe8', G: '#ec4899' },
      amber:  { C: '#f59e0b', L: '#fde68a', G: '#d97706' },
      glacier:{ C: '#38bdf8', L: '#bae6fd', G: '#0284c7' },
      ink:    { C: '#e4e4e7', L: '#ffffff', G: '#a1a1aa' },
    };

    // Live state machine
    let state = 'idle'; // idle | typing | thinking | happy | sleepy
    let prevState = 'idle';
    let tick = 0;
    let tapPhase = 0;
    let lastActivityAt = performance.now();
    let typingUntil = 0;
    let happyUntil = 0;
    let munchUntil = 0;
    let nextMunchAt = performance.now() + 5200;
    let blinkUntil = 0;
    let nextBlinkAt = performance.now() + 2600;
    let bubbleTimer = 0;
    let pointerOffsetX = 0;
    let isSpeaking = false;
    let particles = [];

    const STATUS_LABELS = {
      idle: 'Pao · chill',
      munch: 'Pao · nhai trúc',
      typing: 'Pao · gõ cùng bạn',
      thinking: 'Pao · đang suy nghĩ',
      happy: 'Pao · xong rồi!',
      pet: 'Pao · thích lắm ♥',
      sleepy: 'Pao · ngủ khò zZz',
    };

    function showBubble(text, ms = 1800) {
      badge.textContent = text;
      badge.dataset.show = '1';
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => { badge.dataset.show = '0'; }, ms);
    }

    function spawnParticle(kind, x, y, vx, vy, life) {
      if (particles.length > 14) particles.shift();
      particles.push({ kind, x, y, vx, vy, life, maxLife: life });
    }

    function drawMatrix(mat, ox, oy, palette, flipX = false) {
      const h = mat.length;
      const w = mat[0].length;
      for (let r = 0; r < h; r++) {
        const row = mat[r];
        for (let c = 0; c < w; c++) {
          const ch = row[c];
          if (ch === '.' || ch === ' ') continue;
          const col = palette[ch];
          if (!col) continue;
          const px = ox + (flipX ? (w - 1 - c) : c);
          const py = oy + r;
          if (px < 0 || px >= PIXEL_W || py < 0 || py >= PIXEL_H) continue;
          ctx.fillStyle = col;
          ctx.fillRect(px * SCALE, py * SCALE, SCALE, SCALE);
        }
      }
    }

    function detectStreamingState() {
      // Detect Ekko Studio / Panda Studio AI generation state cleanly
      if (document.querySelector('.chat-input-area .stop-btn, .chat-input-area button[aria-label*="Stop" i], .chat-input-area button[title*="Stop" i], .streaming-indicator, .is-streaming, .thinking-indicator')) {
        return true;
      }
      // Check send/stop button icon inside input-wrapper (square stop rect when generating)
      const sendBtn = document.querySelector('.chat-input-area .send-btn, .chat-input-area .input-wrapper button.is-stop, .chat-input-area .input-wrapper button[data-streaming="true"]');
      if (sendBtn) {
        if (sendBtn.classList.contains('is-stop') || sendBtn.querySelector('rect[width="10"], rect[width="12"], .stop-icon')) {
          return true;
        }
      }
      return false;
    }

    let lastStreamCheck = 0;
    let isStreamingCached = false;

    function updateState(now) {
      // Poll DOM streaming indicator only every 350ms (virtually 0 CPU!)
      if (now - lastStreamCheck > 350) {
        lastStreamCheck = now;
        const streaming = detectStreamingState();
        if (isStreamingCached && !streaming) {
          // Just finished generating! Trigger celebratory happy bounce!
          happyUntil = now + 2600;
          lastActivityAt = now;
          for (let i = 0; i < 4; i++) {
            spawnParticle(i % 2 === 0 ? 'heart' : 'leaf', 44 + (i - 1.5) * 7, 6, (Math.random() - 0.5) * 0.25, -0.35 - Math.random() * 0.2, 26);
          }
        }
        isStreamingCached = streaming;
        if (streaming) lastActivityAt = now;
      }

      prevState = state;
      if (now < happyUntil) {
        state = 'happy';
      } else if (isStreamingCached) {
        state = 'thinking';
      } else if (now < typingUntil) {
        state = 'typing';
      } else if (now - lastActivityAt > 45000) {
        state = 'sleepy';
      } else {
        state = 'idle';
      }

      // Idle bamboo munch schedule
      if (state === 'idle') {
        if (now > nextMunchAt && now > munchUntil) {
          munchUntil = now + 3800;
          nextMunchAt = now + 9500 + Math.random() * 6500;
        }
        if (now > nextBlinkAt && now > blinkUntil) {
          blinkUntil = now + 170;
          nextBlinkAt = now + 2800 + Math.random() * 2600;
        }
      }

      // Ambient particles for speaking / thinking / sleepy / munching
      if (isSpeaking && tick % 6 === 0) {
        lastActivityAt = now;
        spawnParticle('note', 44 + (Math.random() - 0.5) * 18, 6, (Math.random() - 0.5) * 0.22, -0.35, 22);
      } else if (state === 'thinking' && tick % 7 === 0) {
        spawnParticle(tick % 14 === 0 ? 'bit1' : 'spark', 46 + (Math.random() - 0.5) * 14, 9, (Math.random() - 0.5) * 0.14, -0.32, 22);
      } else if (state === 'sleepy' && tick % 14 === 0) {
        spawnParticle('zzz', 54, 11, 0.12, -0.22, 28);
      } else if (state === 'idle' && now < munchUntil && tick % 8 === 0) {
        spawnParticle('crumb', 41, 16, -0.18 + Math.random() * 0.15, -0.18, 12);
      }
    }

    function render(now) {
      if (destroyed) return;
      tick++;
      updateState(now);

      ctx.clearRect(0, 0, cv.width, cv.height);
      const basePal = isLight ? COLORS_LIGHT : COLORS_DARK;
      const tint = ACCENT_TINTS[accent] || ACCENT_TINTS.bamboo;
      const pal = { ...basePal, C: tint.C, L: accent === 'sakura' ? tint.L : basePal.L, G: accent === 'sakura' ? tint.G : basePal.G };

      // Ground soft contact shadow under pandas
      ctx.fillStyle = isLight ? 'rgba(15, 23, 20, 0.12)' : 'rgba(0, 0, 0, 0.42)';
      ctx.fillRect(42 * SCALE, 24 * SCALE, 18 * SCALE, 1 * SCALE);
      if (mode === 'duo') {
        ctx.fillRect(20 * SCALE, 24 * SCALE, 12 * SCALE, 1 * SCALE);
      }

      // --- 1. DRAW BIG PANDA "PAO" ---
      let paoSprite = PAO_IDLE_0;
      let paoX = 42;
      let paoY = 9;
      const breath = (tick >> 3) & 1;

      if (state === 'happy') {
        paoSprite = PAO_HAPPY;
        const hop = [0, -2, -3, -2, 0, -1][tick % 6];
        paoY = 9 + hop;
      } else if (state === 'thinking') {
        paoSprite = (tick % 4 < 2) ? PAO_CODE_0 : PAO_CODE_1;
        paoY = 9;
      } else if (state === 'typing') {
        paoSprite = (tapPhase % 2 === 0) ? PAO_TYPE_L : PAO_TYPE_R;
        paoY = 9 - (tapPhase % 2);
      } else if (state === 'sleepy') {
        paoSprite = ((tick >> 4) & 1) ? PAO_SLEEP_1 : PAO_SLEEP_0;
        paoY = 10;
      } else {
        // idle / munch
        paoSprite = now < blinkUntil ? PAO_BLINK : PAO_IDLE_0;
        paoY = 9 + (breath ? 0 : 0);
      }

      drawMatrix(paoSprite, paoX, paoY, pal);

      // Subtle eye-glint tracking cursor during idle/typing
      if ((state === 'idle' && now >= blinkUntil) || state === 'typing') {
        const shift = pointerOffsetX < -25 ? -1 : pointerOffsetX > 25 ? 1 : 0;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect((paoX + 4 + Math.max(0, shift)) * SCALE, (paoY + 6) * SCALE, SCALE, SCALE);
        ctx.fillRect((paoX + 12 + Math.min(0, shift)) * SCALE, (paoY + 6) * SCALE, SCALE, SCALE);
      }

      // Bamboo shoot when munching in idle!
      if (state === 'idle' && now < munchUntil) {
        const chewPhase = (tick >> 2) & 1;
        const bSprite = (munchUntil - now > 1800) ? BAMBOO_FULL : BAMBOO_HALF;
        drawMatrix(bSprite, paoX - 3, paoY + 6 + chewPhase, pal);
      }

      // --- 2. DRAW BABY PANDA "MOCHI" (in duo mode) ---
      if (mode === 'duo') {
        let mSprite = MOCHI_IDLE;
        let mX = 20;
        let mY = 14;
        if (state === 'happy') {
          mSprite = MOCHI_HAPPY;
          const mHop = [0, -1, -3, -2, 0, 0][(tick + 2) % 6];
          mY = 14 + mHop;
        } else if (state === 'sleepy') {
          mSprite = MOCHI_SLEEP;
          mX = 27; // snuggles closer to Pao!
          mY = 15;
        } else if (state === 'typing') {
          mSprite = (tapPhase % 2 === 1) ? MOCHI_HAPPY : MOCHI_IDLE;
          mY = 14 - ((tapPhase + 1) % 2);
        } else if (state === 'thinking') {
          mSprite = MOCHI_IDLE;
          mY = 14 + ((tick % 8 === 0) ? -1 : 0);
          // Tiny emerald bamboo lantern beside Mochi while cheering
          ctx.fillStyle = pal.G;
          ctx.fillRect((mX - 3) * SCALE, (mY + 5) * SCALE, 2 * SCALE, 4 * SCALE);
          ctx.fillStyle = ((tick >> 2) & 1) ? pal.Y : pal.L;
          ctx.fillRect((mX - 3) * SCALE, (mY + 6) * SCALE, 2 * SCALE, 2 * SCALE);
        } else {
          // Occasional cute hop in idle
          mY = 14 + ((tick % 48 === 0 || tick % 48 === 1) ? -1 : 0);
        }
        drawMatrix(mSprite, mX, mY, pal);
      }

      // --- 3. PARTICLES (Hearts, Bamboo Leaves, Code Sparks, zZz) ---
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        const alpha = Math.min(1, p.life / 8);
        ctx.save();
        ctx.globalAlpha = alpha;
        const ix = Math.round(p.x);
        const iy = Math.round(p.y);
        if (p.kind === 'heart') {
          drawMatrix(HEART_5, ix, iy, pal);
        } else if (p.kind === 'leaf') {
          drawMatrix(LEAF_4, ix, iy, pal);
        } else if (p.kind === 'zzz') {
          drawMatrix(Z_4, ix, iy, pal);
        } else if (p.kind === 'note') {
          drawMatrix(NOTE_4, ix, iy, pal);
        } else if (p.kind === 'spark' || p.kind === 'bit1') {
          ctx.fillStyle = p.kind === 'bit1' ? pal.L : pal.C;
          ctx.fillRect(ix * SCALE, iy * SCALE, SCALE, (p.kind === 'bit1' ? 2 : 1) * SCALE);
        } else if (p.kind === 'crumb') {
          ctx.fillStyle = pal.L;
          ctx.fillRect(ix * SCALE, iy * SCALE, SCALE, SCALE);
        }
        ctx.restore();
      }
    }

    // Event bindings (lightweight passive listeners)
    const onInput = () => {
      const now = performance.now();
      lastActivityAt = now;
      typingUntil = now + 1500;
      tapPhase++;
      if (tapPhase % 9 === 0) {
        spawnParticle('spark', 41, 14, -0.25, -0.3, 14);
      }
    };

    const onKeyDown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        const el = document.activeElement;
        if (el && (el.tagName === 'TEXTAREA' || el.isContentEditable)) {
          lastActivityAt = performance.now();
          happyUntil = performance.now() + 900;
          spawnParticle('leaf', 48, 8, 0.15, -0.35, 18);
        }
      }
    };

    const onPointerMove = (e) => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width > 0) {
        pointerOffsetX = e.clientX - (rect.left + rect.width * 0.65);
        // Only wake from sleepy if user moves near bottom half (composer zone)
        if (Math.abs(e.clientY - rect.top) < 180) {
          lastActivityAt = performance.now();
        }
      }
    };

    const onClick = (e) => {
      e.stopPropagation();
      const now = performance.now();
      lastActivityAt = now;
      happyUntil = now + 2200;
      showBubble(STATUS_LABELS.pet, 1700);
      for (let i = 0; i < 4; i++) {
        spawnParticle(i % 2 === 0 ? 'heart' : 'leaf', 32 + i * 9, 8, (Math.random() - 0.5) * 0.3, -0.35 - Math.random() * 0.2, 24);
      }
    };

    const onDblClick = (e) => {
      e.stopPropagation();
      const now = performance.now();
      lastActivityAt = now;
      happyUntil = 0;
      munchUntil = now + 4800;
      showBubble(STATUS_LABELS.munch, 1800);
      spawnParticle('leaf', 42, 10, -0.2, -0.3, 20);
    };

    const onMouseEnter = () => {
      const now = performance.now();
      const key = (state === 'idle' && now < munchUntil) ? 'munch' : state;
      showBubble(STATUS_LABELS[key] || STATUS_LABELS.idle, 2200);
    };

    const onVoiceState = (ev) => {
      isSpeaking = Boolean(ev?.detail?.playing);
      if (isSpeaking) lastActivityAt = performance.now();
    };

    window.addEventListener('input', onInput, { passive: true, capture: true });
    window.addEventListener('keydown', onKeyDown, { passive: true, capture: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('panda-voice-state', onVoiceState);
    wrap.addEventListener('click', onClick);
    wrap.addEventListener('dblclick', onDblClick);
    wrap.addEventListener('mouseenter', onMouseEnter);

    // Ultra-lightweight frame pacer (stops 100% when document.hidden!)
    let timer = 0;
    function scheduleNext() {
      if (destroyed) return;
      if (document.hidden) {
        timer = setTimeout(scheduleNext, 600);
        return;
      }
      const interval = (state === 'typing' || state === 'thinking' || state === 'happy') ? 60 : 88;
      timer = setTimeout(() => {
        if (!destroyed && !document.hidden) {
          requestAnimationFrame((t) => {
            render(t);
            scheduleNext();
          });
        } else {
          scheduleNext();
        }
      }, interval);
    }
    render(performance.now());
    scheduleNext();

    return {
      setMode(m) { mode = m || 'duo'; },
      setLight(l) { isLight = Boolean(l); },
      setAccent(a) { accent = a || 'bamboo'; },
      destroy() {
        destroyed = true;
        clearTimeout(timer);
        clearTimeout(bubbleTimer);
        window.removeEventListener('input', onInput, true);
        window.removeEventListener('keydown', onKeyDown, true);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('panda-voice-state', onVoiceState);
        wrap.remove();
      },
    };
  }

  window.__pandaMascotEngine = { mount: createPandaMascotStage };
})();
