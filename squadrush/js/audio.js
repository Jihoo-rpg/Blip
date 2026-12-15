/* =====================================================================
   audio.js — 효과음 · 로비/전투 음악 (WebAudio 합성, 모두 새로 만든 곡)
   ===================================================================== */
(function () {
  'use strict';
  let ctx = null, master, mus, sfx, noiseB, rev;
  const vol = { music: 0.5, sfx: 0.8 };
  let lastPlay = {};
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 5;
    master.connect(comp); comp.connect(ctx.destination);
    mus = ctx.createGain(); mus.gain.value = vol.music * 0.45; mus.connect(master);
    sfx = ctx.createGain(); sfx.gain.value = vol.sfx; sfx.connect(master);
    const len = ctx.sampleRate * 1.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    rev = ctx.createConvolver(); rev.buffer = ir; const rg = ctx.createGain(); rg.gain.value = 0.25; rev.connect(rg); rg.connect(master);
    noiseB = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const nd = noiseB.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  const N = m => 440 * Math.pow(2, (m - 69) / 12);
  function tone(o) {
    if (!ctx) return;
    const t = (o.t || ctx.currentTime) + (o.d || 0), os = ctx.createOscillator(), g = ctx.createGain();
    os.type = o.type || 'square'; os.frequency.setValueAtTime(o.f, t);
    if (o.f2) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + (o.sl || o.len));
    const v = o.v || 0.1, len = o.len || 0.1;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    let n = g; if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; g.connect(f); n = f; }
    os.connect(g); n.connect(o.bus || sfx); if (o.rev) n.connect(rev);
    os.start(t); os.stop(t + len + 0.05);
  }
  function noise(o) {
    if (!ctx) return;
    const t = (o.t || ctx.currentTime) + (o.d || 0), s = ctx.createBufferSource(); s.buffer = noiseB;
    const f = ctx.createBiquadFilter(); f.type = o.ft || 'bandpass'; f.frequency.setValueAtTime(o.f || 1000, t); f.Q.value = o.q || 1;
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.len);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.v || 0.1, t + (o.a || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + o.len);
    s.connect(f); f.connect(g); g.connect(o.bus || sfx); if (o.rev) g.connect(rev);
    s.start(t, Math.random() * 0.5); s.stop(t + o.len + 0.05);
  }
  // 공격 소리 (영웅마다)
  const ATK = {
    mungchi: () => { noise({ f: 600, len: 0.12, v: 0.25, q: 0.7 }); tone({ f: 140, f2: 60, len: 0.1, v: 0.15, type: 'sine' }); },
    pin: () => { tone({ f: 900, f2: 300, len: 0.12, v: 0.08, type: 'triangle' }); noise({ f: 3000, len: 0.06, v: 0.12, q: 2 }); },
    coco: () => { tone({ f: 300, f2: 700, len: 0.18, v: 0.07, type: 'sine' }); noise({ f: 1500, len: 0.08, v: 0.06 }); },
    lala: () => { tone({ f: 700, f2: 1200, len: 0.12, v: 0.08, type: 'sine' }); tone({ f: 1400, len: 0.08, v: 0.03, type: 'sine', d: 0.04 }); },
    toto: () => { noise({ f: 4000, f2: 1500, len: 0.09, v: 0.12, q: 2 }); noise({ f: 4500, f2: 1800, len: 0.09, v: 0.1, q: 2, d: 0.14 }); },
    garu: () => { noise({ f: 800, f2: 400, len: 0.35, v: 0.2, q: 0.5, a: 0.03 }); },
    bueong: () => { for (let i = 0; i < 3; i++) tone({ f: 1100, f2: 500, len: 0.06, v: 0.05, type: 'square', lp: 2500, d: i * 0.09 }); },
    ttakkeum: () => { noise({ f: 1200, f2: 2400, len: 0.25, v: 0.08, q: 3 }); },
    gaegul: () => { tone({ f: 200, f2: 600, len: 0.12, v: 0.1, type: 'sine' }); noise({ f: 900, len: 0.06, v: 0.06 }); },
    mangchi: () => { tone({ f: 500, f2: 900, len: 0.08, v: 0.07, type: 'square', lp: 2000 }); noise({ f: 2000, len: 0.05, v: 0.06 }); },
  };
  const SFX = {
    hit: (big) => { noise({ f: big ? 900 : 1600, len: 0.07, v: big ? 0.18 : 0.08, q: 1.5 }); },
    hurt: () => { tone({ f: 300, f2: 120, len: 0.12, v: 0.1, type: 'square', lp: 1200 }); },
    boom: (big) => { noise({ f: 400, ft: 'lowpass', f2: 80, len: big ? 0.7 : 0.4, v: big ? 0.5 : 0.3 }); tone({ f: 90, f2: 40, len: big ? 0.5 : 0.3, v: 0.25, type: 'sine' }); },
    super: (me) => { tone({ f: 300, f2: 900, len: 0.25, v: me ? 0.12 : 0.06, type: 'sawtooth', lp: 3000 }); noise({ f: 2000, f2: 6000, len: 0.25, v: 0.08, q: 0.5 }); },
    superReady: () => { [72, 76, 79, 84].forEach((n, i) => tone({ f: N(n), len: 0.18, v: 0.07, type: 'triangle', d: i * 0.06, rev: true })); },
    gadget: () => { tone({ f: 600, f2: 1200, len: 0.15, v: 0.08, type: 'triangle' }); },
    kill: () => { [79, 84, 88].forEach((n, i) => tone({ f: N(n), len: 0.15, v: 0.08, type: 'square', lp: 3000, d: i * 0.07 })); },
    die: () => { tone({ f: 600, f2: 80, len: 0.6, v: 0.12, type: 'sawtooth', lp: 1500 }); noise({ f: 800, f2: 200, len: 0.5, v: 0.15 }); },
    gem: () => { tone({ f: N(88), len: 0.12, v: 0.06, type: 'triangle' }); tone({ f: N(95), len: 0.15, v: 0.05, type: 'triangle', d: 0.05 }); },
    energy: () => { tone({ f: 400, f2: 1200, len: 0.2, v: 0.08, type: 'square', lp: 2500 }); },
    wall: () => { noise({ f: 300, ft: 'lowpass', len: 0.3, v: 0.25 }); noise({ f: 1500, len: 0.15, v: 0.08, d: 0.03 }); },
    countdown: () => { tone({ f: 880, len: 0.12, v: 0.08, type: 'square', lp: 2500 }); },
    click: () => { tone({ f: 800, len: 0.04, v: 0.06, type: 'square', lp: 3000 }); },
    select: () => { tone({ f: 660, len: 0.06, v: 0.06, type: 'triangle' }); tone({ f: 990, len: 0.08, v: 0.06, type: 'triangle', d: 0.05 }); },
    coin: () => { tone({ f: N(88), len: 0.08, v: 0.05, type: 'square', lp: 4000 }); tone({ f: N(93), len: 0.12, v: 0.05, type: 'square', lp: 4000, d: 0.06 }); },
    boxShake: () => { noise({ f: 300, len: 0.08, v: 0.15 }); },
    boxOpen: () => { noise({ f: 600, f2: 3000, len: 0.4, v: 0.2 }); [72, 76, 79, 84, 88].forEach((n, i) => tone({ f: N(n), len: 0.3, v: 0.06, type: 'triangle', d: 0.1 + i * 0.06, rev: true })); },
    item: () => { tone({ f: N(84), len: 0.1, v: 0.06, type: 'triangle' }); },
    legend: () => { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone({ f: N(n), len: 0.6, v: 0.07, type: 'triangle', d: i * 0.07, rev: true })); },
    win: () => { [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => tone({ f: N(n), len: 0.3, v: 0.08, type: 'square', lp: 3500, d: i * 0.11, rev: true })); },
    lose: () => { [67, 63, 60, 55].forEach((n, i) => tone({ f: N(n), len: 0.4, v: 0.08, type: 'triangle', d: i * 0.18, rev: true })); },
    start: () => { [60, 67, 72].forEach((n, i) => tone({ f: N(n), len: 0.2, v: 0.08, type: 'square', lp: 3000, d: i * 0.12 })); tone({ f: N(84), len: 0.5, v: 0.08, type: 'square', lp: 3000, d: 0.36 }); },
    level: () => { [72, 76, 79, 84, 88, 91].forEach((n, i) => tone({ f: N(n), len: 0.25, v: 0.07, type: 'triangle', d: i * 0.05, rev: true })); },
    warn: () => { tone({ f: 440, len: 0.15, v: 0.08, type: 'square', lp: 2000 }); tone({ f: 440, len: 0.15, v: 0.08, type: 'square', lp: 2000, d: 0.2 }); },
  };
  function play(name, a) {
    if (!ctx) return;
    const now = ctx.currentTime;
    if (lastPlay[name] && now - lastPlay[name] < 0.035) return; // 너무 겹치지 않게
    lastPlay[name] = now;
    if (name.startsWith('atk:')) { const f = ATK[name.slice(4)]; if (f) f(); return; }
    const f = SFX[name]; if (f) f(a);
  }
  /* ---------- 음악 ---------- */
  const SONGS = {
    lobby: { bpm: 112, prog: [[60, [0, 4, 7, 11]], [57, [0, 3, 7, 10]], [53, [0, 4, 7, 9]], [55, [0, 4, 7, 10]]], lead: [7, 9, 11, 14, 11, 9, 7, 4], drums: 1 },
    battle: { bpm: 138, prog: [[57, [0, 3, 7, 10]], [53, [0, 4, 7, 11]], [55, [0, 4, 7, 10]], [52, [0, 3, 7, 10]]], lead: [12, 10, 7, 10, 12, 15, 14, 12], drums: 2 },
    boss: { bpm: 150, prog: [[50, [0, 3, 7, 10]], [50, [0, 3, 6, 10]], [46, [0, 4, 7, 10]], [48, [0, 4, 7, 10]]], lead: [12, 15, 14, 12, 10, 12, 7, 10], drums: 3 },
  };
  const M = { cur: null, timer: null, step: 0, next: 0, gain: null };
  function music(name) {
    init(); if (!ctx) return;
    if (M.cur === name) return;
    stopMusic();
    if (!name) return;
    const S = SONGS[name]; M.cur = name; M.step = 0; M.next = ctx.currentTime + 0.1;
    M.gain = ctx.createGain(); M.gain.gain.value = 0.0001; M.gain.gain.linearRampToValueAtTime(1, ctx.currentTime + 1); M.gain.connect(mus);
    const bus = M.gain;
    M.timer = setInterval(() => {
      const spb = 60 / S.bpm / 4;
      while (M.next < ctx.currentTime + 0.25) {
        const st = M.step, bar = Math.floor(st / 16), s = st % 16, t = M.next;
        const [root, iv] = S.prog[bar % S.prog.length];
        if (s === 0) iv.forEach((x, k) => tone({ t, f: N(root + 12 + x), len: spb * 16, a: 0.3, v: 0.02, type: k % 2 ? 'sawtooth' : 'triangle', lp: 1200, bus }));
        if (s % 4 === 0 || (S.drums >= 2 && s % 4 === 3)) tone({ t, f: N(root - 12 + (s === 12 ? 7 : 0)), len: spb * 2, v: 0.1, type: 'triangle', lp: 700, bus });
        if (s % 2 === 0) tone({ t, f: N(root + 24 + iv[(s / 2) % 4]), len: spb * 1.5, v: 0.02, type: 'square', lp: 2500, bus });
        if (bar % 4 >= 2 && s % 4 === 0) { const n = S.lead[(bar * 4 + s / 4) % S.lead.length]; tone({ t, f: N(root + 24 + n), len: spb * 3.5, v: 0.03, type: 'square', lp: 3000, bus, rev: true }); }
        if (s % 8 === 0) tone({ t, f: 130, f2: 45, len: 0.15, v: 0.16, type: 'sine', bus });
        if (S.drums >= 2 && s % 8 === 4) noise({ t, f: 1800, len: 0.1, v: 0.06, q: 0.8, bus });
        if (s % 2 === 1) noise({ t, f: 8000, ft: 'highpass', len: 0.03, v: S.drums >= 2 ? 0.025 : 0.015, bus });
        if (S.drums >= 3 && s % 4 === 2) tone({ t, f: 100, f2: 50, len: 0.1, v: 0.08, type: 'sine', bus });
        M.step++; M.next += spb;
      }
    }, 60);
  }
  function stopMusic() {
    if (M.timer) clearInterval(M.timer); M.timer = null;
    if (M.gain && ctx) { const g = M.gain; g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2); setTimeout(() => { try { g.disconnect(); } catch (e) { } }, 1200); }
    M.gain = null; M.cur = null;
  }
  function setVol(m, s) { vol.music = m; vol.sfx = s; if (mus) mus.gain.value = m * 0.45; if (sfx) sfx.gain.value = s; }
  window.SND = { init, play, music, stopMusic, setVol };
})();
