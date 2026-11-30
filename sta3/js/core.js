'use strict';
/* ===================== STA 3 · 코어 =====================
   three.js 화면 · 입력(키보드/마우스/터치) · 소리 합성(효과음 · 엔진 · 사이렌 · 라디오) · 저장 */
const T = THREE;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const wrapA = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const dist2 = (ax, az, bx, bz) => (ax - bx) * (ax - bx) + (az - bz) * (az - bz);
const MOBILE = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
if (MOBILE) document.body.classList.add('mobile');

// ---------- 화면 ----------
const renderer = new T.WebGLRenderer({ canvas: $('gl'), antialias: !MOBILE, powerPreference: 'high-performance', logarithmicDepthBuffer: true });
renderer.setPixelRatio(Math.min(MOBILE ? 1.5 : 2, devicePixelRatio || 1));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(62, 1, 0.3, 1700);
function onResize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 78 : 62; camera.updateProjectionMatrix(); }
addEventListener('resize', onResize); onResize();
scene.fog = new T.Fog(0xb9c9d6, 120, 900);
const hemi = new T.HemisphereLight(0xdfe9ff, 0x5b5040, 0.75); scene.add(hemi);
const sun = new T.DirectionalLight(0xfff1d8, 1.05); sun.castShadow = true;
sun.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 420 }); sun.shadow.bias = -0.0006;
scene.add(sun); scene.add(sun.target);
// 하늘 (그라데이션 돔)
const skyMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { top: { value: new T.Color(0x3d78c9) }, mid: { value: new T.Color(0xb9d3ea) }, bot: { value: new T.Color(0xe8d9c0) } },
  vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vp; void main(){ float h = vp.y; vec3 c = h > 0.0 ? mix(mid, top, pow(clamp(h*1.6,0.0,1.0),0.7)) : mix(mid, bot, clamp(-h*4.0,0.0,1.0)); gl_FragColor = vec4(c,1.0); }' });
const sky = new T.Mesh(new T.SphereGeometry(1500, 24, 12), skyMat); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
sky.onBeforeRender = () => sky.position.copy(camera.position); // 하늘은 카메라를 따라다녀요 (멀리서 잘려 검게 보이지 않게)

// ---------- 머티리얼 / 텍스처 도우미 ----------
const MATS = {};
function mat(color, opt) { const k = color + JSON.stringify(opt || {}); if (MATS[k]) return MATS[k]; const m = new T.MeshLambertMaterial(Object.assign({ color }, opt || {})); MATS[k] = m; return m; }
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; } return t; }
// 지오메트리 합치기 (위치 · 법선 · 색 · uv) — 같은 재질끼리 한 덩어리로 그려서 빠르게
function mergeGeos(list) {
  const geos = list.map(g => g.index ? g.toNonIndexed() : g); let n = 0; for (const g of geos) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), UV = new Float32Array(n * 2); let o = 0;
  for (const g of geos) { const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
    if (g.attributes.color) C.set(g.attributes.color.array, o * 3); else C.fill(1, o * 3, (o + c) * 3);
    if (g.attributes.uv) UV.set(g.attributes.uv.array, o * 2); o += c; }
  const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(P, 3)); out.setAttribute('normal', new T.BufferAttribute(N, 3)); out.setAttribute('color', new T.BufferAttribute(C, 3)); out.setAttribute('uv', new T.BufferAttribute(UV, 2)); out.computeBoundingSphere(); return out;
}
function tint(g, color) { const c = new T.Color(color); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; }
function boxGeo(w, h, d, x, y, z, color, ry) { const g = new T.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return tint(g, color == null ? 0xffffff : color); }

// ---------- 입력 ----------
const IN = { mx: 0, my: 0, lx: 0, ly: 0, keys: new Set(), held: {}, edge: {}, locked: false, touchLook: null, mouseAtk: false, mouseAim: false, wheel: 0 };
const KEYMAP = { KeyF: 'car', Enter: 'car', Space: 'jump', ShiftLeft: 'run', ShiftRight: 'run', Tab: 'sw', KeyH: 'horn', KeyR: 'radio', KeyM: 'map', Escape: 'pause', KeyP: 'pause', KeyQ: 'wepPrev', KeyE: 'wepNext', KeyG: 'reload', KeyC: 'look', KeyX: 'skip' };
function setBtn(n, v) { if (v && !IN.held[n]) IN.edge[n] = true; IN.held[n] = v; }
const pressed = n => { const v = !!IN.edge[n]; IN.edge[n] = false; return v; };
addEventListener('keydown', e => { try { Audio2.unlock(); } catch (er) { } if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); IN.keys.add(e.code); const b = KEYMAP[e.code]; if (b && !e.repeat) setBtn(b, true); if (e.code === 'Digit1') IN.edge.w1 = 1; Audio2.unlock(); });
addEventListener('keyup', e => { IN.keys.delete(e.code); const b = KEYMAP[e.code]; if (b) setBtn(b, false); });
addEventListener('blur', () => { IN.keys.clear(); for (const k in IN.held) IN.held[k] = false; IN.mouseAtk = IN.mouseAim = false; });
const cvs = $('gl');
cvs.addEventListener('mousedown', e => { Audio2.unlock(); if (MOBILE) return; if (!IN.locked && GAME.state === 'play') { cvs.requestPointerLock && cvs.requestPointerLock(); }
  if (e.button === 0) { IN.mouseAtk = true; setBtn('atk', true); } if (e.button === 2) { IN.mouseAim = true; setBtn('aim', true); } });
addEventListener('mouseup', e => { if (e.button === 0) { IN.mouseAtk = false; setBtn('atk', false); } if (e.button === 2) { IN.mouseAim = false; setBtn('aim', false); } });
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('pointerlockchange', () => { IN.locked = document.pointerLockElement === cvs; });
addEventListener('mousemove', e => { if (IN.locked) { IN.lx += e.movementX; IN.ly += e.movementY; } });
addEventListener('wheel', e => { IN.wheel += Math.sign(e.deltaY); }, { passive: true });
function keyMove() { const k = IN.keys; let x = 0, y = 0; if (k.has('KeyW') || k.has('ArrowUp')) y += 1; if (k.has('KeyS') || k.has('ArrowDown')) y -= 1; if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1; if (k.has('KeyD') || k.has('ArrowRight')) x += 1; return [x, y]; }
// 터치: 왼쪽 조이스틱 · 오른쪽 화면 드래그로 시점 · 버튼
(function touchSetup() {
  const joy = $('joy'); if (!joy) { IN.joy = () => [0, 0]; return; } const knob = joy.firstElementChild; let jid = null, jx = 0, jy = 0;
  const jr = () => joy.getBoundingClientRect();
  joy.addEventListener('touchstart', e => { e.preventDefault(); Audio2.unlock(); const t = e.changedTouches[0]; jid = t.identifier; mv(t); }, { passive: false });
  const mv = t => { const r = jr(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = t.clientX - cx, dy = t.clientY - cy; const m = Math.hypot(dx, dy), R = r.width / 2; if (m > R) { dx *= R / m; dy *= R / m; } jx = dx / R; jy = -dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`; };
  addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (t.identifier === jid) mv(t); else if (IN.touchLook && t.identifier === IN.touchLook.id) { IN.lx += (t.clientX - IN.touchLook.x) * 1.6; IN.ly += (t.clientY - IN.touchLook.y) * 1.6; IN.touchLook.x = t.clientX; IN.touchLook.y = t.clientY; } } }, { passive: false });
  const end = e => { for (const t of e.changedTouches) { if (t.identifier === jid) { jid = null; jx = jy = 0; knob.style.transform = ''; } if (IN.touchLook && t.identifier === IN.touchLook.id) IN.touchLook = null; } };
  addEventListener('touchend', end); addEventListener('touchcancel', end);
  cvs.addEventListener('touchstart', e => { Audio2.unlock(); for (const t of e.changedTouches) if (!IN.touchLook && t.clientX > innerWidth * 0.35) IN.touchLook = { id: t.identifier, x: t.clientX, y: t.clientY }; }, { passive: true });
  const BT = { bAtk: 'atk', bAim: 'aim', bJump: 'jump', bRun: 'run', bCar: 'car', bWep: 'wepNext', bSw: 'sw', bHorn: 'horn', bMap: 'map', bPause: 'pause' };
  for (const id in BT) { const el = $(id), n = BT[id];
    el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); Audio2.unlock(); el.classList.add('on'); if (n === 'aim') { setBtn('aim', !IN.held.aim); el.classList.toggle('on', IN.held.aim); return; } if (n === 'run') { setBtn('run', !IN.held.run); el.classList.toggle('on', IN.held.run); return; } setBtn(n, true); }, { passive: false });
    el.addEventListener('touchend', e => { e.preventDefault(); if (n === 'aim' || n === 'run') return; el.classList.remove('on'); setBtn(n, false); }, { passive: false }); }
  IN.joy = () => [jx, jy];
})();
function readMove() { const [kx, ky] = keyMove(); const [jx, jy] = IN.joy(); IN.mx = clamp(kx + jx, -1, 1); IN.my = clamp(ky + jy, -1, 1); }

/* ---------- 소리 (전부 WebAudio로 합성) ---------- */
const Audio2 = (() => {
  let AC = null, master = null, sfxBus = null, musBus = null, noiseB = null, on = (() => { try { return localStorage.getItem('sta3_snd') !== '0'; } catch (e) { return true; } })();
  const L = { x: 0, z: 0 };
  function unlock() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = on ? 0.9 : 0; master.connect(AC.destination); const comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(master); sfxBus = AC.createGain(); sfxBus.connect(comp); musBus = AC.createGain(); musBus.gain.value = 0.55; musBus.connect(comp);
      const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noiseB = b; } catch (e) { } }
    if (AC && AC.state === 'suspended') AC.resume(); }
  const now = () => AC.currentTime;
  function env(g, t, a, peak, dcy) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dcy); }
  function noise(t, dur, f, q, type, peak, out, a) { const s = AC.createBufferSource(); s.buffer = noiseB; s.loop = true; const bf = AC.createBiquadFilter(); bf.type = type || 'bandpass'; bf.frequency.value = f; bf.Q.value = q || 1; const g = AC.createGain(); env(g, t, a || 0.003, peak, dur); s.connect(bf); bf.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.05); return bf; }
  function tone(t, type, f0, f1, dur, peak, out, a) { const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); const g = AC.createGain(); env(g, t, a || 0.003, peak, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05); return o; }
  // 거리 · 방향 (스테레오) 반영
  function spot(x, z, vol) { const g = AC.createGain(); let v = vol == null ? 1 : vol; let pan = 0; if (x != null) { const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz); v *= 1 / (1 + d * d / 900); if (v < 0.01) return null; const a = Math.atan2(dx, -dz) - L.yaw; pan = clamp(Math.sin(a), -1, 1) * 0.8; }
    if (!isFinite(v)) v = 0; if (!isFinite(pan)) pan = 0; g.gain.value = v; let out = g; if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(sfxBus); } else g.connect(sfxBus); return out; }
  const S = {
    punch(o) { const t = now(); tone(t, 'sine', 140, 45, .14, .9, o); noise(t, .09, 900, .8, 'lowpass', .7, o); },
    whoosh(o) { const t = now(); const f = noise(t, .16, 600, 1.5, 'bandpass', .35, o, .03); f.frequency.exponentialRampToValueAtTime(2200, t + .15); },
    kick(o) { const t = now(); tone(t, 'sine', 110, 40, .18, 1, o); noise(t, .12, 500, .7, 'lowpass', .6, o); },
    pistol(o) { const t = now(); noise(t, .16, 1500, .6, 'bandpass', 1, o); tone(t, 'square', 180, 50, .12, .5, o); noise(t + .02, .45, 400, .5, 'lowpass', .25, o, .02); },
    smg(o) { const t = now(); noise(t, .09, 1800, .7, 'bandpass', .8, o); tone(t, 'square', 220, 60, .07, .35, o); },
    shotgun(o) { const t = now(); noise(t, .35, 900, .4, 'lowpass', 1.1, o); tone(t, 'sawtooth', 120, 35, .25, .7, o); noise(t + .03, .7, 300, .4, 'lowpass', .35, o, .04); },
    rifle(o) { const t = now(); noise(t, .12, 2200, .8, 'bandpass', 1, o); tone(t, 'square', 260, 70, .1, .45, o); noise(t + .02, .5, 500, .5, 'lowpass', .25, o, .02); },
    empty(o) { const t = now(); tone(t, 'square', 1800, 1700, .02, .2, o); },
    reload(o) { const t = now(); tone(t, 'square', 900, 800, .03, .2, o); tone(t + .25, 'square', 600, 500, .04, .25, o); tone(t + .45, 'square', 1200, 1100, .03, .25, o); },
    hit(o) { const t = now(); tone(t, 'sine', 90, 50, .1, .7, o); noise(t, .06, 700, 1, 'lowpass', .5, o); },
    ric(o) { const t = now(); tone(t, 'sine', rnd(2500, 3800), rnd(900, 1400), .18, .12, o); },
    step(o) { const t = now(); noise(t, .05, rnd(300, 600), 1, 'lowpass', .18, o); },
    crash(o) { const t = now(); noise(t, .5, 700, .4, 'lowpass', 1.1, o); tone(t, 'square', 140, 60, .3, .3, o); tone(t, 'sawtooth', 330, 280, .4, .12, o); noise(t + .05, .35, 4000, 1, 'highpass', .25, o); },
    glass(o) { const t = now(); for (let i = 0; i < 6; i++) tone(t + i * .03, 'sine', rnd(3000, 6000), rnd(2500, 5000), .12, .12, o); noise(t, .3, 5000, 1, 'highpass', .3, o); },
    explode(o) { const t = now(); noise(t, 1.8, 180, .4, 'lowpass', 1.6, o, .01); tone(t, 'sine', 70, 25, 1.2, 1.2, o); noise(t, .5, 1200, .5, 'bandpass', .6, o); },
    door(o) { const t = now(); tone(t, 'sine', 160, 90, .1, .5, o); noise(t, .05, 1500, 1, 'bandpass', .3, o); },
    screech(o) { const t = now(); const f = noise(t, .5, 2600, 9, 'bandpass', .35, o, .04); f.frequency.linearRampToValueAtTime(2200, t + .5); },
    scream(o, p) { const t = now(); const f0 = (p || 1) * rnd(320, 420); const ob = AC.createOscillator(); ob.type = 'sawtooth'; ob.frequency.setValueAtTime(f0, t); ob.frequency.linearRampToValueAtTime(f0 * 1.35, t + .12); ob.frequency.exponentialRampToValueAtTime(f0 * .7, t + .7);
      const lf = AC.createOscillator(); lf.frequency.value = 7; const lg = AC.createGain(); lg.gain.value = 14; lf.connect(lg); lg.connect(ob.frequency);
      const g = AC.createGain(); env(g, t, .04, .35, .7); for (const [fq, q] of [[850, 6], [1250, 7]]) { const bf = AC.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = fq; bf.Q.value = q; ob.connect(bf); bf.connect(g); } g.connect(o); ob.start(t); lf.start(t); ob.stop(t + .8); lf.stop(t + .8); },
    grunt(o, p) { const t = now(); const f0 = (p || 1) * 150; const ob = AC.createOscillator(); ob.type = 'sawtooth'; ob.frequency.setValueAtTime(f0, t); ob.frequency.exponentialRampToValueAtTime(f0 * .7, t + .2); const g = AC.createGain(); env(g, t, .01, .3, .22); const bf = AC.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 600; bf.Q.value = 3; ob.connect(bf); bf.connect(g); g.connect(o); ob.start(t); ob.stop(t + .3); },
    pickup(o) { const t = now(); [880, 1175, 1568].forEach((f, i) => tone(t + i * .06, 'square', f, f, .09, .15, o)); },
    cash(o) { const t = now(); [1568, 2093].forEach((f, i) => tone(t + i * .07, 'triangle', f, f, .18, .25, o)); noise(t, .1, 6000, 1, 'highpass', .15, o); },
    splash(o) { const t = now(); noise(t, .6, 900, .5, 'lowpass', .8, o, .02); },
    click(o) { const t = now(); tone(t, 'square', 1400, 1400, .02, .12, o); },
    beep(o) { const t = now(); tone(t, 'square', 1046, 1046, .08, .15, o); },
    phone(o) { const t = now(); for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) tone(t + r * .5 + i * .05, 'square', i % 2 ? 1320 : 1760, i % 2 ? 1320 : 1760, .045, .12, o); },
    pass(o) { const t = now(); const ch = [[392, 494, 587], [440, 554, 659], [523, 659, 784, 1046]]; ch.forEach((c, i) => c.forEach(f => { tone(t + i * .22, 'sawtooth', f, f, i === 2 ? 1.3 : .2, .12, o, .02); tone(t + i * .22, 'square', f / 2, f / 2, i === 2 ? 1.3 : .2, .06, o, .02); })); tone(t, 'sine', 98, 98, 1.8, .4, o); },
    fail(o) { const t = now(); [523, 466, 392, 311].forEach((f, i) => tone(t + i * .25, 'sawtooth', f, f * .98, .3, .12, o, .02)); },
    wasted(o) { const t = now(); tone(t, 'sawtooth', 110, 55, 2.5, .3, o, .2); noise(t, 2.2, 300, .5, 'lowpass', .5, o, .3); tone(t, 'sine', 55, 40, 3, .5, o, .2); },
    star(o) { const t = now(); tone(t, 'square', 660, 660, .08, .12, o); tone(t + .1, 'square', 880, 880, .1, .12, o); },
    babble(o, p) { const t = now(); const n = rint(3, 6); for (let i = 0; i < n; i++) { const f = (p || 1) * rnd(180, 260); tone(t + i * .07, 'triangle', f, f * rnd(.9, 1.15), .055, .05, o, .01); } },
  };
  function play(name, x, z, vol, p) { if (!AC || !on) return; const o = spot(x, z, vol); if (!o) return; try { S[name](o, p); } catch (e) { } }
  // 계속 나는 소리: 엔진 · 사이렌 · 경적 · 빗소리 등
  function engine() { if (!AC) return null; const g = AC.createGain(); g.gain.value = 0; const o1 = AC.createOscillator(), o2 = AC.createOscillator(); o1.type = 'sawtooth'; o2.type = 'square'; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; lp.Q.value = 2; o1.connect(lp); o2.connect(lp); lp.connect(g);
    let p = null; if (AC.createStereoPanner) { p = AC.createStereoPanner(); g.connect(p); p.connect(sfxBus); } else g.connect(sfxBus); o1.start(); o2.start();
    return { set(rpm, thr, x, z, base) { if (!isFinite(rpm)) rpm = 0; if (!isFinite(thr)) thr = 0; if (!isFinite(x) || !isFinite(z)) { x = L.x; z = L.z; } const d = Math.hypot(x - L.x, z - L.z); const v = (base || .16) * (0.55 + thr * 0.6) / (1 + d * d / 500); g.gain.setTargetAtTime(on ? v : 0, AC.currentTime, .05); const f = 38 + rpm * 95; o1.frequency.setTargetAtTime(f, AC.currentTime, .04); o2.frequency.setTargetAtTime(f * .5 + 3, AC.currentTime, .04); lp.frequency.setTargetAtTime(400 + rpm * 900 + thr * 500, AC.currentTime, .05); if (p) { const pv = clamp(Math.sin(Math.atan2(x - L.x, -(z - L.z)) - L.yaw), -1, 1) * .6; if (isFinite(pv)) p.pan.value = pv; } },
      stop() { try { g.gain.setTargetAtTime(0, AC.currentTime, .05); o1.stop(AC.currentTime + .3); o2.stop(AC.currentTime + .3); } catch (e) { } } };
  }
  function siren() { if (!AC) return null; const o = AC.createOscillator(); o.type = 'square'; const lf = AC.createOscillator(); lf.type = 'triangle'; lf.frequency.value = 0.45; const lg = AC.createGain(); lg.gain.value = 380; lf.connect(lg); lg.connect(o.frequency); o.frequency.value = 1000;
    const bf = AC.createBiquadFilter(); bf.type = 'lowpass'; bf.frequency.value = 2500; const g = AC.createGain(); g.gain.value = 0; o.connect(bf); bf.connect(g); g.connect(sfxBus); o.start(); lf.start();
    return { set(x, z, v) { const d = Math.hypot(x - L.x, z - L.z); g.gain.setTargetAtTime(on ? (v == null ? .07 : v) / (1 + d * d / 3000) : 0, AC.currentTime, .1); }, stop() { try { g.gain.setTargetAtTime(0, AC.currentTime, .05); o.stop(AC.currentTime + .3); lf.stop(AC.currentTime + .3); } catch (e) { } } };
  }
  function horn() { if (!AC) return null; const g = AC.createGain(); g.gain.value = 0; const a = AC.createOscillator(), b = AC.createOscillator(); a.type = b.type = 'square'; a.frequency.value = 415; b.frequency.value = 523; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; a.connect(lp); b.connect(lp); lp.connect(g); g.connect(sfxBus); a.start(); b.start();
    return { set(v) { g.gain.setTargetAtTime(on ? v : 0, AC.currentTime, .02); }, stop() { try { a.stop(); b.stop(); } catch (e) { } } };
  }
  function toggle() { on = !on; try { localStorage.setItem('sta3_snd', on ? '1' : '0'); } catch (e) { } if (master) master.gain.value = on ? 0.9 : 0; return on; }
  return { unlock, play, engine, siren, horn, toggle, get on() { return on; }, L, get AC() { return AC; }, get musBus() { return musBus; }, tone: (...a) => tone(...a), noise: (...a) => noise(...a), env };
})();
const sfx = (n, x, z, v, p) => Audio2.play(n, x, z, v, p);

/* ---------- 라디오: 방송국 3개 + 끄기 (박자에 맞춰 즉석 작곡) ---------- */
const Radio = (() => {
  const ST = [
    { n: '잠실 FM 95.9', g: 'K-POP · 신스팝', bpm: 118, sc: [0, 2, 4, 7, 9], root: 52, pat: 'pop' },
    { n: '트로트 한마당 89.1', g: '뽕짝 · 트로트', bpm: 132, sc: [0, 3, 5, 7, 10], root: 50, pat: 'trot' },
    { n: 'BLIP 힙합 101.3', g: '붐뱁 · 트랩', bpm: 88, sc: [0, 3, 5, 6, 7, 10], root: 45, pat: 'hip' },
    { n: '라디오 끔', g: '', off: true },
  ];
  let cur = 0, timer = null, next = 0, beat = 0, active = false;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function note(t, f, d, type, vol, out) { const AC = Audio2.AC; const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; o.connect(g); g.connect(out); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.start(t); o.stop(t + d + .02); }
  function drum(t, k, out) { const AC = Audio2.AC; if (k === 'k') { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + .15); g.gain.setValueAtTime(.6, t); g.gain.exponentialRampToValueAtTime(.001, t + .2); o.connect(g); g.connect(out); o.start(t); o.stop(t + .22); }
    else Audio2.noise(t, k === 's' ? .14 : .04, k === 's' ? 1800 : 8000, k === 's' ? .7 : 1, k === 's' ? 'bandpass' : 'highpass', k === 's' ? .35 : .08, out); }
  function tick() { const AC = Audio2.AC, s = ST[cur], out = Audio2.musBus; if (!AC || s.off) return; const sp = 60 / s.bpm / 4; const prog = [0, 5, 3, 4];
    while (next < AC.currentTime + .15) { const b = beat % 64, bar = Math.floor(b / 16), st = b % 16, ch = prog[bar] , r = s.root + s.sc[ch % s.sc.length];
      if (s.pat === 'pop') { if (st % 4 === 0) drum(next, 'k', out); if (st === 4 || st === 12) drum(next, 's', out); if (st % 2) drum(next, 'h', out); if (st % 2 === 0) note(next, mtof(r - 12), sp * 1.8, 'sawtooth', .05, out); if ([0, 3, 6, 10, 12].includes(st)) note(next, mtof(r + 12 + s.sc[(st + bar) % s.sc.length]), sp * 2, 'square', .03, out); if (st === 0) [0, 4, 7].forEach(i => note(next, mtof(r + i), sp * 15, 'triangle', .025, out)); }
      else if (s.pat === 'trot') { if (st % 4 === 0) drum(next, 'k', out); if (st % 4 === 2) drum(next, 's', out); if (st % 4 === 0) note(next, mtof(r - 12), sp * 1.5, 'triangle', .07, out); if (st % 4 === 2) note(next, mtof(r - 5), sp * 1.5, 'triangle', .05, out); if ([0, 2, 4, 7, 8, 11, 14].includes(st)) note(next, mtof(r + 12 + s.sc[(st * 3 + bar) % s.sc.length]), sp * 2.5, 'sawtooth', .025, out); }
      else { if (st === 0 || st === 10) drum(next, 'k', out); if (st === 4 || st === 12) drum(next, 's', out); if (st % 2 === 0) drum(next, 'h', out); if (st === 0 || st === 7) note(next, mtof(r - 24), sp * 6, 'sine', .14, out); if (st === 0) note(next, mtof(r + 12), sp * 14, 'triangle', .02, out); if (st % 8 === 4) note(next, mtof(r + 15), sp * 3, 'square', .02, out); }
      next += sp; beat++; } }
  function start() { if (!Audio2.AC) return; stop(); active = true; if (ST[cur].off) return; next = Audio2.AC.currentTime + .05; beat = 0; timer = setInterval(tick, 40); }
  function stop() { active = false; if (timer) clearInterval(timer); timer = null; }
  function nextSt() { cur = (cur + 1) % ST.length; if (active) start(); return ST[cur]; }
  return { start, stop, nextSt, get cur() { return ST[cur]; }, get active() { return active; }, ST, setIdx(i) { cur = i; } };
})();

// ---------- 저장 ----------
const SAVE = {
  get() { try { return JSON.parse(localStorage.getItem('sta3_save') || 'null'); } catch (e) { return null; } },
  set(d) { try { localStorage.setItem('sta3_save', JSON.stringify(d)); } catch (e) { } },
};
const GAME = { state: 'load', t: 0, clock: 9 * 60, paused: false, cut: null };
