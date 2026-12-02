// 소리: Web Audio로 직접 합성 (외부 음원 없음). 재질별 충돌음 · 발걸음 · 잡기 · 환경음, 3D 위치감 · 거리 감쇠 · 쿨다운
export class Audio3D {
  constructor() { this.ctx = null; this.vol = { master: .8, sfx: 1, amb: .6, ui: .8 }; this.cool = new WeakMap(); this.listener = { x: 0, y: 0, z: 0 }; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC(); this.out = this.ctx.createGain(); this.out.gain.value = this.vol.master; this.out.connect(this.ctx.destination);
    // 소음 버퍼 (충돌음 재료)
    const n = this.ctx.sampleRate, buf = this.ctx.createBuffer(1, n, n), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.noiseBuf = buf;
    this.ambient();
  }
  setVolume(k, v) { this.vol[k] = v; if (this.out && k === 'master') this.out.gain.value = v; if (k === 'amb' && this.ambGain) this.ambGain.gain.value = v * .12; }
  setListener(cam) { if (!this.ctx) return; const L = this.ctx.listener, p = cam.position; const f = cam.getWorldDirection(new window.THREE.Vector3());
    if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
    else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, 0, 1, 0); } }
  node(x, y, z) { // 3D 위치 소리 출력
    const p = this.ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 2; p.maxDistance = 60; p.rolloffFactor = 1.2;
    if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z);
    p.connect(this.out); return p;
  }
  // 충돌음: kind = wood | metal | rubber | glass | plastic | stone | body, 세기 0~1
  impact(kind, x, y, z, strength, key) {
    if (!this.ctx || strength < .05) return;
    const now = this.ctx.currentTime;
    if (key) { const last = this.cool.get(key) || 0; if (now - last < .09) return; this.cool.set(key, now); }
    const g = this.ctx.createGain(), dst = this.node(x, y, z); g.connect(dst);
    const v = Math.min(1, strength) * this.vol.sfx * .9;
    const S = { wood: [180, 900, .12, 'triangle'], metal: [520, 3200, .45, 'sine'], rubber: [90, 400, .08, 'sine'], glass: [1400, 5200, .25, 'sine'], plastic: [320, 1600, .07, 'square'], stone: [110, 700, .1, 'triangle'], body: [70, 380, .09, 'sine'] }[kind] || [200, 900, .1, 'triangle'];
    const [f0, bp, dec, wave] = S;
    // 소음 덩어리 (탁)
    const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf; const flt = this.ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = bp * (.85 + Math.random() * .3); flt.Q.value = kind === 'metal' ? 8 : 1.4;
    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(v * .8, now); ng.gain.exponentialRampToValueAtTime(.001, now + Math.min(.18, dec)); src.connect(flt).connect(ng).connect(g); src.start(now, Math.random() * .5, .25);
    // 울림 (통)
    const o = this.ctx.createOscillator(); o.type = wave; o.frequency.setValueAtTime(f0 * (.9 + Math.random() * .2), now); o.frequency.exponentialRampToValueAtTime(f0 * (kind === 'rubber' ? 1.8 : .8), now + dec);
    const og = this.ctx.createGain(); og.gain.setValueAtTime(v * (kind === 'metal' || kind === 'glass' ? .35 : .5), now); og.gain.exponentialRampToValueAtTime(.001, now + dec * (kind === 'metal' ? 2.2 : 1));
    o.connect(og).connect(g); o.start(now); o.stop(now + dec * 2.5);
  }
  step(x, y, z, s = .5) { this.impact('body', x, y, z, s * .35); }
  ui(type = 'click') { if (!this.ctx) return; const now = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(type === 'hover' ? 900 : 620, now); o.frequency.exponentialRampToValueAtTime(type === 'hover' ? 1100 : 880, now + .05); g.gain.setValueAtTime(.08 * this.vol.ui, now); g.gain.exponentialRampToValueAtTime(.001, now + .09); o.connect(g).connect(this.out); o.start(now); o.stop(now + .1); }
  tone(f, d, x, y, z, wave = 'sine', v = .3) { if (!this.ctx) return; const now = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = wave; o.frequency.value = f; g.gain.setValueAtTime(v * this.vol.sfx, now); g.gain.exponentialRampToValueAtTime(.001, now + d); o.connect(g).connect(this.node(x, y, z)); o.start(now); o.stop(now + d); }
  // 환경음: 바람 (걸러진 소음) + 가끔 새소리
  ambient() {
    const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true; const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
    this.ambGain = this.ctx.createGain(); this.ambGain.gain.value = this.vol.amb * .12; src.connect(f).connect(this.ambGain).connect(this.out); src.start();
    const lfo = this.ctx.createOscillator(), lg = this.ctx.createGain(); lfo.frequency.value = .08; lg.gain.value = 160; lfo.connect(lg).connect(f.frequency); lfo.start();
    const bird = () => { if (!this.ctx) return; const now = this.ctx.currentTime; const g = this.ctx.createGain(); g.connect(this.out); const n = 2 + (Math.random() * 3 | 0);
      for (let i = 0; i < n; i++) { const o = this.ctx.createOscillator(); o.type = 'sine'; const t0 = now + i * .13, f0 = 2400 + Math.random() * 1600; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f0 * 1.4, t0 + .08); const og = this.ctx.createGain(); og.gain.setValueAtTime(0, t0); og.gain.linearRampToValueAtTime(.025 * this.vol.amb, t0 + .02); og.gain.exponentialRampToValueAtTime(.0005, t0 + .11); o.connect(og).connect(g); o.start(t0); o.stop(t0 + .12); }
      setTimeout(bird, 4000 + Math.random() * 9000); };
    setTimeout(bird, 3000);
  }
}
