'use strict';
/* ===================== STA 3 · 이야기 =====================
   "그 바닥에서 나오려면, 한 번 더 들어가야 한다."
   전직 도주 차량 운전수 한도윤, 전직 조직 회계 담당 차유진. 둘은 출소 후 아들 한서우(9)의 양육권을 되찾으려 한다.
   서우의 후견인은 유진의 삼촌, 서울시장 후보 차정만 의원. 그는 석촌파 두목이자 석촌건설 대표 마상철과 손잡고
   잠실 주공5단지 재건축(신잠실 MICE)을 밀어붙이고 있다. 양육권 심리까지 30일. */
const CAST = {
  seou: { cast: 1, face: { w: 1.04, jaw: .86, chin: .5, nose: .6, eyeS: 1.15, eyeH: 1.2, cheek: .6, smile: true }, kid: true, topStyle: 'tee', top: 0xf4c542, print: '7', pants: 0x334466, hairStyle: 'short', hair: 0x1a1512, skin: 0xe8c3a0, sneaker: true, sneakerC: '#2e86de' },
  cha: { cast: 1, face: { w: 1.06, jaw: 1.18, chin: 1.3, nose: 1.4, noseW: 1.2, eyeS: .85, eyeH: .75, brow: 1.4, browT: 1.3, browA: -.4, hollow: .8, ear: 1.3, lipW: .9, lipT: .7 }, topStyle: 'suit', top: 0x23262e, pants: 0x23262e, slacks: true, hairStyle: 'side', hair: 0x9a9a9a, glasses: 0x6b5a3a, fat: .5, tie: 0x0d47a1, old: true, skin: 0xd9ab84 },
  ma: { cast: 1, face: { w: 1.12, jaw: 1.25, chin: 1.4, nose: 1.5, noseW: 1.35, eyeS: .82, eyeH: .7, brow: 1.6, browT: 1.5, browA: .9, cheek: 1.2, lipW: 1.2, lipT: 1.3, mole: 1 }, topStyle: 'shirt', check: true, top: 0x7a2a2a, pants: 0x4a4a4f, hairStyle: 'bald', fat: 1, hat: 'fedora', hatC: 0x2a2a2a, beard: 'mustache', skin: 0xb07a55, glasses: true },
  oh: { cast: 1, face: { w: .94, d: 1.04, jaw: 1.05, chin: 1.2, nose: 1.3, noseLen: 1.2, eyeS: .9, eyeH: .72, brow: 1.4, browT: 1.2, browA: .7, hollow: .9, cheek: 1.1, eyeTilt: .1 }, topStyle: 'jacket', top: 0x7a6447, inner: 0xdedede, pants: 0x3a3a3a, hairStyle: 'side', hair: 0x222222, beard: 'full', skin: 0xd9ab84, h: 1.02 },
  min: { cast: 1, face: { w: .92, jaw: .84, chin: .7, nose: .9, eyeS: 1.08, eyeH: 1.15, dbl: true, browArch: 1.3, lipW: .95 }, lip: '#a8404c', makeup: '#6a5a8a', female: true, topStyle: 'suit', top: 0x2b2f3a, pants: 0x2b2f3a, slacks: true, hairStyle: 'short', hair: 0x1a1512, glasses: true, skin: 0xf1d2b6, tie: 0x8a1c1c },
  baek: { cast: 1, face: { w: .98, d: 1.05, jaw: .95, chin: .8, nose: 1.1, noseW: .9, eyeS: 1, eyeH: .9, brow: .9, ear: 1.25, freckle: true }, topStyle: 'shirt', top: 0x9fb3c8, pants: 0x6b5a45, hairStyle: 'side', hair: 0x3a2a20, glasses: 0x222222, skin: 0xd9ab84 },
  park: { cast: 1, face: { w: .96, jaw: 1.1, chin: 1.1, nose: 1.4, noseW: 1.3, eyeS: .85, eyeH: .65, brow: 1.2, browT: .8, hollow: 1.3, cheek: 1.3, ear: 1.4, lipT: .7 }, old: true, topStyle: 'long', top: 0x6b5a3a, pants: 0x4a4a4f, hairStyle: 'bald', hair: 0xcfcfcf, hat: 'cap', hatC: 0x2f6b4f, skin: 0xb07a55, beard: 'mustache' },
  kim: { cast: 1, face: { w: 1.1, jaw: 1.15, nose: 1.2, noseW: 1.3, eyeS: .9, eyeH: .8, cheek: 1, smile: true, lipW: 1.15 }, topStyle: 'tee', top: 0xd61f2b, print: '배달', pants: 0x2d2d2d, hairStyle: 'short', hair: 0x222222, fat: .7, skin: 0xd9ab84, hat: 'cap', hatC: 0xd61f2b },
  guard: { cast: 1, face: { w: 1.02, jaw: 1.2, chin: 1.3, nose: 1.1, eyeS: .85, eyeH: .7, brow: 1.5, browA: .6 }, topStyle: 'suit', top: 0x1d1d1d, pants: 0x1d1d1d, slacks: true, tie: 0x222222, glasses: true, hairStyle: 'buzz', hair: 0x111111, skin: 0xc99872, muscle: .8, h: 1.05 },
  bae: { cast: 1, face: { w: .9, jaw: .85, chin: .8, nose: 1.1, noseW: .9, eyeS: .95, eyeH: .9, brow: .8, browA: -.5, hollow: 1.2, cheek: .7, lipW: .9, ear: 1.2 }, topStyle: 'hoodie', top: 0x6b6b6b, pants: 0x2b3a55, hairStyle: 'side', hair: 0x2a1d14, skin: 0xd6a67e, h: .97, sneaker: true },
  gyo: { cast: 1, face: { w: 1.04, jaw: 1.15, chin: 1.2, nose: 1.2, eyeS: .85, eyeH: .72, brow: 1.3, browA: .3, cheek: 1.1 }, topStyle: 'jacket', top: 0x2a3550, inner: 0xb9c4d6, pants: 0x2a3550, slacks: true, hairStyle: 'buzz', hair: 0x1a1512, hat: 'cap', hatC: 0x1f2840, skin: 0xc99872, fat: .4 },
  jin: { cast: 1, face: { w: .94, d: 1.02, jaw: 1.08, chin: 1.15, nose: 1.15, noseLen: 1.1, eyeS: .9, eyeH: .7, brow: 1.1, browA: .5, hollow: 1.1, cheek: .9, lipW: .95, lipT: .8, eyeTilt: .15 }, topStyle: 'suit', top: 0x14151a, pants: 0x14151a, slacks: true, inner: 0x111111, tie: 0x111111, hairStyle: 'side', hair: 0x0d0c0b, glasses: 0x1a1a1a, sun: true, skin: 0xd6a67e, h: 1.03 },
};
const NAMES = { doyun: '한도윤', yujin: '차유진', seou: '한서우', cha: '차정만', ma: '마상철', oh: '오경수', min: '민지혜', baek: '백승호', park: '박영감', kim: '김 사장', guard: '경호원', gyo: '교도관', jin: '진 실장', bae: '배동식', goon: '조직원', judge: '판사', anchor: '앵커' };
const NCOL = { jin: '#c9c9c9', gyo: '#9fb3d6', doyun: '#7fd1ff', yujin: '#ff8f8f', seou: '#ffe066', ma: '#ff9d3b', oh: '#c7a76b', cha: '#9ab8ff' };

/* ---------- 등장인물 ---------- */
function actor(id, x, z, yaw, opt) {
  const S = STORY; let c;
  if (HEROES[id]) { c = HEROES[id]; if (c.inCar) { const car = c.inCar; const i = car.pas.indexOf(c); if (i >= 0) car.pas.splice(i, 1); if (car.drv === c) car.drv = null; c.inCar = null; } c.x = x; c.z = z; c.y = 0; c.yaw = yaw || 0; c.dead = false; c.g.visible = true; c.g.rotation.set(0, 0, 0); if (c !== PLAYER) c.ai = actorAI; }
  else { c = makeChar(CAST[id] || CAST.guard); Object.assign(c, { mission: true, ped: true, x, z, yaw: yaw || 0, ai: actorAI, hp: 100 }); PEDS.push(c); }
  Object.assign(c, { act: 'idle', follow: false, goto: null, castId: id }, opt || {}); S.actors[opt && opt.key || id] = c; placeChar(c); return c;
}
function actorAI(c, dt, P) {
  tickBubble(c, dt); const A = c.an;
  if (c.held) return;
  if (!c.inCar && !c.bound && c.g.visible) { carPush(c); }
  if (c.dead) { A.mode = 'dead'; animChar(c, dt); return; }
  if (c.inCar) { const car = c.inCar; if (car.gone || car.wreck || (c.follow && P.inCar !== car && car.drv === null)) { const i = car.pas.indexOf(c); if (i >= 0) car.pas.splice(i, 1); exitToFoot(car, c); c.g.rotation.set(0, 0, 0); } else { if (car === P.inCar && !car.drv) seatChar(car, c); return; } }
  if (c.ragT > 0 || c.getupT > 0 || c.grabbed) { ragStep(c, dt); return; }
  let tx = null, tz = null, spd = 0;
  if (c.follow && !GAME.cut) { if (P.inCar) { const car = P.inCar; const sx = car.S.wid / 2 + .9, cs = Math.cos(car.yaw), sn = Math.sin(car.yaw); const dx = car.x + cs * sx, dz = car.z - sn * sx; const d = Math.hypot(dx - c.x, dz - c.z);
      if (car.S.bike) { if (!c.bikeWarn) { c.bikeWarn = 1; toastHelp(`스쿠터엔 <b>${c.name || NAMES[c.castId]}</b>을(를) 태울 수 없어요`); } } else if (d < 1.6 || Math.hypot(car.x - c.x, car.z - c.z) < 2.6 && Math.abs(car.v) < 2) { if (Math.abs(car.v) < 3) { car.pas.push(c); c.inCar = car; sfx('door', car.x, car.z, .6); return; } } else { tx = dx; tz = dz; spd = d > 7 ? 5.8 : 3.4; } }
    else { const d = Math.hypot(P.x - c.x, P.z - c.z); if (d > 2.6) { tx = P.x; tz = P.z; spd = d > 9 ? 5.8 : d > 4 ? 3.6 : 1.6; } } }
  else if (c.goto) { const [gx, gz, gs] = c.goto; const d = Math.hypot(gx - c.x, gz - c.z); if (d < .6) { c.goto = null; c.arrived = true; if (c.faceAfter != null) c.yaw = c.faceAfter; } else { tx = gx; tz = gz; spd = gs || 1.5; } }
  if (tx != null) { const ty = Math.atan2(tx - c.x, tz - c.z); c.yaw += wrapA(ty - c.yaw) * Math.min(1, dt * 9); c.x += Math.sin(c.yaw) * spd * dt; c.z += Math.cos(c.yaw) * spd * dt; pushOut(c, c.r, 0); }
  else if (c.face) { const ty = Math.atan2(c.face.x - c.x, c.face.z - c.z); c.yaw += wrapA(ty - c.yaw) * Math.min(1, dt * 6); }
  A.sp = tx != null ? spd : 0; if (!(A.mode === 'hit' && A.t < .3)) A.mode = c.act || 'idle'; if (A.sp > .5 && ['talk', 'phone', 'hands', 'hug'].indexOf(A.mode) < 0) A.mode = 'idle';
  animChar(c, dt); placeChar(c);
}
function who(id) { return STORY.actors[id] || HEROES[id] || null; }

/* ---------- 미션 차 · 적 ---------- */
function mcar(type, x, z, yaw, opt) { const c = spawnCar(type, x, z, yaw, Object.assign({ mission: true, ai: null }, opt || {})); STORY.mcars.push(c); return c; }
function gangCarAI(c, dt, P) {
  const tx = P.inCar ? P.inCar.x : P.x, tz = P.inCar ? P.inCar.z : P.z, d = Math.hypot(tx - c.x, tz - c.z);
  if (!P.inCar && d < 20 && Math.abs(c.v) < 8) { driveCar(c, dt, { thr: 0, brk: 1, steer: 0, hb: 1 }); if (Math.abs(c.v) < 1.5) { for (const e of [c.drv, ...c.pas]) if (e && !e.dead) { exitToFoot(c, e); e.st = 'alert'; e.g.rotation.set(0, 0, 0); } c.drv = null; c.pas = []; c.ai = 'parked'; } return; }
  steerTo(c, dt, tx, tz, { speed: c.spd || 34 });
  if (d < 32) for (const e of c.pas) if (!e.dead) { e.fireT = (e.fireT == null ? rnd(.5, 1.2) : e.fireT) - dt; if (e.fireT <= 0) { e.fireT = rnd(.4, 1); if (rayBlocked(c.x, c.z, tx, tz, 1.4) == null) { e.yaw = Math.atan2(tx - e.x, tz - e.z); fireWeapon(e, P); } } }
}
function gangCar(x, z, yaw, n, opt) { opt = opt || {}; const c = mcar(opt.type || 'suv', x, z, yaw, { ai: 'chase', color: opt.color || 0x111111 }); c.aiFn = gangCarAI; c.spd = opt.spd;
  const d = spawnEnemy(x, z, 'pistol', { hp: 70 }); d.inCar = c; c.drv = d; for (let i = 1; i < n; i++) { const e = spawnEnemy(x, z, i % 2 ? 'smg' : 'pistol', { hp: 70, acc: .35 }); e.inCar = c; c.pas.push(e); } STORY.chasers.push(c); return c; }
function gangCarNear(n, dmin, dmax) { const P = PLAYER, px = P.inCar ? P.inCar.x : P.x, pz = P.inCar ? P.inCar.z : P.z; for (let t = 0; t < 30; t++) { const nd = pick(MAP.nodes); const d = Math.hypot(nd.x - px, nd.z - pz); if (d < (dmin || 90) || d > (dmax || 200) || nd.z < -560) continue; return gangCar(nd.x, nd.z, Math.atan2(px - nd.x, pz - nd.z), n); } return null; }
function fleeAI(c, dt, P) { const px = P.inCar ? P.inCar.x : P.x, pz = P.inCar ? P.inCar.z : P.z;
  if (c.dest) { steerTo(c, dt, c.dest[0], c.dest[1], { speed: c.spd || 30, stopAt: 7 }); if (dist2(c.x, c.z, c.dest[0], c.dest[1]) < 100) c.arrived = true; return; }
  if (!c.fleeTo || GAME.t - c.fleeT > 7 || dist2(c.x, c.z, c.fleeTo[0], c.fleeTo[1]) < 625) { let best = null, bs = -1; for (const n of MAP.nodes) { if (n.z < -560) continue; const dc = Math.hypot(n.x - c.x, n.z - c.z); if (dc < 120 || dc > 420) continue; const s = Math.hypot(n.x - px, n.z - pz) - dc * .3 + rnd(0, 60); if (s > bs) { bs = s; best = n; } } if (best) { c.fleeTo = [best.x, best.z]; c.fleeT = GAME.t; } }
  if (c.fleeTo) steerTo(c, dt, c.fleeTo[0], c.fleeTo[1], { speed: c.spd || 32 }); }
function driver(c, id, opt) { const e = id ? actor(id, c.x, c.z, c.yaw, opt) : spawnEnemy(c.x, c.z, 'pistol', opt); e.inCar = c; c.drv = e; return e; }
function goons(list, wep, opt) { return list.map(([x, z, yaw]) => { const e = spawnEnemy(x, z, wep || 'pistol', Object.assign({ yaw: yaw || 0, st: 'idle', notice: 14 }, opt || {})); STORY.group.push(e); return e; }); }

/* ---------- 미션 진행기 ---------- */
const STORY = {
  say(id, text) { this.sayQ.push([id, text]); },
  idx: 0, active: false, M: null, si: -1, st: null, actors: {}, mcars: [], chasers: [], group: [], fires: [], timer: null, lastFailed: false, sayQ: [], sayT: 0, tgt: null, mk: null, smk: null, warnT: 0, switchOk: false,
  init() {
    const ring = new T.Mesh(new T.CylinderGeometry(1, 1, 2.2, 28, 1, true), new T.MeshBasicMaterial({ color: 0xffd23b, transparent: true, opacity: .38, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
    const arrow = new T.Mesh(new T.ConeGeometry(.55, 1.1, 4), new T.MeshLambertMaterial({ color: 0xffd23b, emissive: 0xaa7a00 })); arrow.rotation.x = Math.PI;
    this.mk = new T.Group(); this.mk.add(ring); this.mk.add(arrow); this.mk.ring = ring; this.mk.arrow = arrow; this.mk.visible = false; scene.add(this.mk);
    const sring = ring.clone(); sring.material = ring.material.clone(); sring.scale.set(1.8, 1.4, 1.8); sring.position.y = 1.5; const lab = new T.Sprite(new T.SpriteMaterial({ map: canvasTex(256, 128, (g, w, h) => { g.font = "900 96px 'Black Han Sans',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#000'; g.strokeText('★', w / 2, h / 2); g.fillStyle = '#ffd23b'; g.fillText('★', w / 2, h / 2); }), depthTest: true }));
    lab.scale.set(2.6, 1.3, 1); lab.position.y = 4.2; this.smk = new T.Group(); this.smk.add(sring); this.smk.add(lab); this.smk.lab = lab; this.smk.visible = false; scene.add(this.smk);
  },
  title() { return this.M ? this.M.title : ''; },
  nextTitle() { return MISSIONS[this.idx] ? MISSIONS[this.idx].title : '자유 모드'; },
  progress() { return this.idx >= MISSIONS.length ? `엔딩 완료 (${MISSIONS.length}/${MISSIONS.length})` : `${chapName(this.idx)} 「${this.nextTitle()}」 (${this.idx}/${MISSIONS.length} 완료)`; },
  canSwitch() { return !this.active ? !PLAYER.inCar || true : this.switchOk; },
  blockExit() { return !!(this.st && this.st.noExit); },
  target() { if (this.active) return this.tgt; const m = MISSIONS[this.idx]; return m ? m.start : null; },
  blips() { const out = []; if (this.active) { if (this.tgt) out.push({ x: this.tgt[0], z: this.tgt[1], c: '#ffd23b', t: '◆', r: 22, edge: 1 }); for (const k in this.actors) { const c = this.actors[k]; if (c !== PLAYER && !c.dead && c.g.visible && !c.inCar && c.blip !== false) out.push({ x: c.x, z: c.z, c: '#4aa8ff', t: 'dot', r: 6, edge: c.follow ? 1 : 0 }); } for (const c of this.mcars) if (c.blip && !c.wreck && !c.gone) out.push({ x: c.x, z: c.z, c: c.blip, t: 'dot', r: 8, edge: 1 }); }
    else { const m = MISSIONS[this.idx]; if (m) out.push({ x: m.start[0], z: m.start[1], c: '#ffd23b', t: m.hero === 'yujin' ? '유' : '도', r: 24, edge: 1 }); } return out; },
  // 미션 시작
  start(i) {
    const m = MISSIONS[i]; if (!m) return; this.idx = i; this.M = m; this.active = true; this.lastFailed = false; this.si = -1; this.st = null; this.timer = null; this.tgt = null; this.switchOk = false; this.smk.visible = false;
    clearWanted(); hornOff(); GAME.state = 'chap'; $('chN').textContent = chapName(i); $('chT').textContent = m.title; $('chD').textContent = m.desc; $('chap').classList.add('on'); sfx('pass');
    document.exitPointerLock && document.exitPointerLock();
    setTimeout(() => { $('chap').classList.remove('on'); fade(true); setTimeout(() => {
      if (PLAYER.inCar) leaveCarNow(); if (HERO !== m.hero) switchHero(m.hero, true);
      if (m.at) respawnAt(m.at, m.atYaw || 0); if (m.clock != null) GAME.clock = m.clock; CAM.yaw = PLAYER.yaw; CAM.pitch = .2;
      for (const id in HEROES) if (HEROES[id] !== PLAYER) HEROES[id].g.visible = false;
      if (m.setup) m.setup(); GAME.state = 'play'; fade(false); this.next(); }, 650); }, 3300);
  },
  next() { if (!this.active) return; this.si++; const st = this.M.steps[this.si]; if (!st) { this.complete(); return; } this.st = Object.assign({}, st); this.tgt = null; this.mk.visible = false; const h = H[st.t]; if (h.begin) h.begin(this.st); if (this.st.done) this.next(); },
  update(dt) {
    const P = PLAYER;
    // 혼잣말 · 전화 (게임은 계속)
    if (this.sayT > 0) { this.sayT -= dt; if (this.sayT <= 0 && !this.sayQ.length && !GAME.cut) setSub(''); } if (this.sayT <= 0 && this.sayQ.length && !GAME.cut) { const [w, t] = this.sayQ.shift(); this.sayT = lineDur(t); showLine(w, t, this.sayT); }
    for (const f of this.fires) if (Math.random() < .45) { FX.fire(f[0] + rnd(-2, 2), f[1] + rnd(-1, 2), f[2] + rnd(-2, 2)); if (Math.random() < .2) FX.smoke(f[0], f[1] + 4, f[2], 3); }
    const mk = this.mk; if (mk.visible) { mk.arrow.position.y = 3.2 + Math.sin(GAME.t * 3) * .3; mk.arrow.rotation.y += dt * 2; if (this.st && this.st.follow) { const o = this.st.follow(); if (o) mk.position.set(o.x, o.y || 0, o.z); } }
    if (!this.active) { // 다음 미션 시작 표시
      const m = MISSIONS[this.idx]; if (!m || GAME.state !== 'play') { this.smk.visible = false; return; } this.smk.visible = true; this.smk.position.set(m.start[0], 0, m.start[1]); this.smk.lab.position.y = 4.2 + Math.sin(GAME.t * 2.5) * .25;
      const d = Math.hypot(P.x - m.start[0], P.z - m.start[1]); this.warnT -= dt;
      if (d < (P.inCar ? 6 : 2.6) && !P.dead) { if (WANTED.stars > 0) { if (this.warnT <= 0) { toastHelp('수배 중엔 미션을 시작할 수 없어요. 경찰을 먼저 따돌리세요.'); this.warnT = 5; } } else this.start(this.idx); }
      return; }
    if (GAME.state !== 'play' || !this.st) return;
    storyFX(dt);
    if (this.timer) { this.timer.t -= dt; const s = Math.max(0, this.timer.t); $('timer').textContent = `${this.timer.label || ''} ${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; $('timer').style.color = s < 15 && (GAME.t * 3 | 0) % 2 ? '#ff5050' : '#fff'; if (s <= 0) { this.fail(this.timer.fail || '시간 초과'); return; } }
    if (this.M.fails) { const r = this.M.fails(this); if (r) { this.fail(r); return; } }
    const h = H[this.st.t]; if (h.tick && h.tick(this.st, dt)) this.next();
  },
  setTimer(t, label, fail) { this.timer = { t, label, fail }; $('timer').style.display = ''; },
  clearTimer() { this.timer = null; $('timer').textContent = ''; },
  cleanup(keep) {
    for (const k in this.actors) { const c = this.actors[k]; if (HEROES[c.castId] && HEROES[c.castId] === c) { c.ai = null; c.follow = false; c.goto = null; c.act = 'idle'; c.forceMode = null; if (c !== PLAYER) { if (c.inCar) { const car = c.inCar; const i = car.pas.indexOf(c); if (i >= 0) car.pas.splice(i, 1); exitToFoot(car, c); } c.g.visible = !!keep && keep.indexOf(c.castId) >= 0; } } else { if (c.inCar) { const car = c.inCar; const i = car.pas.indexOf(c); if (i >= 0) car.pas.splice(i, 1); if (car.drv === c) car.drv = null; c.inCar = null; } removeChar(c); } }
    this.actors = {}; for (const c of this.mcars) { if (c === PLAYER.inCar) { c.mission = false; for (const p of c.pas.slice()) if (p.mission && !HEROES[p.castId]) { c.pas.splice(c.pas.indexOf(p), 1); } continue; } removeCar(c); } this.mcars = []; this.chasers = []; this.group = [];
    clearEnemies(); this.fires = []; this.clearTimer(); this.useF = false; this.punchTarget = null; this.onPunch = null; if (PLAYER) { PLAYER.slow = 0; PLAYER.walkTo = null; } for (const d of this.decals || []) scene.remove(d); this.decals = []; this.vomit = null; this.pool = null; setObj(''); $('tbar').innerHTML = ''; this.mk.visible = false; this.tgt = null; GAME.noCops = false; GAME.cut = null; $('bars').classList.remove('on');  this.sayQ = []; this.st = null; this.switchOk = false; PLAYER.forceMode = null;
  },
  fail(reason, death) { if (!this.active) return; const m = this.M; this.active = false; this.lastFailed = true; this.cleanup(); sfx('fail'); showBig('mission failed!', '#c4302b', reason || '', 3.5); this.M = null; if (!death) setTimeout(() => toastHelp(`「${m.title}」 다시 하려면 지도의 노란 <b>${m.hero === 'yujin' ? '유' : '도'}</b> 표시로 가세요. (일시정지 → 미션 다시 시작)`, 6), 2500); },
  restart() { const i = this.idx; if (this.active) { this.active = false; this.cleanup(); this.M = null; } this.start(i); },
  complete() { const m = this.M; this.active = false; const keep = m.keep || []; this.cleanup(keep); this.M = null; this.idx++; STATS.missions++; addMoney(m.reward || 0); sfx('pass');
    showBig(this.idx >= MISSIONS.length ? 'THE END' : 'mission passed!', '#e7a93b', (m.reward ? `+${fmtWon(m.reward)}` : '') + (m.after ? `<br>${m.after}` : ''), 4.5); saveGame();
    const nx = MISSIONS[this.idx]; if (nx) setTimeout(() => { if (!this.active) toastHelp(`다음: <b>${chapName(this.idx)} 「${nx.title}」</b> — 지도의 노란 <b>${nx.hero === 'yujin' ? '유' : '도'}</b> 표시${nx.hero !== HERO ? ` (<b>${HERO_NAME[nx.hero]}</b>(으)로 시작돼요)` : ''}. 그 전엔 잠실을 마음대로 돌아다녀도 돼요.`, 8); }, 4800);
    else setTimeout(credits, 4800); },
};
const STICKY = { smoke: 1, aim: 1 };
const chapName = i => MISSIONS[i] && MISSIONS[i].chap || `${i}장`;
const lineDur = t => clamp(2.1 + t.length * .1, 3.2, 9);
function showLine(w, text, dur) { const phone = w[0] === '@'; const id = phone ? w.slice(1) : w; const wc = who(id); const nm = NAMES[id] || (wc && NAMES[wc.castId]) || id; setSub(`<b style="color:${NCOL[id] || '#f4c542'}">${phone ? '📱 ' : ''}${nm}</b>&nbsp; ${text}`, dur + .3);
  const c = !phone && who(id); if (c && c.spec) sfx('babble', c.x, c.z, .5, c.spec.kid ? 1.8 : c.spec.female ? 1.5 : 1); else if (phone) sfx('babble', null, null, .25, 1.1); }

/* ---------- 단계 종류 ---------- */
function markAt(x, z, r, follow) { const S = STORY; S.tgt = [x, z]; S.mk.visible = true; S.mk.position.set(x, 0, z); S.mk.ring.scale.set(r || 3, 1, r || 3); S.mk.ring.position.y = 1.1; S.mk.ring.visible = !follow; }
const H = {
  until: { begin(st) { if (st.x != null) markAt(st.x, st.z, st.r || 1.5); setObj(st.text || ''); if (st.start) st.start(st); }, tick(st, dt) { if (st.x != null && !STORY.mk.visible && !INT.active) { STORY.mk.visible = true; STORY.tgt = [st.x, st.z]; } if (INT.active && st.x != null) STORY.mk.visible = false; return st.fn(st, dt); } },
  fn: { begin(st) { st.fn(); st.done = true; } },
  wait: { tick(st, dt) { st.time -= dt; return st.time <= 0; } },
  say: { begin(st) { for (const l of st.lines) STORY.sayQ.push(l); if (st.lines[0] && st.lines[0][0][0] === '@') sfx('phone'); st.done = !st.wait; }, tick(st) { return !STORY.sayQ.length && STORY.sayT <= 0; } },
  switch: { begin(st) { STORY.switchOk = true; setObj(st.text || `<b>교대</b>를 눌러 <b>${HERO_NAME[st.to]}</b>(으)로 바꾸세요`); if (st.auto) { switchHero(st.to, false, true); st.done = true; STORY.switchOk = false; setObj(''); } }, tick(st) { if (HERO === st.to) { STORY.switchOk = false; setObj(''); if (st.then) st.then(); return true; } } },
  goto: { begin(st) { if (st.at) { const p = st.at(); st.x = p[0]; st.z = p[1]; } markAt(st.x, st.z, st.r || 3); setObj(st.text); },
    tick(st) { const P = PLAYER; const o = P.inCar || P; const d = Math.hypot(o.x - st.x, o.z - st.z);
      if (st.with) { const ws = [].concat(st.with).map(who).filter(c => c && !c.dead); const away = ws.find(c => P.inCar ? c.inCar !== P.inCar : Math.hypot(c.x - P.x, c.z - P.z) > 10); if (away) { const nm = NAMES[away.castId]; setObj(P.inCar ? `<em>${nm}</em>을(를) 태우러 가세요` : `<em>${nm}</em>을(를) 기다리세요`); STORY.mk.visible = false; STORY.tgt = [away.x, away.z]; return false; } else { STORY.mk.visible = true; STORY.tgt = [st.x, st.z]; setObj(st.text); } }
      if (st.car && !P.inCar) { setObj(st.carText || '차를 타세요'); return false; } else if (st.car) setObj(st.text);
      if (st.clean && WANTED.stars > 0 && d < 60) { setObj('<i>경찰을 달고 오면 안 돼요!</i> 먼저 따돌리세요'); return false; }
      if (d < (st.r || 3) + (P.inCar ? 2 : 0) && (!P.inCar || Math.abs(P.inCar.v) < 6 || st.r > 8)) { if (st.onArrive) st.onArrive(); return true; } } },
  getin: { begin(st) { const c = st.car(); markAt(c.x, c.z, 2, true); st.follow = () => ({ x: c.x, z: c.z, y: 1 }); setObj(st.text); c.blip = '#4aa8ff'; },
    tick(st) { const c = st.car(); if (!c || c.wreck || c.gone) { STORY.fail('차가 부서졌다'); return false; } STORY.tgt = [c.x, c.z]; if (PLAYER.inCar === c) { c.blip = null; if (st.onIn) st.onIn(c); return true; } } },
  kill: { begin(st) { setObj(st.text); if (st.spawn) st.list = st.spawn(); STORY.tgt = null; },
    tick(st) { const L = (st.list || STORY.group).filter(e => !e.dead && !e.gone); if (L.length && st.markFirst) { STORY.tgt = [L[0].x, L[0].z]; } if (st.left) setObj(st.text + ` <b>(${L.length})</b>`); return L.length === 0; } },
  defend: { begin(st) { setObj(st.text); st.list = st.spawn ? st.spawn() : []; st.t0 = st.time; },
    tick(st, dt) { st.time -= dt; const c = who(st.who); if (!c || c.dead) { STORY.fail(`${NAMES[st.who]}이(가) 죽었다`); return false; } $('tbar').innerHTML = `${NAMES[st.who]} 체력<div class="bar"><i style="width:${clamp(c.hp, 0, 100)}%"></i></div>`;
      if (st.waves && st.time < st.t0 - st.waves[0]) { st.waves.shift(); const more = st.wave(); st.list.push(...more); }
      const alive = st.list.filter(e => !e.dead && !e.gone).length; if (st.time <= 0 || (alive === 0 && (!st.waves || !st.waves.length))) { $('tbar').innerHTML = ''; return true; } } },
  lose: { begin(st) { setObj(st.text || '<i>추격을 따돌리세요</i>'); if (st.stars) setStars(st.stars); if (st.spawn) st.spawn(); },
    tick(st, dt) { const P = PLAYER, o = P.inCar || P; const near = STORY.chasers.filter(c => !c.wreck && !c.gone && c.drv && !c.drv.dead && Math.hypot(c.x - o.x, c.z - o.z) < 170).length; const foot = ENEMIES.filter(e => !e.dead && !e.inCar && Math.hypot(e.x - o.x, e.z - o.z) < 60).length;
      if (st.more && (st.moreT = (st.moreT || st.more) - dt) <= 0 && STORY.chasers.filter(c => !c.wreck && !c.gone).length < (st.max || 3)) { st.moreT = st.more; gangCarNear(st.n || 3); }
      return WANTED.stars === 0 && near === 0 && foot === 0; } },
  destroy: { begin(st) { setObj(st.text); const c = st.car(); c.blip = '#ff3030'; st.follow = () => { const c = st.car(); return { x: c.x, z: c.z, y: 2.5 }; }; markAt(c.x, c.z, 2, true); },
    tick(st) { const c = st.car(); STORY.tgt = [c.x, c.z]; if (c.wreck || (st.disable && c.hp < c.S.hp * .4)) { if (st.disable) { c.ai = 'stopped'; c.stopT = 1e9; } c.blip = null; return true; } const P = PLAYER, o = P.inCar || P; if (Math.hypot(c.x - o.x, c.z - o.z) > (st.lose || 320)) STORY.fail(st.failText || '놓쳤다'); } },
  follow: { begin(st) { setObj(st.text); const c = st.car(); c.blip = '#ff9d3b'; st.far = 0; },
    tick(st, dt) { const c = st.car(); STORY.tgt = [c.x, c.z]; const P = PLAYER, o = P.inCar || P; const d = Math.hypot(c.x - o.x, c.z - o.z); if (d > (st.max || 150)) { st.far += dt; setObj('<i>너무 멀어요! 따라붙으세요</i>'); if (st.far > 8) STORY.fail('놓쳤다'); } else { st.far = 0; setObj(st.text); }
      if (d < 9 && st.tooClose) { st.close = (st.close || 0) + dt; if (st.close > 2.5) STORY.fail('들켰다'); }
      if (c.arrived) { c.blip = null; return true; } } },
  collect: { begin(st) { setObj(st.text); markAt(st.x, st.z, 1.2); st.pk = pickupMesh('cash'); st.pk.children[0].material = new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x4aa8ff, emissiveIntensity: .7 }); st.pk.position.set(st.x, .7, st.z); },
    tick(st, dt) { st.pk.rotation.y += dt * 2; const P = PLAYER; if (!P.inCar && Math.hypot(P.x - st.x, P.z - st.z) < 1.6) { scene.remove(st.pk); sfx('pickup'); toastHelp(st.got || '획득!'); return true; } } },
  timer: { begin(st) { STORY.setTimer(st.time, st.label, st.fail); st.done = true; } },
  cut: { begin(st) { if (st.setup) st.setup(); GAME.cut = { cam: null }; $('bars').classList.add('on');  setObj(''); STORY.sayQ = []; if (PLAYER.inCar && st.exit !== false) leaveCarNow(); PLAYER.vx = PLAYER.vz = 0; st.li = -1; st.lt = 0; CAM.manualT = 0; },
    tick(st, dt) {
      const end = () => { for (const k in STORY.actors) { const c = STORY.actors[k]; if (c.act === 'talk') c.act = c.act0 || 'idle'; } PLAYER.forceMode = null; GAME.cut = null; $('bars').classList.remove('on');  setSub(''); if (st.end) st.end(); return true; };
      if (st.upd) st.upd(dt); if (st.hold) { st.holdT = (st.holdT || 0) + dt; if (!st.hold() && st.holdT < 20) return false; st.hold = null; st.holdT = 0; }
      st.lt -= dt; if (st.lt > 0) return false; // 다음 줄
      if (st.cur) { const c = who(st.cur); if (c) { if (c === PLAYER) { if (!STICKY[c.forceMode]) c.forceMode = null; } else if (c.act === 'talk') c.act = c.act0 || 'idle'; } st.cur = null; }
      st.li++; if (st.li >= st.lines.length) return end(); const L = st.lines[st.li];
      if (!Array.isArray(L)) { if (L.fn) L.fn(); if (L.upd !== undefined) st.upd = L.upd; if (L.until) st.hold = L.until; const LC = typeof L.cam === 'function' ? L.cam() : L.cam; if (LC) GAME.cut.cam = { pos: LC.slice(0, 3), look: LC.slice(3, 6), snap: L.snap, fov: L.fov }; st.lt = L.t || 0; if (L.big) showBig(L.big, L.col || '#fff', L.small, L.t || 3); return false; }
      let [w, text, cam, fn] = L; if (fn) fn(); if (typeof cam === 'function') cam = cam(); const dur = lineDur(text); st.lt = dur; showLine(w, text, dur);
      const id = w[0] === '@' ? null : w; const c = id && who(id);
      if (c) { st.cur = id; if (c === PLAYER) { if (!STICKY[c.forceMode]) c.forceMode = 'talk'; } else if (!c.inCar && ['cower', 'hands', 'dead', 'sit', 'hug', 'phone', 'glassesoff', 'give', 'receive', 'smoke', 'sitbound', 'sithit', 'sitdead', 'hit'].indexOf(c.act) < 0) { c.act0 = c.act; c.act = 'talk'; } }
      if (cam && cam !== 'keep') GAME.cut.cam = { pos: cam.slice(0, 3), look: cam.slice(3, 6), snap: !GAME.cut.cam };
      else if (!cam && c) { const o = c.inCar || c; const fy = c.inCar ? c.inCar.yaw + (c === c.inCar.drv ? -1.1 : 1.1) : c.yaw; const side = st.li % 2 ? .8 : -.8; const fx = Math.sin(fy), fz = Math.cos(fy); const hy = (c.y || 0) + 1.5 * (c.sc || 1);
        GAME.cut.cam = { pos: [o.x + fx * 2.7 - fz * side, hy + .25, o.z + fz * 2.7 + fx * side], look: [c.x, hy - .05, c.z], snap: !GAME.cut.cam || st.snapAll, fov: 45 }; }
      else if (!GAME.cut.cam) { const P = PLAYER; GAME.cut.cam = { pos: [P.x + 4, 3, P.z + 4], look: [P.x, 1.4, P.z], snap: true }; }
      return false; } },
};
function face(a, b) { const A = who(a), B = typeof b === 'string' ? who(b) : b; if (A && B) { A.yaw = Math.atan2(B.x - A.x, B.z - A.z); A.face = B; placeChar(A); } }
function faceEach(a, b) { face(a, b); face(b, a); }
// 컷신 카메라: 두 사람 사이 옆에서
function two(a, b, side, h) { const A = who(a), B = who(b); const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2; const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz) || 1; const nx = -dz / L * (side || 1), nz = dx / L * (side || 1); const D = Math.max(3.6, L * 1.4); return [mx + nx * D, (h || 1.7), mz + nz * D, mx, 1.35, mz]; }


// 프롤로그 도구: 실내 좌표 카메라 · 얼굴 클로즈업 · 손에 드는 물건
const IC = (x, y, z, lx, ly, lz) => [INT.ox + x, y, INT.oz + z, INT.ox + lx, ly, INT.oz + lz];
function closeup(id, d, side, h) { const c = who(id); const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), s = side || .35, hy = 1.6 * (c.sc || 1) + (h || 0); return [c.x + fx * (d || 1.4) - fz * s, hy + .02, c.z + fz * (d || 1.4) + fx * s, c.x, hy - .04, c.z]; }
function propBag() { const P = []; const bx = (w, h, d, x, y, z, c) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); P.push(tint(g, c)); };
  bx(.46, .32, .13, 0, -.24, 0, 0x16130f); bx(.47, .02, .135, 0, -.1, 0, 0x2a241c); bx(.04, .05, .14, -.14, -.09, 0, 0xc9a84a); bx(.04, .05, .14, .14, -.09, 0, 0xc9a84a); bx(.16, .018, .02, 0, -.02, 0, 0x111111); bx(.018, .07, .02, -.08, -.05, 0, 0x111111); bx(.018, .07, .02, .08, -.05, 0, 0x111111);
  const gg = mergeGeos(P); gg.rotateY(Math.PI / 2); const m = new T.Mesh(gg, new T.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x333333 })); m.castShadow = true; return m; }
function propEnv() { const g = new T.BoxGeometry(.2, .11, .012); g.translate(0, -.08, .03); return new T.Mesh(g, new T.MeshLambertMaterial({ color: 0xd8c9a4 })); }
function holdIn(c, side, m, pos, rot) { if (!c || !m) return; (side === 'L' ? c.B.haL : c.B.haR).add(m); m.position.set(...(pos || [0, 0, 0])); m.rotation.set(...(rot || [0, 0, 0])); m.visible = true; }
function dropProp(m) { if (m && m.parent) m.parent.remove(m); }

// 정해진 길로 미끄러지듯 (물리 없이) 움직이는 버스: 차선 변경 + 부드럽게 멈춤
function busKin(from, to, vmax) { let s = 0; const L = Math.hypot(to[0] - from[0], to[1] - from[1]); let v = vmax;
  return (c, dt) => { const left = L - s; v = Math.min(vmax, Math.sqrt(Math.max(0, 2 * 1.6 * left)), v + dt * 2.5); if (left < .03) { v = 0; c.arrived = true; } s = Math.min(L, s + v * dt); const t = s / L;
    const k = Math.min(1, Math.max(0, (t - .55) / .4)), e = k * k * (3 - 2 * k); const x = from[0] + (to[0] - from[0]) * e, z = from[1] + (to[1] - from[1]) * t;
    const dx = x - c.x, dz = z - c.z; if (Math.hypot(dx, dz) > 1e-4) c.yaw = Math.atan2(dx, dz); c.x = x; c.z = z; c.v = v; }; }

// 1장 도구: 승합차 뒷문 · 머리 씌우는 검은 비닐봉투 · 담배 · 때리기
function vanDoors(c) { const L = c.S.len, W = c.S.wid; c.rear = []; for (const s of [-1, 1]) { const piv = new T.Group(); piv.position.set(s * (W / 2 - .02), 0, -L / 2 + .02); const g = new T.BoxGeometry(W / 2 - .02, 1.45, .05); g.translate(-s * (W / 4 - .01), 1.12, -.03); const m = new T.Mesh(g, new T.MeshPhongMaterial({ color: c.color, shininess: 60 })); piv.add(m);
    const w = new T.Mesh(new T.PlaneGeometry(W / 2 - .2, .45), new T.MeshBasicMaterial({ color: 0x15191e })); w.position.set(-s * (W / 4), 1.55, -.06); w.rotation.y = Math.PI; piv.add(w); c.g.add(piv); c.rear.push([piv, s]); }
  const dark = new T.Mesh(new T.BoxGeometry(W - .2, 1.3, .05), new T.MeshBasicMaterial({ color: 0x050505 })); dark.position.set(0, 1.1, -L / 2 + .15); c.g.add(dark); c.rearK = 0; c.rearOpen = 0; }
function vanDoorTick(c, dt) { if (!c || !c.rear) return; c.rearK += ((c.rearOpen ? 1 : 0) - c.rearK) * Math.min(1, dt * 6); for (const [p, s] of c.rear) p.rotation.y = s * 1.9 * c.rearK; }
function propHeadBag() { const g = new T.SphereGeometry(.17, 12, 10); const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); pos.setXYZ(i, pos.getX(i) * (1 + Math.sin(i * 1.7) * .06), y * 1.15 + (y < -.1 ? -.04 : 0), pos.getZ(i) * (1 + Math.cos(i * 2.3) * .06)); } g.computeVertexNormals(); g.translate(0, .14, .01);
  const m = new T.Mesh(g, new T.MeshPhongMaterial({ color: 0x0b0b0c, shininess: 120, specular: 0x555555 })); return m; }
function propCig() { const P = []; const a = new T.CylinderGeometry(.0075, .0075, .085, 8); a.rotateX(Math.PI / 2); a.translate(0, 0, .042); P.push(tint(a, 0xf7f7f2)); const b = new T.CylinderGeometry(.008, .008, .026, 8); b.rotateX(Math.PI / 2); b.translate(0, 0, -.008); P.push(tint(b, 0xd49a4a)); const t = new T.CylinderGeometry(.0078, .0078, .009, 8); t.rotateX(Math.PI / 2); t.translate(0, 0, .088); P.push(tint(t, 0xff5a1a));
  const m = new T.Mesh(mergeGeos(P), new T.MeshBasicMaterial({ vertexColors: true })); m.userData.cig = 1; return m; }
const _cv = new T.Vector3();
function storyFX(dt) {
  for (const c of [PLAYER, who('bae')]) { if (!c || !c.B) continue; for (const h of [c.B.haL, c.B.haR]) { let has = false; h.children.forEach(o => { if (o.userData.cig) has = true; }); if (!has) continue; c.puffT = (c.puffT || 0) - dt; if (c.puffT <= 0) { c.puffT = .22; h.getWorldPosition(_cv); FX.wisp(_cv.x, _cv.y + .06, _cv.z); } }
    if (c.an.mode === 'smoke') { const t = c.an.t % 6; if (t > 3.0 && t < 3.9) { c.exT = (c.exT || 0) - dt; if (c.exT <= 0) { c.exT = .08; c.B.head.getWorldPosition(_cv); const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); FX.exhale(_cv.x + fx * .14, _cv.y + .06, _cv.z + fz * .14, fx, fz); } } } }
  const V = STORY.vomit; if (V) { V.t -= dt; const c = V.c; c.B.head.getWorldPosition(_cv); const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); for (let i = 0; i < 3; i++) FX.drip(_cv.x + fx * .13, _cv.y + .03, _cv.z + fz * .13, fx, fz); if (Math.random() < dt * 6) bloodDecal(c.x + fx * rnd(.3, .7), c.z + fz * rnd(.3, .7), rnd(.06, .14)); if (V.t <= 0) STORY.vomit = null; }
  const PL = STORY.pool; if (PL && PL.s < 1) { PL.s = Math.min(1, PL.s + dt * .22); PL.m.scale.setScalar(.15 + PL.s * .85); }
}
const DECAL_GEO = new T.CircleGeometry(1, 14); DECAL_GEO.rotateX(-Math.PI / 2);
function bloodDecal(x, z, r, a) { const m = new T.Mesh(DECAL_GEO, new T.MeshBasicMaterial({ color: pick([0x4a0303, 0x5c0505, 0x3a0202]), transparent: true, opacity: a || .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.set(x, .012 + Math.random() * .004, z); m.scale.set(r * rnd(.8, 1.3), 1, r * rnd(.8, 1.3)); m.rotation.y = Math.random() * 6; scene.add(m); (STORY.decals = STORY.decals || []).push(m); return m; }
function faceBlood(c, lvl) { if (!c.fb) { c.fb = []; const mk = (w, h, x, y, z, col, op) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false })); m.position.set(x, y, z); m.visible = false; c.B.head.add(m); c.fb.push(m); return m; };
    mk(.018, .07, .008, .07, .125, 0x6a0404, .9); mk(.05, .02, 0, .045, .118, 0x5a0303, .85); mk(.035, .015, .042, .165, .116, 0x7a0707, .9); mk(.045, .035, -.05, .1, .108, 0x4a2a4a, .55); mk(.02, .08, -.01, .03, .12, 0x6a0404, .85); mk(.06, .04, .05, .09, .105, 0x3a1a30, .6); }
  c.fb.forEach((m, i) => m.visible = i < lvl * 2); }
function beatHit(t, kick) { const P = PLAYER; if (GAME.t - (STORY.lastHit || -9) < .22 || STORY.hits >= 8) return; STORY.lastHit = GAME.t; STORY.hits++; const dx = t.x - P.x, dz = t.z - P.z, d = Math.hypot(dx, dz) || 1; t.act = 'sithit'; t.an.t = 0; t.an.side = STORY.hits % 2;
  t.B.head.getWorldPosition(_cv); FX.bloodSpray(_cv.x, _cv.y + .1, _cv.z, dx / d, dz / d, kick ? 20 : 13); sfx('punch', t.x, t.z, 1); sfx('grunt', t.x, t.z, .7, 1.25); shake(kick ? .3 : .16);
  for (let i = 0; i < 2 + (kick ? 2 : 0); i++) bloodDecal(t.x + dx / d * rnd(.3, 1.4) + rnd(-.3, .3), t.z + dz / d * rnd(.3, 1.4) + rnd(-.3, .3), rnd(.04, .12));
  faceBlood(t, Math.min(3, 1 + (STORY.hits / 3 | 0))); if (STORY.hits % 3 === 0) setTimeout(() => vomitBlood(t), 450);
  if (STORY.hits === 3) STORY.say('bae', '악...! 형, 잘못했어... 잘못했다고...'); if (STORY.hits === 6) STORY.say('bae', '콜록... 제, 제발... 나도 애가 있어...'); }
function vomitBlood(c) { STORY.vomit = { c, t: .9 }; sfx('grunt', c.x, c.z, .8, .9); }
function killBound(b, dx, dz) { b.act = 'sitdead'; b.an.t = 0; b.B.head.getWorldPosition(_cv); FX.bloodSpray(_cv.x, _cv.y + .1, _cv.z, dx, dz, 26); flash(PLAYER.x, -.6, PLAYER.z); shake(.4); faceBlood(b, 3);
  for (let i = 0; i < 5; i++) bloodDecal(b.x + dx * rnd(.5, 2) + rnd(-.4, .4), b.z + dz * rnd(.5, 2) + rnd(-.4, .4), rnd(.05, .16)); STORY.pool = { m: bloodDecal(b.x, b.z + .15, .7, .92), s: 0 }; STORY.pool.m.scale.setScalar(.15); STORY.punchTarget = null; }
/* ===================== 프롤로그 + 미션 8개 ===================== */
const MISSIONS = [
  { // 프롤로그
    id: 'm0', chap: '프롤로그', title: '출소', hero: 'doyun', start: [23, 135], at: [24, 136], atYaw: -Math.PI / 2, clock: 9 * 60 + 10, reward: 0,
    after: '다음: <b>1장 「다시, 잠실」</b> — 법원 앞에서 유진이 기다려요',
    desc: '5년. 영치금은 바닥났고, 손에 쥔 건 법무부 봉투 하나. 그런데 누군가 지하주차장에서 기다리고 있다.',
    setup() { const P = PLAYER; P.g.visible = false; P.noHit = true;
      for (const c of CARS.slice()) if (!c.mission && c.x > 1 && c.x < 24 && c.z > 90 && c.z < 280) removeCar(c);
      const b = mcar('pbus', 15, 245, Math.PI, { key: 'jbus' }); STORY.jbus = b; driver(b, 'gyo', { key: 'bdrv' }); b.ai = 'script'; b.kin = busKin([15, 245], [18.2, 127], 12); },
    steps: [
      { t: 'cut', exit: false, lines: [
        { cam: [7, 4.2, 150, 15, 2.2, 230], t: 3.6, snap: true, big: '5년 후', small: '법무부 호송버스 · 송파대로, 잠실' },
        { t: 2.5, upd() { const b = STORY.jbus; GAME.cut.cam = { pos: [b.x + 5.5, 2.4, b.z - 10], look: [b.x, 1.9, b.z], fov: 48 }; }, until: () => STORY.jbus.arrived },
        { t: 1.8, upd: null, cam: [24.5, 1.8, 116.5, 19.5, 1.5, 124], snap: true, fn() { const P = PLAYER, b = STORY.jbus; b.kin = null; b.v = 0; b.x = 18.2; b.z = 127; b.yaw = Math.PI; placeCar(b); respawnAt([21.3, 122.6], Math.PI * .7); P.g.visible = true; P.noHit = false; pulseDoor(b, -1, 1.6); const g = actor('gyo', 20.1, 123.4, Math.PI * .6); STORY.env = propEnv(); holdIn(g, 'L', STORY.env); faceEach('gyo', 'doyun'); } },
        ['gyo', '한도윤. 다 왔다. 여기가 잠실이다.', [25.2, 1.75, 121.2, 20.6, 1.45, 123.2]],
        ['doyun', '...5년 만이네요. 공기부터 다르네.'],
        ['gyo', '영치금 다 썼다며. 출소 지원금이다. 15만 원.', null, () => { const g = who('gyo'); g.act = 'give'; g.an.t = 0; }],
        { t: 1.2, fn() { const P = PLAYER, g = who('gyo'); holdIn(P, 'R', STORY.env, [0, -.02, .03]); P.forceMode = 'receive'; P.an.t = 0; g.act = 'idle'; addMoney(150000); sfx('cash'); }, cam: () => closeup('doyun', 1.5, -.5, -.25) },
        ['doyun', '15만 원으로 뭘 하라고요.', null, () => { dropProp(STORY.env); }],
        ['gyo', '버스비 하고, 국밥 한 그릇 먹고. 다시는 보지 말자.'],
        { t: 3.2, cam: [24.5, 2.1, 133, 17, 2.2, 108], fn() { const g = who('gyo'), b = STORY.jbus; g.g.visible = false; g.x = b.x; g.z = b.z; pulseDoor(b, -1, .8); b.arrived = false; b.kin = busKin([b.x, b.z], [15, -400], 14); face('doyun', b); } },
        ['doyun', '...5년. 서우가 벌써 아홉 살이겠네.', () => closeup('doyun', 1.6, .5)],
        ['@모르는 번호', '한도윤 씨? 롯데월드몰 지하주차장 B2로 오세요. 회장님 심부름입니다.', null, () => { PLAYER.forceMode = 'phone'; sfx('phone'); }],
        ['doyun', '회장님...? 구 회장님이?'],
      ], end() { PLAYER.g.visible = true; PLAYER.noHit = false; const g = who('gyo'); if (g) g.g.visible = false; dropProp(STORY.env); const b = STORY.jbus; if (b.z > 100 && (!b.kin || b.arrived)) { b.arrived = false; b.kin = busKin([b.x, b.z], [15, -400], 14); } } },
      { t: 'until', doors: 1, x: 27.1, z: 112, r: 1.6, text: '길 건너 <b>롯데월드몰 지하주차장</b>으로 들어가세요 (노란 화살표)', fn: () => INT.active && INT.door && INT.door.type === 'garage' },
      { t: 'cut', setup() { const ox = INT.ox, oz = INT.oz; const j = actor('jin', ox - 3.2, oz + 2.85, 0); STORY.bag = propBag(); holdIn(j, 'L', STORY.bag);
          const car = mcar('sedan', ox - 7.5, oz + .8, Math.PI / 2, { color: 0x0d0e10, key: 'jcar' }); STORY.jcar = car; car.ai = null; car.v = 0; },
        lines: [
          { t: 1.6, cam: () => IC(1.2, 1.75, 11.6, -.5, 1.5, 6), snap: true },
          { t: 2.6, fn() { const j = who('jin'); j.goto = [INT.ox - 1.3, INT.oz + 7.2, 1.25]; j.faceAfter = Math.atan2(PLAYER.x - (INT.ox - 1.3), PLAYER.z - (INT.oz + 7.2)); }, cam: () => IC(-5.6, 1.5, 9.6, -2.6, 1.4, 4.5) },
          { t: .3, until: () => who('jin').arrived },
          ['jin', '한도윤 씨. 버스가 좀 늦었네요.', () => two('jin', 'doyun', 1)],
          ['doyun', '...누구시죠?', () => closeup('doyun', 1.5, -.4)],
          { t: 2.3, fn() { const j = who('jin'); j.act = 'glassesoff'; j.an.t = 0; faceEach('jin', 'doyun'); }, cam: () => closeup('jin', 1.25, .3, -.02) },
          ['jin', '진 실장이라고 합니다. 구 회장님 심부름 왔어요.', 'keep'],
          ['jin', '안에서 회장님 목숨 한 번 구해 주셨다면서요. 회장님은 빚지고는 못 사는 분이라.', () => two('jin', 'doyun', -1)],
          ['jin', '선물입니다. 10억.', () => closeup('jin', 1.9, -.8, -.45), () => { const j = who('jin'); j.act = 'give'; j.an.t = 0; }],
          { t: 1.3, fn() { const P = PLAYER, j = who('jin'); holdIn(P, 'R', STORY.bag); P.forceMode = 'receive'; P.an.t = 0; j.act = 'idle'; sfx('pickup'); }, cam: () => closeup('doyun', 1.9, .8, -.5) },
          ['doyun', '...10억이요?', () => closeup('doyun', 1.4, -.35)],
          ['jin', '물론 우리 공장에서 찍은 거죠. 시장, 노점, 택시... 은행만 안 가시면 아무도 몰라요.', () => closeup('jin', 1.5, .4)],
          ['doyun', '위조지폐잖아요. 나 이제 깨끗하게 살아야 돼요. 애가 있어요.', () => two('jin', 'doyun', 1)],
          ['jin', '깨끗하게 사는 데도 돈은 들어요. 회장님 나오시면, 한번 찾아뵙고요.'],
          ['jin', '그럼... 잠실에 다시 오신 걸 환영합니다.', () => closeup('jin', 1.6, -.4)],
          { t: 2.4, fn() { const j = who('jin'); j.goto = [INT.ox - 6.9, INT.oz - .55, 1.4]; j.faceAfter = Math.PI; }, cam: () => IC(3.2, 2.1, 7, -6, 1.1, .4) },
          { t: .4, until: () => who('jin').arrived },
          { t: 1, fn() { const j = who('jin'), c = STORY.jcar; c.drv = j; j.inCar = c; seatChar(c, j); sfx('door', c.x, c.z, .8); } },
          { t: 4.2, cam: () => IC(9, 1.3, 5.5, 4, 1, 0), upd(dt) { const c = STORY.jcar, j = who('jin'); c.v = Math.min(9, c.v + dt * 3.2); c.x += c.v * dt; const k = c.x - (INT.ox + 17.2); c.y = k > 0 ? Math.min(2.7, k * .3) : 0; c.pitch = k > 0 && k < 9 ? -.29 : 0; placeCar(c); seatChar(c, j); j.g.visible = c.g.visible = c.x < INT.ox + 25;
              GAME.cut.cam = { pos: [INT.ox + 9, 1.3, INT.oz + 5.5], look: [c.x, 1 + c.y, c.z], fov: 50 }; } },
          { t: .1, upd: null, fn() { const c = STORY.jcar; c.g.visible = false; const j = who('jin'); j.g.visible = false; } },
          ['doyun', '...10억.', () => closeup('doyun', 1.5, .45, -.2)],
        ], end() { const c = STORY.jcar, j = who('jin'); if (c) c.g.visible = false; if (j) j.g.visible = false; if (STORY.bag && STORY.bag.parent !== PLAYER.B.haR) holdIn(PLAYER, 'R', STORY.bag); STORY.fake = 1000000000;
          toastHelp('위조지폐 <b>₩1,000,000,000</b> 가방 · 은행에선 못 써요. 들키면 수배 ★★★', 6); } },
      { t: 'until', text: '<b>노란 화살표</b>로 지하주차장에서 나가세요', fn: () => !INT.active && GAME.state === 'play' },
      { t: 'fn', fn() { dropProp(STORY.bag); } },
    ] },
  { // 1장
    id: 'mx', title: '밀고자', hero: 'doyun', start: [24, 100], at: [24, 100], atYaw: Math.PI, clock: 18 * 60 + 40, reward: 0,
    after: '다음: <b>2장 「다시, 잠실」</b> — 법원 앞에서 유진이 기다려요',
    desc: '5년 전 나를 폭행 혐의로 신고한 남자, 배동식. 그 전화 한 통 때문에 서우의 다섯 해를 놓쳤다.',
    setup() { const van = mcar('van', 18.4, 92, Math.PI, { color: 0x15171a, key: 'kvan' }); STORY.kvan = van; vanDoors(van); STORY.decals = STORY.decals || [];
      let best = null, bd = 1e9; for (const s of MAP.spots) { const d = Math.hypot(s.x - 610, s.z - 40); if (d < bd && !roadAt(s.x, s.z, .5)) { bd = d; best = s; } } STORY.infAt = best ? [best.x, best.z] : [620, 56];
      let nb = null, nd = 1e9; for (const n of MAP.nodes) { const d = Math.hypot(n.x - 470, n.z + 90); if (d < nd) { nd = d; nb = n; } } STORY.offAt = nb ? [nb.x, nb.z] : [470, -90]; },
    steps: [
      { t: 'cut', lines: [
        { cam: [27, 2.2, 104, 18, 1.4, 92], t: 3.2, snap: true, big: '그날 저녁', small: '롯데월드몰 앞' },
        { t: 1.6, fn() { PLAYER.forceMode = 'phone'; sfx('phone'); }, cam: () => closeup('doyun', 1.8, .5, -.1) },
        ['@진 실장', '형님, 진 실장입니다. 회장님이 하나 더 챙겨 드리라고 하셔서요.'],
        ['@진 실장', '5년 전에 형님을 폭행으로 신고한 놈 있죠. 배동식. 지금 방이동 먹자골목 PC방에서 일합니다.'],
        ['@진 실장', '검은 승합차 앞에 대 놨습니다. 뒷정리는 저희가 합니다. 편하게 하세요.'],
        ['doyun', '...배동식. 5년 동안 그 이름 하나 붙잡고 버텼다.', () => closeup('doyun', 1.5, .4)],
      ] },
      { t: 'getin', car: () => STORY.kvan, text: '검은 <em>승합차</em>에 타세요' },
      { t: 'goto', at: () => STORY.infAt, r: 12, car: true, text: '<b>방이동 먹자골목</b>으로 가세요 — 배동식이 있어요', carText: '<em>승합차</em>에 다시 타세요' },
      { t: 'fn', fn() { const [ix, iz] = STORY.infAt, v = STORY.kvan; const yaw = Math.atan2(ix - v.x, iz - v.z); const b = actor('bae', ix, iz, yaw); STORY.cig2 = propCig(); holdIn(b, 'R', STORY.cig2, [0, -.08, .03], [1.2, 0, 0]); b.act = 'smoke'; STORY.say('doyun', '저기 있다... 담배 피우고 있네. 뒤로 조용히 가자.'); } },
      { t: 'until', text: '', fn(st) { const P = PLAYER, b = who('bae'); STORY.tgt = [b.x, b.z];
          if (P.inCar) { STORY.useF = false; setObj('<b>[F]</b> 승합차에서 내려 <b>배동식</b> 뒤로 몰래 다가가세요'); return false; }
          const dx = P.x - b.x, dz = P.z - b.z, d = Math.hypot(dx, dz) || 1, front = (dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw)) / d;
          if (!st.alert && d < 7 && ((front > .25 && d < 4.5) || (P.an.sp > 4.8 && d < 6))) { st.alert = 1; dropProp(STORY.cig2); b.act = 'idle'; STORY.say('bae', '어? 뭐, 뭐야 당신...! 도, 도윤이 형?!'); b.goto = [b.x - dx / d * 45, b.z - dz / d * 45, 4.3]; }
          if (st.alert && b.arrived) { b.arrived = false; b.goto = [b.x + rnd(-40, 40), b.z + rnd(-40, 40), 4.3]; }
          if (d < 1.35 && (front < -.15 || st.alert)) { STORY.useF = true; setObj('<b>[F]</b> 검은 비닐봉투 씌우기'); if (pressed('car')) return true; }
          else { STORY.useF = false; setObj(st.alert ? '들켰다! <b>쫓아가서</b> 붙잡으세요' : '<b>배동식</b> 뒤로 몰래 다가가세요 (뛰면 들켜요)'); }
          return false; } },
      { t: 'until', start() { const P = PLAYER, b = who('bae'); dropProp(STORY.cig2); STORY.bagH = propHeadBag(); b.B.head.add(STORY.bagH); b.held = true; b.goto = null; b.act = 'idle'; b.an.mode = 'held'; b.an.t = 0;
          sfx('punch', b.x, b.z, .8); shake(.2); P.forceMode = 'hold'; P.slow = 2.2; STORY.useF = true; STORY.say('bae', '읍! 으읍! 누구야! 놔, 놔!'); STORY.say('doyun', '쉿. 목소리 기억나지? 조용히 걸어.'); },
        fn(st, dt) { const P = PLAYER, b = who('bae'), v = STORY.kvan; STORY.useF = true; P.forceMode = 'hold';
          b.x = P.x + Math.sin(P.yaw) * .62; b.z = P.z + Math.cos(P.yaw) * .62; b.yaw = P.yaw; pushOut(b, .26, 0); b.an.sp = P.an.sp; b.an.mode = 'held'; animChar(b, dt); placeChar(b);
          const R = [v.x - Math.sin(v.yaw) * (v.S.len / 2 + .9), v.z - Math.cos(v.yaw) * (v.S.len / 2 + .9)]; STORY.tgt = R; STORY.mk.visible = true; STORY.mk.position.set(R[0], 0, R[1]);
          if (Math.hypot(b.x - R[0], b.z - R[1]) < 1.8 || Math.hypot(P.x - R[0], P.z - R[1]) < 1.6) { setObj('<b>[F]</b> 승합차 트렁크에 싣기'); if (pressed('car')) return true; }
          else setObj('붙잡았다. <b>승합차 뒤</b>로 끌고 가세요 (노란 표시)');
          if (Math.random() < dt * .25) sfx('grunt', b.x, b.z, .35, 1.3); return false; } },
      { t: 'cut', setup() { const P = PLAYER, v = STORY.kvan; STORY.useF = false; P.slow = 0; P.forceMode = 'hold'; STORY.mk.visible = false;
          const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw), R = [v.x - fx * (v.S.len / 2 + .75), v.z - fz * (v.S.len / 2 + .75)]; STORY.kidR = R;
          P.x = R[0] - fx * .62; P.z = R[1] - fz * .62; P.yaw = v.yaw + Math.PI; const b = who('bae'); b.x = R[0]; b.z = R[1]; b.yaw = P.yaw; placeChar(b); placeChar(P);
          let sd = 1; for (const s2 of [1, -1]) { const cx = R[0] + rx * 4.2 * s2 - fx * 2.6, cz = R[1] + rz * 4.2 * s2 - fz * 2.6; if (!rayBlocked(R[0], R[1], cx, cz, 1.7)) { sd = s2; break; } } STORY.kidCam = [R[0] + rx * 4.2 * sd - fx * 2.6, 1.75, R[1] + rz * 4.2 * sd - fz * 2.6, R[0] + fx * .6, 1.1, R[1] + fz * .6]; v.rearOpen = 1; sfx('door', v.x, v.z, .9); },
        lines: [
          { t: 1.2, cam: () => STORY.kidCam, snap: true, upd(dt) { vanDoorTick(STORY.kvan, dt); const b = who('bae'); b.an.sp = 0; b.an.mode = 'held'; animChar(b, dt); placeChar(b); } },
          { t: 1.3, fn() { const b = who('bae'), v = STORY.kvan; b.x = v.x - Math.sin(v.yaw) * (v.S.len / 2 - 1.1); b.z = v.z - Math.cos(v.yaw) * (v.S.len / 2 - 1.1); b.y = .62; b.an.mode = 'cower'; animChar(b, 0); b.g.rotation.x = -1.45; placeChar(b); b.g.rotation.x = -1.45; sfx('punch', b.x, b.z, .9); shake(.25); PLAYER.forceMode = null; }, upd(dt) { vanDoorTick(STORY.kvan, dt); } },
          { t: 1.3, fn() { const v = STORY.kvan; v.rearOpen = 0; sfx('door', v.x, v.z, 1); setTimeout(() => shake(.2), 300); }, upd(dt) { vanDoorTick(STORY.kvan, dt); } },
          ['doyun', '...사무실로 간다. 가는 동안 조용히 있어라.', () => closeup('doyun', 1.6, -.4), () => vanDoorTick(STORY.kvan, 5)],
        ], end() { const P = PLAYER, b = who('bae'), v = STORY.kvan; P.forceMode = null; P.slow = 0; STORY.useF = false; v.rearOpen = 0; vanDoorTick(v, 5); if (b && !b.inCar) { b.held = false; b.g.visible = false; v.pas.push(b); b.inCar = v; } } },
      { t: 'getin', car: () => STORY.kvan, text: '<em>승합차</em>에 타세요' },
      { t: 'goto', at: () => STORY.offAt, r: 9, car: true, clean: true, text: '<b>진 실장 사무실</b>로 가세요 (경찰 조심)', carText: '<em>승합차</em>에 다시 타세요' },
      { t: 'fn', fn() { if (PLAYER.inCar) leaveCarNow(); const [x, z] = STORY.offAt; enterBuilding({ x, z, ry: 0, type: 'gangoffice', name: '진흥상사 · 진 실장 사무실' }); } },
      { t: 'until', fn: () => INT.active && GAME.state === 'play' },
      { t: 'cut', setup() { const ox = INT.ox, oz = INT.oz, P = PLAYER; const b = who('bae'), c = b.inCar; if (c) { const i = c.pas.indexOf(b); if (i >= 0) c.pas.splice(i, 1); b.inCar = null; }
          b.held = false; b.bound = true; b.x = ox; b.z = oz - .48; b.y = 0; b.yaw = 0; b.g.rotation.set(0, 0, 0); b.g.visible = true; b.act = 'sitbound'; b.goto = null; placeChar(b); if (STORY.bagH && STORY.bagH.parent !== b.B.head) b.B.head.add(STORY.bagH);
          respawnAt([ox + 1.5, oz + 1.5], -2.4); STORY.cig = propCig(); holdIn(P, 'R', STORY.cig, [0, -.08, .03], [1.2, 0, 0]); P.forceMode = 'smoke'; P.an.t = 2.9; },
        lines: [
          { cam: () => IC(3.6, 2.3, 3.2, 0, .9, -.4), t: 3, snap: true, big: '진흥상사', small: '진 실장 사무실 · 밤' },
          { t: 2.6, fn() { const P = PLAYER; P.an.t = .2; setTimeout(() => { P.B.haR.getWorldPosition(_cv); FX.fire(_cv.x, _cv.y + .05, _cv.z); sfx('reload', P.x, P.z, .4); }, 700); }, cam: () => closeup('doyun', 1.2, .35) },
          { t: 2, fn() { dropProp(STORY.bagH); sfx('punch', INT.ox, INT.oz, .25); }, cam: () => closeup('bae', 1.3, .3, -.5) },
          ['bae', '헉... 헉... 도, 도윤이 형...?'],
          ['bae', '형, 나, 나는 그때... 경찰이 먼저 물어봐서... 어쩔 수 없이...'],
          ['doyun', '물어봐서? 네가 112에 먼저 전화했잖아. 녹음까지 다 들었어.', () => IC(2.3, 1.6, 2.1, 0, 1.15, -.4)],
          ['doyun', '5년이다, 동식아. 그동안 우리 서우는... 아빠 얼굴도 잊었어.'],
        ], end() { const P = PLAYER; if (STORY.cig) holdIn(P, 'L', STORY.cig, [0, -.08, .03], [1.2, 0, 0]); P.forceMode = null; dropProp(STORY.bagH); } },
      { t: 'until', start() { const b = who('bae'); STORY.punchTarget = b; STORY.hits = 0; STORY.onPunch = beatHit; }, fn(st, dt) { setObj(STORY.hits >= 8 ? '...' : `<b>배동식</b>을 주먹으로 때리세요 <b>[공격]</b> — ${STORY.hits}/8`); const P = PLAYER, b = who('bae'); if (CAM.manualT <= 0) { const want = Math.atan2(b.x - P.x, b.z - P.z) + .85; CAM.yaw += wrapA(want - CAM.yaw) * Math.min(1, dt * 2.5); } return STORY.hits >= 8 && STORY.sayT <= 0 && !STORY.sayQ.length; } },
      { t: 'cut', setup() { STORY.punchTarget = null; },
        lines: [
          ['bae', '콜록... 형... 도, 돈 줄게... 내가 모은 거... 다 줄게...', () => closeup('bae', 1.4, -.3, -.55), () => { vomitBlood(who('bae')); }],
          ['doyun', '돈은 있어, 동식아. 10억이나.', () => closeup('doyun', 1.4, .45)],
          { t: 2.4, fn() { const P = PLAYER; giveWeapon(P, 'pistol', 24); P.wep = 'pistol'; holdWeapon(P, 'pistol'); sfx('reload', P.x, P.z, .9); }, cam: () => IC(1.9, 1.3, -1.4, .3, 1.1, .4) },
        ] },
      { t: 'until', start(st) { const P = PLAYER; P.wep = 'pistol'; holdWeapon(P, 'pistol'); st.c0 = P.ammo.pistol.clip; },
        fn(st) { const P = PLAYER, b = who('bae'); setObj('<b>권총</b>으로 겨눠서 <b>쏘세요</b> [조준 · 발사]'); const st2 = P.ammo.pistol; if (!st2) return false;
          const dx = b.x - P.x, dz = b.z - P.z, d = Math.hypot(dx, dz), a = Math.abs(wrapA(Math.atan2(dx, dz) - P.yaw));
          if ((P.an.mode === 'aim' || P.an.mode === 'shoot') && d < 7 && a < .7) P.yaw = Math.atan2(dx, dz);
          if (st2.clip < st.c0) { st.c0 = st2.clip; if (d < 7 && a < .5) { killBound(b, dx / d, dz / d); return true; } } return false; } },
      { t: 'cut', lines: [
          { t: 3, cam: () => IC(.2, 2.5, 2.6, 0, .7, -.4), snap: true },
          ['doyun', '...잘 가라, 동식아.', () => closeup('doyun', 1.5, -.4)],
          { t: 2, fn() { const P = PLAYER; P.B.haL.getWorldPosition(_cv); dropProp(STORY.cig); FX.spark(_cv.x, .05, _cv.z + .3); }, cam: () => IC(-1.6, .6, 1.6, 0, .1, .2) },
          ['doyun', '이제 시작이다.', () => closeup('doyun', 1.6, .5)],
        ], end() { dropProp(STORY.cig); toastHelp('<b>권총</b>을 얻었어요 · 뒷정리는 진 실장 쪽에서 한대요', 5); } },
      { t: 'until', text: '<b>노란 화살표</b>로 사무실에서 나가세요', fn: () => !INT.active && GAME.state === 'play' },
    ] },
  { // 2장 (옛 1장)
    id: 'm1', title: '다시, 잠실', hero: 'doyun', start: [-90, 686], at: [-92, 688], atYaw: Math.PI, clock: 10 * 60 + 30, reward: 0, keep: ['yujin'],
    desc: '5년 만의 출소. 서울동부지방법원 가정지원 앞에서, 유진이 기다리고 있다.',
    setup() { actor('yujin', -95, 684, 0); actor('min', -88.5, 684, 0); faceEach('min', 'doyun'); face('yujin', 'doyun'); mcar('compact', -76, 662.4, Math.PI / 2, { color: 0xf2d16b, key: 'ycar' }); STORY.ycar = STORY.mcars[0]; },
    steps: [
      { t: 'cut', lines: [
        { cam: [-80, 4, 668, -92, 3, 700], t: 2.2, snap: true, big: '서울동부지방법원 가정지원', small: '양육권 심리까지 D-30' },
        ['min', '출소 축하해요, 한도윤 씨. 축하는 여기까지고요.', () => two('min', 'doyun', 1)],
        ['min', '양육권 심리까지 30일. 판사가 보는 건 세 가지예요. 직업, 집, 깨끗한 기록.'],
        ['yujin', '서우는 지금 삼촌이 데리고 있어. 차정만 의원. ...서울시장 후보.'],
        ['doyun', '그 양반이 서우 후견인이라고? 애를 선거 포스터에 쓰겠다는 거잖아.'],
        ['min', '그러니까 조심하세요. 상대는 국회의원이에요. 사고 한 번이면 끝이에요.'],
        ['yujin', '학교 끝날 시간이야. 멀리서라도... 얼굴 보자.'],
      ], end() { who('min').goto = [-90, 712, 1.3]; who('yujin').follow = true; } },
      { t: 'getin', car: () => STORY.ycar, text: '<em>유진의 차</em>에 타세요 (차 근처에서 <b>타기</b>)' },
      { t: 'goto', x: -298, z: 472.4, r: 7, car: true, with: 'yujin', text: '<b>잠실초등학교</b>로 가세요 — 미니맵의 노란 길을 따라가요' },
      { t: 'cut', setup() { const P = PLAYER; const c = P.inCar; leaveCarNow(); if (c) { c.v = 0; c.x = -300; c.z = 472.4; c.yaw = Math.PI / 2; placeCar(c); } const y = who('yujin'); if (y.inCar) { const car = y.inCar; car.pas.splice(car.pas.indexOf(y), 1); y.inCar = null; } y.follow = false;
          respawnAt([-296, 466], Math.PI); y.x = -298.5; y.z = 466; y.yaw = Math.PI; placeChar(y);
          actor('seou', -292, 447, 0, { goto: [-293, 462, 1.6] }); const suv = mcar('suv', -262, 467.6, -Math.PI / 2, { color: 0x111111, key: 'chasuv' }); STORY.chasuv = suv; actor('guard', -268, 465, -Math.PI / 2); },
        lines: [
          { cam: [-284, 2.2, 470, -293, 1.2, 452], t: 2.6, snap: true },
          ['seou', '엄마!', null, () => { who('seou').goto = [-296, 464, 3]; }],
          ['yujin', '서우야...! 잘 지냈어? 밥은 잘 먹고?'],
          ['seou', '...저 아저씨는 누구야?', null, () => { face('seou', 'doyun'); }],
          ['doyun', '서우야. 아빠... 기억 안 나? 네가 네 살 때...'],
          ['guard', '서우야, 의원님 기다리신다. 타자.', null, () => { who('guard').goto = [-292, 465, 1.8]; }],
          ['doyun', '잠깐만요. 내 아들이에요.', null, () => face('doyun', 'guard')],
          ['guard', '법원 서류엔 그렇게 안 써 있던데요. 접근금지 신청 들어가기 싫으면 물러나시죠.', null, () => face('guard', 'doyun')],
          ['seou', '...안녕히 계세요.', null, () => { const s = who('seou'); s.goto = [-268, 466, 1.6]; }],
          { cam: [-280, 3, 476, -264, 1, 466], t: 3, fn() { } },
          ['yujin', '괜찮아. 30일이야. 30일만 버티면 돼.', () => two('yujin', 'doyun', -1)],
        ], end() { const s = who('seou'), g = who('guard'), suv = STORY.chasuv; for (const c of [s, g]) { c.goto = null; } suv.pas.push(s); s.inCar = suv; g.inCar = suv; suv.drv = g; suv.ai = 'goto'; suv.dest = MAP.spawn.campaign; suv.aiFn = fleeAI; suv.spd = 16; who('yujin').follow = true; } },
      { t: 'goto', x: 150, z: 565, r: 7, car: true, with: 'yujin', text: '유진을 태우고 <b>집</b>(석촌빌라)으로 가세요', carText: '<em>유진의 차</em>에 다시 타세요' },
      { t: 'cut', setup() { leaveCarNow(); const y = who('yujin'); if (y.inCar) { const car = y.inCar; car.pas.splice(car.pas.indexOf(y), 1); y.inCar = null; } y.follow = false; respawnAt([151.5, 576], 0); y.x = 148.5; y.z = 576; placeChar(y); faceEach('doyun', 'yujin'); },
        lines: [
          { cam: [156, 3.5, 566, 150, 4, 590], t: 2, snap: true },
          ['yujin', '302호. 월세 두 달 밀렸어. 직업부터 구해야 해.', () => two('yujin', 'doyun', 1)],
          ['doyun', '운전 말곤 할 줄 아는 게 없는데.'],
          ['yujin', '그럼 운전해. 이번엔 합법적으로.'],
          ['doyun', '...배달 대행 김 사장이 내일 새내 먹자골목으로 오래. 전과자도 받아준대.', null, () => { PLAYER.forceMode = 'phone'; }],
          ['yujin', '그래. 하나씩. 직업, 집, 깨끗한 기록.'],
        ] },
    ] },
  { // 2장
    id: 'm2', title: '첫 배달', hero: 'doyun', start: [-596, 52], at: [-596, 52], atYaw: 0, clock: 11 * 60 + 40, reward: 45000, after: '배달 3건 · 일당 지급',
    desc: '전과자도 받아준다는 배달 대행. 30분 안에 세 군데. 늦으면 일당은 없다.',
    setup() { actor('kim', -596, 57, Math.PI); STORY.bike = mcar('scooter', -602.4, 64, 0, { color: 0xd61f2b }); face('doyun', 'kim'); },
    steps: [
      { t: 'cut', lines: [
        ['kim', '자네가 한도윤이? 전과는 상관없어. 오토바이만 탈 줄 알면 돼.', () => two('kim', 'doyun', 1)],
        ['kim', '세 군데야. 리센츠 정문, 석촌호수, 그리고 석촌건설. 늦으면 일당 없어.'],
        ['doyun', '시간이면 충분해요. 잠실 길은 눈 감고도 다녀요.'],
        ['kim', '말은 다들 그렇게 하지. 가 봐!'],
      ] },
      { t: 'getin', car: () => STORY.bike, text: '<em>배달 스쿠터</em>에 타세요' },
      { t: 'timer', time: 270, label: '⏱', fail: '배달 시간 초과 — 일당 날아감' },
      { t: 'goto', x: -315, z: -10, r: 7, car: true, text: '첫 번째 배달: <b>리센츠 정문</b>', carText: '스쿠터에 다시 타세요', onArrive() { addMoney(15000); sfx('cash'); toastHelp('배달 완료 +₩15,000 · "수고하세요~"', 2.5); } },
      { t: 'goto', x: 150, z: 354, r: 7, car: true, text: '두 번째 배달: <b>석촌호수</b> 산책로', carText: '스쿠터에 다시 타세요', onArrive() { addMoney(15000); sfx('cash'); toastHelp('배달 완료 +₩15,000 · 별점 ★★★★★', 2.5); } },
      { t: 'fn', fn() { actor('oh', 414, 283, Math.PI / 2); goons([[413, 276, Math.PI / 2], [411, 287, Math.PI / 2], [408, 280, Math.PI / 2]], 'fist', { hp: 60 }); STORY.group.forEach((e, i) => { e.st = 'idle'; e.notice = 0; STORY.actors['goon' + i] = e; e.castId = 'goon'; }); } },
      { t: 'goto', x: 424, z: 280, r: 6, car: true, text: '세 번째 배달: <b>석촌건설</b> 앞', carText: '스쿠터에 다시 타세요', onArrive() { STORY.clearTimer(); addMoney(15000); } },
      { t: 'cut', setup() { leaveCarNow(); respawnAt([419, 280], -Math.PI / 2); faceEach('oh', 'doyun'); },
        lines: [
          { cam: [425, 2.4, 286, 412, 1.4, 280], t: 1.8, snap: true },
          ['oh', '어이, 한도윤이. 출소했다는 소식은 들었는데... 배달부야?'],
          ['doyun', '오 형사님. 아직도 마 사장 개 노릇 하세요?'],
          ['oh', '말조심해. 마 사장님이 너 보고 싶어 하셔. 근데 오늘은... 인사만 하자고.'],
          ['goon0', '형님, 이 새끼 손 좀 봐줄까요?'],
          ['oh', '적당히. 얼굴은 건드리지 마. 판사님 보셔야 하니까.', null, () => { who('oh').goto = [370, 280, 1.4]; }],
        ], end() { STORY.group.forEach(e => { e.st = 'alert'; }); const o = who('oh'); o.blip = false; } },
      { t: 'kill', text: '<i>조직원들</i>을 때려눕히세요 (주먹 · 3번째 공격은 발차기)', left: true },
      { t: 'say', lines: [['doyun', '...배달 첫날부터 이게 뭐냐.'], ['@yujin', '도윤, 어디야? 배달 끝났으면 들어와. 저녁 했어.'], ['doyun', '응. 금방 갈게. 오늘... 마 사장 쪽 사람 만났어.']], wait: true },
    ] },
  { // 3장
    id: 'm3', title: '마 사장', hero: 'doyun', start: [-860, -14], at: [-860, -18], atYaw: Math.PI, clock: 19 * 60, reward: 3000000, after: '마 사장의 "선물"',
    desc: '잠실야구장 주차장. 석촌파 두목이자 석촌건설 대표, 마상철이 도윤을 불렀다.',
    setup() { actor('ma', -861, -26, 0); actor('oh', -858, -27.5, 0); actor('guard', -864, -22, 0, { key: 'g1' }); face('doyun', 'ma'); },
    steps: [
      { t: 'cut', lines: [
        { cam: [-850, 3.2, -14, -861, 1.2, -26], t: 2, snap: true },
        ['ma', '도윤아, 5년 만이다. 살 빠졌네. 콩밥이 맛있었냐?', () => two('ma', 'doyun', 1)],
        ['doyun', '용건만 하시죠, 마 사장님.'],
        ['ma', '양육권 소송한다며. 판사가 뭘 보는지 알지? 경찰 기록. 그 기록은 오 형사가 쓰는 거고.'],
        ['oh', '깨끗하게 써줄 수도 있고, 더럽게 쓸 수도 있지.'],
        ['ma', '딱 한 번만 운전해. 방이동에서 물건 실은 승합차 받아서 여기까지. 옛날처럼.'],
        ['doyun', '...이번 한 번입니다.'],
        ['ma', '그럼. 한 번이지. 다들 그렇게 말하더라.'],
      ], end() { for (const k of ['ma', 'oh', 'g1']) who(k).goto = [-850, -90, 1.4]; STORY.van = mcar('van', 617.6, 205, 0, { color: 0x1f2f4f }); STORY.van.blip = '#4aa8ff'; } },
      { t: 'goto', x: 617.6, z: 196, r: 8, text: '<b>방이동 먹자골목</b>으로 가서 승합차를 받으세요 (아무 차나 뺏어 타도 돼요)' },
      { t: 'getin', car: () => STORY.van, text: '<em>짐 실은 승합차</em>에 타세요', onIn() { setStars(2); sfx('star'); } },
      { t: 'say', lines: [['doyun', '경찰 매복?! 마 사장 이 영감이...!']] },
      { t: 'lose', text: '<i>경찰을 따돌리세요</i> — 골목으로 꺾고, 시야에서 벗어나요' },
      { t: 'goto', x: -840, z: -50, r: 9, car: true, clean: true, text: '승합차를 <b>잠실야구장 주차장</b>으로 가져가세요', carText: '<em>승합차</em>로 돌아가세요' },
      { t: 'cut', setup() { const v = STORY.van; if (v) { v.v = 0; } },
        lines: [
          ['@ma', '역시 잠실 최고의 드라이버야. 오 형사 기록은 걱정 마라. 300 넣었다.'],
          ['doyun', '...이게 마지막입니다.'],
          ['@ma', '그래그래. 마지막. 아, 그리고 도윤아— 네 처삼촌한테 안부 전해라.'],
          ['doyun', '...차정만?'],
        ] },
    ],
    fails(S) { if (S.van && S.van.wreck) return '승합차가 부서졌다'; } },
  { // 4장
    id: 'm4', title: '장부', hero: 'yujin', start: [148, 575], at: [148.5, 576], atYaw: 0, clock: 22 * 60 + 20, reward: 500000, keep: ['doyun'],
    desc: '5년 전, 유진은 석촌파의 장부를 썼다. 그 장부엔 지금도 누군가의 이름이 적혀 있을 것이다.',
    setup() { actor('doyun', 151.5, 576, 0); faceEach('yujin', 'doyun'); STORY.ycar = mcar('compact', 160, 562.6, Math.PI / 2, { color: 0xf2d16b }); },
    steps: [
      { t: 'cut', lines: [
        { cam: [156, 3, 568, 150, 2.5, 580], t: 1.6, snap: true },
        ['yujin', '마 사장이 준 돈이야? 300만 원?', () => two('yujin', 'doyun', 1)],
        ['doyun', '서우 데려오려면 방도 하나 더 있어야 하고...'],
        ['yujin', '도윤. 그 사람은 공짜로 기록을 지워주지 않아. 5년 전에 그 장부를 쓴 게 나야.'],
        ['yujin', '석촌건설 장부엔 삼촌 이름도 있을 거야. 재개발 허가, 선거 자금... 그거면 판사도 우리 말을 들어.'],
        ['doyun', '혼자 가겠다고? 위험해.'],
        ['yujin', '장부는 내가 제일 잘 찾아. 당신은 여기 있어. 전과자 둘이 같이 잡히면 서우는 끝이야.'],
      ], end() { giveWeapon(PLAYER, 'pistol', 48); holdWeapon(PLAYER, 'pistol'); toastHelp('<b>권총</b> 획득 · 우클릭/조준 버튼으로 조준, 좌클릭/공격으로 발사', 5); } },
      { t: 'fn', fn() { goons([[400, 276, -Math.PI / 2], [400, 285, -Math.PI / 2], [372, 274, Math.PI / 2], [360, 286, Math.PI / 2], [345, 279, Math.PI / 2]], 'pistol', { hp: 65, acc: .3, notice: 22 }); STORY.group[4].wep = 'smg'; holdWeapon(STORY.group[4], 'smg'); } },
      { t: 'goto', x: 424, z: 280, r: 8, text: '<b>석촌건설</b>로 가세요 (밤이라 경비가 적어요)' },
      { t: 'kill', text: '<i>경비원</i>을 처리하세요', left: true },
      { t: 'collect', x: 336, z: 280, text: '사무실 앞 금고에서 <b>장부</b>를 챙기세요', got: '석촌건설 비밀 장부 획득!' },
      { t: 'lose', stars: 2, text: '<i>추격을 따돌리세요</i> — 석촌파 차량과 경찰이 몰려와요', spawn() { gangCarNear(3, 80, 160); }, more: 25, max: 2 },
      { t: 'goto', x: 150, z: 565, r: 8, clean: true, text: '<b>집</b>으로 돌아가세요' },
      { t: 'cut', setup() { leaveCarNow(); respawnAt([148.5, 576], 0); const d = who('doyun'); d.x = 151.5; d.z = 576; placeChar(d); faceEach('yujin', 'doyun'); },
        lines: [
          ['yujin', '찾았어. "신잠실 MICE — 차 의원 지분 30%". 선거 자금은 석촌건설 하청 쪼개기로 세탁했어.', () => two('yujin', 'doyun', 1)],
          ['yujin', '그리고... 서우 후견인 신청 날짜가 재개발 발표 바로 다음 날이야.'],
          ['doyun', '서우를... 홍보용으로 데려간 거야?'],
          ['yujin', '"손자를 키우는 따뜻한 정치인." 지하철역 포스터 봤지? 거기 웃고 있는 애가 서우야.'],
          ['doyun', '...개자식.'],
        ] },
    ] },
  { // 5장
    id: 'm5', title: '불타는 5단지', hero: 'doyun', start: [330, -14], at: [330, -12], atYaw: Math.PI, clock: 2 * 60 + 10, reward: 800000, after: '박영감 구출',
    desc: '재건축에 동의하지 않은 주공5단지 세대에 불이 났다. 어릴 적 도윤을 거둬 먹이던 박영감이 아직 안에 있다.',
    setup() { STORY.fires = [[300, 14, -460], [362, 18, -330], [280, 10, -205], [395, 8, -420]]; },
    steps: [
      { t: 'say', lines: [['@park', '도윤이냐... 콜록... 놈들이 불을 질렀어! 동의서 안 낸 집만 골라서...'], ['doyun', '영감님! 지금 가요. 거기 계세요!']] },
      { t: 'fn', fn() { const tr = mcar('truck', 300, -271.5, Math.PI / 2, { color: 0xdadada }); STORY.truck = tr; goons([[318, -271, -Math.PI / 2], [330, -272, -Math.PI / 2], [345, -270.5, -Math.PI / 2], [290, -272.5, Math.PI / 2], [360, -272, -Math.PI / 2]], 'bat', { hp: 70 }); STORY.group[1].wep = 'pistol'; holdWeapon(STORY.group[1], 'pistol'); STORY.group[3].wep = 'pistol'; holdWeapon(STORY.group[3], 'pistol'); giveWeapon(PLAYER, 'bat', 0); actor('park', 398, -271.5, -Math.PI / 2, { act: 'cower' }); } },
      { t: 'goto', x: 255, z: -271.5, r: 8, text: '<b>주공5단지</b> 안으로 들어가세요 (불 난 단지)' },
      { t: 'kill', text: '<i>방화범들</i>을 처리하세요', left: true },
      { t: 'fn', fn() { const tr = STORY.truck; const d = spawnEnemy(tr.x, tr.z, 'pistol', { hp: 60 }); d.inCar = tr; tr.drv = d; tr.ai = 'goto'; tr.aiFn = fleeAI; tr.spd = 26; toastHelp('기름 실은 <b>트럭</b>이 도망쳐요!'); } },
      { t: 'destroy', car: () => STORY.truck, text: '도망치는 <i>기름 트럭</i>을 부수세요 (총 · 들이받기)', failText: '트럭을 놓쳤다' },
      { t: 'goto', x: 395, z: -271.5, r: 3, text: '<b>박영감</b>에게 가세요' },
      { t: 'cut', setup() { leaveCarNow(); faceEach('doyun', 'park'); who('park').act = 'idle'; },
        lines: [
          ['park', '콜록... 도윤아... 저놈들 석촌건설 차였어. 오 형사 놈이 망보고 있더라.', () => two('park', 'doyun', 1)],
          ['doyun', '말씀 마세요. 병원 가요. 숨 쉬세요, 천천히.'],
        ], end() { const p = who('park'); p.follow = true; STORY.rescue = mcar('sedan', 262, -271.5, -Math.PI / 2, { color: 0xdadada }); STORY.rescue.blip = '#4aa8ff'; } },
      { t: 'timer', time: 150, label: '🫁', fail: '박영감이 연기를 너무 마셨다' },
      { t: 'goto', x: 935, z: -425, r: 8, car: true, with: 'park', text: '박영감을 <b>서울아산병원</b>으로! (차를 타요 — 근처에 세단이 있어요)', carText: '차를 구하세요 (근처 <em>세단</em>이나 아무 차나 뺏어요)' },
      { t: 'cut', setup() { STORY.clearTimer(); leaveCarNow(); const p = who('park'); if (p.inCar) { const c = p.inCar; c.pas.splice(c.pas.indexOf(p), 1); p.inCar = null; } p.follow = false; respawnAt([933, -424], Math.PI); p.x = 937; p.z = -424; placeChar(p); faceEach('doyun', 'park'); },
        lines: [
          ['park', '고맙다... 도윤아, 이거 받아라. 놈들 트럭에서 떨어진 거다.', () => two('park', 'doyun', -1)],
          ['doyun', '"5단지 미동의 세대 정리 — 현장 확인 오경수." ...오 형사 사인이네.'],
          ['park', '네 아버지도 이 동네서 그렇게 쫓겨났어. 너만큼은... 그 바닥 떠나라.'],
        ] },
    ],
    fails(S) { const p = S.actors.park; if (p && p.dead) return '박영감이 죽었다'; if (S.rescue && S.rescue.wreck && PLAYER.inCar === S.rescue) return '차가 부서졌다'; } },
  { // 6장
    id: 'm6', title: '기자', hero: 'yujin', start: [620, 40], at: [620, 40], atYaw: 0, clock: 20 * 60 + 30, reward: 600000, keep: [],
    desc: '서울탐사일보 백승호. 1년째 차정만과 석촌건설을 파고 있는 기자. 유진은 장부 사본을 들고 방이동으로 간다.',
    setup() { actor('baek', 627.5, 112, -Math.PI / 2); STORY.ycar = mcar('compact', 617.6, 30, 0, { color: 0xf2d16b }); STORY.ohcar = mcar('sedan', 622.4, 200, Math.PI, { color: 0x1c1c1c }); },
    steps: [
      { t: 'goto', x: 624, z: 112, r: 2.5, text: '<b>백승호 기자</b>를 만나세요 (호프집 앞)' },
      { t: 'cut', setup() { faceEach('yujin', 'baek'); },
        lines: [
          ['baek', '차유진 씨? 백승호, 서울탐사일보. 차정만-석촌건설 건, 1년째 파고 있어요.', () => two('baek', 'yujin', 1)],
          ['yujin', '장부 사본이에요. 지분 30%, 후견인 신청 날짜, 5단지 방화 지시서까지.'],
          ['baek', '이거면... 이거면 기사 나갑니다. 근데 원본이 있어야 데스크가—'],
          { fn() { sfx('pistol', 620, 160, 1); actor('oh', 622, 150, Math.PI); }, t: .6 },
          ['oh', '백 기자님, 취재는 거기까지.', [628, 2, 128, 622, 1.4, 150]],
          ['yujin', '오경수...!', null, () => { who('baek').act = 'cower'; }],
        ], end() { const o = who('oh'); o.goto = [622.4, 196, 4]; } },
      { t: 'defend', who: 'baek', time: 50, text: '<i>백 기자를 지키세요!</i>', spawn() { giveWeapon(PLAYER, 'pistol', 48); if (PLAYER.wep === 'fist') holdWeapon(PLAYER, 'pistol'); const L = goons([[617, 165, Math.PI], [624, 172, Math.PI], [616, 60, 0], [625, 55, 0]], 'pistol', { st: 'alert', hp: 60, acc: .35 }); L.forEach((e, i) => { if (i % 2) e.target = who('baek'); }); return L; },
        waves: [18], wave() { const L = goons([[619, 185, Math.PI], [622, 40, 0], [626, 190, Math.PI]], 'smg', { st: 'alert', hp: 60, acc: .3 }); L[0].target = who('baek'); return L; } },
      { t: 'cut', setup() { const o = who('oh'); const c = STORY.ohcar; if (o.inCar !== c) { o.goto = null; o.x = c.x + 1.5; o.z = c.z; } c.pas = []; c.drv = o; o.inCar = c; c.ai = 'goto'; c.aiFn = fleeAI; c.dest = [-290, 562]; c.spd = 24; o.blip = false; },
        lines: [
          ['baek', '저, 저는 기사 쓸게요! 원본... 원본 꼭 가져와요!', null, () => { who('baek').act = 'idle'; who('baek').goto = [640, 112, 5]; }],
          ['yujin', '오경수가 도망가. 어디로 가는지 봐야 해.', null],
        ] },
      { t: 'follow', car: () => STORY.ohcar, text: '<i>오경수</i>의 차를 따라가세요 (너무 붙지 마요)', max: 160, tooClose: true },
      { t: 'cut', setup() { const o = who('oh'); const c = STORY.ohcar; c.v = 0; c.drv = null; o.inCar = null; exitToFoot(c, o); o.g.rotation.set(0, 0, 0); o.act = 'phone'; o.x = -290; o.z = 572; o.yaw = 0; placeChar(o); },
        lines: [
          { cam: [-276, 3, 552, -290, 1.6, 572], t: 1.8, snap: true },
          ['oh', '마 사장님. 기자가 장부 사본을 갖고 있습니다. ...원본은 유진이가.', 'keep'],
          ['oh', '...예. 애를 데려오면 되죠. 선거 끝날 때까지만 숨겨두면.', 'keep'],
          ['yujin', '애를...? 서우를 데려간다고?!'],
        ] },
    ],
    fails(S) { const b = S.actors.baek; if (b && b.dead) return '백승호가 죽었다'; } },
  { // 7장
    id: 'm7', title: '석촌호수의 밤', hero: 'doyun', start: [151.5, 575], at: [151.5, 576], atYaw: 0, clock: 23 * 60 + 30, reward: 1000000, keep: ['yujin'], after: '서우 구출',
    desc: '자정, 석촌호수. 마 사장이 서우를 데려갔다. 장부 원본과 맞바꾸자고 한다.',
    setup() { actor('yujin', 148.5, 576, 0); faceEach('yujin', 'doyun'); STORY.dcar = mcar('suv', 160, 562.6, Math.PI / 2, { color: 0x3b3b3b }); },
    steps: [
      { t: 'cut', lines: [
        ['yujin', '학교 앞에서 서우가 사라졌대. 삼촌 쪽 경호원도 몰랐대. ...아니, 모른 척하는 거야.', () => two('yujin', 'doyun', 1)],
        ['@ma', '도윤아. 기자한테 준 거, 원본은 어딨냐? 석촌호수, 자정. 원본 가져와. 애는 잘 있다.', null, () => { PLAYER.forceMode = 'phone'; sfx('phone'); }],
        ['doyun', '서우 털끝 하나라도 건드리면... 마 사장, 당신 진짜 끝이야.'],
        ['yujin', '원본은 내가 갖고 있어. 내가 갈게.'],
        ['doyun', '같이 가. 당신은 호수 건너편 길에서 엄호해. 소총 쏠 줄 알지?'],
        ['yujin', '...5년 전에 당신이 가르쳐줬잖아.'],
      ], end() { PLAYER.forceMode = null; who('yujin').g.visible = false; const v = mcar('van', 215, 185, Math.PI / 2, { color: 0x1f2f4f }); STORY.van = v; actor('oh', 208, 188.5, -Math.PI / 2); actor('seou', 213, 189.5, -Math.PI / 2, { act: 'cower' }); goons([[198, 190, -Math.PI / 2], [222, 190, -Math.PI / 2], [205, 177, -Math.PI / 2], [220, 176, -Math.PI / 2]], 'smg', { hp: 70, acc: .3, notice: 10 }); } },
      { t: 'goto', x: 182, z: 185, r: 6, car: true, text: '<b>석촌호수</b> 북쪽 길로 가세요', carText: '차를 타세요' },
      { t: 'cut', setup() { leaveCarNow(); respawnAt([196, 186], Math.PI / 2); faceEach('oh', 'doyun'); actor('yujin', 128, 176, Math.PI / 2); giveWeapon(HEROES.yujin, 'rifle', 120); holdWeapon(HEROES.yujin, 'rifle'); },
        lines: [
          { cam: [190, 3.5, 194, 212, 1.2, 186], t: 1.8, snap: true },
          ['seou', '아빠!!'],
          ['oh', '원본.'],
          ['doyun', '애부터.'],
          ['oh', '이 바닥 룰 알잖아, 한도윤. 물건 먼저, 사람은 나중—'],
          ['@yujin', '도윤, 숙여!', [120, 3, 170, 210, 1.4, 186]],
        ], end() { STORY.group.forEach(e => { e.st = 'alert'; e.target = HEROES.doyun; }); } },
      { t: 'switch', to: 'yujin', auto: true },
      { t: 'kill', text: '<i>서우 주변 조직원</i>을 저격하세요 (조준 후 발사 · 서우는 맞히지 마요)', left: true },
      { t: 'fn', fn() { const o = who('oh'), s = who('seou'), v = STORY.van; o.goto = null; s.act = 'cower'; v.drv = o; o.inCar = v; v.pas.push(s); s.inCar = v; v.ai = 'goto'; v.aiFn = fleeAI; v.spd = 28; v.hp = 220; v.S = Object.assign({}, v.S, { hp: 220 }); toastHelp('오경수가 서우를 태우고 도망쳐요!'); } },
      { t: 'switch', to: 'doyun', auto: true },
      { t: 'destroy', car: () => STORY.van, disable: true, text: '<i>승합차</i>를 멈추세요! (타이어와 엔진을 쏘거나 들이받기 — 너무 세게 부수면 서우가 위험해요)', lose: 300, failText: '서우를 놓쳤다' },
      { t: 'cut', setup() { const v = STORY.van, s = who('seou'), o = who('oh'); v.v = 0; v.pas = []; s.inCar = null; exitToFoot(v, s); s.g.rotation.set(0, 0, 0); s.act = 'idle'; v.drv = null; o.inCar = null; exitToFoot(v, o); o.g.rotation.set(0, 0, 0); o.act = 'hands'; leaveCarNow(); respawnAt([s.x + 1.5, s.z + 1], 0); faceEach('doyun', 'seou'); },
        lines: [
          ['seou', '아빠!!', null, () => { who('seou').act = 'hug'; PLAYER.forceMode = 'hug'; }],
          ['doyun', '괜찮아. 괜찮아, 서우야. 아빠 왔어.'],
          ['seou', '그 아저씨가... 할아버지가 시켰대. 선거 끝날 때까지 나 숨겨두라고...'],
          ['doyun', '...차정만이.'],
          ['oh', '한도윤... 이거 끝 아니다. 마 사장님은 내일 종합운동장 유세에—', null, () => { who('oh').act = 'hands'; }],
          { fn() { const o = who('oh'); o.goto = [o.x + 30, o.z, 6]; o.act = 'idle'; }, t: 1 },
        ], end() { const s = who('seou'); s.act = 'idle'; s.follow = true; PLAYER.forceMode = null; } },
      { t: 'goto', x: 150, z: 565, r: 8, car: true, with: 'seou', text: '서우를 데리고 <b>집</b>으로 가세요', carText: '차를 구하세요' },
      { t: 'cut', setup() { leaveCarNow(); const s = who('seou'); if (s.inCar) { const c = s.inCar; c.pas.splice(c.pas.indexOf(s), 1); s.inCar = null; } s.follow = false; respawnAt([151.5, 576], 0); s.x = 150; s.z = 577.5; actor('yujin', 148.5, 576, 0); placeChar(s); faceEach('yujin', 'seou'); face('doyun', 'seou'); },
        lines: [
          ['yujin', '서우야!', null, () => { who('yujin').act = 'hug'; who('seou').act = 'hug'; }],
          ['seou', '엄마... 우리 이제 같이 살아?'],
          ['yujin', '내일. 내일 판사님이 정해 주실 거야. 그 전에... 엄마 아빠가 할 일이 하나 남았어.'],
        ], end() { const s = who('seou'); s.goto = [150, 590, 1.4]; } },
    ],
    fails(S) { const s = S.actors.seou; if (s && s.dead) return '서우가 다쳤다'; if (S.van && S.van.wreck && S.actors.seou && S.actors.seou.inCar === S.van) return '승합차가 터졌다 — 서우가 타고 있었다'; } },
  { // 8장
    id: 'm8', title: '양육권', hero: 'yujin', start: [148.5, 575], at: [148.5, 576], atYaw: 0, clock: 11 * 60 + 20, reward: 5000000, after: '한서우 양육권 확정',
    desc: '선거 전날. 차정만은 종합운동장에서 마지막 유세를 한다. 오후 3시, 가정법원 심리. 오늘 모든 게 끝난다.',
    setup() { actor('doyun', 151.5, 576, 0); faceEach('yujin', 'doyun'); STORY.ycar = mcar('compact', 160, 562.6, Math.PI / 2, { color: 0xf2d16b }); },
    steps: [
      { t: 'cut', lines: [
        ['@baek', '기사 정오에 나갑니다. 차정만이 유세에서 마상철 손을 들어줄 때, 중계 화면에 원본을 띄울 거예요.', () => two('yujin', 'doyun', 1)],
        ['@min', '오후 3시 심리예요. 그 전에 사고 나면 끝이에요. 둘 다 무사히 와요.'],
        ['yujin', '원본은 내가 들고 갈게. 백 기자 중계차까지.'],
        ['doyun', '마 사장은 내가 맡을게. 서우는 민 변호사가 법원에 데려가기로 했어.'],
        ['yujin', '도윤. ...깨끗한 기록, 기억해.'],
      ], end() { who('doyun').g.visible = false; } },
      { t: 'getin', car: () => STORY.ycar, text: '<em>유진의 차</em>에 타세요' },
      { t: 'timer', time: 200, label: '📡', fail: '중계 시간을 놓쳤다' },
      { t: 'fn', fn() { gangCarNear(3, 100, 170); setTimeout(() => { if (STORY.active) gangCarNear(2, 100, 170); }, 20000); const bv = mcar('van', -840, -58, 0, { color: 0xeeeeee }); STORY.bvan = bv; actor('baek', -836.5, -52, 0); actor('ma', -826, -44, -Math.PI / 2); actor('cha', -823, -44, -Math.PI / 2); } },
      { t: 'goto', x: -842, z: -48, r: 8, car: true, text: '석촌파를 뚫고 <b>종합운동장</b> 중계차로 원본을 가져가세요', carText: '차를 타세요' },
      { t: 'cut', setup() { STORY.clearTimer(); clearEnemies(); STORY.chasers.forEach(c => { c.ai = 'parked'; c.drv = null; c.pas = []; }); leaveCarNow(); respawnAt([-839, -49], Math.PI); faceEach('yujin', 'baek'); face('ma', 'cha'); face('cha', 'ma'); },
        lines: [
          ['baek', '들어갑니다. 3, 2, 1...', () => two('baek', 'yujin', 1)],
          { cam: [-834, 2.5, -38, -824.5, 1.6, -44], t: 1, snap: true },
          ['cha', '여러분! 신잠실 MICE는 잠실의 미래입니다! 그리고 오늘, 이 일을 함께할 석촌건설 마상철 대표님을—'],
          { big: '속보', small: '"차정만 후보, 석촌건설 지분 30%… 주공5단지 방화 지시 정황"', col: '#ff4040', t: 3.2 },
          ['cha', '...이게 무슨... 끄세요! 화면 끄라고!'],
          ['ma', '...차 의원님. 이건 제 얘기가 아니라 의원님 얘기네요.', null, () => { who('ma').goto = [-812, -56, 6]; }],
          ['yujin', '도윤! 마 사장이 도망가!'],
        ], end() { const m = who('ma'); m.goto = null; const sc = mcar('sports', -812, -60, Math.PI / 2, { color: 0xd61f2b }); STORY.macar = sc; m.x = sc.x; m.z = sc.z; sc.drv = m; m.inCar = sc; m.god = true; sc.ai = 'goto'; sc.aiFn = fleeAI; sc.spd = 34; sc.hp = 260; sc.S = Object.assign({}, sc.S, { hp: 260 }); m.blip = false; who('cha').act = 'hands'; } },
      { t: 'switch', to: 'doyun', auto: true },
      { t: 'fn', fn() { const P = PLAYER; const c = mcar('sports', -850, -10, Math.PI / 2, { color: 0x111111 }); respawnAt([-846, -14], Math.PI / 2); enterCar(c); giveWeapon(P, 'smg', 120); holdWeapon(P, 'smg'); setStars(0); GAME.noCops = true; } },
      { t: 'destroy', car: () => STORY.macar, text: '<i>마 사장</i>의 빨간 스포츠카를 멈추세요! (운전 중 공격 = 창밖으로 사격)', lose: 360, failText: '마 사장을 놓쳤다' },
      { t: 'fn', fn() { const c = STORY.macar, m = who('ma'); if (m && !m.dead) { m.god = false; if (m.inCar) { c.drv = null; m.inCar = null; exitToFoot(c, m); m.g.rotation.set(0, 0, 0); } const i = PEDS.indexOf(m); if (i >= 0) PEDS.splice(i, 1); m.ai = null; Object.assign(m, { enemy: true, hp: 260, accuracy: .5, st: 'alert', keep: 9, strafe: 1 }); holdWeapon(m, 'smg'); m.ammo = null; ENEMIES.push(m); bubble(m, '도윤아!! 너도 결국 이쪽 사람이야!', 3); } } },
      { t: 'kill', text: '<i>마상철</i>을 끝내세요', list: null, spawn() { return [who('ma')]; }, markFirst: true },
      { t: 'cut', setup() { GAME.noCops = false; clearWanted(); leaveCarNow(); const m = who('ma'); face('doyun', m); },
        lines: [
          ['ma', '도윤아... 너도... 결국... 이 바닥 사람이야...', null, () => { }],
          ['doyun', '아니요. 난 아빠예요.'],
          ['@yujin', '도윤, 2시 40분이야! 법원! 지금!'],
        ] },
      { t: 'timer', time: 170, label: '⚖', fail: '심리에 늦었다' },
      { t: 'goto', x: -90, z: 664, r: 9, clean: true, text: '<b>서울동부지방법원 가정지원</b>으로! 3시 심리', carText: '차를 구하세요' },
      { t: 'cut', setup() { STORY.clearTimer(); leaveCarNow(); respawnAt([-92, 688], Math.PI); actor('yujin', -95, 686, Math.PI); actor('seou', -93.5, 690, Math.PI); actor('min', -88.5, 684, 0); faceEach('min', 'doyun'); GAME.clock = 15 * 60 + 40; },
        lines: [
          { cam: [-82, 5, 670, -90, 8, 705], t: 2.4, snap: true, big: '양육권 심리', small: '서울동부지방법원 가정지원 · 오후 3시', col: '#f4c542' },
          ['@judge', '...피청구인 차정만의 후견인 지위를 정지하고, 미성년자 한서우의 친권자 및 양육자로 청구인 차유진, 한도윤을 지정한다.', [-82, 5, 670, -90, 8, 705]],
          ['min', '축하해요. 이번엔 진짜로.', () => two('min', 'doyun', 1)],
          ['seou', '이제... 집에 가?'],
          ['yujin', '응. 우리 집.', null, () => { who('yujin').act = 'hug'; who('seou').act = 'hug'; }],
        ] },
      { t: 'cut', setup() { fade(true); setTimeout(() => fade(false), 700); GAME.clock = 18 * 60 + 35; respawnAt([150, 189.5], Math.PI / 2); actor('yujin', 147.5, 189.5, Math.PI / 2); actor('seou', 149, 191, Math.PI / 2, { act: 'idle' }); for (const k of ['doyun', 'yujin', 'seou']) { const c = who(k); if (c !== PLAYER) c.goto = [c.x + 40, c.z, 1.2]; } PLAYER.forceMode = null; },
        lines: [
          { cam: [175, 2.4, 186, 150, 1.4, 191], t: 2.5, snap: true },
          ['doyun', '서우야, 아빠 이제 진짜 배달 일 한다. 합법적으로.', [178, 2, 184, 160, 1.3, 190]],
          ['seou', '아빠 오토바이 태워줘!'],
          ['yujin', '헬멧부터 써.'],
          { cam: [190, 30, 300, 150, 60, 92], t: 4, big: 'STA 3', small: '잠실 · 끝', col: '#f4c542' },
        ] },
    ],
    fails(S) { if (S.ycar && S.ycar.wreck && PLAYER.inCar === S.ycar && S.si < 6) return '차가 부서졌다 — 원본이 불탔다'; } },
];
// 마지막 장의 주인공(도윤)이 걸어가는 동안 따라가도록
function credits() { const el = $('chap'); $('chN').textContent = 'STA 3 · 잠실'; $('chT').textContent = '감사합니다'; $('chD').innerHTML = '한도윤 · 차유진 · 한서우<br>차정만 · 마상철 · 오경수 · 민지혜 · 백승호 · 박영감<br><br>이야기는 끝났지만 잠실은 계속돼요. 자유롭게 돌아다니세요!'; el.classList.add('on'); GAME.state = 'chap'; setTimeout(() => { el.classList.remove('on'); GAME.state = 'play'; }, 6500); }
