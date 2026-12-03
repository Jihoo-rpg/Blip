// 경기 진행: 렌더러 · 1인칭 카메라 · 조작 · 라운드 · 카운트 · 채점 · 타격감 (히트 스톱 · 화면 흔들림 · 피)
(function () {
const T = THREE, $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const G = window.GAME = { view: 'fp', look: { yaw: 0, pitch: 0 }, keys: {}, timeScale: 1, shake: 0, flash: 0, hitStop: 0, jolt: { x: 0, y: 0, z: 0 }, fovKick: 0 };
let renderer, scene, camera, A, baseFov = 72;

function setup() {
  if (renderer) return;
  renderer = new T.WebGLRenderer({ canvas: $('#c'), antialias: true, powerPreference: 'high-performance' });
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.innerWidth < 900 ? 1.5 : 2, devicePixelRatio));
  scene = new T.Scene(); camera = new T.PerspectiveCamera(72, 1, .04, 220);
  A = ARENA.buildArena(scene);
  G.scene = scene; G.camera = camera; G.A = A; G.renderer = renderer;
  GORE.setup(scene, A);
  addEventListener('resize', resize); resize();
  // 심판 (검은 셔츠 · 회색 바지)
  HUMAN.setScene({ add() {} }); G.ref = HUMAN.makeChar({ topStyle: 'shirt', top: 0x15161a, pants: 0x55585e, skin: 0xd9a77f, hair: 0x2a2420, hairStyle: 'short', shoe: 0x111111, h: 1.0, muscle: .4 });
  scene.add(G.ref.g); G.ref.an.mode = 'idle'; G.ref.g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  input();
}
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; baseFov = w < h ? 88 : 72; camera.fov = baseFov; camera.updateProjectionMatrix(); }

// ---------- 조작 ----------
const KEYMAP = {
  KeyJ: 'jab', KeyK: 'cross', KeyU: 'lhook', KeyI: 'rhook', KeyN: 'lupper', KeyM: 'rupper', KeyH: 'lbody', Semicolon: 'rbody', KeyO: 'overhand', KeyF: 'superman',
  KeyL: 'lowkick', KeyP: 'bodykick', BracketLeft: 'headkick', KeyR: 'teep', KeyY: 'sidekick', BracketRight: 'spinkick', Quote: 'axekick', KeyX: 'knee',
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
    SFX.init(); if (G.fight && G.fight.replay) { G.fight.replay.t = G.fight.replay.t1; return; }
    if (!G.fight || G.fight.phase !== 'fight') return;
    if (!document.pointerLockElement && !G.touch) { cv.requestPointerLock && cv.requestPointerLock(); }
    const n = e.button === 0 ? 'KeyJ' : e.button === 2 ? 'KeyK' : null; if (n) { keyDown(n); keyUp(n); }
  });
  addEventListener('mousemove', (e) => { if (document.pointerLockElement === cv) { G.look.yaw -= e.movementX * .0022; G.look.pitch -= e.movementY * .0022; } });
}
// 키 누름 (키보드 · 터치 버튼 공통)
function keyDown(code) {
  SFX.init();
  if (G.keys[code]) return; G.keys[code] = true;
  if (G.fight && G.fight.replay) { G.fight.replay.t = G.fight.replay.t1; return; } // 다시 보기 건너뛰기
  if (code === 'F1' || code === 'Slash') { $('#help').classList.toggle('on'); return; }
  if (code === 'Escape') { G.togglePause && G.fight && G.fight.phase !== 'end' && G.togglePause(); return; }
  if (!G.fight || G.fight.phase !== 'fight' || G.paused) return;
  const F = G.fight, P = F.p;
  // 다운됐을 때: 아무 공격 버튼 · Space 연타로 빨리 일어남
  if (P.state === 'down' && (KEYMAP[code] || code === 'Space')) { if (P.stT < 9.5) P.downT = Math.max(P.stT + .35, P.downT - .22 * (.6 + P.st.chin / 150)); return; }
  if (KEYMAP[code]) P.attack(KEYMAP[code]);
  if (code === 'KeyV') G.view = G.view === 'fp' ? 'tp' : 'fp';
  if (code === 'Tab') F.switchReq = true;
}
function keyUp(code) { G.keys[code] = false; }
G.keyDown = keyDown; G.keyUp = keyUp;
// 사람 조작 값 (키보드 + 터치)
function playerCtl() {
  const k = G.keys, t = G.touchCtl || {};
  const ctl = { mx: (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + (t.mx || 0), mz: (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0) + (t.mz || 0), def: null, dash: k.ShiftLeft || k.ShiftRight || t.dash };
  if (k.Space || t.block) ctl.def = 'block';
  else if (k.KeyQ || t.slipL) ctl.def = 'slipL';
  else if (k.KeyE || t.slipR) ctl.def = 'slipR';
  else if (k.KeyC || t.duck) ctl.def = 'duck';
  if (G.fight.switchReq) { ctl.switchStance = true; G.fight.switchReq = false; }
  return ctl;
}

// ---------- 경기 ----------
// opts: { event, rounds, roundLen(초), title, rules: 'boxing'|'kick', aiLevel, onEnd(result) }
G.startFight = function (pInfo, oInfo, opts = {}) {
  setup();
  if (G.fight) G.fight.dispose();
  const rules = opts.rules || 'kick';
  const F = {
    opts, rules, rounds: opts.rounds || 3, roundLen: opts.roundLen || 120, round: 1, time: opts.roundLen || 120, phase: 'intro', phT: 0,
    rStats: [], log: [], result: null, hype: .3, rec: [], recHits: [], clock: 0,
  };
  const p = new FIGHT.Fighter(scene, pInfo, { player: true, rules }), o = new FIGHT.Fighter(scene, oInfo, { rules });
  F.p = p; F.o = o; F.ai = new AI.AI(o, opts.aiLevel ?? .5);
  p.hideHead(true);
  for (const f of [p, o]) f.onEvent = (...a) => onEvent(F, ...a);
  F.dispose = () => { for (const f of [p, o]) { scene.remove(f.c.g); } GORE.reset(); };
  resetPositions(F);
  F.roundStart = () => { F.base = snap(F); };
  G.fight = F; G.look.yaw = 0; G.look.pitch = 0; G.timeScale = 1; G.paused = false; G.ref.g.visible = true; G.view = G.view || 'fp'; G.hitStop = 0;
  GORE.reset(); GORE.cleanMat();
  ARENA.drawBoard(A, { a: pInfo.name, b: oInfo.name, round: (opts.event || 'CK') + ' · ' + (opts.title ? '타이틀전' : rules === 'boxing' ? '복싱' : '킥복싱'), time: '' });
  HUD.fightStart(F);
  SFX.init(); SFX.crowd(.5);
  return F;
};
function resetPositions(F) {
  F.refInit = false; F.refSide = null;
  const p = F.p, o = F.o;
  p.x = -1.9; p.z = 0; p.yaw = Math.PI / 2; o.x = 1.9; o.z = 0; o.yaw = -Math.PI / 2;
  for (const f of [p, o]) { f.vx = f.vz = 0; f.move = null; if (f.state !== 'ko') f.state = 'stand'; f.stT = 0; f._from = null; f.react.head = f.react.body = f.react.leg = 0; }
}
// 라운드 시작 때 기록 (라운드별 채점용)
function snap(F) { return { p: Object.assign({}, F.p.stats), o: Object.assign({}, F.o.stats) }; }
const LIMB_NAME = { armL: '왼팔', armR: '오른팔', legL: '왼다리', legR: '오른다리' };
const _dir = new T.Vector3();
function onEvent(F, type, f, d, tgt, at, dmg, zone, counter, side) {
  if (type === 'hit') {
    const me = f.isPlayer, hurt = tgt.isPlayer, big = dmg > 9 || counter;
    // 묵직한 타격감: 순간 멈춤(히트 스톱) · 화면 흔들림 · 시야 튕김 · 피 · 땀
    G.hitStop = Math.max(G.hitStop, Math.min(.16, .045 + dmg * .009 + (counter ? .04 : 0)));
    SFX.hit(dmg, zone, counter); F.hype = Math.min(1, F.hype + dmg / 50);
    if (big) SFX.ooh(Math.min(1, dmg / 16));
    HUD.hitFx(f, tgt, at, dmg, zone, counter, d);
    _dir.set(tgt.x - f.x, 0, tgt.z - f.z).normalize();
    GORE.hit(tgt, zone, dmg, at, _dir, ARENA.STAGE, f, side);
    F.recHits && F.recHits.push({ t: F.clock, tgt: hurt ? 'p' : 'o', at: at.clone(), dir: _dir.clone(), dmg, zone, counter });
    // 1인칭: 피가 화면에 튐
    if (G.view === 'fp' && zone === 'head' && ((me && (tgt.cut > 0 || dmg > 9) && Math.random() < .55) || (hurt && tgt.cut > 0 && Math.random() < .6))) HUD.splat(Math.min(1, dmg / 12 + tgt.cut * .1));
    if (hurt) { // 내가 맞음: 고개가 홱 돌아가듯 시야가 튐
      G.shake = Math.min(1.2, G.shake + dmg / 14); G.flash = Math.min(1, G.flash + dmg / 20);
      const s = tgt.react.side || 1; G.jolt.y += -s * (.05 + dmg * .012); G.jolt.x += (zone === 'body' ? -.08 : .06 + dmg * .008); G.jolt.z += s * dmg * .01;
    } else if (me) { G.shake = Math.min(.7, G.shake + dmg / 30); G.fovKick = Math.min(9, G.fovKick + 2 + dmg * .45); }
    if (dmg > 12 && zone === 'head' && (me || hurt)) { G.timeScale = .3; G.slowT = .32; }
    if (counter && dmg > 7) HUD.pop('카운터!', me ? 'good' : 'bad', .8);
  }
  if (type === 'blocked') { G.hitStop = Math.max(G.hitStop, .03); SFX.block(dmg); HUD.hitFx(f, tgt, at, 0, 'block'); if (tgt.isPlayer) { G.shake = Math.min(.6, G.shake + .15); G.jolt.x += .03; } }
  if (type === 'break') { // 팔 · 다리가 부러짐
    const k = d; SFX.crack(); SFX.ooh(1); F.hype = 1; G.timeScale = .3; G.slowT = .7; G.hitStop = .2;
    HUD.pop((f.isPlayer ? '내 ' : '상대 ') + LIMB_NAME[k] + '이 부러졌다!', f.isPlayer ? 'bad' : 'good', 1.6);
    F.log.push({ r: F.round, type: 'break', who: f.isPlayer ? 'p' : 'o', k });
    // 다리가 둘 다 · 팔이 둘 다 망가지면 심판이 멈춤
    if ((f.broken.legL && f.broken.legR) || (f.broken.armL && f.broken.armR)) setTimeout(() => { if (F.phase === 'fight') { f._kf = MOVES.clone(f.pose); f.state = 'ko'; f.stT = 0; endFight(F, f.isPlayer ? 'o' : 'p', 'TKO', '부상'); } }, 700);
  }
  if (type === 'foul' && f.isPlayer) HUD.pop(d, 'bad', .7);
  if (type === 'down') { if (Math.random() < .35) GORE.mouthguard(f, _dir.set(f.x - (f === F.p ? F.o : F.p).x, 0, f.z - (f === F.p ? F.o : F.p).z).normalize(), ARENA.STAGE, f.info.look.shorts); SFX.slam(); SFX.roar(); F.hype = 1; HUD.pop(f.isPlayer ? '다운! 연타해서 일어나!' : '다운!', f.isPlayer ? 'bad' : 'good', 1.4); G.timeScale = .3; G.slowT = .9; G.hitStop = .18; F.log.push({ r: F.round, t: F.time, type: 'down', who: f.isPlayer ? 'p' : 'o' }); F.count = { f, n: 0 }; checkTKO(F, f); }
  if (type === 'up') { if (F.count && F.count.f === f) { F.count = null; HUD.count(null); HUD.pop(f.isPlayer ? '일어났다!' : '일어난다!', f.isPlayer ? 'good' : 'bad', .7); } }
  if (type === 'countout') { F.count = null; HUD.count('10'); SFX.roar(); endFight(F, f.isPlayer ? 'o' : 'p', 'KO', '10 카운트'); }
  if (type === 'ko') { { const a = f === F.p ? F.o : F.p; _dir.set(f.x - a.x, 0, f.z - a.z).normalize(); const h = new T.Vector3(0, .1, .08); f.c.B.head.localToWorld(h); GORE.burst(f, h, _dir, 45); GORE.mouthguard(f, _dir, ARENA.STAGE, f.info.look.shorts); if (G.view === 'fp' && !f.isPlayer) HUD.splat(1); } F.koT = F.clock; F.koWho = f; SFX.slam(); SFX.roar(); F.hype = 1; G.timeScale = .22; G.slowT = 1.7; G.hitStop = .22; endFight(F, f.isPlayer ? 'o' : 'p', 'KO', f.lastHit); }
  if (type === 'stun') HUD.pop(f.isPlayer ? '휘청!' : '흔들린다!', f.isPlayer ? 'bad' : 'good');
  if (type === 'tired' && f.isPlayer) HUD.pop('숨이 차다…', 'bad', .6);
}
// 심판 스톱: 한 라운드 3번 다운
function checkTKO(F, f) {
  const thisRound = F.log.filter(l => l.r === F.round && l.type === 'down' && l.who === (f.isPlayer ? 'p' : 'o')).length;
  if (thisRound >= 3) setTimeout(() => { if (F.phase === 'fight' && f.state === 'down') { f.state = 'ko'; f.stT = 1; f.ko = true; F.count = null; HUD.count(null); endFight(F, f.isPlayer ? 'o' : 'p', 'TKO', '3번 다운'); } }, 1200);
}
G.endFight = endFight;
function endFight(F, winner, method, detail) {
  if (F.phase === 'end') return;
  F.phase = 'end'; F.phT = 0;
  const rs = scoreRound(F); F.rStats.push(rs);
  F.result = { winner, method, detail: detail || '', round: F.round, time: F.roundLen - F.time, cards: null, stats: { p: F.p.stats, o: F.o.stats } };
  if (F.opts.onResult) setTimeout(() => F.opts.onResult(F.result), 0); // 결과는 바로 저장 (결과 화면에서 창을 닫아도 남게)
  SFX.bell(3);
  F.celebrate = () => { HUD.count(null); const W = winner === 'p' ? F.p : F.o; if (winner !== 'draw' && W.state !== 'ko') { W.state = 'win'; W.stT = 0; W._from = MOVES.clone(W.pose); } };
  if (method === 'KO' && F.koT != null && F.rec.length > 20) { F.replayPending = true; return; } // KO 장면 슬로모션 다시 보기 후 결과
  setTimeout(F.celebrate, 1500);
  setTimeout(() => HUD.result(F), 2600);
}
// 라운드 채점 (10점 만점 · 심판 3명)
function scoreRound(F) {
  const b = F.base || { p: {}, o: {} }, s = (who) => { const n = F[who].stats, o = b[who] || {}; const g = (k) => (n[k] || 0) - (o[k] || 0); return g('sig') * 1 + g('landed') * .3 + g('dmgDealt') * .12 + g('kd') * 9; };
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
const _e = new T.Vector3(), _q = new T.Quaternion(), _eu = new T.Euler(), _hq = new T.Quaternion(), _jq = new T.Quaternion(), _flip = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI);
let last = 0, clock = 0;
function frame(dtReal) {
  const F = G.fight; if (!F) { if (G.menuTick && renderer) { G.menuTick(Math.min(.05, dtReal)); } return; }
  dtReal = Math.min(.05, dtReal);
  if (G.slowT > 0) { G.slowT -= dtReal; if (G.slowT <= 0) G.timeScale = 1; }
  // 히트 스톱: 맞는 순간 아주 잠깐 멈춤 → 묵직함
  let stop = false; if (G.hitStop > 0) { G.hitStop -= dtReal; stop = true; }
  const dt = stop ? 0 : dtReal * (G.paused ? 0 : G.timeScale); clock += dt;
  F.phT += dt; F.clock += dt;
  const p = F.p, o = F.o;
  if (F.replay) { replayFrame(F, dtReal); return; }
  if (F.inspect) { inspectFrame(F, dtReal); return; }
  if (F.phase === 'intro') {
    p.update(dt, o, {}, A); o.update(dt, p, {}, A);
    if (F.phT > (G.skipIntro ? .1 : 5.2)) { F.phase = 'fight'; F.phT = 0; F.roundStart(); SFX.bell(1); HUD.pop('파이트!', 'big', 1.2); }
  } else if (F.phase === 'fight') {
    const pc = playerCtl(), oc = F.ai.control(dt, p, ARENA.AP);
    p.update(dt, o, pc, A); o.update(dt, p, oc, A);
    FIGHT.Fighter.separate(p, o, ARENA.AP);
    // 다운 카운트 (심판이 센다)
    if (F.count && F.count.f.state === 'down') { const n = Math.min(10, Math.floor(F.count.f.stT) + 1); if (n !== F.count.n && F.count.f.stT > .6) { F.count.n = n; HUD.count(String(n), F.count.f.isPlayer); SFX.countTick(); } }
    if (F.phase === 'fight') { F.time -= dt; if (F.time <= 0) roundEnd(F); }
  } else if (F.phase === 'break') {
    p.update(dt, o, {}, A); o.update(dt, p, {}, A);
    if (F.phT > 6) { F.round++; F.time = F.roundLen; resetPositions(F); for (const f of [p, o]) { f.stam = Math.min(100, f.stam + 45); f.hp.head = Math.min(100, f.hp.head + 12); f.hp.body = Math.min(100, f.hp.body + 8); for (const k in f.limb) if (!f.broken[k]) f.limb[k] = Math.min(100, f.limb[k] + 10); f.hp.leg = Math.min(f.limb.legL, f.limb.legR); f.cut = Math.max(0, f.cut - 1); } F.phase = 'fight'; F.phT = 0; F.roundStart(); SFX.bell(1); HUD.pop('라운드 ' + F.round, 'big', 1.2); HUD.hideBreak(); }
  } else if (F.phase === 'end') { p.update(dt, o, {}, A); o.update(dt, p, {}, A); }
  GORE.update(dt, [p, o], ARENA.STAGE);
  // 다시 보기용 기록 (최근 몇 초)
  if (dt > 0 && (F.phase === 'fight' || (F.phase === 'end' && F.phT < 1.6))) {
    F.rec.push({ t: F.clock, p: snapF(p), o: snapF(o) }); while (F.rec.length && F.rec[0].t < F.clock - 4) F.rec.shift();
    while (F.recHits.length && F.recHits[0].t < F.clock - 4) F.recHits.shift();
  }
  if (F.replayPending && F.phase === 'end' && F.phT > 1.5) { F.replayPending = false; startReplay(F, () => { F.celebrate(); setTimeout(() => HUD.result(F), 1300); }); }
  // 관중 · 조명
  F.hype += ((p.move || o.move ? .45 : .3) - F.hype) * dt * .15;
  SFX.crowd(F.hype); A.update(clock, F.hype);
  refUpdate(F, dt);
  if ((clock * 2 | 0) !== F._bd) { F._bd = clock * 2 | 0; const s = Math.max(0, Math.ceil(F.time)); ARENA.drawBoard(A, { a: p.name, b: o.name, round: F.phase === 'intro' ? (F.opts.event || 'CK') : 'ROUND ' + F.round, time: (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0') }); }
  cameraUpdate(F, dt, dtReal);
  HUD.update(F, dtReal);
  if (!G.noRender) renderer.render(scene, camera);
}
// ---------- 경기 도중 저장 · 이어하기 ----------
G.snapshot = function (F) {
  F = F || G.fight; if (!F || (F.phase !== 'fight' && F.phase !== 'break')) return null;
  const fs = (f) => ({ x: f.x, z: f.z, yaw: f.yaw, south: f.south, hp: Object.assign({}, f.hp), limb: Object.assign({}, f.limb), broken: Object.assign({}, f.broken), stam: f.stam, stats: Object.assign({}, f.stats), cut: f.cut, downs: f.downs, nose: !!f._nose, sw: f._sw ? Object.assign({}, f._sw) : null, state: f.state === 'down' ? 'down' : 'stand', downT: f.downT, stT: f.stT });
  return { round: F.round, time: F.time, phase: F.phase, rStats: F.rStats, base: F.base, log: F.log, p: fs(F.p), o: fs(F.o), t: Date.now() };
};
G.restore = function (F, S) {
  F.round = S.round; F.time = Math.max(1, S.time); F.rStats = S.rStats || []; F.base = S.base; F.log = S.log || [];
  for (const [f, d] of [[F.p, S.p], [F.o, S.o]]) {
    Object.assign(f, { x: d.x, z: d.z, yaw: d.yaw, south: d.south, stam: d.stam, cut: d.cut, downs: d.downs });
    Object.assign(f.hp, d.hp); Object.assign(f.limb, d.limb); Object.assign(f.broken, d.broken); Object.assign(f.stats, d.stats);
    GORE.restore(f, d);
    if (d.state === 'down') { f.state = 'down'; f.stT = d.stT; f.downT = d.downT; f._kf = MOVES.clone(f.pose); F.count = { f, n: 0 }; }
  }
  if (S.phase === 'break') { F.round = S.round + 1; F.time = F.roundLen; }
  if (S.phase === 'break' || !F.base) F.base = { p: Object.assign({}, F.p.stats), o: Object.assign({}, F.o.stats) };
  F.phase = 'fight'; F.phT = 0; F.resumed = true;
  HUD.pop('이어서! 라운드 ' + F.round, 'big', 1.2);
};
// ---------- KO 다시 보기 ----------
function snapF(f) { const g = f.c.g; return { px: g.position.x, py: g.position.y, pz: g.position.z, rx: g.rotation.x, ry: g.rotation.y, rz: g.rotation.z, pose: MOVES.clone(f.pose), hy: f.c.B.hips.position.y }; }
function applySnap(f, s) { const g = f.c.g; g.position.set(s.px, s.py, s.pz); g.rotation.set(s.rx, s.ry, s.rz, 'YXZ'); POSE.applyPose(f.c, s.pose, false); f.c.B.hips.position.y = s.hy; }
function startReplay(F, done) {
  const t0 = Math.max(F.rec[0].t, F.koT - 1.4), t1 = Math.min(F.rec[F.rec.length - 1].t, F.koT + 1.0);
  const frames = F.rec.filter(r => r.t >= t0 && r.t <= t1);
  if (frames.length < 10) { done(); return; }
  F.replay = { frames, t: t0, t0, t1, hits: F.recHits.filter(h => h.t >= t0 && h.t <= t1).map(h => Object.assign({}, h)), done, side: Math.random() < .5 ? 1 : -1 };
  F.p.hideHead(false); HUD.replay(true);
}
G.replayKO = () => { const F = G.fight; if (!F || F.koT == null) return; startReplay(F, () => HUD.result(F)); };
function replayFrame(F, dtReal) {
  const R = F.replay, p = F.p, o = F.o;
  let stop = false; if (G.hitStop > 0) { G.hitStop -= dtReal; stop = true; }
  const near = Math.abs(R.t - F.koT) < .2;
  if (!stop) R.t += dtReal * (near ? .15 : .4);
  for (const h of R.hits) if (!h.done && R.t >= h.t) { h.done = true; const f = h.tgt === 'p' ? p : o; GORE.burst(f, h.at, h.dir, Math.round(4 + h.dmg * 1.5)); SFX.hit(h.dmg, h.zone, h.counter); G.hitStop = .06 + h.dmg * .01; G.shake = Math.min(.8, G.shake + h.dmg / 20); if (h.dmg > 8) SFX.ooh(.8); }
  let i = R.frames.findIndex(r => r.t >= R.t); if (i < 0) i = R.frames.length - 1;
  const fr = R.frames[i]; applySnap(p, fr.p); applySnap(o, fr.o);
  GORE.update(stop ? 0 : dtReal * .3, [], ARENA.STAGE);
  A.update(F.clock + R.t, 1); SFX.crowd(1);
  // 옆에서 낮게, 천천히 돌아가는 카메라
  const mx = (fr.p.px + fr.o.px) / 2, mz = (fr.p.pz + fr.o.pz) / 2, dx = fr.o.px - fr.p.px, dz = fr.o.pz - fr.p.pz, d = Math.hypot(dx, dz) || 1;
  const k = (R.t - R.t0) / (R.t1 - R.t0), a = Math.atan2(-dz / d * R.side, dx / d * R.side) + (k - .5) * .7, rr = 2.3 - k * .4;
  G.shake *= Math.pow(.02, dtReal); const sh = G.shake * .05;
  camera.position.set(mx + Math.sin(a) * rr + (Math.random() - .5) * sh, ARENA.STAGE + 1.25 + (Math.random() - .5) * sh, mz + Math.cos(a) * rr);
  camera.lookAt(mx, ARENA.STAGE + 1.25, mz);
  if (camera.fov !== baseFov) { camera.fov = baseFov; camera.updateProjectionMatrix(); }
  HUD.update(F, 0);
  if (R.t >= R.t1) { F.replay = null; HUD.replay(false); const last = R.frames[R.frames.length - 1]; R.done(); }
  if (!G.noRender) renderer.render(scene, camera);
}
// ---------- 경기 뒤: 내 몸 상태 (얼굴 · 상처 가까이 보기) ----------
G.inspect = (who) => { const F = G.fight; if (!F) return; F.inspect = { f: who === 'o' ? F.o : F.p, a: 0 }; };
G.inspectEnd = () => { const F = G.fight; if (F) F.inspect = null; };
function inspectFrame(F, dtReal) {
  const I = F.inspect, f = I.f; I.a += dtReal * .45; f.hideHead(false);
  F.p.update(dtReal * .3, F.o, {}, A); F.o.update(dtReal * .3, F.p, {}, A); f.hideHead(false);
  GORE.update(dtReal, [F.p, F.o], ARENA.STAGE); A.update(F.clock, .5);
  f.c.g.updateMatrixWorld(true);
  const H = new T.Vector3(0, .1, .03); f.c.B.head.localToWorld(H);
  const a = f.yaw + Math.sin(I.a) * .9, R = .75;
  camera.position.set(H.x + Math.sin(a) * R, H.y + .02 - Math.sin(I.a * .7) * .1, H.z + Math.cos(a) * R); camera.lookAt(H.x, H.y - .12, H.z);
  if (camera.fov !== 45) { camera.fov = 45; camera.updateProjectionMatrix(); }
  if (!G.noRender) renderer.render(scene, camera);
  if (camera.fov === 45 && !F.inspect) { camera.fov = baseFov; camera.updateProjectionMatrix(); }
}
G.restoreFov = () => { camera.fov = baseFov; camera.updateProjectionMatrix(); };
function roundEnd(F) {
  F.rStats.push(scoreRound(F)); SFX.bell(2); F.count = null; HUD.count(null);
  for (const f of [F.p, F.o]) if (f.state === 'down') { f.state = 'stand'; f.stT = 0; } // 종이 살림
  if (F.round >= F.rounds) {
    const cards = judgeCards(F), pw = cards.filter(c => c.p > c.o).length, ow = cards.filter(c => c.o > c.p).length;
    const winner = pw >= 2 ? 'p' : ow >= 2 ? 'o' : 'draw';
    const method = winner === 'draw' ? '무승부' : (pw === 3 || ow === 3) ? '판정 (만장일치)' : (pw && ow) ? '판정 (스플릿)' : '판정 (다수결)';
    F.rStats.pop(); endFight(F, winner, 'DEC', method); F.result.cards = cards;
    return;
  }
  F.phase = 'break'; F.phT = 0;
  HUD.showBreak(F);
}
// 심판: 서 있을 땐 두 선수 옆, 다운되면 쓰러진 선수 옆에서 카운트
function refUpdate(F, dt) {
  const r = G.ref, p = F.p, o = F.o, lim = ARENA.AP - .6;
  const mx = (p.x + o.x) / 2, mz = (p.z + o.z) / 2;
  let tx, tz;
  const dn = F.count && F.count.f.state === 'down' ? F.count.f : null;
  if (dn) { const other = dn === p ? o : p, dx = other.x - dn.x, dz = other.z - dn.z, d = Math.hypot(dx, dz) || 1; tx = dn.x + dx / d * .9 + dz / d * .5; tz = dn.z + dz / d * .9 - dx / d * .5; }
  else {
    const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1, R = 2.9;
    const ax = mx - dz / d * R, az = mz + dx / d * R, bx = mx + dz / d * R, bz = mz - dx / d * R;
    const pick = Math.hypot(ax, az) < Math.hypot(bx, bz) ? 0 : 1; F.refSide = F.refSide ?? pick; if (Math.hypot(F.refSide ? bx : ax, F.refSide ? bz : az) > lim + .3) F.refSide = pick;
    tx = F.refSide ? bx : ax; tz = F.refSide ? bz : az;
  }
  const rr = Math.hypot(tx, tz); if (rr > lim) { tx *= lim / rr; tz *= lim / rr; }
  const g = r.g; if (F.refInit !== true) { g.position.set(tx, ARENA.STAGE, tz); F.refInit = true; }
  const k = Math.min(1, dt * (dn ? 3 : 1.8)), ox = g.position.x, oz = g.position.z; g.position.x += (tx - ox) * k; g.position.z += (tz - oz) * k; g.position.y = ARENA.STAGE;
  const sp = dt > 0 ? Math.hypot(g.position.x - ox, g.position.z - oz) / dt : 0;
  const lx = dn ? dn.x : mx, lz = dn ? dn.z : mz; g.rotation.y = Math.atan2(lx - g.position.x, lz - g.position.z);
  r.an.mode = 'idle'; r.an.sp = sp > .3 ? Math.min(2, sp) : 0; HUMAN.animChar(r, dt);
  if (dn && sp < .3) { const B = r.B, beat = Math.max(0, Math.sin(dn.stT * Math.PI * 2)); B.uaR.rotation.set(-1.2 - beat * .6, 0, -.2); B.faR.rotation.x = -.4; B.spine.rotation.x = .35; B.head.rotation.x = .3; } // 손으로 세는 동작
}
function cameraUpdate(F, dt, dtReal) {
  const p = F.p, o = F.o; G.shake *= Math.pow(.015, dtReal); G.flash *= Math.pow(.05, dtReal); G.fovKick *= Math.pow(.004, dtReal);
  const J = G.jolt, jd = Math.pow(.006, dtReal); J.x *= jd; J.y *= jd; J.z *= jd;
  const sh = G.shake * .06, jit = () => (Math.random() - .5) * sh;
  const fov = baseFov - G.fovKick; if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (G.camOverride) { const c = G.camOverride; p.hideHead(false); camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); return; }
  if (F.phase === 'intro') { // 입장: 옥타곤을 도는 카메라
    const t = F.phT, a = -1.1 + t * .3, R = 3.7 - t * .15;
    camera.position.set(Math.sin(a) * R, ARENA.STAGE + 1.75 - t * .06, Math.cos(a) * R); camera.lookAt(0, ARENA.STAGE + 1.05, 0); p.hideHead(false); return;
  }
  if (F.phase === 'end' && F.phT > 1.4) { // 결과: 승자 쪽
    const W = F.result.winner === 'o' ? o : p, t = F.phT, a = W.yaw + .6 + t * .12;
    camera.position.set(W.x + Math.sin(a) * 2.6, ARENA.STAGE + 1.7, W.z + Math.cos(a) * 2.6); camera.lookAt(W.x, ARENA.STAGE + 1.3, W.z); p.hideHead(false); return;
  }
  G.look.yaw *= Math.pow(.25, dtReal); G.look.pitch = clamp(G.look.pitch * Math.pow(.25, dtReal), -.6, .5);
  if (G.view === 'fp') {
    p.hideHead(true); p.eye(_e);
    camera.position.set(_e.x + jit(), _e.y + jit(), _e.z + jit());
    _eu.set(G.look.pitch - .06, p.yaw + G.look.yaw + Math.PI, 0, 'YXZ'); _q.setFromEuler(_eu);
    // 머리 움직임(슬립 · 맞음 · 넘어짐)을 시선에 섞음
    p.c.B.head.getWorldQuaternion(_hq); _hq.multiply(_flip);
    const lying = p.state === 'down' || p.state === 'ko';
    _q.slerp(_hq, lying ? .85 : .32);
    _eu.set(J.x + jit() * 2, J.y, J.z, 'YXZ'); _jq.setFromEuler(_eu); _q.multiply(_jq);
    camera.quaternion.copy(_q);
  } else {
    p.hideHead(false);
    const fx = Math.sin(p.yaw + G.look.yaw), fz = Math.cos(p.yaw + G.look.yaw);
    _e.set(p.x - fx * 2.1 - fz * .95, ARENA.STAGE + 1.85, p.z - fz * 2.1 + fx * .95);
    const r = Math.hypot(_e.x, _e.z), lim = ARENA.AP - .15; if (r > lim) _e.multiplyScalar(lim / r), _e.y = ARENA.STAGE + 1.95;
    camera.position.lerp(_e, Math.min(1, dtReal * 8)); camera.position.x += jit(); camera.position.y += jit();
    camera.lookAt((p.x + o.x) / 2, ARENA.STAGE + 1.15 + G.look.pitch, (p.z + o.z) / 2);
    _eu.set(J.x * .5, J.y * .5, J.z * .5, 'YXZ'); _jq.setFromEuler(_eu); camera.quaternion.multiply(_jq);
  }
}
G.frame = frame; G.setup = setup;
function loop(t) { requestAnimationFrame(loop); const d = last ? (t - last) / 1000 : 0; last = t; frame(d); }
G.run = () => requestAnimationFrame(loop);
})();
