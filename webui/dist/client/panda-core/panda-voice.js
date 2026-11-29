// ============================================================================
// Panda Studio — Neural Voice & Read-Aloud Engine
// - Primary: Gemini 2.5 Flash Neural TTS (when API key configured) OR
//            Free Edge Neural TTS (/api/studio/tts/synthesize -> vi-VN-HoaiMyNeural, etc.)
// - PCM 24kHz -> WAV encoder built-in for zero-latency Gemini HD speech
// - Smart language auto-detection (VN / EN / ZH / JA / KO) + chunk prefetch
// - Apple Dynamic-Island Mini Player + Pixel Panda singing sync
// ============================================================================
(function () {
  'use strict';
  if (window.__pandaVoiceEngine) return;

  const ENGINES = [
    { id: 'edge', label: 'Edge Neural (Miễn phí)' },
    { id: 'gemini', label: 'Gemini 2.5 Flash TTS' },
  ];

  const EDGE_VOICES = [
    { id: 'auto', label: 'Auto (VN/EN/ZH)' },
    { id: 'vi-VN-HoaiMyNeural', label: 'Hoài My (VN Nữ)' },
    { id: 'vi-VN-NamMinhNeural', label: 'Nam Minh (VN Nam)' },
    { id: 'en-US-AriaNeural', label: 'Aria (EN)' },
    { id: 'en-US-GuyNeural', label: 'Guy (EN)' },
    { id: 'zh-CN-XiaoyiNeural', label: 'Xiaoyi (ZH)' },
  ];

  const GEMINI_VOICES = [
    { id: 'Kore', label: 'Kore (Nữ ấm)' },
    { id: 'Aoede', label: 'Aoede (Nữ dịu)' },
    { id: 'Zephyr', label: 'Zephyr (Nữ sáng)' },
    { id: 'Puck', label: 'Puck (Nam trẻ)' },
    { id: 'Charon', label: 'Charon (Nam trầm)' },
    { id: 'Fenrir', label: 'Fenrir (Nam rõ)' },
  ];

  const SPEEDS = [0.9, 1.0, 1.2, 1.4];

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

  function detectEdgeVoice(text, configuredVoice) {
    if (configuredVoice && configuredVoice !== 'auto') return configuredVoice;
    if (/[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i.test(text)) {
      return 'vi-VN-HoaiMyNeural';
    }
    if (/[\u3040-\u30ff]/.test(text)) return 'ja-JP-NanamiNeural';
    if (/[\uac00-\ud7af]/.test(text)) return 'ko-KR-SunHiNeural';
    if (/[\u4e00-\u9fff]/.test(text)) return 'zh-CN-XiaoyiNeural';
    return 'en-US-AriaNeural';
  }

  function splitChunks(text, maxLen = 300) {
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

  // Convert Gemini raw L16 PCM (24kHz mono) base64 -> playable WAV Blob
  function pcmBase64ToWavBlob(b64, sampleRate = 24000) {
    const bin = atob(b64);
    const len = bin.length;
    const buf = new ArrayBuffer(44 + len);
    const view = new DataView(buf);
    const writeStr = (off, str) => { for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i)); };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + len, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, len, true);
    const bytes = new Uint8Array(buf, 44);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([buf], { type: 'audio/wav' });
  }

  const VOICE_SAMPLES = {
    vi: 'Xin chào! Tôi là Panda Studio, giọng đọc tự nhiên đã sẵn sàng hỗ trợ bạn.',
    en: 'Hello! Welcome to Panda Studio with crisp neural voice playback.',
    zh: '你好，我是 Panda Studio 的自然语音助手，很高兴为你朗读。',
    ja: 'こんにちは、Panda Studio のナチュラル音声プレビューです。',
    ko: '안녕하세요, Panda Studio 자연스러운 음성 미리듣기입니다.',
  };

  function sampleForVoice(voiceId, engineId) {
    if (engineId === 'gemini') return VOICE_SAMPLES.vi;
    if (!voiceId || voiceId === 'auto' || voiceId.startsWith('vi-')) return VOICE_SAMPLES.vi;
    if (voiceId.startsWith('zh-')) return VOICE_SAMPLES.zh;
    if (voiceId.startsWith('ja-')) return VOICE_SAMPLES.ja;
    if (voiceId.startsWith('ko-')) return VOICE_SAMPLES.ko;
    return VOICE_SAMPLES.en;
  }

  function createEngine(getCfg, setCfg) {
    let playId = 0;
    let activeBtn = null;
    let activeAudio = null;
    let activeUrl = null;
    let abortCtl = null;
    let state = { playing: false, paused: false, loading: false, error: '', label: '', usedFallback: false };
    const seenAutoIds = new Set();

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
          detail: {
            playing: state.playing && !state.paused,
            paused: state.paused,
            loading: state.loading,
            error: state.error,
            label: state.label,
            usedFallback: Boolean(state.usedFallback),
          },
        }));
      } catch {}
    }

    function syncDock() {
      const visible = state.playing || state.loading || Boolean(state.error);
      dock.dataset.show = visible ? '1' : '0';
      dock.dataset.paused = state.paused ? '1' : '0';
      dock.dataset.loading = state.loading ? '1' : '0';
      subEl.textContent = state.error ? state.error : state.loading ? (state.label || 'Synthesizing…') : state.paused ? 'Paused' : (state.label || 'Speaking');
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
      state = { playing: false, paused: false, loading: false, error: '', label: '', usedFallback: false };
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

    async function fetchGeminiAudio(chunkText, geminiVoice, apiKey, signal) {
      // 1. Direct Gemini 2.5 Flash TTS call when user provided a Gemini API key
      if (apiKey && apiKey.trim()) {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(apiKey.trim())}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal,
            body: JSON.stringify({
              contents: [{ parts: [{ text: chunkText }] }],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: geminiVoice || 'Kore' },
                  },
                },
              },
            }),
          }
        );
        if (!res.ok) {
          const errTxt = await res.text().catch(() => '');
          throw new Error(`Gemini TTS ${res.status}: ${errTxt.slice(0, 120)}`);
        }
        const json = await res.json();
        const parts = json?.candidates?.[0]?.content?.parts || [];
        const b64 = parts.map((p) => p.inlineData?.data ?? p.inline_data?.data).find((d) => typeof d === 'string');
        if (!b64) throw new Error('Gemini returned empty audio');
        return pcmBase64ToWavBlob(b64, 24000);
      }

      // 2. Otherwise try server-side Gemini TTS (if saved in Settings -> Models/Voice)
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
          provider: 'gemini',
          text: chunkText,
          options: { model: 'gemini-2.5-flash-preview-tts', voice: geminiVoice || 'Kore' },
        }),
      });
      if (!res.ok) throw new Error(`Server Gemini TTS HTTP ${res.status}`);
      return await res.blob();
    }

    async function fetchEdgeAudio(chunkText, voice, rate, signal) {
      const token = localStorage.getItem('hermes_api_key') || localStorage.getItem('AUTH_TOKEN') || '';
      const profile = localStorage.getItem('hermes_active_profile') || '';
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      if (profile) headers['X-Hermes-Profile'] = profile;

      const tCtrl = new AbortController();
      const timeoutId = setTimeout(() => tCtrl.abort(), 9000);
      if (signal) signal.addEventListener('abort', () => tCtrl.abort(), { once: true });

      try {
        const res = await fetch('/api/studio/tts/synthesize', {
          method: 'POST',
          headers,
          signal: tCtrl.signal,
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
        if (!res.ok) throw new Error(`Edge HTTP ${res.status}`);
        return await res.blob();
      } finally {
        clearTimeout(timeoutId);
      }
    }

    function speakBrowserFallback(chunks, voiceId, rate, myPlayId) {
      return new Promise((resolve) => {
        const synth = window.speechSynthesis;
        if (!synth || typeof window.SpeechSynthesisUtterance !== 'function') {
          resolve(false); return;
        }
        const langPrefix = voiceId.slice(0, 2).toLowerCase();
        const voices = synth.getVoices?.() || [];
        // Prefer natural/neural/Google browser voice before SAPI desktop
        const picked =
          voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix) && /natural|online|google/i.test(v.name)) ||
          voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) ||
          voices[0] ||
          null;
        let idx = 0;
        const next = () => {
          if (myPlayId !== playId || idx >= chunks.length) { resolve(true); return; }
          const u = new window.SpeechSynthesisUtterance(chunks[idx++]);
          if (picked) u.voice = picked;
          u.lang = voiceId.slice(0, 5);
          u.rate = rate;
          state.loading = false;
          state.playing = true;
          state.usedFallback = true;
          state.label = `Windows Fallback (${langPrefix.toUpperCase()})`;
          syncDock();
          u.onend = next;
          u.onerror = () => resolve(false);
          synth.speak(u);
        };
        next();
      });
    }

    async function synthesizeChunk(chunk, cfgSnap, edgeVoice, rate, signal) {
      const engine = cfgSnap.voiceEngine || (cfgSnap.geminiTtsKey ? 'gemini' : 'edge');
      if (engine === 'gemini') {
        try {
          const blob = await fetchGeminiAudio(chunk, cfgSnap.geminiVoice || 'Kore', cfgSnap.geminiTtsKey || '', signal);
          return { blob, tag: `Gemini · ${cfgSnap.geminiVoice || 'Kore'}` };
        } catch (err) {
          console.warn('[panda-voice] Gemini TTS failed, falling back to Edge Neural:', err?.message || err);
        }
      }
      const blob = await fetchEdgeAudio(chunk, edgeVoice, rate, signal);
      const shortName = EDGE_VOICES.find((v) => v.id === edgeVoice)?.label?.split(' ')[0] || edgeVoice.split('-')[2]?.replace('Neural', '') || 'Edge';
      return { blob, tag: `Edge · ${shortName}` };
    }

    async function playText(rawText, btnEl = null, override = null) {
      const baseCfg = getCfg();
      const c = override ? { ...baseCfg, ...override } : baseCfg;
      const cleaned = cleanSpeechText(rawText);
      if (!cleaned) return;

      if (btnEl && activeBtn === btnEl && (state.playing || state.loading)) {
        if (state.loading) { stop(); return; }
        togglePause();
        return;
      }

      stop();
      const myPlayId = playId;
      activeBtn = btnEl;
      const rate = Number(c.voiceRate || 1.0);
      const edgeVoice = detectEdgeVoice(cleaned, c.voiceId || 'auto');
      const useGemini = (c.voiceEngine || 'edge') === 'gemini';
      const chunks = splitChunks(cleaned, useGemini ? 450 : 300);

      state = {
        playing: false,
        paused: false,
        loading: true,
        error: '',
        usedFallback: false,
        label: useGemini ? `Gemini · ${c.geminiVoice || 'Kore'}…` : 'Edge Neural…',
      };
      syncDock();

      abortCtl = new AbortController();
      let prefetched = null;

      try {
        for (let i = 0; i < chunks.length; i++) {
          if (myPlayId !== playId) return;
          const pack = prefetched ? await prefetched : await synthesizeChunk(chunks[i], c, edgeVoice, rate, abortCtl.signal);
          prefetched = null;
          if (myPlayId !== playId || !pack) return;

          if (i + 1 < chunks.length) {
            prefetched = synthesizeChunk(chunks[i + 1], c, edgeVoice, rate, abortCtl.signal).catch(() => null);
          }

          await new Promise((resolve, reject) => {
            if (myPlayId !== playId) { resolve(); return; }
            activeUrl = URL.createObjectURL(pack.blob);
            activeAudio = new Audio(activeUrl);
            activeAudio.playbackRate = Number(getCfg().voiceRate || rate);
            state.loading = false;
            state.playing = true;
            state.paused = false;
            state.usedFallback = false;
            state.label = chunks.length > 1 ? `${pack.tag} · ${i + 1}/${chunks.length}` : pack.tag;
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
        const reason = err?.message || String(err || 'Neural TTS unavailable');
        console.warn('[panda-voice] Neural TTS unavailable:', reason);
        state.error = reason;
        await speakBrowserFallback(chunks.slice(0), edgeVoice, rate, myPlayId);
        if (myPlayId === playId) stop();
      }
    }

    function previewVoice(voiceId = null, engineId = null, customText = '') {
      const c = getCfg();
      const eng = engineId || c.voiceEngine || 'edge';
      const override = { voiceEngine: eng };
      if (voiceId) {
        if (eng === 'gemini') override.geminiVoice = voiceId;
        else override.voiceId = voiceId;
      }
      const chosenVoice = voiceId || (eng === 'gemini' ? (c.geminiVoice || 'Kore') : (c.voiceId || 'auto'));
      const text = (customText && customText.trim()) ? customText.trim() : sampleForVoice(chosenVoice, eng);
      return playText(text, null, override);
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
        if (bubble.querySelector('.streaming-dots, .is-streaming')) continue;
        const txt = extractBubbleText(bubble);
        if (txt.length < 2) continue;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ps-voice-btn';
        btn.dataset.state = 'idle';
        btn.title = 'Play Panda Neural Voice';
        btn.setAttribute('aria-label', 'Play Panda Neural Voice');
        btn.innerHTML = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fill-opacity="0.18"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg><span>Voice</span>`;
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          playText(extractBubbleText(bubble), btn);
        });

        const copyBtn = msgRoot.querySelector('.copy-bubble-btn');
        if (copyBtn && copyBtn.parentElement) {
          copyBtn.parentElement.insertBefore(btn, copyBtn);
        } else {
          bubble.appendChild(btn);
        }
      }
    }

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
      ENGINES,
      VOICES: EDGE_VOICES,
      GEMINI_VOICES,
      SPEEDS,
      VOICE_SAMPLES,
      sampleForVoice,
      getState: () => ({ ...state }),
      playText,
      previewVoice,
      stop,
      togglePause,
      scanButtons,
      checkAutoRead,
    };
  }

  window.__pandaVoiceEngine = { create: createEngine, ENGINES, EDGE_VOICES, GEMINI_VOICES, SPEEDS };
})();
