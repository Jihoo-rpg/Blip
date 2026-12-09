/* =====================================================================
   audio.js — 효과음과 배경음악 (WebAudio로 직접 합성, 모두 새로 만든 곡)
   ===================================================================== */
(function () {
  'use strict';
  let ctx = null, master, musicG, sfxG, noiseBuf, windNode = null;
  const vol = { music: 0.6, sfx: 0.8 };
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    musicG = ctx.createGain(); musicG.gain.value = vol.music * 0.5; musicG.connect(master);
    sfxG = ctx.createGain(); sfxG.gain.value = vol.sfx; sfxG.connect(master);
    // 리버브(짧은 잔향)
    const len = ctx.sampleRate * 1.8, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    const rev = ctx.createConvolver(); rev.buffer = ir; const rg = ctx.createGain(); rg.gain.value = 0.32;
    rev.connect(rg); rg.connect(master); AUD.rev = rev;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  const now = () => ctx.currentTime;
  function tone(o) {
    if (!ctx) return;
    const t = (o.t || now()) + (o.d || 0);
    const os = ctx.createOscillator(), g = ctx.createGain();
    os.type = o.type || 'square'; os.frequency.setValueAtTime(o.f, t);
    if (o.f2) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + (o.sl || o.len));
    if (o.det) os.detune.value = o.det;
    const a = o.a || 0.005, len = o.len || 0.1, v = o.v || 0.2;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    let node = g;
    if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; g.connect(f); node = f; }
    os.connect(g); node.connect(o.bus || sfxG); if (o.rev) node.connect(AUD.rev);
    os.start(t); os.stop(t + len + 0.05);
  }
  function noise(o) {
    if (!ctx) return;
    const t = (o.t || now()) + (o.d || 0);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = o.ft || 'bandpass'; f.frequency.setValueAtTime(o.f || 1000, t); f.Q.value = o.q || 1;
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.len);
    const g = ctx.createGain(); const v = o.v || 0.2;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + o.len);
    s.connect(f); f.connect(g); g.connect(o.bus || sfxG); if (o.rev) g.connect(AUD.rev);
    s.start(t, Math.random() * 0.5); s.stop(t + o.len + 0.05);
  }
  const N = m => 440 * Math.pow(2, (m - 69) / 12);

  const SFX = {
    jump() { tone({ f: 300, f2: 520, len: 0.09, v: 0.07, type: 'square', lp: 2400 }); noise({ f: 1800, len: 0.06, v: 0.04 }); },
    walljump() { tone({ f: 340, f2: 620, len: 0.1, v: 0.07, type: 'square', lp: 2600 }); noise({ f: 900, len: 0.08, v: 0.08 }); },
    climbjump() { tone({ f: 280, f2: 460, len: 0.09, v: 0.06, type: 'square', lp: 2000 }); },
    land(v) { const k = Math.min(1, (v || 100) / 200); noise({ f: 300, ft: 'lowpass', len: 0.09, v: 0.12 * k + 0.03 }); tone({ f: 110, f2: 60, len: 0.08, v: 0.1 * k, type: 'sine' }); },
    dash() {
      noise({ f: 2400, f2: 500, len: 0.22, v: 0.22, q: 0.7 });
      tone({ f: 900, f2: 220, len: 0.2, v: 0.08, type: 'sawtooth', lp: 3000 });
      tone({ f: 1320, len: 0.08, v: 0.04, type: 'triangle', rev: true });
    },
    super() { tone({ f: 520, f2: 1040, len: 0.14, v: 0.07, type: 'square', lp: 3000 }); noise({ f: 3000, len: 0.1, v: 0.06 }); },
    refill() { tone({ f: 1568, len: 0.12, v: 0.05, type: 'triangle' }); tone({ f: 2093, len: 0.15, v: 0.04, type: 'triangle', d: 0.04 }); },
    grab() { noise({ f: 2600, len: 0.03, v: 0.06, q: 4 }); },
    hop() { tone({ f: 400, f2: 600, len: 0.07, v: 0.05, type: 'square', lp: 1800 }); },
    crystal(two) {
      const base = two ? 76 : 72;
      [0, 7, 12, 16].forEach((s, i) => tone({ f: N(base + s), len: 0.4, v: 0.07, type: 'triangle', d: i * 0.035, rev: true }));
      noise({ f: 6000, len: 0.2, v: 0.05, q: 3 });
    },
    crystalBack() { tone({ f: N(84), len: 0.2, v: 0.03, type: 'sine', rev: true }); },
    spring() { tone({ f: 180, f2: 720, len: 0.22, v: 0.14, type: 'triangle' }); tone({ f: 90, f2: 300, len: 0.18, v: 0.08, type: 'square', lp: 900 }); },
    crumble() { for (let i = 0; i < 3; i++) noise({ f: 500 + i * 300, len: 0.05, v: 0.05, d: i * 0.06, q: 2 }); },
    crumbleBreak() { noise({ f: 400, ft: 'lowpass', len: 0.25, v: 0.12 }); noise({ f: 1500, len: 0.12, v: 0.05, d: 0.02 }); },
    zipStart() { tone({ f: 220, f2: 880, len: 0.3, v: 0.08, type: 'sawtooth', lp: 1600 }); noise({ f: 4000, len: 0.05, v: 0.08, q: 6 }); },
    zipHit() { noise({ f: 200, ft: 'lowpass', len: 0.3, v: 0.25 }); tone({ f: 90, f2: 45, len: 0.25, v: 0.2, type: 'sine' }); noise({ f: 3000, len: 0.08, v: 0.06, q: 5 }); },
    emberTouch() { [0, 4, 7].forEach((s, i) => tone({ f: N(79 + s), len: 0.25, v: 0.06, type: 'triangle', d: i * 0.06, rev: true })); },
    emberGet() { [0, 4, 7, 12, 16].forEach((s, i) => tone({ f: N(72 + s), len: 0.5, v: 0.07, type: 'triangle', d: i * 0.07, rev: true })); tone({ f: N(48), len: 0.6, v: 0.06, type: 'sine' }); },
    die() {
      noise({ f: 1200, f2: 200, len: 0.4, v: 0.25, q: 0.8 });
      tone({ f: 600, f2: 80, len: 0.35, v: 0.12, type: 'square', lp: 1400 });
      tone({ f: N(60), len: 0.5, v: 0.05, type: 'triangle', rev: true });
    },
    respawn() { [0, 7, 12].forEach((s, i) => tone({ f: N(67 + s), len: 0.2, v: 0.04, type: 'sine', d: i * 0.05, rev: true })); },
    lowStam() { tone({ f: 880, len: 0.05, v: 0.04, type: 'square', lp: 2000 }); },
    click() { tone({ f: 900, len: 0.04, v: 0.05, type: 'square', lp: 2400 }); },
    select() { tone({ f: 660, len: 0.06, v: 0.05, type: 'square', lp: 2400 }); tone({ f: 990, len: 0.08, v: 0.05, type: 'square', lp: 2400, d: 0.05 }); },
    wipe() { noise({ f: 800, f2: 2400, len: 0.3, v: 0.05, q: 0.6 }); },
    chapter() { [0, 4, 7, 11, 14, 19].forEach((s, i) => tone({ f: N(60 + s), len: 1.2, v: 0.06, type: 'triangle', d: i * 0.09, rev: true })); },
  };

  /* ---------- 배경음악: 챕터마다 다른 곡 ---------- */
  // 화음은 근음(미디) + 구성음. 멜로디는 곡마다 정해진 씨앗으로 만들어서 늘 같은 곡이 나와요.
  const SONGS = [
    { name: '이끼 숲의 아침', bpm: 88, chords: [[57, 0, 3, 7, 10], [53, 0, 4, 7, 11], [48, 0, 4, 7, 14], [55, 0, 4, 7, 9]], arp: 'pluck', lead: 'tri', drums: 1, seed: 11, swing: 0.08 },
    { name: '흔들 다리의 노래', bpm: 104, chords: [[50, 0, 3, 7, 10], [55, 0, 4, 7, 9], [57, 0, 3, 7, 10], [48, 0, 4, 7, 11]], arp: 'guitar', lead: 'square', drums: 2, seed: 23, swing: 0.12 },
    { name: '수정 동굴의 숨', bpm: 76, chords: [[52, 0, 3, 7, 14], [48, 0, 4, 7, 11], [45, 0, 3, 7, 10], [47, 0, 4, 7, 10]], arp: 'bell', lead: 'sine', drums: 0, seed: 37, swing: 0 },
    { name: '바람의 절벽', bpm: 122, chords: [[55, 0, 4, 7, 9], [50, 0, 4, 7, 14], [52, 0, 3, 7, 10], [48, 0, 4, 7, 11]], arp: 'saw', lead: 'square', drums: 3, seed: 41, swing: 0 },
    { name: '별빛 정상', bpm: 72, chords: [[53, 0, 4, 7, 11], [55, 0, 4, 7, 14], [57, 0, 3, 7, 10], [48, 0, 4, 7, 9]], arp: 'bell', lead: 'tri', drums: 1, seed: 53, swing: 0 },
    { name: '꼬리불의 노래', bpm: 84, chords: [[48, 0, 4, 7, 14], [55, 0, 4, 7, 11], [57, 0, 3, 7, 10], [53, 0, 4, 7, 9]], arp: 'pluck', lead: 'tri', drums: 0, seed: 7, swing: 0.05 },
  ];
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function makeMelody(song) {
    const r = rng(song.seed);
    const bars = [];
    const rhythms = [[1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0], [1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], [0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]];
    let last = 2;
    for (let b = 0; b < 8; b++) {
      const rh = b % 4 === 3 ? rhythms[3] : rhythms[(r() * 3) | 0];
      const notes = [];
      for (let i = 0; i < 16; i++) {
        if (!rh[i]) { notes.push(null); continue; }
        last = Math.max(0, Math.min(6, last + ((r() * 5) | 0) - 2));
        notes.push(last);
      }
      bars.push(notes);
    }
    return bars;
  }
  const music = { cur: -1, timer: null, step: 0, next: 0, mel: null, gain: null, wantVol: 1 };
  function startMusic(i) {
    init(); if (!ctx) return;
    if (music.cur === i && music.timer) return;
    stopMusic();
    music.cur = i; music.step = 0; music.next = now() + 0.1;
    const song = SONGS[i]; music.mel = makeMelody(song);
    music.gain = ctx.createGain(); music.gain.gain.setValueAtTime(0.0001, now()); music.gain.gain.linearRampToValueAtTime(1, now() + 1.5);
    music.gain.connect(musicG);
    const bus = music.gain;
    music.timer = setInterval(() => {
      const spb = 60 / song.bpm / 4;
      while (music.next < now() + 0.25) {
        playStep(song, music.step, music.next, bus, spb);
        music.step++;
        music.next += spb * (song.swing && music.step % 2 ? 1 + song.swing : song.swing ? 1 - song.swing : 1);
      }
    }, 60);
  }
  function stopMusic(fade) {
    if (music.timer) clearInterval(music.timer);
    music.timer = null;
    if (music.gain && ctx) { const g = music.gain; g.gain.cancelScheduledValues(now()); g.gain.setValueAtTime(g.gain.value, now()); g.gain.linearRampToValueAtTime(0.0001, now() + (fade || 0.6)); setTimeout(() => { try { g.disconnect(); } catch (e) { } }, 1500); }
    music.gain = null; music.cur = -1;
  }
  function playStep(song, st, t, bus, spb) {
    const bar = Math.floor(st / 16), s = st % 16;
    const ch = song.chords[bar % song.chords.length];
    const root = ch[0], tones = ch.slice(1);
    // 패드: 마디 시작
    if (s === 0) {
      tones.slice(0, 4).forEach((iv, k) => {
        tone({ t, f: N(root + 12 + iv), len: spb * 16 * 1.05, a: 0.6, v: 0.018, type: k % 2 ? 'sawtooth' : 'triangle', lp: 1100, det: (k - 1.5) * 7, bus, rev: true });
      });
    }
    // 베이스
    const bassPat = song.drums >= 3 ? [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1] : song.drums === 2 ? [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0] : [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0];
    if (bassPat[s]) tone({ t, f: N(root - 12 + (s === 14 ? 7 : 0)), len: spb * (song.drums >= 3 ? 1.6 : 5), v: 0.09, type: 'triangle', lp: 600, bus });
    // 아르페지오
    const arpOn = song.arp === 'bell' ? s % 4 === 0 || s % 4 === 3 && s > 8 : s % 2 === 0;
    if (arpOn) {
      const idx = [0, 1, 2, 3, 2, 1, 3, 2][(s >> 1) % 8];
      const f = N(root + 12 + tones[idx % tones.length] + (s >= 8 && song.arp === 'bell' ? 12 : 0));
      if (song.arp === 'pluck') tone({ t, f, len: spb * 3, v: 0.035, type: 'triangle', bus, rev: true });
      else if (song.arp === 'guitar') { tone({ t, f, len: spb * 2.5, v: 0.03, type: 'sawtooth', lp: 1800, bus }); }
      else if (song.arp === 'bell') { tone({ t, f: f * 2, len: spb * 6, v: 0.03, type: 'sine', bus, rev: true }); tone({ t, f: f * 4.01, len: spb * 2, v: 0.008, type: 'sine', bus }); }
      else if (song.arp === 'saw') tone({ t, f, len: spb * 1.2, v: 0.025, type: 'sawtooth', lp: 2200, bus });
    }
    // 멜로디 (8마디 중 뒤 4마디 + 반복할 때만 → 숨 쉴 틈)
    const mb = bar % 16;
    if (mb >= 4) {
      const n = music.mel[(mb - 4) % 8][s];
      if (n != null) {
        const scale = [0, 2, 3, 5, 7, 9, 10];
        const deg = tones[n % tones.length] != null ? tones[n % 4] : 0;
        const f = N(root + 24 + deg + (n > 3 ? 12 : 0) - (n > 3 ? 12 : 0));
        const len = spb * (s % 4 === 0 ? 4 : 2.5);
        const type = song.lead === 'tri' ? 'triangle' : song.lead === 'sine' ? 'sine' : 'square';
        tone({ t, f, len, v: type === 'square' ? 0.022 : 0.045, type, lp: 2600, bus, rev: true, a: 0.02 });
        void scale;
      }
    }
    // 드럼
    if (song.drums) {
      if (s % 8 === 0) { tone({ t, f: 120, f2: 45, len: 0.18, v: song.drums >= 2 ? 0.16 : 0.08, type: 'sine', bus }); }
      if (song.drums >= 2 && s % 8 === 4) noise({ t, f: 1800, len: 0.12, v: 0.05, q: 0.8, bus });
      if (song.drums >= 1 && s % 2 === 0) noise({ t, f: 8000, ft: 'highpass', len: 0.03, v: song.drums >= 3 ? 0.025 : 0.012, bus });
    }
  }
  function setWind(on, strength) {
    init(); if (!ctx) return;
    if (on && !windNode) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.6;
      const g = ctx.createGain(); g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(sfxG); s.start();
      g.gain.linearRampToValueAtTime(0.05 * (strength || 1), now() + 1);
      const lfo = setInterval(() => { if (!windNode) return; f.frequency.setTargetAtTime(350 + Math.random() * 500, now(), 0.4); }, 600);
      windNode = { s, g, lfo };
    } else if (!on && windNode) {
      const w = windNode; windNode = null; clearInterval(w.lfo);
      w.g.gain.linearRampToValueAtTime(0.0001, now() + 0.5); setTimeout(() => { try { w.s.stop(); } catch (e) { } }, 700);
    }
  }
  function setVol(m, s) {
    vol.music = m; vol.sfx = s;
    if (musicG) musicG.gain.value = m * 0.5;
    if (sfxG) sfxG.gain.value = s;
  }
  function duck(on) { if (music.gain && ctx) music.gain.gain.setTargetAtTime(on ? 0.35 : 1, now(), 0.15); }
  function play(name, a) { if (!ctx) return; const f = SFX[name]; if (f) f(a); }
  const AUD = { init, play, startMusic, stopMusic, setWind, setVol, duck, SONGS, get ctx() { return ctx; } };
  window.AUD = AUD;
})();
