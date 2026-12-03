// 소리: 전부 코드로 합성 (타격음 · 막힘 · 헛손질 · 공 · 관중 함성 · 다운)
(function () {
let ac = null, master = null, crowdG = null, crowdF = null, noiseBuf = null;
function init() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = ac.createGain(); master.gain.value = .8; master.connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); let b = 0;
  for (let i = 0; i < d.length; i++) { b = b * .6 + (Math.random() * 2 - 1) * .4; d[i] = b; }
  // 관중 (계속 깔리는 웅성임)
  const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
  crowdF = ac.createBiquadFilter(); crowdF.type = 'bandpass'; crowdF.frequency.value = 600; crowdF.Q.value = .6;
  crowdG = ac.createGain(); crowdG.gain.value = .0;
  n.connect(crowdF); crowdF.connect(crowdG); crowdG.connect(master); n.start();
}
function noise(dur, f, q, vol, type = 'bandpass', at = 0) {
  if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = .8 + Math.random() * .4;
  const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + .05);
}
function tone(f0, f1, dur, vol, type = 'sine', at = 0) {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .05);
}
const S = {
  init,
  hit(power = 1, zone) { // 묵직한 '퍽'
    const v = Math.min(1, .35 + power / 22);
    noise(.12, zone === 'body' ? 380 : 700, 1.2, v); tone(zone === 'body' ? 110 : 150, 50, .14, v * .9);
    if (power > 12) noise(.25, 200, .8, v * .6, 'lowpass');
  },
  block() { noise(.08, 1100, 2, .35); tone(220, 120, .06, .25, 'triangle'); },
  whiff() { noise(.18, 1600, 3, .12, 'bandpass'); },
  bell(n = 1) { for (let i = 0; i < n; i++) { tone(1320, 1300, 1.4, .35, 'sine', i * .35); tone(2650, 2600, .9, .15, 'sine', i * .35); tone(3960, 3900, .5, .07, 'sine', i * .35); } },
  slam() { noise(.4, 140, .7, 1, 'lowpass'); tone(80, 35, .4, .9); },
  crowd(level) { if (crowdG) { crowdG.gain.setTargetAtTime(.05 + level * .35, ac.currentTime, .3); crowdF.frequency.setTargetAtTime(500 + level * 600, ac.currentTime, .3); } },
  roar() { if (!ac) return; noise(2.4, 700, .5, .7, 'bandpass'); noise(2.0, 1200, .6, .4, 'bandpass', .1); },
  tap() { noise(.05, 900, 2, .4); noise(.05, 900, 2, .4, 'bandpass', .12); noise(.05, 900, 2, .4, 'bandpass', .24); },
};
window.SFX = S;
})();
