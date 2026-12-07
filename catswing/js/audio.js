// 소리: 전부 코드로 합성. 효과음 (놓기 · 잡기 · PERFECT · 코인 · 콤보 · 떨어짐 · 야옹) + 테마별 배경음악
(function () {
let ac = null, master, sfxG, musG, noiseBuf;
const st = { sfx: true, music: true, vol: .8 };
function init() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); master = ac.createGain(); master.gain.value = st.vol; master.connect(ac.destination);
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(master);
  sfxG = ac.createGain(); sfxG.gain.value = st.sfx ? 1 : 0; sfxG.connect(comp);
  musG = ac.createGain(); musG.gain.value = st.music ? .32 : 0; musG.connect(comp);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
const now = () => ac.currentTime;
function env(g, t, a, peak, dec, sus = 0) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(.0001, sus || .0001), t + a + dec); }
function osc(type, f, t, dur, peak, out, f2, a = .005) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  env(g, t, a, peak, dur); o.connect(g); g.connect(out || sfxG); o.start(t); o.stop(t + dur + .05); return o;
}
function noise(t, dur, peak, type, f, q, out, f2) {
  const s = ac.createBufferSource(); s.buffer = noiseBuf; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q;
  const g = ac.createGain(); env(g, t, .004, peak, dur); s.connect(fl); fl.connect(g); g.connect(out || sfxG); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
}
const S = {
  init, st,
  set(k, v) { st[k] = v; if (!ac) return; if (k === 'sfx') sfxG.gain.value = v ? 1 : 0; if (k === 'music') musG.gain.setTargetAtTime(v ? .32 : 0, now(), .1); if (k === 'vol') master.gain.value = v; },
  // 줄 놓기: 휙
  release(speed = 1) { if (!ac) return; const t = now(); noise(t, .22, .35 * Math.min(1.4, speed), 'bandpass', 600, 1.2, null, 2400); osc('sine', 300, t, .12, .08, null, 700); },
  // 줄 잡기: 탁 + 통 (콤보가 높을수록 음이 올라감)
  grab(combo = 1) { if (!ac) return; const t = now(), k = Math.pow(1.06, Math.min(16, combo - 1));
    noise(t, .05, .5, 'highpass', 2500, .7); osc('triangle', 520 * k, t, .14, .35, null, 260 * k); osc('sine', 130, t, .12, .45, null, 70);
  },
  perfect() { if (!ac) return; const t = now(); [784, 988, 1175, 1568].forEach((f, i) => { osc('triangle', f, t + i * .05, .3, .22); osc('sine', f * 2, t + i * .05, .2, .06); }); noise(t, .4, .12, 'highpass', 6000, .5); },
  coin(i = 0) { if (!ac) return; const t = now(), b = 988 * Math.pow(1.0595, Math.min(12, i)); osc('square', b, t, .07, .09); osc('square', b * 1.335, t + .06, .16, .09); osc('sine', b * 2, t + .06, .2, .05); },
  combo(n) { if (!ac) return; const t = now(); const base = 523 * Math.pow(1.0595, Math.min(14, n)); osc('sawtooth', base, t, .12, .05); osc('triangle', base * 1.5, t + .05, .2, .12); },
  meow() { if (!ac) return; const t = now(); const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.setValueAtTime(620, t); o.frequency.linearRampToValueAtTime(900, t + .12); o.frequency.exponentialRampToValueAtTime(480, t + .45);
    o2.frequency.setValueAtTime(625, t); o2.frequency.linearRampToValueAtTime(905, t + .12); o2.frequency.exponentialRampToValueAtTime(485, t + .45);
    f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(2200, t + .15); f.frequency.linearRampToValueAtTime(1100, t + .45);
    env(g, t, .04, .18, .5); o.connect(f); o2.connect(f); f.connect(g); g.connect(sfxG); o.start(t); o2.start(t); o.stop(t + .6); o2.stop(t + .6); },
  fall() { if (!ac) return; const t = now(); osc('triangle', 700, t, .9, .22, null, 90, .02); osc('sine', 350, t + .05, .9, .1, null, 60); },
  thud() { if (!ac) return; const t = now(); osc('sine', 120, t, .3, .6, null, 40); noise(t, .2, .4, 'lowpass', 500, .8); },
  hit() { if (!ac) return; const t = now(); noise(t, .15, .6, 'bandpass', 1400, 2); osc('square', 200, t, .25, .2, null, 60); S.meow(); },
  snap() { if (!ac) return; const t = now(); noise(t, .08, .6, 'highpass', 3000, 1); osc('triangle', 900, t, .1, .15, null, 300); },
  wind(k) { if (!ac) return; if (!S._w) { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .8; f.frequency.value = 500; const g = ac.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(sfxG); s.start(); S._w = { g, f }; } S._w.g.gain.setTargetAtTime(Math.min(.18, k * .14), now(), .08); S._w.f.frequency.setTargetAtTime(400 + k * 900, now(), .1); },
  click() { if (!ac) return; const t = now(); osc('triangle', 880, t, .06, .15); osc('sine', 1320, t + .03, .06, .08); },
  buy() { if (!ac) return; const t = now(); [523, 659, 784, 1047].forEach((f, i) => osc('triangle', f, t + i * .07, .25, .18)); },
  over() { if (!ac) return; const t = now(); [523, 466, 392, 330].forEach((f, i) => osc('triangle', f, t + .1 + i * .14, .3, .16)); },
};
// ---------------- 배경음악 (테마마다 조성 · 악기 · 빠르기가 다름) ----------------
const SONGS = [
  { bpm: 112, root: 60, prog: [0, 5, 7, 5], scale: [0, 2, 4, 7, 9], lead: 'triangle', bass: 'triangle' },  // 숲: 밝은 장조
  { bpm: 118, root: 57, prog: [0, 3, 5, 7], scale: [0, 3, 5, 7, 10], lead: 'square', bass: 'sawtooth' },   // 도시
  { bpm: 104, root: 62, prog: [0, 1, 0, 7], scale: [0, 1, 4, 5, 7, 8], lead: 'triangle', bass: 'triangle' }, // 사막
  { bpm: 96, root: 64, prog: [0, 5, 3, 7], scale: [0, 2, 4, 7, 11], lead: 'sine', bass: 'triangle' },      // 설산
  { bpm: 108, root: 65, prog: [0, 4, 5, 7], scale: [0, 2, 4, 7, 9], lead: 'sine', bass: 'sine' },          // 구름
  { bpm: 100, root: 55, prog: [0, 8, 3, 10], scale: [0, 2, 3, 7, 10], lead: 'sawtooth', bass: 'sine' },    // 우주
];
const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
let song = 0, nextT = 0, step = 0, timer = 0, playing = false, melSeed = 1;
function rnd() { melSeed = (melSeed * 16807) % 2147483647; return melSeed / 2147483647; }
function schedule() {
  if (!ac || !playing) return;
  const S0 = SONGS[song], spb = 60 / S0.bpm / 2; // 8분음표
  while (nextT < ac.currentTime + .2) {
    const bar = (step / 8 | 0) % 4, s8 = step % 8, ch = S0.root + S0.prog[bar], t = nextT;
    if (s8 % 4 === 0) osc(S0.bass, mf(ch - 24), t, spb * 1.8, .22, musG);
    if (s8 % 4 === 2) osc(S0.bass, mf(ch - 12), t, spb * .9, .12, musG);
    if (s8 === 0 || s8 === 3 || s8 === 6) [0, 4, 7].forEach(k => osc('square', mf(ch + k + (S0.scale.includes(4) ? 0 : (k === 4 ? -1 : 0))), t, spb * .7, .025, musG));
    if (s8 % 2 === 1) noise(t, .04, .05, 'highpass', 7000, .6, musG);
    if (s8 === 4) noise(t, .1, .07, 'bandpass', 1800, 1, musG);
    if (rnd() < .62) { const n = S0.scale[(rnd() * S0.scale.length) | 0] + (rnd() < .3 ? 12 : 0); osc(S0.lead, mf(S0.root + 12 + n), t, spb * (rnd() < .3 ? 1.8 : .9), .07, musG, null, .01); }
    nextT += spb; step++;
    if (step % 32 === 0) melSeed = 7 + song * 13; // 4마디마다 같은 멜로디 반복 → 귀에 남게
  }
}
S.music = {
  start(i) { init(); if (!ac) return; song = i || 0; if (!playing) { playing = true; nextT = ac.currentTime + .05; step = 0; melSeed = 7 + song * 13; clearInterval(timer); timer = setInterval(schedule, 50); } },
  theme(i) { if (i !== song) { song = i; melSeed = 7 + song * 13; } },
  stop() { playing = false; clearInterval(timer); },
};
window.SND = S;
})();
