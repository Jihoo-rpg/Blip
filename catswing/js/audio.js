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
  meow(v = 1, robo) { if (!ac) return; const t = now(); const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = robo ? 'square' : 'sawtooth'; o2.type = 'square'; const b = 620 * v;
    for (const x of [o, o2]) { const d = x === o2 ? 1.008 : 1; x.frequency.setValueAtTime(b * d, t); x.frequency.linearRampToValueAtTime(b * 1.45 * d, t + .12); x.frequency.exponentialRampToValueAtTime(b * .78 * d, t + .45); }
    f.type = 'bandpass'; f.Q.value = robo ? 8 : 3; f.frequency.setValueAtTime(900 * v, t); f.frequency.linearRampToValueAtTime(2200 * v, t + .15); f.frequency.linearRampToValueAtTime(1100 * v, t + .45);
    env(g, t, .04, .18, .5); o.connect(f); o2.connect(f); f.connect(g); g.connect(sfxG); o.start(t); o2.start(t); o.stop(t + .6); o2.stop(t + .6); },
  fall() { if (!ac) return; const t = now(); osc('triangle', 700, t, .9, .22, null, 90, .02); osc('sine', 350, t + .05, .9, .1, null, 60); },
  thud() { if (!ac) return; const t = now(); osc('sine', 120, t, .3, .6, null, 40); noise(t, .2, .4, 'lowpass', 500, .8); },
  hit() { if (!ac) return; const t = now(); noise(t, .15, .6, 'bandpass', 1400, 2); osc('square', 200, t, .25, .2, null, 60); S.meow(); },
  snap() { if (!ac) return; const t = now(); noise(t, .08, .6, 'highpass', 3000, 1); osc('triangle', 900, t, .1, .15, null, 300); },
  wind(k) { if (!ac) return; if (!S._w) { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .8; f.frequency.value = 500; const g = ac.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(sfxG); s.start(); S._w = { g, f }; } S._w.g.gain.setTargetAtTime(Math.min(.18, k * .14), now(), .08); S._w.f.frequency.setTargetAtTime(400 + k * 900, now(), .1); },
  speedUp() { if (!ac) return; const t = now(); osc('sawtooth', 300, t, .35, .12, null, 1200); noise(t, .35, .25, 'bandpass', 800, 1, null, 4000); [659, 880, 1175].forEach((f, i) => osc('square', f, t + .05 + i * .05, .12, .06)); },
  click() { if (!ac) return; const t = now(); osc('triangle', 880, t, .06, .15); osc('sine', 1320, t + .03, .06, .08); },
  buy() { if (!ac) return; const t = now(); [523, 659, 784, 1047].forEach((f, i) => osc('triangle', f, t + i * .07, .25, .18)); },
  over() { if (!ac) return; const t = now(); [523, 466, 392, 330].forEach((f, i) => osc('triangle', f, t + .1 + i * .14, .3, .16)); },
};
// ---------------- 배경음악: 지역마다 따로 만든 곡 (장르 · 악기 · 빠르기 · 멜로디가 다 다름) ----------------
const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
let delay = null;
function echo() { if (delay) return delay; const d = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(); d.delayTime.value = .33; fb.gain.value = .38; wet.gain.value = .5; d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(musG); return delay = d; }
// 악기
const I = {
  pluck(m, t, d, v = .1, out) { osc('triangle', mf(m), t, d, v, out || musG); osc('sine', mf(m + 12), t, d * .5, v * .3, out || musG); },
  flute(m, t, d, v = .07) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); o.type = 'sine'; o.frequency.value = mf(m); l.frequency.value = 5.5; lg.gain.value = mf(m) * .012; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .06); g.gain.setValueAtTime(v, t + d * .7); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(musG); o.start(t); l.start(t); o.stop(t + d + .05); l.stop(t + d + .05); },
  saw(m, t, d, v = .05, cut = 1800) { const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = o2.type = 'sawtooth'; o.frequency.value = mf(m); o2.frequency.value = mf(m) * 1.006; f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(cut * .3, t + d); env(g, t, .01, v, d); o.connect(f); o2.connect(f); f.connect(g); g.connect(musG); o.start(t); o2.start(t); o.stop(t + d + .05); o2.stop(t + d + .05); },
  pad(ms, t, d, v = .025) { for (const m of ms) { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = mf(m); o.detune.value = (Math.random() - .5) * 14; f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d * .3); g.gain.linearRampToValueAtTime(.0001, t + d); o.connect(f); f.connect(g); g.connect(musG); o.start(t); o.stop(t + d + .05); } },
  bell(m, t, d, v = .08) { osc('sine', mf(m), t, d, v, musG); osc('sine', mf(m) * 2.76, t, d * .4, v * .35, musG); osc('triangle', mf(m + 24), t, d * .2, v * .15, musG); },
  oud(m, t, d, v = .09) { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(mf(m) * 1.01, t); o.frequency.exponentialRampToValueAtTime(mf(m), t + .04); f.type = 'bandpass'; f.frequency.value = mf(m) * 3; f.Q.value = 2; env(g, t, .004, v, d); o.connect(f); f.connect(g); g.connect(musG); o.start(t); o.stop(t + d + .05); },
  sq(m, t, d, v = .045, wet) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = mf(m); env(g, t, .005, v, d); o.connect(g); g.connect(musG); if (wet) g.connect(echo()); o.start(t); o.stop(t + d + .05); },
  bass(m, t, d, v = .2, type = 'triangle') { osc(type, mf(m), t, d, v, musG); },
  kick(t, v = .5) { osc('sine', 150, t, .18, v, musG, 45); },
  snare(t, v = .16) { noise(t, .12, v, 'bandpass', 2200, .8, musG); osc('triangle', 220, t, .06, v * .5, musG, 140); },
  hat(t, v = .05) { noise(t, .035, v, 'highpass', 8000, .6, musG); },
  shaker(t, v = .04) { noise(t, .06, v, 'bandpass', 5500, 1.5, musG); },
  doum(t) { osc('sine', 95, t, .22, .45, musG, 60); }, tek(t) { noise(t, .05, .2, 'bandpass', 3200, 3, musG); osc('triangle', 600, t, .03, .08, musG, 400); },
  jingle(t) { for (let i = 0; i < 3; i++) noise(t + i * .012, .08, .05, 'highpass', 9000, 2, musG); },
};
const _ = null;
// 각 곡: bpm · 8분음표 기준 마디 수 · 멜로디(8분음표마다 음 / null 쉼) · 반주 함수
const SONGS = [
  { name: '숲속 산책', bpm: 104, // 포크: 플루트 멜로디 + 기타 아르페지오 + 셰이커
    mel: [72, _, 74, 76, _, 79, 76, _, 74, _, 72, 74, 76, _, _, _, 77, _, 76, 74, _, 72, 71, _, 72, _, 74, _, 67, _, _, _, 72, _, 74, 76, _, 79, 81, _, 79, _, 76, 74, 76, _, _, _, 77, 76, 74, _, 72, _, 74, 71, 72, _, _, _, _, _, _, _],
    chords: [[60, 64, 67], [53, 57, 60], [55, 59, 62], [60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62], [60, 64, 67]],
    play(st, t, e) { const ch = this.chords[(st / 8 | 0) % 8], s8 = st % 8; I.pluck(ch[[0, 1, 2, 1, 0, 2, 1, 2][s8]] + (s8 > 3 ? 12 : 0), t, e * 2, .07); if (s8 === 0 || s8 === 4) I.bass(ch[0] - 12, t, e * 3.5, .18); I.shaker(t, s8 % 2 ? .03 : .045); const m = this.mel[st % 64]; if (m) I.flute(m, t, e * 1.7, .075); } },
  { name: '네온 시티', bpm: 118, // 신스웨이브: 킥 · 스네어 · 옥타브 베이스 · 패드 · 사각파 리드(메아리)
    mel: [69, _, 72, _, 76, _, 74, 72, _, _, 71, _, 72, _, 67, _, 69, _, 72, _, 76, _, 79, 77, _, _, 76, _, 74, _, 72, _, 77, _, 76, _, 74, _, 72, 71, _, _, 72, _, 74, _, 76, _, 74, _, 72, _, 71, _, 69, 68, 69, _, _, _, _, _, _, _],
    roots: [57, 53, 48, 55], play(st, t, e) { const r = this.roots[(st / 16 | 0) % 4], s8 = st % 8; I.bass(r - 12 + (st % 2 ? 12 : 0), t, e * .9, .16, 'sawtooth'); if (s8 % 4 === 0) I.kick(t); if (s8 === 4) I.snare(t); I.hat(t, st % 2 ? .06 : .03); if (st % 16 === 0) I.pad([r, r + 3 + (r === 48 || r === 53 ? 1 : 0), r + 7], t, e * 16, .02); const m = this.mel[st % 64]; if (m) I.sq(m, t, e * .9, .04, true); } },
  { name: '모래 언덕', bpm: 96, // 아랍풍(히자즈 음계): 다르부카 둠-텍 + 우드 + 드론
    mel: [62, _, 63, _, 66, _, 67, 69, _, 67, 66, _, 63, _, 62, _, 69, _, 70, 69, 67, _, 66, _, 67, 66, 63, _, 62, _, _, _, 74, _, 72, 70, 69, _, 70, _, 69, 67, 66, _, 67, _, 69, _, 66, _, 67, 66, 63, _, 66, 63, 62, _, _, _, _, _, _, _],
    play(st, t, e) { const s8 = st % 8; if (s8 === 0 || s8 === 3) I.doum(t); if (s8 === 2 || s8 === 5 || s8 === 6 || s8 === 7) I.tek(t); if (st % 16 === 0) { I.bass(38, t, e * 15, .1, 'sawtooth'); I.pad([50, 57], t, e * 16, .018); } const m = this.mel[st % 64]; if (m) { I.oud(m, t, e * 1.2, .1); if (st % 2 === 0) I.oud(m - 12, t, e, .04); } } },
  { name: '눈 내리는 산', bpm: 80, // 오르골: 종소리 멜로디 + 느린 패드 + 썰매 방울
    mel: [76, _, 80, _, 83, _, 80, _, 81, _, 80, 78, 76, _, _, _, 78, _, 80, _, 81, _, 83, _, 85, _, 83, _, 80, _, _, _, 76, _, 80, _, 83, _, 88, _, 87, _, 85, 83, 81, _, 80, _, 78, _, 76, _, 75, _, 76, _, _, _, _, _, _, _, _, _],
    chords: [[52, 56, 59], [57, 61, 64], [52, 56, 59], [59, 63, 66]], play(st, t, e) { const ch = this.chords[(st / 16 | 0) % 4]; if (st % 16 === 0) { I.pad(ch, t, e * 16, .022); I.bass(ch[0] - 12, t, e * 8, .14, 'sine'); } if (st % 4 === 2) I.jingle(t); if (st % 2 === 0) I.bell(ch[(st / 2 | 0) % 3] + 12, t, e * 2, .03); const m = this.mel[st % 64]; if (m) I.bell(m, t, e * 3, .085); } },
  { name: '구름 위 정원', bpm: 100, // 몽글몽글: 하프 아르페지오(maj7) + 박수 + 부드러운 리드
    mel: [79, _, _, 81, 83, _, 81, 79, 76, _, _, _, 74, _, 76, _, 79, _, _, 81, 83, _, 86, _, 83, _, _, _, _, _, _, _, 84, _, 83, 81, 79, _, 76, _, 79, _, 81, _, 79, 76, 74, _, 76, _, _, _, 74, _, 72, _, 74, _, _, _, _, _, _, _],
    chords: [[67, 71, 74, 78], [64, 67, 71, 74], [60, 64, 67, 71], [62, 66, 69, 72]], play(st, t, e) { const ch = this.chords[(st / 16 | 0) % 4]; I.pluck(ch[st % 4] + (st % 8 > 3 ? 12 : 0), t, e * 3, .06); if (st % 8 === 0) I.bass(ch[0] - 24, t, e * 7, .16, 'sine'); if (st % 8 === 4) { noise(t, .1, .1, 'bandpass', 1500, .7, musG); noise(t + .012, .1, .08, 'bandpass', 1700, .7, musG); } if (st % 16 === 0) I.pad(ch.slice(0, 3), t, e * 16, .016); const m = this.mel[st % 64]; if (m) I.flute(m, t, e * 2.2, .06); } },
  { name: '별빛 궤도', bpm: 90, // 우주 앰비언트: 메아리 아르페지오 + 서브 베이스 + 넓은 패드
    arp: [57, 60, 64, 67, 69, 67, 64, 60], roots: [45, 41, 43, 40], play(st, t, e) { const r = this.roots[(st / 16 | 0) % 4], up = r - 45; I.sq(this.arp[st % 8] + up + 12, t, e * .6, .03, true); if (st % 16 === 0) { I.bass(r - 12, t, e * 15, .2, 'sine'); I.pad([r + 12, r + 19, r + 24], t, e * 16, .02); } if (st % 8 === 6) noise(t, .3, .03, 'highpass', 4000, .5, musG); if (st % 32 === 12 || st % 32 === 28) I.bell(r + 36 + (st % 32 === 12 ? 7 : 4), t, e * 6, .05); } },
];
let song = 0, nextT = 0, step = 0, timer = 0, playing = false, fadeTo = -1;
function schedule() {
  if (!ac || !playing) return;
  while (nextT < ac.currentTime + .2) {
    const S0 = SONGS[song], e = 60 / S0.bpm / 2 / (S.tempo || 1);
    S0.play(step, nextT, e);
    nextT += e; step++;
    // 곡 바꾸기는 마디 시작에서 (뚝 끊기지 않게)
    if (fadeTo >= 0 && step % 16 === 0) { song = fadeTo; fadeTo = -1; step = 0; }
  }
}
S.music = {
  start(i) { init(); if (!ac) return; if (!playing) { song = i || 0; playing = true; nextT = ac.currentTime + .05; step = 0; clearInterval(timer); timer = setInterval(schedule, 50); } else S.music.theme(i || 0); },
  theme(i) { if (i !== song) fadeTo = i; },
  stop() { playing = false; clearInterval(timer); },
  name(i) { return SONGS[i] ? SONGS[i].name : ''; },
};
window.SND = S;
})();
