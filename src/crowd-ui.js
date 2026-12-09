(function () {
  'use strict';
  if (window.__crowdPopUI) return;
  window.__crowdPopUI = true;

  let ctx = null;
  const buffers = {}; // url -> AudioBuffer

  const st = document.createElement('style');
  st.textContent = `
    .cr-card{background:#121a26;border:1px solid #25364a;box-shadow:inset 0 3px 0 #38e2ff;border-radius:10px;padding:15px 17px;margin-top:10px;color:#eef4fc}
    .cp-col .cr-card,.cp-page .cr-card{margin-top:0}
    .cr-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}
    .cr-title{font-size:12px;font-weight:900;letter-spacing:.09em;text-transform:uppercase;color:#38e2ff}
    .cr-badge{padding:2px 8px;border-radius:99px;font-size:10.5px;font-weight:800;border:1px solid #2b4462;background:#162233;color:#9cc2e4}
    .cr-badge.on{border-color:#4ade80;background:rgba(34,197,94,.16);color:#86efac}
    .cr-badge.off{border-color:#64748b;background:rgba(100,116,139,.16);color:#cbd5e1}
    .cr-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}
    .cr-btn{border:1px solid #2b405c;background:#141f30;color:#c7daec;border-radius:6px;padding:5px 10px;font:800 11px/1.1 inherit;cursor:pointer;transition:all .12s}
    .cr-btn:hover{border-color:#38e2ff;color:#fff;background:#1a2b42}
    .cr-btn.on{background:linear-gradient(135deg,#0284c7,#00d4ff);border-color:#7ee8fa;color:#041621}
    .cr-btn.gold{background:linear-gradient(135deg,#b45309,#f59e0b);border-color:#fde68a;color:#fff}
    .cr-vol{display:flex;align-items:center;gap:8px;font-size:11.5px;font-weight:700;color:#b8d0e8}
    .cr-vol input{accent-color:#38e2ff;width:120px}
    .cr-mixer{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px 14px;margin-top:10px;padding:10px 12px;border-radius:8px;background:rgba(8,14,24,.72);border:1px solid #20324a}
    .cr-mix-row{display:flex;flex-direction:column;gap:4px}
    .cr-mix-top{display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:800;color:#cfe2f5}
    .cr-mix-pct{color:#38e2ff;font-weight:900;min-width:34px;text-align:right}
    .cr-mix-row input[type="range"]{width:100%;accent-color:#38e2ff;cursor:pointer;margin:0}
    .cr-sub{font-size:11px;color:#8ea8c2;margin-top:4px;line-height:1.4}
  `;
  document.head.appendChild(st);

  function getCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  async function loadBuffer(url) {
    if (!url) return null;
    if (buffers[url]) return buffers[url];
    const ac = getCtx();
    if (!ac) return null;
    try {
      const res = await fetch(url);
      const arr = await res.arrayBuffer();
      const buf = await ac.decodeAudioData(arr);
      buffers[url] = buf;
      return buf;
    } catch {
      return null;
    }
  }

  // Synthesized Karmine-Corp / Blue-Wall style LAN Ultras Bass Drum + Stadium Clap buildup on kickoff!
  function playUltrasWalkout(vol) {
    const ac = getCtx();
    if (!ac) return;
    const now = ac.currentTime + 0.04;
    const master = ac.createGain();
    master.gain.setValueAtTime(Math.max(0.05, Math.min(1.0, vol * 0.72)), now);
    master.connect(ac.destination);

    // Classic European LAN ultras cadence: BOOM - BOOM - CLAP (accelerating over 4.6 seconds!)
    const hits = [
      [0.00, 'drum'], [0.52, 'drum'], [1.04, 'clap'],
      [1.62, 'drum'], [2.08, 'drum'], [2.54, 'clap'],
      [3.02, 'drum'], [3.38, 'drum'], [3.74, 'clap'],
      [4.08, 'drum'], [4.34, 'drum'], [4.60, 'clap'],
    ];

    for (const [dt, kind] of hits) {
      const t = now + dt;
      if (kind === 'drum') {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(118, t);
        osc.frequency.exponentialRampToValueAtTime(42, t + 0.24);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.85, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        osc.connect(g);
        g.connect(master);
        osc.start(t);
        osc.stop(t + 0.34);
      } else {
        // Multi-hand stadium clap noise burst through bandpass filter
        const len = Math.floor(ac.sampleRate * 0.22);
        const buf = ac.createBuffer(2, len, ac.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
          const data = buf.getChannelData(ch);
          for (let i = 0; i < len; i++) {
            const env = Math.pow(1 - i / len, 2.2);
            data[i] = (Math.random() * 2 - 1) * env;
          }
        }
        const src = ac.createBufferSource();
        src.buffer = buf;
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1150, t);
        bp.Q.setValueAtTime(0.9, t);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.52, t);
        src.connect(bp);
        bp.connect(g);
        g.connect(master);
        src.start(t);
      }
    }
  }

  const LS_KEY = 'cp_crowd_vols_v1';
  function readSavedVols() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return {};
      const j = JSON.parse(raw);
      return (j && typeof j === 'object') ? j : {};
    } catch { return {}; }
  }
  function writeSavedVol(key, val) {
    try {
      const cur = readSavedVols();
      cur[key] = Math.max(0, Math.min(1, Number(val) || 0));
      localStorage.setItem(LS_KEY, JSON.stringify(cur));
    } catch { }
  }
  function getVol(key, evt, info, fallback) {
    if (evt && typeof evt[key] === 'number' && Number.isFinite(evt[key])) return Math.max(0, Math.min(1, evt[key]));
    const saved = readSavedVols();
    if (typeof saved[key] === 'number' && Number.isFinite(saved[key])) return Math.max(0, Math.min(1, saved[key]));
    if (info && typeof info[key] === 'number' && Number.isFinite(info[key])) return Math.max(0, Math.min(1, info[key]));
    return fallback;
  }
  // Perceptual curve so 45-55% blends naturally with Rocket League audio and low slider values are truly quiet
  function perceptualGain(master, channel) {
    const m = Math.max(0, Math.min(1, Number(master) || 0));
    const c = Math.max(0, Math.min(1, Number(channel) || 0));
    if (m <= 0.005 || c <= 0.005) return 0;
    return Math.pow(m, 1.55) * Math.pow(c, 1.45) * 0.78;
  }

  let activeMusicNodes = [];
  function stopVictoryMusic() {
    for (const n of activeMusicNodes) {
      try { if (typeof n.stop === 'function') n.stop(); } catch { }
      try { if (typeof n.pause === 'function') { n.pause(); n.currentTime = 0; } } catch { }
      try { if (typeof n.disconnect === 'function') n.disconnect(); } catch { }
    }
    activeMusicNodes = [];
  }

  // Plays the real bundled Heat Wave Drop (15s post-game outro) & Faith Endeavor (2:04 Major/Worlds/EWC championship anthem)!
  async function playVictoryMusic(kind, toastText, evtOverride) {
    const info = (typeof S !== 'undefined' && S && S.cpCrowd) ? S.cpCrowd : null;
    if (info && info.victoryMusic === false && !toastText) return;
    const masterVol = getVol('volume', evtOverride, info, 0.45);
    const musicVol = getVol('musicVolume', evtOverride, info, 0.60);
    const effVol = Math.max(0.08, Math.min(0.95, perceptualGain(masterVol || 0.55, musicVol || 0.65) * 1.45));
    const isChamp = kind === 'championship' || kind === 'major';

    stopVictoryMusic();
    if (toastText && typeof showToast === 'function') showToast('🎵 ' + toastText);

    // 1. Real MP3 asset (bundled Heat Wave Drop 15s / Faith Endeavor 2:04, or user override)
    const trackUrl = isChamp
      ? ((evtOverride && evtOverride.majorMusicUrl) || (info && info.majorMusicUrl))
      : ((evtOverride && evtOverride.matchMusicUrl) || (info && info.matchMusicUrl));
    if (trackUrl) {
      // Try WebAudio AudioBuffer first (zero latency, crisp volume, immune to HTMLMediaElement quirks)
      try {
        const ac = getCtx();
        const buf = await loadBuffer(trackUrl);
        if (ac && buf) {
          const src = ac.createBufferSource();
          src.buffer = buf;
          const gain = ac.createGain();
          gain.gain.setValueAtTime(effVol, ac.currentTime);
          src.connect(gain);
          gain.connect(ac.destination);
          src.start(0);
          activeMusicNodes.push(src, gain);
          return;
        }
      } catch { }
      try {
        const a = new Audio(trackUrl);
        a.volume = Math.min(0.95, effVol);
        activeMusicNodes.push(a);
        await a.play();
        return;
      } catch { }
    }

    // 2. Built-in WebAudio RLCS Broadcast Outro / Championship Trophy-Lift Anthem
    const ac = getCtx();
    if (!ac) return;
    const now = ac.currentTime + 0.05;
    const master = ac.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(effVol * 0.65, now + 0.35);
    const dur = isChamp ? 15.5 : 9.6;
    master.gain.setValueAtTime(effVol * 0.65, now + dur - 2.2);
    master.gain.exponentialRampToValueAtTime(0.001, now + dur);
    master.connect(ac.destination);
    activeMusicNodes.push(master);

    const bpm = isChamp ? 132 : 126;
    const beat = 60 / bpm;
    const bars = isChamp ? 8 : 5;

    // Uplifting D-Major Championship progression (D - A - Bm - G) vs crisp Future-Bass Outro (F - G - Am - C)
    const chords = isChamp
      ? [
          [146.83, 293.66, 369.99, 440.00, 587.33], // D major
          [110.00, 220.00, 329.63, 440.00, 554.37], // A major
          [123.47, 246.94, 369.99, 493.88, 587.33], // B minor
          [98.00, 246.94, 293.66, 392.00, 493.88],  // G major
        ]
      : [
          [174.61, 261.63, 349.23, 440.00], // F major
          [196.00, 293.66, 392.00, 493.88], // G major
          [220.00, 261.63, 329.63, 440.00], // A minor
          [130.81, 261.63, 329.63, 392.00], // C major
        ];

    const leadMelody = isChamp
      ? [587.33, 659.25, 739.99, 880.00, 739.99, 659.25, 587.33, 739.99, 880.00, 987.77, 1174.66, 987.77, 880.00, 739.99, 659.25, 587.33]
      : [523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 440.00, 523.25, 659.25];

    // Supersaw stadium pad chords with warm low-pass sweep
    const padFilter = ac.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(isChamp ? 900 : 1200, now);
    padFilter.frequency.exponentialRampToValueAtTime(isChamp ? 4600 : 3200, now + dur * 0.45);
    padFilter.Q.value = 1.4;
    padFilter.connect(master);

    for (let b = 0; b < bars; b++) {
      const ch = chords[b % chords.length];
      const t0 = now + b * 4 * beat;
      const tEnd = t0 + 4 * beat;
      // Sub-bass root
      const sub = ac.createOscillator();
      const subG = ac.createGain();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(ch[0] * 0.5, t0);
      subG.gain.setValueAtTime(0.001, t0);
      subG.gain.linearRampToValueAtTime(0.38, t0 + 0.08);
      subG.gain.setValueAtTime(0.32, tEnd - 0.12);
      subG.gain.linearRampToValueAtTime(0.001, tEnd);
      sub.connect(subG); subG.connect(master);
      sub.start(t0); sub.stop(tEnd + 0.02);
      activeMusicNodes.push(sub);

      // Detuned supersaw voices
      for (let i = 1; i < ch.length; i++) {
        for (const det of [-8, 8]) {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(ch[i], t0);
          osc.detune.setValueAtTime(det, t0);
          g.gain.setValueAtTime(0.001, t0);
          g.gain.linearRampToValueAtTime(0.065, t0 + 0.16);
          g.gain.setValueAtTime(0.055, tEnd - 0.15);
          g.gain.linearRampToValueAtTime(0.001, tEnd);
          osc.connect(g); g.connect(padFilter);
          osc.start(t0); osc.stop(tEnd + 0.02);
          activeMusicNodes.push(osc);
        }
      }

      // Punchy 4-on-the-floor arena kick + bright clap on beats 2 & 4
      for (let k = 0; k < 4; k++) {
        const tk = t0 + k * beat;
        const kick = ac.createOscillator();
        const kg = ac.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(135, tk);
        kick.frequency.exponentialRampToValueAtTime(40, tk + 0.14);
        kg.gain.setValueAtTime(0.42, tk);
        kg.gain.exponentialRampToValueAtTime(0.001, tk + 0.18);
        kick.connect(kg); kg.connect(master);
        kick.start(tk); kick.stop(tk + 0.2);
        activeMusicNodes.push(kick);
      }
    }

    // Sparkling RLCS broadcast lead synth / trophy-lift melody
    const stepDur = beat * (isChamp ? 2 : 1.5);
    for (let i = 0; i < leadMelody.length; i++) {
      const tl = now + i * stepDur;
      if (tl >= now + dur - 0.5) break;
      const osc = ac.createOscillator();
      const lg = ac.createGain();
      osc.type = isChamp ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(leadMelody[i], tl);
      const lf = ac.createBiquadFilter();
      lf.type = 'lowpass';
      lf.frequency.setValueAtTime(isChamp ? 3400 : 2800, tl);
      lg.gain.setValueAtTime(0.001, tl);
      lg.gain.linearRampToValueAtTime(isChamp ? 0.14 : 0.18, tl + 0.04);
      lg.gain.exponentialRampToValueAtTime(0.001, tl + stepDur * 0.92);
      osc.connect(lf); lf.connect(lg); lg.connect(master);
      osc.start(tl); osc.stop(tl + stepDur);
      activeMusicNodes.push(osc);
    }
  }

  window.__cpPlayVictoryMusic = playVictoryMusic;
  window.__cpStopVictoryMusic = stopVictoryMusic;

  async function playCrowdPop(evt) {
    const info = (typeof S !== 'undefined' && S && S.cpCrowd) ? S.cpCrowd : null;
    const type = (evt && evt.type) || 'goal';
    const isSave = type === 'save' || type === 'epic_save';
    const isKickoff = type === 'kickoff';

    if (type === 'match_end' && evt && evt.victoryMusic !== false) {
      playVictoryMusic(evt.musicKind || 'match_end', null, evt);
      if (evt.crowdActive === false) return;
    }

    if (isKickoff) {
      stopVictoryMusic();
      if (evt && evt.ultrasWalkout === false) return;
    }

    const masterVol = getVol('volume', evt, info, 0.45);
    const chanVol = isKickoff
      ? getVol('ultrasVolume', evt, info, 0.65)
      : isSave
        ? getVol('saveVolume', evt, info, 0.70)
        : getVol('goalVolume', evt, info, 0.75);
    const effVol = perceptualGain(masterVol, chanVol);
    if (effVol <= 0.004) return;

    if (isKickoff) {
      playUltrasWalkout(effVol);
      // Soft swell of the crowd roar right at the climax of the ultras buildup!
      const goalUrl = info && info.goalUrl;
      if (goalUrl) {
        const buf = await loadBuffer(goalUrl);
        const ac = getCtx();
        if (buf && ac) {
          const src = ac.createBufferSource();
          src.buffer = buf;
          const g = ac.createGain();
          const t0 = ac.currentTime + 3.7;
          g.gain.setValueAtTime(0.001, t0);
          g.gain.linearRampToValueAtTime(Math.min(0.6, effVol * 0.45), t0 + 0.9);
          g.gain.linearRampToValueAtTime(0.001, t0 + 3.2);
          src.connect(g);
          g.connect(ac.destination);
          src.start(t0, 0.2, 3.2);
        }
      }
      return;
    }

    const url = isSave
      ? ((info && info.saveUrl) || (info && info.goalUrl))
      : (info && info.goalUrl);
    if (!url) return;

    const buf = await loadBuffer(url);
    const ac = getCtx();
    if (!buf || !ac) {
      // Fallback HTML5 Audio if WebAudio failed to decode
      try {
        const a = new Audio(url);
        a.volume = Math.max(0, Math.min(0.95, effVol));
        a.play().catch(() => {});
      } catch { }
      return;
    }

    const isClutch = !!(evt && (evt.overtime || (typeof evt.clock === 'number' && evt.clock <= 10)));
    const hype = (evt && Number(evt.hype)) || 2;
    let gainScale = 1.0;
    if (type === 'save') gainScale = 0.78;
    else if (type === 'epic_save') gainScale = 0.98;
    else if (type === 'match_end') gainScale = 1.08;
    else if (isClutch || hype >= 4) gainScale = 1.12;
    else if (hype === 3) gainScale = 1.04;

    const src = ac.createBufferSource();
    src.buffer = buf;
    // Slight natural pitch variation (±2.5%) so back-to-back goals never feel robotic
    src.playbackRate.value = 0.975 + Math.random() * 0.05;

    const gain = ac.createGain();
    gain.gain.value = Math.min(0.95, effVol * gainScale);

    // Subtle warm arena low-shelf boost for Overtime / 0-second / Grand Final eruptions!
    if (isClutch || hype >= 4 || type === 'match_end') {
      const eq = ac.createBiquadFilter();
      eq.type = 'lowshelf';
      eq.frequency.value = 180;
      eq.gain.value = 2.5;
      src.connect(eq);
      eq.connect(gain);
    } else {
      src.connect(gain);
    }
    gain.connect(ac.destination);
    src.start(0);
  }

  // Expose live trigger hook for main-process crowd watcher
  window.__crowdPopPlay = playCrowdPop;

  // Preload audio buffers once snapshot is ready
  function preloadCrowdAudio() {
    const info = (typeof S !== 'undefined' && S && S.cpCrowd) ? S.cpCrowd : null;
    if (!info) return;
    if (info.goalUrl) loadBuffer(info.goalUrl);
    if (info.saveUrl) loadBuffer(info.saveUrl);
  }
  setTimeout(preloadCrowdAudio, 1200);

  async function sendCrowdCmd(payload, toastMsg, opts = {}) {
    if (!window.hub || typeof window.hub.placeBet !== 'function') return null;
    const scroller = document.querySelector('.cp-wrap, .fifa-main, .plf-scroll');
    const savedScroll = scroller ? scroller.scrollTop : 0;
    const res = await window.hub.placeBet({ kind: 'cr:' + JSON.stringify(payload), ref: 0, teamId: 0, stake: 0 });
    if (res && res.career) S = res;
    if (!opts.skipRender && typeof render === 'function') {
      render();
      if (savedScroll > 0) {
        const after = document.querySelector('.cp-wrap, .fifa-main, .plf-scroll');
        if (after) after.scrollTop = savedScroll;
      }
    }
    if (toastMsg && typeof showToast === 'function') showToast(toastMsg);
    return res;
  }

  function renderCrowdPanelHtml() {
    const c = (typeof S !== 'undefined' && S && S.cpCrowd) ? S.cpCrowd : null;
    if (!c) return '';
    const masterPct = Math.round(getVol('volume', null, c, 0.45) * 100);
    const goalPct = Math.round(getVol('goalVolume', null, c, 0.75) * 100);
    const savePct = Math.round(getVol('saveVolume', null, c, 0.70) * 100);
    const ultrasPct = Math.round(getVol('ultrasVolume', null, c, 0.65) * 100);
    const musicPct = Math.round(getVol('musicVolume', null, c, 0.60) * 100);
    const nm = c.nextMatch || { active: false, label: 'LAN Mode' };
    return `
      <div class="cr-card" id="cr-lan-card">
        <div class="cr-head">
          <span class="cr-title">🏟️ LAN Crowd Pops &amp; RLCS Victory Music</span>
          <span class="cr-badge ${nm.active ? 'on' : 'off'}">${nm.active ? '🔊 ' : '🔇 '}${String(nm.label || '').replace(/</g, '&lt;')}</span>
        </div>
        <div class="cr-sub">
          Live LAN arena crowd pops on Goals, Saves &amp; Kickoffs during <b>Major Playoffs, Worlds, EWC Riyadh &amp; FIFAe</b> — plus <b>RLCS Ending-Game &amp; Championship Victory Music</b>!
          ${c.dllInstalled ? '<span style="color:#4ade80;font-weight:800"> · BakkesMod plugin ready</span>' : '<span style="color:#fbbf24;font-weight:800"> · BakkesMod plugin pending</span>'}
        </div>
        <div class="cr-row">
          <button type="button" class="cr-btn ${c.mode === 'lan' ? 'on' : ''}" data-cr-mode="lan">LAN Only (Playoffs/Worlds/EWC/FIFAe)</button>
          <button type="button" class="cr-btn ${c.mode === 'always' ? 'on' : ''}" data-cr-mode="always">Always On (All Matches)</button>
          <button type="button" class="cr-btn ${c.mode === 'off' ? 'on' : ''}" data-cr-mode="off">Off</button>
          <button type="button" class="cr-btn ${c.ultrasWalkout ? 'on' : ''}" data-cr-ultras="${c.ultrasWalkout ? '0' : '1'}">🥁 Ultras Kickoff: ${c.ultrasWalkout ? 'ON' : 'OFF'}</button>
          <button type="button" class="cr-btn ${c.saves ? 'on' : ''}" data-cr-saves="${c.saves ? '0' : '1'}">🛡️ Save Pops: ${c.saves ? 'ON' : 'OFF'}</button>
          <button type="button" class="cr-btn ${c.victoryMusic !== false ? 'on' : ''}" data-cr-music="${c.victoryMusic !== false ? '0' : '1'}">🎵 Ending-Game Music: ${c.victoryMusic !== false ? 'ON' : 'OFF'}</button>
        </div>
        <div class="cr-mixer">
          <label class="cr-mix-row">
            <span class="cr-mix-top"><span>🔊 Master Crowd Volume</span><span class="cr-mix-pct" data-cr-pct="volume">${masterPct}%</span></span>
            <input type="range" data-cr-slider="volume" data-cr-op="set-vol" min="0" max="100" value="${masterPct}">
          </label>
          <label class="cr-mix-row">
            <span class="cr-mix-top"><span>⚽ Goal &amp; Shot Crowd</span><span class="cr-mix-pct" data-cr-pct="goalVolume">${goalPct}%</span></span>
            <input type="range" data-cr-slider="goalVolume" data-cr-op="set-goal-vol" min="0" max="100" value="${goalPct}">
          </label>
          <label class="cr-mix-row">
            <span class="cr-mix-top"><span>🛡️ Save &amp; Epic Save Crowd</span><span class="cr-mix-pct" data-cr-pct="saveVolume">${savePct}%</span></span>
            <input type="range" data-cr-slider="saveVolume" data-cr-op="set-save-vol" min="0" max="100" value="${savePct}">
          </label>
          <label class="cr-mix-row">
            <span class="cr-mix-top"><span>🥁 Ultras Kickoff Volume</span><span class="cr-mix-pct" data-cr-pct="ultrasVolume">${ultrasPct}%</span></span>
            <input type="range" data-cr-slider="ultrasVolume" data-cr-op="set-ultras-vol" min="0" max="100" value="${ultrasPct}">
          </label>
          <label class="cr-mix-row">
            <span class="cr-mix-top"><span>🎵 Ending-Game &amp; Victory Music</span><span class="cr-mix-pct" data-cr-pct="musicVolume">${musicPct}%</span></span>
            <input type="range" data-cr-slider="musicVolume" data-cr-op="set-music-vol" min="0" max="100" value="${musicPct}">
          </label>
        </div>
        <div class="cr-row">
          <button type="button" class="cr-btn gold" data-cr-test="goal">⚽ Test Goal Pop</button>
          <button type="button" class="cr-btn gold" data-cr-test="ot">🔥 Test OT Eruption</button>
          <button type="button" class="cr-btn" data-cr-test="epic_save">🛡️ Test Epic Save</button>
          <button type="button" class="cr-btn" data-cr-test="kickoff">🥁 Test Ultras Walkout</button>
          <button type="button" class="cr-btn" data-cr-test="music_match">🎵 Test Match Outro</button>
          <button type="button" class="cr-btn gold" data-cr-test="music_major">🏆 Test Major Victory Anthem</button>
        </div>
      </div>`;
  }

  // Inject LAN Crowd Pops mixer inside BOTH Career+ tab (right column — zero blank gaps!) AND Setup tab
  if (typeof tabInnerHtml === 'function') {
    const origTab = tabInnerHtml;
    tabInnerHtml = function (t) {
      const h = origTab.apply(this, arguments);
      const curTab = t || (typeof tab !== 'undefined' ? tab : '');
      if (curTab !== 'careerplus' && curTab !== 'setup') return h;
      const card = renderCrowdPanelHtml();
      if (!card) return h;
      const tpl = document.createElement('template');
      tpl.innerHTML = h;
      if (curTab === 'careerplus') {
        const rightCol = tpl.content.querySelector('.cp-col[data-cp-col="right"]');
        if (rightCol) {
          rightCol.insertAdjacentHTML('beforeend', card);
          return tpl.innerHTML;
        }
        const singleVis = tpl.content.querySelector('.cp-page.single .cp-box.vis');
        if (singleVis && singleVis.parentNode) {
          singleVis.parentNode.insertAdjacentHTML('beforeend', card);
          return tpl.innerHTML;
        }
        // Only show on All Controls & Visuals & Theme (keep Notifications / My Player subtabs clean!)
        if (tpl.content.querySelector('.cp-page.single')) return h;
        const wrap = tpl.content.querySelector('.cp-wrap');
        if (wrap) {
          wrap.insertAdjacentHTML('beforeend', card);
          return tpl.innerHTML;
        }
      }
      return h + '<div style="margin:12px 0">' + card + '</div>';
    };
  }

  document.addEventListener('click', async (e) => {
    const t = e.target;
    if (!t || !t.closest) return;

    const mBtn = t.closest('[data-cr-mode]');
    if (mBtn) {
      e.stopPropagation();
      await sendCrowdCmd({ op: 'set-mode', mode: mBtn.dataset.crMode }, 'Crowd Pop mode updated!');
      return;
    }

    const uBtn = t.closest('[data-cr-ultras]');
    if (uBtn) {
      e.stopPropagation();
      await sendCrowdCmd({ op: 'set-ultras', enabled: uBtn.dataset.crUltras === '1' }, 'Ultras kickoff audio updated!');
      return;
    }

    const sBtn = t.closest('[data-cr-saves]');
    if (sBtn) {
      e.stopPropagation();
      await sendCrowdCmd({ op: 'set-saves', enabled: sBtn.dataset.crSaves === '1' }, 'Save pops updated!');
      return;
    }

    const muBtn = t.closest('[data-cr-music]');
    if (muBtn) {
      e.stopPropagation();
      await sendCrowdCmd({ op: 'set-music', enabled: muBtn.dataset.crMusic === '1' }, 'RLCS ending-game music updated!');
      return;
    }

    const testBtn = t.closest('[data-cr-test]');
    if (testBtn) {
      e.stopPropagation();
      const kind = testBtn.dataset.crTest;
      if (kind === 'ot') playCrowdPop({ type: 'goal', overtime: true, clock: 0, hype: 4 });
      else if (kind === 'music_match') playVictoryMusic('match_end', 'Playing Heat Wave Drop (15s Outro)...');
      else if (kind === 'music_major') playVictoryMusic('championship', 'Playing Faith Endeavor (2:04 Major/Worlds Win)...');
      else playCrowdPop({ type: kind, hype: 3 });
    }
  }, true);

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t && t.dataset && t.dataset.crSlider) {
      const key = t.dataset.crSlider;
      const v = Number(t.value) / 100;
      writeSavedVol(key, v);
      if (typeof S !== 'undefined' && S && S.cpCrowd) S.cpCrowd[key] = v;
      const lbl = document.querySelector(`[data-cr-pct="${key}"]`);
      if (lbl) lbl.textContent = t.value + '%';
    }
  }, true);

  document.addEventListener('change', async (e) => {
    const t = e.target;
    if (t && t.dataset && t.dataset.crSlider && t.dataset.crOp) {
      const key = t.dataset.crSlider;
      const v = Number(t.value) / 100;
      writeSavedVol(key, v);
      // Persist silently without calling render() so scroll position NEVER jumps back to top!
      await sendCrowdCmd({ op: t.dataset.crOp, volume: v }, null, { skipRender: true });
    }
  }, true);

  if (typeof render === 'function') render();
})();
