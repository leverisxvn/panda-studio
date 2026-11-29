// ============================================================================
// Panda Studio — Neural Voice & Read-Aloud Engine
// - Zero-config Microsoft Edge Neural TTS (/api/studio/tts/synthesize)
// - Smart auto-detection (Vietnamese / English / Chinese / Japanese / Korean)
// - Sentence-chunk streaming & prefetch for <1s instant start on long replies
// - Seamless browser speechSynthesis fallback when offline
// - Apple Dynamic-Island Mini Player + Pixel Panda speaking sync
// ============================================================================
(function () {
  'use strict';
  if (window.__pandaVoiceEngine) return;

  const VOICES = [
    { id: 'auto', label: 'Auto (VN/EN/ZH)' },
    { id: 'vi-VN-HoaiMyNeural', label: 'Hoài My (VN)' },
    { id: 'vi-VN-NamMinhNeural', label: 'Nam Minh (VN)' },
    { id: 'en-US-AriaNeural', label: 'Aria (EN)' },
    { id: 'en-US-GuyNeural', label: 'Guy (EN)' },
    { id: 'zh-CN-XiaoyiNeural', label: 'Xiaoyi (ZH)' },
  ];
  const SPEEDS = [0.9, 1.0, 1.2, 1.4];

  // Clean markdown / code blocks into natural spoken text
  function cleanSpeechText(raw) {
    if (!raw) return '';
    let s = String(raw);
    s = s.replace(/```[\s\S]*?```/g, ' . ');
    s = s.replace(/`([^`]+)`/g, '$1');
    s = s.replace(/!\[[^\]]*\]\([^)]+\)/g, '');
    s = s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
    s = s.replace(/https?:\/\/\S+/g, '');
    s = s.replace(/file:\/\/\/\S+/g, '');
    s = s.replace(/<[^>]+>/g, ' ');
    s = s.replace(/[#>*_~|]+/g, ' ');
    s = s.replace(/\s+/g, ' ').trim();
    return s;
  }

  function detectVoice(text, configuredVoice) {
    if (configuredVoice && configuredVoice !== 'auto') return configuredVoice;
    // Detect Vietnamese diacritics
    if (/[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i.test(text)) {
      return 'vi-VN-HoaiMyNeural';
    }
    if (/[\u3040-\u30ff]/.test(text)) return 'ja-JP-NanamiNeural';
    if (/[\uac00-\ud7af]/.test(text)) return 'ko-KR-SunHiNeural';
    if (/[\u4e00-\u9fff]/.test(text)) return 'zh-CN-XiaoyiNeural';
    return 'en-US-AriaNeural';
  }

  function splitChunks(text, maxLen = 320) {
    if (text.length <= maxLen) return [text];
    const sentences = text.split(/(?<=[.!?。！？\n])\s+/);
    const chunks = [];
    let cur = '';
    for (const part of sentences) {
      if (!part) continue;
      if ((cur + ' ' + part).trim().length <= maxLen) {
        cur = (cur ? cur + ' ' : '') + part;
      } else {
        if (cur) chunks.push(cur);
        if (part.length <= maxLen) {
          cur = part;
        } else {
          // Hard split long run-on clause on commas/spaces
          const words = part.split(/\s+/);
          cur = '';
          for (const w of words) {
            if ((cur + ' ' + w).trim().length <= maxLen) cur = (cur ? cur + ' ' : '') + w;
            else { if (cur) chunks.push(cur); cur = w; }
          }
        }
      }
    }
    if (cur) chunks.push(cur);
    return chunks;
  }

  function rateToEdgeStr(rate) {
    const pct = Math.round((Number(rate || 1) - 1) * 100);
    return pct >= 0 ? `+${pct}%` : `${pct}%`;
  }

  function createEngine(getCfg, setCfg) {
    let playId = 0;
    let activeBtn = null;
    let activeAudio = null;
    let activeUrl = null;
    let abortCtl = null;
    let state = { playing: false, paused: false, loading: false, label: '', voice: '' };
    const seenAutoIds = new Set();

    // Floating Apple Mini Voice Dock
    const dock = document.createElement('div');
    dock.className = 'ps-voice-dock';
    dock.dataset.show = '0';
    dock.innerHTML = `
      <div class="ps-voice-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="ps-voice-meta">
        <strong class="ps-voice-title">Panda Voice</strong>
        <span class="ps-voice-sub">Ready</span>
      </div>
      <button type="button" class="ps-voice-ctl ps-voice-pp" title="Pause / Resume">⏸</button>
      <button type="button" class="ps-voice-ctl ps-voice-spd" title="Speed">1.0×</button>
      <button type="button" class="ps-voice-ctl ps-voice-stop" title="Stop">✕</button>
    `;
    document.body.appendChild(dock);

    const subEl = dock.querySelector('.ps-voice-sub');
    const ppBtn = dock.querySelector('.ps-voice-pp');
    const spdBtn = dock.querySelector('.ps-voice-spd');
    const stopBtn = dock.querySelector('.ps-voice-stop');

    function emitMascotEvent() {
      try {
        window.dispatchEvent(new CustomEvent('panda-voice-state', {
          detail: { playing: state.playing && !state.paused, paused: state.paused },
        }));
      } catch {}
    }

    function syncDock() {
      const visible = state.playing || state.loading;
      dock.dataset.show = visible ? '1' : '0';
      dock.dataset.paused = state.paused ? '1' : '0';
      dock.dataset.loading = state.loading ? '1' : '0';
      subEl.textContent = state.loading ? 'Synthesizing…' : state.paused ? 'Paused' : (state.label || 'Speaking');
      ppBtn.textContent = state.paused ? '▶' : '⏸';
      const curRate = Number(getCfg().voiceRate || 1.0);
      spdBtn.textContent = `${curRate.toFixed(curRate % 1 === 0 ? 1 : 2).replace(/0$/, '')}×`;
      if (activeBtn) {
        activeBtn.dataset.state = state.loading ? 'loading' : (state.playing && !state.paused) ? 'playing' : state.paused ? 'paused' : 'idle';
      }
      emitMascotEvent();
    }

    function stop() {
      playId++;
      if (abortCtl) { try { abortCtl.abort(); } catch {} abortCtl = null; }
      if (activeAudio) {
        try { activeAudio.pause(); activeAudio.src = ''; } catch {}
        activeAudio = null;
      }
      if (activeUrl) { try { URL.revokeObjectURL(activeUrl); } catch {} activeUrl = null; }
      try { window.speechSynthesis?.cancel(); } catch {}
      if (activeBtn) { activeBtn.dataset.state = 'idle'; activeBtn = null; }
      state = { playing: false, paused: false, loading: false, label: '', voice: '' };
      syncDock();
    }

    function togglePause() {
      if (!state.playing && !state.loading) return;
      if (activeAudio) {
        if (state.paused) { activeAudio.play().catch(() => {}); state.paused = false; }
        else { activeAudio.pause(); state.paused = true; }
      } else if (window.speechSynthesis?.speaking) {
        if (state.paused) { window.speechSynthesis.resume(); state.paused = false; }
        else { window.speechSynthesis.pause(); state.paused = true; }
      }
      syncDock();
    }

    ppBtn.addEventListener('click', togglePause);
    stopBtn.addEventListener('click', stop);
    spdBtn.addEventListener('click', () => {
      const cur = Number(getCfg().voiceRate || 1.0);
      const idx = SPEEDS.findIndex((x) => Math.abs(x - cur) < 0.05);
      const next = SPEEDS[(idx + 1) % SPEEDS.length];
      setCfg({ voiceRate: next });
      if (activeAudio) activeAudio.playbackRate = next;
      syncDock();
    });

    async function fetchEdgeAudio(chunkText, voice, rate, signal) {
      const token = localStorage.getItem('hermes_api_key') || localStorage.getItem('AUTH_TOKEN') || '';
      const profile = localStorage.getItem('hermes_active_profile') || '';
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      if (profile) headers['X-Hermes-Profile'] = profile;
      const res = await fetch('/api/studio/tts/synthesize', {
        method: 'POST',
        headers,
        signal,
        body: JSON.stringify({
          provider: 'edge',
          text: chunkText,
          options: {
            baseUrl: '/api/tts/proxy',
            voice,
            rate: rateToEdgeStr(rate),
            pitch: '+0Hz',
          },
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.blob();
    }

    function speakBrowserFallback(chunks, voiceId, rate, myPlayId) {
      return new Promise((resolve) => {
        const synth = window.speechSynthesis;
        if (!synth || typeof window.SpeechSynthesisUtterance !== 'function') {
          resolve(false); return;
        }
        const langPrefix = voiceId.slice(0, 2).toLowerCase();
        const voices = synth.getVoices?.() || [];
        const picked = voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) || voices[0] || null;
        let idx = 0;
        const next = () => {
          if (myPlayId !== playId || idx >= chunks.length) { resolve(true); return; }
          const u = new window.SpeechSynthesisUtterance(chunks[idx++]);
          if (picked) u.voice = picked;
          u.lang = voiceId.slice(0, 5);
          u.rate = rate;
          state.loading = false;
          state.playing = true;
          state.label = `Local Voice (${langPrefix.toUpperCase()})`;
          syncDock();
          u.onend = next;
          u.onerror = () => resolve(false);
          synth.speak(u);
        };
        next();
      });
    }

    async function playText(rawText, btnEl = null) {
      const cleaned = cleanSpeechText(rawText);
      if (!cleaned) return;

      // Toggle if clicking the exact same active message button
      if (btnEl && activeBtn === btnEl && (state.playing || state.loading)) {
        if (state.loading) { stop(); return; }
        togglePause();
        return;
      }

      stop();
      const myPlayId = playId;
      activeBtn = btnEl;
      const c = getCfg();
      const rate = Number(c.voiceRate || 1.0);
      const voice = detectVoice(cleaned, c.voiceId || 'auto');
      const shortVoiceName = VOICES.find((v) => v.id === voice)?.label || voice.split('-')[2]?.replace('Neural', '') || 'Neural';
      const chunks = splitChunks(cleaned, 320);

      state = { playing: false, paused: false, loading: true, label: shortVoiceName, voice };
      syncDock();

      abortCtl = new AbortController();
      let prefetched = null;

      try {
        for (let i = 0; i < chunks.length; i++) {
          if (myPlayId !== playId) return;
          const blob = prefetched ? await prefetched : await fetchEdgeAudio(chunks[i], voice, rate, abortCtl.signal);
          prefetched = null;
          if (myPlayId !== playId) return;

          // Prefetch next chunk in parallel while current chunk speaks!
          if (i + 1 < chunks.length) {
            prefetched = fetchEdgeAudio(chunks[i + 1], voice, rate, abortCtl.signal).catch(() => null);
          }

          await new Promise((resolve, reject) => {
            if (myPlayId !== playId) { resolve(); return; }
            activeUrl = URL.createObjectURL(blob);
            activeAudio = new Audio(activeUrl);
            activeAudio.playbackRate = Number(getCfg().voiceRate || rate);
            state.loading = false;
            state.playing = true;
            state.paused = false;
            state.label = `${shortVoiceName} · ${i + 1}/${chunks.length}`;
            syncDock();

            activeAudio.onended = () => {
              if (activeUrl) { try { URL.revokeObjectURL(activeUrl); } catch {} activeUrl = null; }
              activeAudio = null;
              resolve();
            };
            activeAudio.onerror = (err) => reject(err);
            activeAudio.play().catch(reject);
          });
        }
        if (myPlayId === playId) stop();
      } catch (err) {
        if (myPlayId !== playId) return;
        // Edge TTS unavailable/offline -> instant seamless browser speechSynthesis fallback
        await speakBrowserFallback(chunks.slice(0), voice, rate, myPlayId);
        if (myPlayId === playId) stop();
      }
    }

    function extractBubbleText(bubbleEl) {
      const clone = bubbleEl.cloneNode(true);
      clone.querySelectorAll('pre, .hljs-code-block, .ps-voice-btn, .copy-bubble-btn, .speech-bubble-btn, .thinking-section, .reasoning-block, [class*="thinking"], [class*="usage"]').forEach((x) => x.remove());
      return (clone.innerText || clone.textContent || '').trim();
    }

    function scanButtons() {
      const enabled = getCfg().voiceEnabled !== false;
      if (!enabled) {
        document.querySelectorAll('.ps-voice-btn').forEach((b) => b.remove());
        return;
      }

      const bubbles = document.querySelectorAll('.message.assistant .message-bubble, .group-run-bubble--assistant');
      for (const bubble of bubbles) {
        const msgRoot = bubble.closest('.message') || bubble.parentElement;
        if (!msgRoot || msgRoot.querySelector('.ps-voice-btn')) continue;
        // Skip empty / still-streaming placeholders
        if (bubble.querySelector('.streaming-dots, .is-streaming')) continue;
        const txt = extractBubbleText(bubble);
        if (txt.length < 2) continue;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ps-voice-btn';
        btn.dataset.state = 'idle';
        btn.title = 'Play Panda Voice';
        btn.setAttribute('aria-label', 'Play Panda Voice');
        btn.innerHTML = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fill-opacity="0.18"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg><span>Voice</span>`;
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const latest = extractBubbleText(bubble);
          playText(latest, btn);
        });

        // Place right beside native copy/speech button row if present, else inside bubble footer
        const copyBtn = msgRoot.querySelector('.copy-bubble-btn');
        if (copyBtn && copyBtn.parentElement) {
          copyBtn.parentElement.insertBefore(btn, copyBtn);
        } else {
          bubble.appendChild(btn);
        }
      }
    }

    // Auto-read latest completed assistant turn when voiceAuto is ON
    let lastStreamActive = false;
    function checkAutoRead() {
      const c = getCfg();
      if (!c.voiceAuto || c.voiceEnabled === false) return;
      const streaming = !!document.querySelector('.chat-input-area .stop-btn, .chat-input-area button[aria-label*="Stop" i], .streaming-indicator, .is-streaming');
      if (lastStreamActive && !streaming) {
        setTimeout(() => {
          const bubbles = document.querySelectorAll('.message.assistant .message-bubble, .group-run-bubble--assistant');
          const last = bubbles[bubbles.length - 1];
          if (!last) return;
          const sig = extractBubbleText(last).slice(0, 80);
          if (!sig || seenAutoIds.has(sig)) return;
          seenAutoIds.add(sig);
          const btn = (last.closest('.message') || last).querySelector('.ps-voice-btn');
          playText(extractBubbleText(last), btn || null);
        }, 280);
      }
      lastStreamActive = streaming;
    }

    return {
      VOICES,
      SPEEDS,
      playText,
      stop,
      togglePause,
      scanButtons,
      checkAutoRead,
    };
  }

  window.__pandaVoiceEngine = { create: createEngine, VOICES, SPEEDS };
})();
