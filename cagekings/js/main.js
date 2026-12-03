// 경기 진행: 렌더러 · 1인칭 카메라 · 조작 · 라운드 · 채점 · HUD
(function () {
const T = THREE, $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const G = window.GAME = { view: 'fp', look: { yaw: 0, pitch: 0 }, keys: {}, timeScale: 1, shake: 0, flash: 0 };
let renderer, scene, camera, A;

function setup() {
  if (renderer) return;
  renderer = new T.WebGLRenderer({ canvas: $('#c'), antialias: true, powerPreference: 'high-performance' });
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.innerWidth < 900 ? 1.5 : 2, devicePixelRatio));
  scene = new T.Scene(); camera = new T.PerspectiveCamera(72, 1, .04, 220);
  A = ARENA.buildArena(scene);
  G.scene = scene; G.camera = camera; G.A = A; G.renderer = renderer;
  addEventListener('resize', resize); resize();
  // 심판 (검은 셔츠 · 회색 바지)
  HUMAN.setScene({ add() {} }); G.ref = HUMAN.makeChar({ topStyle: 'shirt', top: 0x15161a, pants: 0x55585e, skin: 0xd9a77f, hair: 0x2a2420, hairStyle: 'short', shoe: 0x111111, h: 1.0, muscle: .4 });
  scene.add(G.ref.g); G.ref.an.mode = 'idle'; G.ref.g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  input();
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 88 : 72; camera.updateProjectionMatrix(); }

// ---------- 조작 ----------
const KEYMAP = {
  KeyJ: 'jab', KeyK: 'cross', KeyU: 'lhook', KeyI: 'rhook', KeyN: 'lupper', KeyM: 'rupper', KeyH: 'lbody', Semicolon: 'rbody', KeyO: 'overhand', KeyF: 'superman',
  KeyL: 'lowkick', KeyP: 'bodykick', BracketLeft: 'headkick', KeyR: 'teep', KeyY: 'sidekick', BracketRight: 'spinkick', Quote: 'axekick', KeyX: 'knee', KeyZ: 'elbow',
};
G.KEYMAP = KEYMAP;
function input() {
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (KEYMAP[e.code] || e.code === 'Tab' || e.code === 'Space' || e.code === 'F1' || e.code === 'Slash') e.preventDefault();
    if (e.repeat) return; keyDown(e.code);
  });
  addEventListener('keyup', (e) => keyUp(e.code));
  // 마우스: 좌클릭 잽 · 우클릭 스트레이트 · 움직이면 시선 (포인터 잠금)
  const cv = $('#c');
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('mousedown', (e) => {
    SFX.init(); if (!G.fight || G.fight.phase !== 'fight') return;
    if (!document.pointerLockElement && !G.touch) { cv.requestPointerLock && cv.requestPointerLock(); }
    const P = G.fight.p, n = e.button === 0 ? 'jab' : e.button === 2 ? 'cross' : null;
    if (n) { if (P.ground) GRAP.playerKey(G.fight, n); else P.attack(n); }
  });
  addEventListener('mousemove', (e) => { if (document.pointerLockElement === cv) { G.look.yaw -= e.movementX * .0022; G.look.pitch -= e.movementY * .0022; } });
}
// 키 누름 (키보드 · 터치 버튼 공통)
function keyDown(code) {
  SFX.init();
  if (G.keys[code]) return; G.keys[code] = true;
  if (code === 'F1' || code === 'Slash') { $('#help').classList.toggle('on'); return; }
  if (code === 'Escape') { G.togglePause && G.fight && G.fight.phase !== 'end' && G.togglePause(); return; }
  if (!G.fight || G.fight.phase !== 'fight' || G.paused) return;
  const F = G.fight, P = F.p;
  if (KEYMAP[code]) { if (P.ground) GRAP.playerKey(F, KEYMAP[code]); else P.attack(KEYMAP[code]); }
  if (code === 'KeyV') G.view = G.view === 'fp' ? 'tp' : 'fp';
  if (code === 'Tab') F.switchReq = true;
  if (!F.grap && (code === 'KeyG' || code === 'KeyT' || code === 'KeyB')) F.grabReq = code === 'KeyG' ? 'CLINCH' : code === 'KeyT' ? 'TD' : 'POUNCE';
  GRAP.playerKeyAny(F, code);
}
function keyUp(code) { G.keys[code] = false; }
G.keyDown = keyDown; G.keyUp = keyUp;
// 사람 조작 값 (키보드 + 터치)
function playerCtl() {
  const k = G.keys, t = G.touchCtl || {};
  const ctl = { mx: (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + (t.mx || 0), mz: (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0) + (t.mz || 0), def: null, dash: k.ShiftLeft || k.ShiftRight || t.dash };
  if (G.fight.grap && G.fight.grap.kind !== 'shoot') return ctl;
  if (k.Space || t.block) ctl.def = 'block';
  else if (k.KeyQ || t.slipL) ctl.def = 'slipL';
  else if (k.KeyE || t.slipR) ctl.def = 'slipR';
  else if (k.KeyC || t.duck) ctl.def = 'duck';
  if (G.fight.switchReq) { ctl.switchStance = true; G.fight.switchReq = false; }
  return ctl;
}

// ---------- 경기 ----------
// opts: { event: 'CK 1', rounds: 3, roundLen: 120(초), title: bool, onEnd(result) }
G.startFight = function (pInfo, oInfo, opts = {}) {
  setup();
  if (G.fight) G.fight.dispose();
  const F = {
    opts, rounds: opts.rounds || 3, roundLen: opts.roundLen || 120, round: 1, time: opts.roundLen || 120, phase: 'intro', phT: 0,
    rStats: [], log: [], result: null, hype: .3,
  };
  const p = new FIGHT.Fighter(scene, pInfo, { player: true }), o = new FIGHT.Fighter(scene, oInfo);
  F.p = p; F.o = o; F.ai = new AI.AI(o, opts.aiLevel ?? .5);
  p.hideHead(true);
  for (const f of [p, o]) f.onEvent = (...a) => onEvent(F, ...a);
  F.dispose = () => { for (const f of [p, o]) { scene.remove(f.c.g); } };
  resetPositions(F);
  F.roundStart = () => { F.base = snap(F); };
  G.fight = F; G.look.yaw = 0; G.look.pitch = 0; G.timeScale = 1; G.paused = false; G.ref.g.visible = true; G.view = G.view || 'fp';
  ARENA.drawBoard(A, { a: pInfo.name, b: oInfo.name, round: (opts.event || 'CK') + ' · ' + (opts.title ? '타이틀전' : '메인 이벤트'), time: '' });
  HUD.fightStart(F);
  SFX.init(); SFX.crowd(.5);
  return F;
};
function resetPositions(F) {
  F.refInit = false; F.refSide = null;
  const p = F.p, o = F.o;
  p.x = -1.9; p.z = 0; p.yaw = Math.PI / 2; o.x = 1.9; o.z = 0; o.yaw = -Math.PI / 2;
  for (const f of [p, o]) { f.vx = f.vz = 0; f.move = null; f.state = 'stand'; f.stT = 0; f.ground = null; f._from = null; f.react.head = f.react.body = f.react.leg = 0; }
}
// 라운드 시작 때 기록 (라운드별 채점용)
function snap(F) { return { p: Object.assign({}, F.p.stats), o: Object.assign({}, F.o.stats) }; }

function onEvent(F, type, f, d, tgt, at, dmg, zone, counter) {
  if (type === 'swing') { if (!f.isPlayer) return; }
  if (type === 'hit') {
    SFX.hit(dmg, zone); F.hype = Math.min(1, F.hype + dmg / 60);
    HUD.hitFx(f, tgt, at, dmg, zone, counter, d);
    if (tgt.isPlayer) { G.shake = Math.min(1, G.shake + dmg / 18); G.flash = Math.min(1, G.flash + dmg / 25); }
    else if (f.isPlayer) G.shake = Math.min(.6, G.shake + dmg / 40);
    if (counter && dmg > 8) HUD.pop('카운터!', f.isPlayer ? 'good' : 'bad');
  }
  if (type === 'blocked') { SFX.block(); HUD.hitFx(f, tgt, at, 0, 'block'); }
  if (type === 'down') { SFX.slam(); SFX.roar(); F.hype = 1; HUD.pop(f.isPlayer ? '다운됐다! 일어나!' : '다운!', f.isPlayer ? 'bad' : 'good', 1.6); G.timeScale = .35; G.slowT = .9; F.log.push({ r: F.round, t: F.time, type: 'down', who: f.isPlayer ? 'p' : 'o' }); checkTKO(F, f); }
  if (type === 'ko') { SFX.slam(); SFX.roar(); F.hype = 1; G.timeScale = .25; G.slowT = 1.6; endFight(F, f.isPlayer ? 'o' : 'p', 'KO', f.lastHit); }
  if (type === 'tko') { SFX.roar(); F.hype = 1; HUD.pop('심판 스톱!', f.isPlayer ? 'bad' : 'good', 1.4); endFight(F, f.isPlayer ? 'o' : 'p', 'TKO', f.lastHit || '파운딩'); }
  if (type === 'sub') { SFX.roar(); F.hype = 1; HUD.pop('탭!', f.isPlayer ? 'bad' : 'good', 1.4); endFight(F, f.isPlayer ? 'o' : 'p', 'SUB', d === undefined ? '' : tgt); }
  if (type === 'stun') HUD.pop(f.isPlayer ? '휘청!' : '흔들린다!', f.isPlayer ? 'bad' : 'good');
  if (type === 'tired' && f.isPlayer) HUD.pop('숨이 차다…', 'bad', .6);
}
// 심판 스톱: 한 라운드 3번 다운 or 머리 체력이 바닥
function checkTKO(F, f) {
  const thisRound = F.log.filter(l => l.r === F.round && l.type === 'down' && l.who === (f.isPlayer ? 'p' : 'o')).length;
  if (thisRound >= 3 || f.hp.head < 6) setTimeout(() => { if (F.phase === 'fight' && f.state === 'down') { f.state = 'ko'; f.stT = 0; f._kf = MOVES.clone(f.pose); endFight(F, f.isPlayer ? 'o' : 'p', 'TKO', '타격 (' + (f.lastHit || '펀치') + ')'); } }, 900);
}
G.endFight = endFight;
function endFight(F, winner, method, detail) {
  if (F.phase === 'end') return;
  F.phase = 'end'; F.phT = 0; const gu = document.getElementById('grapUI'); if (gu) { gu.innerHTML = ''; gu._h = ''; }
  const rs = scoreRound(F); F.rStats.push(rs);
  F.result = { winner, method, detail: detail || '', round: F.round, time: F.roundLen - F.time, cards: null, stats: { p: F.p.stats, o: F.o.stats } };
  SFX.bell(3);
  setTimeout(() => {
    if (F.grap) { // 그래플링 풀고 진 사람은 바닥에 누움
      const G = F.grap; for (const f of [G.top, G.bot]) { f.ground = null; f._kf = MOVES.clone(f.pose); f._from = MOVES.clone(f.pose); }
      const L = winner === 'p' ? F.o : F.p; L.state = 'down'; L.stT = 0; L.downT = 99; F.grap = null; GRAP.hud(F);
      const W = winner === 'p' ? F.p : F.o; W.state = 'stand';
    }
    const W = winner === 'p' ? F.p : F.o; if (winner !== 'draw') { W.state = 'win'; W.stT = 0; W._from = MOVES.clone(W.pose); }
  }, 1500);
  setTimeout(() => HUD.result(F), 2600);
}
// 라운드 채점 (10점 만점 · 심판 3명)
function scoreRound(F) {
  const b = F.base || { p: {}, o: {} }, s = (who) => { const n = F[who].stats, o = b[who] || {}; const g = (k) => (n[k] || 0) - (o[k] || 0); return g('sig') * 1 + g('landed') * .3 + g('dmgDealt') * .12 + g('kd') * 9 + g('td') * 3.5 + g('ctrl') * .06 + g('subA') * 2.5; };
  return { p: s('p'), o: s('o') };
}
function judgeCards(F) {
  const cards = [0, 0, 0].map(() => ({ p: 0, o: 0 }));
  for (const r of F.rStats) for (const c of cards) {
    const a = r.p * (.85 + Math.random() * .3), b = r.o * (.85 + Math.random() * .3);
    if (Math.abs(a - b) < .8) { c.p += 10; c.o += 10; continue; }
    const big = Math.abs(a - b) > 24;
    if (a > b) { c.p += 10; c.o += big ? 8 : 9; } else { c.o += 10; c.p += big ? 8 : 9; }
  }
  return cards;
}

// ---------- 매 프레임 ----------
const _e = new T.Vector3(), _q = new T.Quaternion(), _q2 = new T.Quaternion(), _eu = new T.Euler(), _hq = new T.Quaternion(), _flip = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI);
let last = 0, clock = 0;
function frame(dtReal) {
  const F = G.fight; if (!F) { if (G.menuTick && renderer) { G.menuTick(Math.min(.05, dtReal)); } return; }
  if (G.slowT > 0) { G.slowT -= dtReal; if (G.slowT <= 0) G.timeScale = 1; }
  const dt = Math.min(.05, dtReal) * (G.paused ? 0 : G.timeScale); clock += dt;
  F.phT += dt;
  const p = F.p, o = F.o;
  if (F.phase === 'intro') {
    p.update(dt, o, {}, A); o.update(dt, p, {}, A);
    if (F.phT > (G.skipIntro ? .1 : 5.2)) { F.phase = 'fight'; F.phT = 0; F.roundStart(); SFX.bell(1); HUD.pop('파이트!', 'big', 1.2); }
  } else if (F.phase === 'fight') {
    const pc = playerCtl(), oc = F.ai.control(dt, p, ARENA.AP);
    if (window.GRAP) GRAP.update(F, dt, pc, oc);
    p.update(dt, o, pc, A); o.update(dt, p, oc, A);
    FIGHT.Fighter.separate(p, o, ARENA.AP);
    F.time -= dt;
    if (p.ground) (p.ground.top === p ? p : o).stats.ctrl += dt;
    if (F.time <= 0) roundEnd(F);
  } else if (F.phase === 'break') {
    p.update(dt, o, {}, A); o.update(dt, p, {}, A);
    if (F.phT > 6) { F.round++; F.time = F.roundLen; resetPositions(F); for (const f of [p, o]) { f.stam = Math.min(100, f.stam + 45); f.hp.head = Math.min(100, f.hp.head + 12); f.hp.body = Math.min(100, f.hp.body + 8); f.hp.leg = Math.min(100, f.hp.leg + 8); } F.phase = 'fight'; F.phT = 0; F.roundStart(); SFX.bell(1); HUD.pop('라운드 ' + F.round, 'big', 1.2); HUD.hideBreak(); }
  } else if (F.phase === 'end') { p.update(dt, o, {}, A); o.update(dt, p, {}, A); }
  // 관중 · 조명
  F.hype += ((p.move || o.move ? .45 : .3) - F.hype) * dt * .15;
  SFX.crowd(F.hype); A.update(clock, F.hype);
  refUpdate(F, dt);
  if ((clock * 2 | 0) !== F._bd) { F._bd = clock * 2 | 0; const s = Math.max(0, Math.ceil(F.time)); ARENA.drawBoard(A, { a: p.name, b: o.name, round: F.phase === 'intro' ? (F.opts.event || 'CK') : 'ROUND ' + F.round, time: (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0') }); }
  cameraUpdate(F, dt, dtReal);
  HUD.update(F, dt);
  if (!G.noRender) renderer.render(scene, camera);
}
function roundEnd(F) {
  F.rStats.push(scoreRound(F)); SFX.bell(2);
  if (F.round >= F.rounds) {
    const cards = judgeCards(F), pw = cards.filter(c => c.p > c.o).length, ow = cards.filter(c => c.o > c.p).length;
    const winner = pw >= 2 ? 'p' : ow >= 2 ? 'o' : 'draw';
    const method = winner === 'draw' ? '무승부' : (pw === 3 || ow === 3) ? '판정 (만장일치)' : (pw && ow) ? '판정 (스플릿)' : '판정 (다수결)';
    F.rStats.pop(); endFight(F, winner, 'DEC', method); F.result.cards = cards;
    return;
  }
  F.phase = 'break'; F.phT = 0; if (F.p.ground && window.GRAP) GRAP.breakUp(F);
  HUD.showBreak(F);
}
// 심판: 두 선수 옆에서 같이 움직임
function refUpdate(F, dt) {
  const r = G.ref, p = F.p, o = F.o, GR = F.grap;
  const mx = GR ? GR.cx : (p.x + o.x) / 2, mz = GR ? GR.cz : (p.z + o.z) / 2, lim = ARENA.AP - .6;
  let tx, tz;
  if (GR && GR.kind !== 'clinch') { // 바닥: 카메라 반대편에서 지켜봄
    const cx = camera.position.x - mx, cz = camera.position.z - mz, d = Math.hypot(cx, cz) || 1; tx = mx - cx / d * 1.9; tz = mz - cz / d * 1.9;
  } else { // 서서: 두 선수 옆 (넓은 쪽)
    const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1, R = 2.3;
    const ax = mx - dz / d * R, az = mz + dx / d * R, bx = mx + dz / d * R, bz = mz - dx / d * R;
    const pick = Math.hypot(ax, az) < Math.hypot(bx, bz) ? 0 : 1; F.refSide = F.refSide ?? pick; if (Math.hypot(F.refSide ? bx : ax, F.refSide ? bz : az) > lim + .3) F.refSide = pick;
    tx = F.refSide ? bx : ax; tz = F.refSide ? bz : az;
  }
  const rr = Math.hypot(tx, tz); if (rr > lim) { tx *= lim / rr; tz *= lim / rr; }
  const g = r.g; if (F.refInit !== true) { g.position.set(tx, ARENA.STAGE, tz); F.refInit = true; }
  const k = Math.min(1, dt * 1.8), ox = g.position.x, oz = g.position.z; g.position.x += (tx - ox) * k; g.position.z += (tz - oz) * k; g.position.y = ARENA.STAGE;
  const sp = dt > 0 ? Math.hypot(g.position.x - ox, g.position.z - oz) / dt : 0;
  g.rotation.y = Math.atan2(mx - g.position.x, mz - g.position.z);
  r.an.mode = 'idle'; r.an.sp = sp > .3 ? Math.min(2, sp) : 0; HUMAN.animChar(r, dt);
}
function cameraUpdate(F, dt, dtReal) {
  const p = F.p, o = F.o; G.shake *= Math.pow(.02, dtReal); G.flash *= Math.pow(.05, dtReal);
  const sh = G.shake * .05, jit = () => (Math.random() - .5) * sh;
  if (G.camOverride) { const c = G.camOverride; p.hideHead(false); camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); return; }
  if (F.phase === 'intro') { // 입장: 옥타곤을 도는 카메라
    const t = F.phT, a = -1.1 + t * .3, R = 3.7 - t * .15;
    camera.position.set(Math.sin(a) * R, ARENA.STAGE + 1.75 - t * .06, Math.cos(a) * R); camera.lookAt(0, ARENA.STAGE + 1.05, 0); p.hideHead(false); return;
  }
  if (F.phase === 'end' && F.phT > 1.4) { // 결과: 승자 쪽
    const W = F.result.winner === 'o' ? o : p, t = F.phT, a = W.yaw + .6 + t * .12;
    camera.position.set(W.x + Math.sin(a) * 2.6, ARENA.STAGE + 1.7, W.z + Math.cos(a) * 2.6); camera.lookAt(W.x, ARENA.STAGE + 1.3, W.z); p.hideHead(false); return;
  }
  // 그라운드 · 서브미션: 중계 카메라 (옆에서 내려다봄)
  const GR = F.grap;
  if (GR && GR.kind !== 'clinch' && GR.kind !== 'shoot' && F.phase !== 'end') {
    p.hideHead(false);
    // 옥타곤 가운데 쪽에서 바라봄 (케이지 · 심판에 가리지 않게), 천천히 좌우로 흔들림
    // 두 몸이 겹치지 않게 옆에서 (가운데에 더 가까운 쪽)
    const s1 = GR.yaw + Math.PI / 2, s2 = GR.yaw - Math.PI / 2, d1 = Math.hypot(GR.cx + Math.sin(s1) * 2.4, GR.cz + Math.cos(s1) * 2.4), d2 = Math.hypot(GR.cx + Math.sin(s2) * 2.4, GR.cz + Math.cos(s2) * 2.4);
    if (GR.camSide == null || Math.abs(d1 - d2) > 1.2) GR.camSide = d1 < d2 ? 1 : -1;
    const toC = GR.yaw + GR.camSide * Math.PI / 2 + (GR.pos === 'side' ? GR.camSide * .5 : 0);
    GR.camT = (GR.camT || 0) + dtReal; const want = toC + Math.sin(GR.camT * .35) * .35 + G.look.yaw;
    if (GR.camA == null) GR.camA = want; let dA = want - GR.camA; dA = Math.atan2(Math.sin(dA), Math.cos(dA)); GR.camA += dA * Math.min(1, dtReal * 1.5);
    const R = 2.1, h = GR.kind === 'sub' ? 1.05 : 1.3; _e.set(GR.cx + Math.sin(GR.camA) * R, ARENA.STAGE + h, GR.cz + Math.cos(GR.camA) * R);
    const r = Math.hypot(_e.x, _e.z), lim = ARENA.AP - .2; if (r > lim) { _e.x *= lim / r; _e.z *= lim / r; }
    camera.position.lerp(_e, Math.min(1, dtReal * 3)); camera.position.x += jit(); camera.position.y += jit();
    camera.lookAt(GR.cx, ARENA.STAGE + .38, GR.cz); return;
  }
  G.look.yaw *= Math.pow(.25, dtReal); G.look.pitch = clamp(G.look.pitch * Math.pow(.25, dtReal), -.6, .5);
  if (G.view === 'fp' && !F.grap) {
    p.hideHead(true); p.eye(_e);
    camera.position.set(_e.x + jit(), _e.y + jit(), _e.z + jit());
    _eu.set(G.look.pitch - .06, p.yaw + G.look.yaw + Math.PI, 0, 'YXZ'); _q.setFromEuler(_eu);
    // 머리 움직임(슬립 · 맞음 · 넘어짐)을 시선에 섞음
    p.c.B.head.getWorldQuaternion(_hq); _hq.multiply(_flip);
    const lying = p.state === 'down' || p.state === 'ko' || !!p.ground;
    _q.slerp(_hq, lying ? .85 : .32); camera.quaternion.copy(_q);
  } else {
    p.hideHead(false);
    const fx = Math.sin(p.yaw + G.look.yaw), fz = Math.cos(p.yaw + G.look.yaw);
    _e.set(p.x - fx * 2.1 - fz * .95, ARENA.STAGE + 1.85, p.z - fz * 2.1 + fx * .95);
    const r = Math.hypot(_e.x, _e.z), lim = ARENA.AP - .15; if (r > lim) _e.multiplyScalar(lim / r), _e.y = ARENA.STAGE + 1.95;
    camera.position.lerp(_e, Math.min(1, dtReal * 8)); camera.position.x += jit(); camera.position.y += jit();
    camera.lookAt((p.x + o.x) / 2, ARENA.STAGE + 1.15 + G.look.pitch, (p.z + o.z) / 2);
  }
}
G.frame = frame; G.setup = setup;
function loop(t) { requestAnimationFrame(loop); const d = last ? (t - last) / 1000 : 0; last = t; frame(d); }
G.run = () => requestAnimationFrame(loop);
})();
