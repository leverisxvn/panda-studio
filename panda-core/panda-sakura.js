// ============================================================================
// Panda Studio — Ambient Falling Sakura Petals & Soft Bokeh Background Layer
// - Sits cleanly in background layer (z-index: 1), behind frosted cards & chat
// - Authentic notched cherry-blossom petal silhouettes with 3D tumble physics
// - Subtle pointer breeze & Yozakura / Spring bokeh glow
// - Lightweight ~30fps pacer, pauses 100% (0% CPU) when hidden or disabled
// ============================================================================
(function () {
  'use strict';
  if (window.__pandaSakuraEngine) return;

  function createSakuraEngine(getOpts) {
    let cv = null;
    let ctx = null;
    let hostEl = null;
    let raf = 0;
    let timer = 0;
    let active = false;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let petals = [];
    let motes = [];
    let ptr = { x: -9999, y: -9999, vx: 0, lastT: 0 };

    const PETAL_COLORS_DARK = [
      ['#fff1f5', '#f9a8d4'],
      ['#fce7f3', '#f472b6'],
      ['#fbcfe8', '#ec4899'],
    ];
    const PETAL_COLORS_LIGHT = [
      ['#fff5f8', '#f472b6'],
      ['#fbcfe8', '#ec4899'],
      ['#f9a8d4', '#db2777'],
    ];

    function makePetal(randomY = false) {
      const layer = Math.random(); // 0 = far/soft/slow, 1 = closer/crisper
      const size = 5.5 + layer * 6.5;
      return {
        x: Math.random() * Math.max(400, w),
        y: randomY ? Math.random() * Math.max(300, h) : -24 - Math.random() * 60,
        vx: -10 - Math.random() * 14 - layer * 10,
        vy: 16 + layer * 24 + Math.random() * 10,
        size,
        layer,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 1.4,
        pitch: Math.random() * Math.PI * 2,
        vPitch: 1.1 + Math.random() * 1.5,
        swayPhase: Math.random() * Math.PI * 2,
        swayFreq: 0.7 + Math.random() * 0.9,
        swayAmp: 12 + layer * 16,
        colorIdx: Math.floor(Math.random() * 3),
        alpha: 0.24 + layer * 0.34,
      };
    }

    function makeMote(randomY = false) {
      return {
        x: Math.random() * Math.max(400, w),
        y: randomY ? Math.random() * Math.max(300, h) : Math.random() * Math.max(300, h),
        r: 1.2 + Math.random() * 1.8,
        vy: -(5 + Math.random() * 8),
        vx: (Math.random() - 0.5) * 6,
        phase: Math.random() * Math.PI * 2,
      };
    }

    function ensureCanvas() {
      const targetHost = document.querySelector('.app-main') || document.querySelector('.app-shell') || document.body;
      if (!targetHost) return false;
      if (cv && cv.isConnected && hostEl === targetHost) return true;
      if (cv) cv.remove();
      hostEl = targetHost;
      cv = document.createElement('canvas');
      cv.className = 'ps-sakura-canvas';
      cv.setAttribute('aria-hidden', 'true');
      targetHost.insertBefore(cv, targetHost.firstChild);
      ctx = cv.getContext('2d', { alpha: true });
      resize();
      return true;
    }

    function resize() {
      if (!cv || !hostEl) return;
      const rect = hostEl.getBoundingClientRect();
      w = Math.max(320, Math.round(rect.width || window.innerWidth));
      h = Math.max(240, Math.round(rect.height || window.innerHeight));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const cw = Math.round(w * dpr);
      const ch = Math.round(h * dpr);
      if (cv.width !== cw || cv.height !== ch) {
        cv.width = cw;
        cv.height = ch;
      }
      if (petals.length === 0) {
        for (let i = 0; i < 24; i++) petals.push(makePetal(true));
        for (let i = 0; i < 14; i++) motes.push(makeMote(true));
      }
    }

    function drawPetalShape(s) {
      // Classic notched cherry-blossom petal silhouette
      ctx.beginPath();
      ctx.moveTo(0, s * 0.85);
      ctx.bezierCurveTo(-s * 0.72, s * 0.35, -s * 0.78, -s * 0.55, -s * 0.24, -s * 0.88);
      ctx.lineTo(0, -s * 0.58); // characteristic sakura tip notch
      ctx.lineTo(s * 0.24, -s * 0.88);
      ctx.bezierCurveTo(s * 0.78, -s * 0.55, s * 0.72, s * 0.35, 0, s * 0.85);
      ctx.closePath();
    }

    let lastRenderAt = 0;
    function frame(now) {
      if (!active || document.hidden) return;
      if (!ensureCanvas()) return;

      const dt = Math.min(0.06, Math.max(0.01, (now - (lastRenderAt || now)) / 1000));
      lastRenderAt = now;

      const opts = getOpts();
      const isLight = Boolean(opts.isLight);
      const pal = isLight ? PETAL_COLORS_LIGHT : PETAL_COLORS_DARK;
      const tSec = now * 0.001;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // 1. Subtle Ambient Yozakura / Spring Bokeh Mist in Background Corners
      const breath = 0.88 + 0.12 * Math.sin(tSec * 0.55);
      const g1 = ctx.createRadialGradient(w * 0.82, h * 0.16, 10, w * 0.82, h * 0.16, Math.max(w, h) * 0.45);
      g1.addColorStop(0, isLight ? `rgba(244, 114, 182, ${(0.12 * breath).toFixed(3)})` : `rgba(244, 114, 182, ${(0.10 * breath).toFixed(3)})`);
      g1.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      const g2 = ctx.createRadialGradient(w * 0.18, h * 0.84, 10, w * 0.18, h * 0.84, Math.max(w, h) * 0.42);
      g2.addColorStop(0, isLight ? `rgba(251, 207, 232, ${(0.14 * breath).toFixed(3)})` : `rgba(219, 39, 119, ${(0.08 * breath).toFixed(3)})`);
      g2.addColorStop(1, 'rgba(219, 39, 119, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);

      // 2. Soft Luminous Blossom Motes
      for (const m of motes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -12) { m.y = h + 12; m.x = Math.random() * w; }
        if (m.x < -12) m.x = w + 12;
        if (m.x > w + 12) m.x = -12;
        const a = (0.16 + 0.18 * (0.5 + 0.5 * Math.sin(tSec * 1.4 + m.phase))) * (isLight ? 0.9 : 1);
        ctx.fillStyle = `rgba(251, 207, 232, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Tumbling 3D Sakura Petals
      const rect = hostEl.getBoundingClientRect();
      const localPtrX = ptr.x - rect.left;
      const localPtrY = ptr.y - rect.top;

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        p.swayPhase += p.swayFreq * dt;
        p.rot += p.vRot * dt;
        p.pitch += p.vPitch * dt;

        const breezeX = Math.sin(p.swayPhase) * p.swayAmp;
        // Subtle pointer air wake
        const dx = p.x - localPtrX;
        const dy = p.y - localPtrY;
        const dist = Math.hypot(dx, dy);
        let pushX = 0;
        let pushY = 0;
        if (dist > 4 && dist < 110) {
          const f = (1 - dist / 110) * 32;
          pushX = (dx / dist) * f + ptr.vx * 0.08;
          pushY = (dy / dist) * f * 0.45;
        }

        p.x += (p.vx + breezeX + pushX) * dt;
        p.y += (p.vy + pushY) * dt;

        if (p.y > h + 28 || p.x < -36) {
          const fresh = makePetal(false);
          if (Math.random() < 0.35) {
            fresh.x = w + 18;
            fresh.y = Math.random() * h * 0.72;
          }
          petals[i] = fresh;
          continue;
        }

        const squashY = 0.32 + 0.68 * Math.abs(Math.cos(p.pitch));
        const [cTop, cBot] = pal[p.colorIdx];

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, squashY);
        ctx.globalAlpha = isLight ? p.alpha * 0.92 : p.alpha;

        const grad = ctx.createLinearGradient(0, -p.size, 0, p.size);
        grad.addColorStop(0, cTop);
        grad.addColorStop(1, cBot);
        ctx.fillStyle = grad;
        drawPetalShape(p.size);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }

    function scheduleLoop() {
      if (!active) return;
      if (document.hidden) {
        timer = setTimeout(scheduleLoop, 500);
        return;
      }
      timer = setTimeout(() => {
        if (!active) return;
        raf = requestAnimationFrame((now) => {
          frame(now);
          scheduleLoop();
        });
      }, 32); // smooth 30fps, ultra low GPU/CPU overhead
    }

    const onResize = () => resize();
    const onPointerMove = (e) => {
      const now = performance.now();
      const dt = Math.max(10, now - (ptr.lastT || now));
      ptr.vx = Math.max(-180, Math.min(180, ((e.clientX - ptr.x) / dt) * 16));
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.lastT = now;
    };

    function setEnabled(flag) {
      const want = Boolean(flag);
      if (want === active) {
        if (want) ensureCanvas();
        return;
      }
      active = want;
      if (active) {
        ensureCanvas();
        window.addEventListener('resize', onResize, { passive: true });
        window.addEventListener('pointermove', onPointerMove, { passive: true });
        lastRenderAt = performance.now();
        scheduleLoop();
      } else {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        if (timer) { clearTimeout(timer); timer = 0; }
        window.removeEventListener('resize', onResize);
        window.removeEventListener('pointermove', onPointerMove);
        if (cv) { cv.remove(); cv = null; }
        ctx = null; hostEl = null;
      }
    }

    return { setEnabled, resize };
  }

  window.__pandaSakuraEngine = { create: createSakuraEngine };
})();
