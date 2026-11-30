'use strict';
/* ===================== STA 3 · 메인 =====================
   플레이어(걷기 · 달리기 · 점프 · 수영 · 주먹 · 총 · 차 뺏기 · 운전) · 카메라 · HUD · 낮밤 · 저장 · 화면들 */
let PLAYER = { x: 0, z: 0, y: 0, dead: false, inCar: null, car: null, weps: ['fist'], ammo: {}, an: {}, isPlayer: true, sp: 0 }; // 시작 전 임시
const HERO_SPEC = {
  doyun: { cast: 1, face: { w: .98, jaw: 1.2, chin: 1.35, nose: 1.15, noseLen: 1.1, eyeS: .92, eyeH: .78, brow: 1.4, browT: 1.25, browA: .5, cheek: 1, hollow: .5, ear: 1.05 }, shW: 1.08, topStyle: 'tank', top: 0xf4f4f0, tattoo: 'sleeve', chain: true, pants: 0x1c1c1f, jeans: false, hairStyle: 'buzz', hair: 0x111111, skin: 0xc99872, beard: 'goatee', muscle: .9, h: 1.04, shoes: 0xeeeeee, sneaker: true, sneakerC: '#111111' },
  yujin: { cast: 1, female: true, face: { w: .93, jaw: .86, chin: .8, nose: .95, noseW: .9, eyeS: 1.05, eyeH: 1.05, eyeTilt: .1, dbl: false, lid: 1.4, browArch: .7, browA: .3, cheek: .5, lipW: .95, lipT: 1.1, mole: -1 }, lip: '#9e3b4a', hipW: 1.05, topStyle: 'jacket', leather: true, top: 0x8d1f1f, inner: 0x222222, pants: 0x1f1f22, hairStyle: 'pony', hair: 0x2b211c, skin: 0xe8c3a0, shoes: 0x1c1c1c },
};
const HERO_NAME = { doyun: '한도윤', yujin: '차유진' };
const HEROES = {}; let HERO = 'doyun';
const CAM = { yaw: Math.PI, pitch: .22, dist: 4.3, manualT: 0, x: 0, y: 5, z: 0, fov: 62, lock: null, shake: 0 };
const UI = { money: 0, shownMoney: 0, areaName: '', areaT: 0, vehT: 0, radioT: 0, helpT: 0, subT: 0, hudT: 0, route: null, routeT: 0, waypoint: null };

function makeHero(id) {
  const c = makeChar(HERO_SPEC[id]); Object.assign(c, { isPlayer: true, id, castId: id, mission: true, name: HERO_NAME[id], weps: ['fist'], ammo: {}, wep: 'fist', hp: 100, armor: 0, onGround: true, sp: 0, vy: 0, atkCD: 0, fireCD: 0, reloadT: 0, combo: 0, comboT: 0, muscle: id === 'doyun' ? 1.25 : 1 });
  holdWeapon(c, 'fist'); c.g.visible = false; return c;
}
function setPlayer(id) { HERO = id; PLAYER = HEROES[id]; for (const k in HEROES) HEROES[k].isPlayer = HEROES[k] === PLAYER; PLAYER.ai = null; PLAYER.follow = false; PLAYER.goto = null; PLAYER.g.visible = true; $('whoN').textContent = PLAYER.name; }

/* ---------- 돈 · 알림 · 큰 글씨 ---------- */
function addMoney(v) { UI.money = Math.max(0, UI.money + v); if (v > 0) STATS.money += v; }
function toastHelp(html, sec) { const h = $('help'); h.innerHTML = html; h.style.opacity = 1; UI.helpT = sec || 4.5; }
let bigTO = null;
function showBig(text, color, small, sec) { const b = $('bigT'); b.className = /^mission /i.test(text) ? 'sa' + (/failed/i.test(text) ? ' fail' : '') : ''; b.innerHTML = text + (small ? `<small>${small}</small>` : ''); b.style.color = color || '#f4c542'; b.classList.add('on'); clearTimeout(bigTO); bigTO = setTimeout(() => b.classList.remove('on'), (sec || 3) * 1000); }
function setObj(html) { $('obj').innerHTML = html || ''; }
function setSub(html, sec) { $('sub').innerHTML = html || ''; UI.subT = sec || 0; }
function fade(on) { $('fade').style.opacity = on ? 1 : 0; }
const fmtWon = v => '₩' + Math.floor(v).toLocaleString('ko-KR');

/* ---------- 다침 · 죽음 · 체포 ---------- */
function hurtPlayer(dmg, by, kind) {
  const P = PLAYER; if (P.dead || GAME.cut || P.god || GAME.state !== 'play') return;
  if (P.inCar && kind === 'gun') dmg *= .55;
  if (P.armor > 0) { const a = Math.min(P.armor, dmg * .75); P.armor -= a; dmg -= a; }
  P.hp -= dmg; $('dmg').style.boxShadow = `inset 0 0 ${80 + dmg * 6}px rgba(200,0,0,${Math.min(.8, .25 + dmg / 40)})`; setTimeout(() => $('dmg').style.boxShadow = 'inset 0 0 120px rgba(200,0,0,0)', 160);
  if (kind !== 'car' && !P.inCar) { FX.blood(P.x, 1.3, P.z); if (Math.random() < .5) sfx('grunt', P.x, P.z, .6, P.spec.female ? 1.7 : 1); if (P.an.mode !== 'shoot' && P.an.mode !== 'punch') { P.an.mode = 'hit'; P.an.t = 0; } }
  shake(Math.min(.5, dmg / 40));
  if (P.hp <= 0) wasted(kind);
}
function respawnAt(pt, yaw) { const P = PLAYER; if (GAME.state !== 'load') d3Update(pt[0], pt[1], true); P.dead = false; P.hp = 100; P.x = pt[0]; P.z = pt[1]; P.y = 0; P.vx = P.vz = P.vy = 0; P.yaw = yaw || 0; P.an.mode = 'idle'; P.an.t = 0; P.g.rotation.set(0, 0, 0); P.arrestT = 0; CAM.yaw = P.yaw; placeChar(P); }
function leaveCarNow() { const P = PLAYER; if (!P.inCar) return; const c = P.inCar; if (c.eng) { c.eng.stop(); c.eng = null; } if (c.drv === P) c.drv = null; const i = c.pas.indexOf(P); if (i >= 0) c.pas.splice(i, 1); exitToFoot(c, P); P.inCar = P.car = null; P.g.rotation.set(0, 0, 0); hornOff(); }
function endDeath(isBust) {
  GAME.state = 'dying'; const P = PLAYER;
  setTimeout(() => { fade(true); setTimeout(() => {
    clearWanted(); clearEnemies(); if (STORY.active) STORY.fail(isBust ? '체포당했다' : '죽었다', true);
    leaveCarNow(); const pt = isBust ? MAP.spawn.police : MAP.spawn.hospital; respawnAt([pt[0] + rnd(-2, 2), pt[1] + (isBust ? -6 : 6)], isBust ? Math.PI : 0);
    const fee = Math.min(UI.money, isBust ? 1500000 : 1000000); addMoney(-fee);
    if (isBust) { P.weps = ['fist']; P.ammo = {}; holdWeapon(P, 'fist'); }
    GAME.clock = (GAME.clock + 360) % 1440; GAME.state = 'play'; fade(false);
    toastHelp(isBust ? `송파경찰서에서 풀려났다. 벌금 ${fmtWon(fee)}${P.weps.length > 1 ? '' : ' · 무기 압수'}` : `서울아산병원. 치료비 ${fmtWon(fee)}`, 5);
  }, 900); }, 3200);
}
function wasted() { const P = PLAYER; if (P.dead) return; P.dead = true; P.hp = 0; if (P.inCar) { /* 차 안에서 죽으면 */ } P.an.mode = 'dead'; P.an.t = 0; P.an.fall = 1; sfx('wasted'); showBig('사망', '#c0392b', 'WASTED', 3.2); hornOff(); endDeath(false); }
function busted() { const P = PLAYER; if (P.dead || GAME.state !== 'play') return; P.dead = true; P.an.mode = 'hands'; sfx('fail'); showBig('체포', '#4aa8ff', 'BUSTED', 3.2); hornOff(); endDeath(true); }

/* ---------- 조준 대상 고르기 ---------- */
function hostile(c) { return c.enemy || (c.cop && WANTED.stars > 0) || (c.ped && c.st === 'fight'); }
function findTarget(P, range, cone, any) {
  let best = null, bs = 1e9; const list = [...ENEMIES, ...WANTED.cops, ...PEDS]; for (const c of list) { if (c.dead || c.gone || c === P || c.inCar && !c.enemy && !c.cop) continue; if (c.mission && !c.enemy) continue;
    const dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz); if (d > range) continue; const a = Math.abs(wrapA(Math.atan2(dx, dz) - (P.inCar ? CAM.yaw : P.yaw))); if (a > cone) continue;
    const h = hostile(c); if (!h && !any) continue; if (rayBlocked(P.x, P.z, c.x, c.z, 1.4) != null) continue; const s = d + a * 12 - (h ? 30 : 0); if (s < bs) { bs = s; best = c; } }
  return best;
}

/* ---------- 걷기 · 싸우기 ---------- */
let hornLoop = null, hornT = 0;
function hornOff() { if (hornLoop) { hornLoop.set(0); const h = hornLoop; setTimeout(() => h.stop(), 120); hornLoop = null; } }
// 컷신에서 주인공을 정해진 곳으로 걷게 (끌고 가기 등)
function walkToUpdate(P, dt) { const [tx, tz, spd] = P.walkTo; const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz); const A = P.an; let sp = 0;
  if (d > .15) { sp = Math.min(spd || 1.5, d / dt); P.yaw += wrapA(Math.atan2(dx, dz) - P.yaw) * Math.min(1, dt * 10); P.x += dx / d * sp * dt; P.z += dz / d * sp * dt; } else if (P.walkFace != null) P.yaw += wrapA(P.walkFace - P.yaw) * Math.min(1, dt * 8);
  A.sp = sp; A.mode = P.forceMode && sp < .2 ? P.forceMode : 'idle'; animChar(P, dt); placeChar(P); }
// 사람끼리 겹치지 않게 (주인공 기준)
function sepChars(P) { const L = [...PEDS, ...ENEMIES]; for (const k in STORY.actors) L.push(STORY.actors[k]);
  for (const c of L) { if (!c || c === P || c.dead || c.inCar || c.gone || !c.g.visible || c.held || c.grabbed || c.noSep) continue; const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz), m = .58 * Math.max(1, c.sc || 1);
    if (d < m && d > 1e-4) { const push = (m - d); if (c.bound || c.mission || c.castId) { P.x += dx / d * push; P.z += dz / d * push; } else { P.x += dx / d * push * .5; P.z += dz / d * push * .5; c.x -= dx / d * push * .5; c.z -= dz / d * push * .5; } } } }
// 멱살 잡고 때리기: 붙어서 공격 → 왼손으로 멱살 → 공격할 때마다 오른손 펀치 → 세 번째에 밀쳐 날려 버림
function startGrab(P, c) { P.grab = { c, n: 0, idle: 0 }; c.grabbed = true; c.goto = null; P.atkCD = .25; P.forceMode = 'grab'; P.yaw = Math.atan2(c.x - P.x, c.z - P.z); sfx('whoosh', P.x, P.z, .5); if (c.ped && !c.mission) crime('punch', c.x, c.z); }
function grabPunch(P) { const G = P.grab, c = G.c; G.n++; G.idle = 0; P.an.mode = 'punch'; P.an.t = 0; P.an.side = 0; P.an.kick = false; P.an.dur = .3; P.atkCD = .34; sfx('whoosh', P.x, P.z, .5);
  setTimeout(() => { if (!P.grab || P.grab.c !== c) return; c.an.mode = 'hit'; c.an.t = 0; c._lm = null; hurtChar(c, 8 * (PLAYER.muscle || 1), P, 'fist'); c.B.head.getWorldPosition(_gv); FX.bloodSpray(_gv.x, _gv.y + .08, _gv.z, Math.sin(P.yaw), Math.cos(P.yaw), 9); shake(.12);
    if (c.dead || G.n >= 3) releaseGrab(P, true); }, 120); }
function releaseGrab(P, shove) { const G = P.grab; if (!G) return; const c = G.c; P.grab = null; P.forceMode = null; c.grabbed = false; if (c.dead) return;
  if (shove) { const v = 6.5; c.vx = Math.sin(P.yaw) * v; c.vz = Math.cos(P.yaw) * v; c.vy = 1.6; c.y = .05; c.ragT = 1.2; c.knock = true; c.an.fall = 1; P.an.mode = 'punch'; P.an.t = 0; P.an.side = 1; P.an.dur = .36; sfx('punch', c.x, c.z, 1); shake(.25); } else { c.ragT = .3; c.vx = Math.sin(P.yaw) * 2; c.vz = Math.cos(P.yaw) * 2; } }
const _gv = new T.Vector3();
function grabUpdate(P, dt) { const G = P.grab; if (!G) return; const c = G.c; G.idle += dt; if (c.dead || c.gone || G.idle > 2.6 || P.inCar || P.dead || Math.hypot(c.x - P.x, c.z - P.z) > 2) { releaseGrab(P, false); return; }
  c.x = P.x + Math.sin(P.yaw) * .56; c.z = P.z + Math.cos(P.yaw) * .56; c.yaw = P.yaw + Math.PI; wallPush(c, .28); if (P.an.mode !== 'punch') P.forceMode = 'grab'; }
function footUpdate(P, dt) {
  const W = WEP[P.wep]; const gun = !W.melee; P.atkCD -= dt; P.fireCD -= dt; P.comboT -= dt; if (P.reloadT > 0) P.reloadT -= dt;
  const water = isWater(P.x, P.z) && P.y < .5; if (water && !P.swim) { sfx('splash', P.x, P.z, .8); FX.splash(P.x, P.z); } P.swim = water;
  const aiming = IN.held.aim && !P.swim && !GAME.cut;
  // 이동 (카메라 기준)
  const mx = IN.mx, my = IN.my, mag = Math.min(1, Math.hypot(mx, my)); const fx = Math.sin(CAM.yaw), fz = Math.cos(CAM.yaw), rx = -fz, rz = fx;
  let dx = fx * my + rx * mx, dz = fz * my + rz * mx; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
  const sprint = IN.held.run && !aiming; let spd = mag < .08 ? 0 : P.swim ? (sprint ? 3.4 : 2.3) : aiming ? 2.3 : sprint ? 7.6 : (MOBILE && mag < .6 ? 2 : 4.6);
  if (P.an.mode === 'punch' && P.an.t < .25 || P.an.mode === 'melee' && P.an.t < .35) spd *= .3; if (P.slow) spd = Math.min(spd, P.slow);
  // 조준 대상
  if (aiming && gun) { if (MOBILE || !IN.locked) { if (!CAM.lock || CAM.lock.dead || CAM.lock.gone || Math.hypot(CAM.lock.x - P.x, CAM.lock.z - P.z) > W.range) CAM.lock = findTarget(P, W.range, 1.6, true); } else CAM.lock = null; } else CAM.lock = null;
  // 바라보는 방향
  if (aiming) { if (CAM.lock) P.yaw = Math.atan2(CAM.lock.x - P.x, CAM.lock.z - P.z); else P.yaw = CAM.yaw; }
  else if (spd > 0) P.yaw += wrapA(Math.atan2(dx, dz) - P.yaw) * Math.min(1, dt * 12);
  const tvx = spd ? dx * spd : 0, tvz = spd ? dz * spd : 0; const acc = P.onGround ? 12 : 3; P.vx = (P.vx || 0) + (tvx - (P.vx || 0)) * Math.min(1, dt * acc); P.vz = (P.vz || 0) + (tvz - (P.vz || 0)) * Math.min(1, dt * acc);
  P.x += P.vx * dt; P.z += P.vz * dt;
  // 점프 · 중력
  if (pressed('jump') && P.onGround && !P.swim) { P.vy = 5.6; P.onGround = false; sfx('grunt', P.x, P.z, .25, P.spec.female ? 1.8 : 1.1); }
  if (P.swim) { P.y = WATER_Y - 1.05; P.vy = 0; P.onGround = true; }
  else { P.vy -= 16 * dt; P.y += P.vy * dt; if (P.y <= 0) { if (!P.onGround && P.vy < -9) hurtPlayer((-P.vy - 9) * 6, null, 'fall'); if (!P.onGround) sfx('step', P.x, P.z, .8); P.y = 0; P.vy = 0; P.onGround = true; } }
  // 부딪힘: 건물 · 차 · 사람
  pushOut(P, P.r, P.y);
  grabUpdate(P, dt); sepChars(P);
  for (const c of CARS) { if (Math.abs(c.x - P.x) > 8 || Math.abs(c.z - P.z) > 8) continue; for (const [x, z] of carCircles(c)) { const ddx = P.x - x, ddz = P.z - z, d = Math.hypot(ddx, ddz), m = c.r + P.r; if (d < m && d > 1e-4) { P.x += ddx / d * (m - d); P.z += ddz / d * (m - d); } } }
  // 발소리
  P.stepT = (P.stepT || 0) - dt * Math.hypot(P.vx, P.vz); if (P.onGround && !P.swim && P.stepT <= 0) { P.stepT = 1.35; sfx('step', P.x, P.z, .35); }
  P.sp = Math.hypot(P.vx, P.vz);
  // 공격
  const atkEdge = pressed('atk');
  if (!GAME.cut && !P.swim) {
    if (!gun && P.grab) { if (atkEdge && P.atkCD <= 0) grabPunch(P); }
    else if (!gun) { if (atkEdge && P.atkCD <= 0) { const near = findTarget(P, 2.6, 1.3, true); if (near) P.yaw = Math.atan2(near.x - P.x, near.z - P.z);
        if (near && !W.bat && !near.dead && !near.inCar && !near.bound && !STORY.punchTarget && Math.hypot(near.x - P.x, near.z - P.z) < 1.15 && Math.hypot(P.vx, P.vz) < 3 && (near.ragT || 0) <= 0 && !(near.getupT > 0)) { startGrab(P, near); }
        else {
        P.combo = P.comboT > 0 ? (P.combo + 1) % 3 : 0; P.comboT = .75; const kick = !W.bat && P.combo === 2; P.an.mode = W.bat ? 'melee' : 'punch'; P.an.t = 0; P.an.side = P.combo % 2; P.an.kick = kick; P.an.dur = kick ? .45 : .32; P.atkCD = W.bat ? .5 : kick ? .5 : .3; melee(P, kick); } } }
    else { const want = W.auto ? IN.held.atk : atkEdge; if (want && P.fireCD <= 0 && P.reloadT <= 0) { P.fireCD = W.rate;
        let tgt = CAM.lock; if (!aiming) tgt = findTarget(P, W.range * .8, .9, false); if (tgt) { P.yaw = Math.atan2(tgt.x - P.x, tgt.z - P.z); fireWeapon(P, tgt); }
        else { let yaw = P.yaw, pitch = 0; if (aiming) { const aim = freeAimPoint(P); yaw = aim[0]; pitch = aim[1]; P.yaw = CAM.yaw; } fireWeapon(P, null, yaw, pitch); }
        const st = P.ammo[P.wep]; if (st && st.clip === 0 && st.total > 0) reload(P); }
      if (pressed('reload')) reload(P); } }
  // 애니메이션 상태
  const busy = (P.an.mode === 'punch' && P.an.t < (P.an.dur || .32)) || (P.an.mode === 'melee' && P.an.t < .45) || (P.an.mode === 'hit' && P.an.t < .3) || (P.an.mode === 'shoot' && P.an.t < .12);
  if (!busy) P.an.mode = P.swim ? 'swim' : aiming && gun ? 'aim' : (aiming && !gun) ? 'guard' : 'idle';
  if (P.forceMode && !busy) P.an.mode = P.forceMode;
  P.an.two = !!W.two; P.an.pitch = aiming && !CAM.lock ? clamp(-(CAM.pitch - .12) * .9, -.8, .8) : 0; P.an.sp = P.sp; P.onGround = P.onGround;
  animChar(P, dt); placeChar(P);
}
// 자유 조준: 카메라 가운데 점을 향해
function freeAimPoint(P) {
  const dir = new T.Vector3(); camera.getWorldDirection(dir); const o = camera.position; let best = 80;
  for (const c of [...ENEMIES, ...WANTED.cops, ...PEDS]) { if (c.dead || c.gone) continue; const vx = c.x - o.x, vy = c.y + 1.1 - o.y, vz = c.z - o.z; const t = vx * dir.x + vy * dir.y + vz * dir.z; if (t < 2 || t > best) continue; const px = o.x + dir.x * t - c.x, py = o.y + dir.y * t - (c.y + 1.1), pz = o.z + dir.z * t - c.z; if (px * px + pz * pz < .3 && Math.abs(py) < 1) best = t; }
  const q = { x: o.x + dir.x * best, y: o.y + dir.y * best, z: o.z + dir.z * best }; const hx = P.x, hy = P.y + 1.4, hz = P.z; const h = Math.hypot(q.x - hx, q.z - hz);
  return [Math.atan2(q.x - hx, q.z - hz), Math.atan2(q.y - hy, h)];
}

/* ---------- 차 타기 · 내리기 · 운전 ---------- */
function nearestCar(P, r) { let b = null, bd = r; for (const c of CARS) { if (c.wreck || c.gone || c.sink) continue; for (const [x, z] of carCircles(c)) { const d = Math.hypot(x - P.x, z - P.z) - c.r; if (d < bd) { bd = d; b = c; } } } return b; }
function enterCar(c) {
  const P = PLAYER; if (c.locked) { toastHelp('잠긴 차예요'); return; }
  const d = c.drv; if (d && !d.isPlayer) { // 운전자 끌어내기
    exitToFoot(c, d); c.drv = null;
    if (d.dead) { d.g.rotation.set(0, 0, 0); PEDS.push(Object.assign(d, { ped: true, deadT: 0 })); }
    else if (d.cop) { crime('hitcop', c.x, c.z); }
    else if (d.enemy) { /* 적은 그대로 싸워요 */ }
    else { Object.assign(d, { ped: true, st: Math.random() < .3 && !d.spec.female ? 'fight' : 'flee', fear: 25, threatX: P.x, threatZ: P.z, e: MAP.edges[0], s: 0, side: 1, dir: 1, sp0: 1.3 }); d.ragT = .5; d.vx = -Math.cos(c.yaw) * 3; d.vz = Math.sin(c.yaw) * 3; PEDS.push(d); bubble(d, d.st === 'fight' ? '야 이 미친놈아!' : pick(['내 차!!', '도둑이야!', '살려주세요!'])); sfx('scream', d.x, d.z, .6, d.spec.female ? 1.6 : 1); crime('carjack', c.x, c.z); }
    sfx('punch', c.x, c.z, .7); }
  else if (!c.mission && !c.owned && !c.byCops) crime('carjack', c.x, c.z);
  if (c.ai === 'traffic' || c.ai === 'stopped' || c.ai === 'flee' || c.ai === 'parked') c.ai = null;
  c.drv = P; P.inCar = c; P.car = c; c.owned = true; sfx('door', c.x, c.z, .8); c.eng = Audio2.engine();
  $('veh').textContent = c.S.n; $('veh').style.opacity = 1; UI.vehT = 3; IN.held.aim = false; document.getElementById('bAim') && $('bAim').classList.remove('on');
  if (!Radio.active && !c.S.bike && !c.S.police) Radio.start(); if (!c.S.bike) { $('radio').innerHTML = Radio.cur.n + (Radio.cur.g ? `<small>${Radio.cur.g}</small>` : ''); $('radio').style.opacity = 1; UI.radioT = 2.5; }
}
function exitCar() { const P = PLAYER, c = P.inCar; const sp = Math.abs(c.v); if (sp < 4 && c.g.doors && !c.S.bike) { P.seq = { k: 'out', car: c, t: 0, sd: 1 }; c.v = 0; if (c.eng) c.eng.set(.15, .1, c.x, c.z, .05); return; } leaveCarNow(); Radio.stop(); sfx('door', c.x, c.z, .8);
  if (sp > 9) { // 달리는 차에서 뛰어내리기
    hurtPlayer(Math.min(30, sp * .8), null, 'fall'); P.vx = Math.sin(c.yaw) * sp * .4 - Math.cos(c.yaw) * 3; P.vz = Math.cos(c.yaw) * sp * .4 + Math.sin(c.yaw) * 3; P.an.mode = 'hit'; P.an.t = 0; } }
function carUpdate(P, dt) {
  const c = P.inCar; const W = WEP[P.wep]; let thr = Math.max(0, IN.my), brk = Math.max(0, -IN.my), steer = IN.mx; if (GAME.cut || P.dead) thr = brk = steer = 0;
  const hb = IN.held.jump && !GAME.cut;
  driveCar(c, dt, { thr, brk, steer, hb });
  if (c.eng) c.eng.set(Math.min(1.4, Math.abs(c.v) / c.S.max * 1.2 + .15) * (c.S.bike ? 1.4 : 1), Math.max(thr, brk) * .8 + .2, c.x, c.z, c.S.bus ? .2 : .14);
  // 경적 (누르는 동안) · 짧게 누르면 라디오 채널
  if (IN.held.horn && !GAME.cut) { hornT += dt; if (hornT > .18 && !hornLoop) { hornLoop = Audio2.horn(); if (hornLoop) hornLoop.set(.09); for (const o of CARS) if (o.ai === 'traffic' && dist2(o.x, o.z, c.x, c.z) < 900 && Math.random() < .3) o.honkT = rnd(.3, 1); scare(c.x, c.z, 10, 'horn'); } }
  else { if (hornT > 0 && hornT <= .18 && !c.S.bike) nextRadio(); hornT = 0; hornOff(); }
  if (pressed('radio') && !c.S.bike) nextRadio();
  // 운전하며 총쏘기
  if (!W.melee && !GAME.cut) { P.fireCD -= dt; if ((W.auto ? IN.held.atk : pressed('atk')) && P.fireCD <= 0) { P.fireCD = W.rate * 1.3; const t = findTarget(P, 40, Math.PI, IN.held.aim); if (t) fireWeapon(P, t); else fireWeapon(P, null, CAM.yaw, 0); } } else pressed('atk');
  seatChar(c, P); for (const p of c.pas) if (!p.isPlayer && !p.dead) seatChar(c, p);
  // 차 폭발하면 플레이어도
  if ((c.wreck || c.sink > 1.2) && !P.dead) { leaveCarNow(); Radio.stop(); }
}
function nextRadio() { const s = Radio.nextSt(); if (!Radio.active && !s.off) Radio.start(); $('radio').innerHTML = s.n + (s.g ? `<small>${s.g}</small>` : ''); $('radio').style.opacity = 1; UI.radioT = 2.5; sfx('click'); }


/* ---------- 차 타기 동작: 문으로 걸어가기 → 문 열기 → (운전자 끌어내기) → 올라타기 → 문 닫기 ---------- */
function carLocal(c, lx, lz) { const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw); return [c.x + cs * lx + sn * lz, c.z - sn * lx + cs * lz]; }
function startEnter(c) { const P = PLAYER; if (c.locked) { toastHelp('잠긴 차예요'); return; }
  if (!c.g.doors || c.S.bike || c.S.bus) { enterCar(c); return; }
  const D = c.g.doorInfo, sd = 1; const [dx, dz] = carLocal(c, sd * (c.S.wid / 2 + .55), D.zH - D.dl * .75); P.seq = { k: 'go', car: c, t: 0, sd, dx, dz, jack: c.drv && !c.drv.isPlayer && !c.drv.dead ? c.drv : null }; }
function seqUpdate(P, dt) { const S = P.seq, c = S.car; S.t += dt; const A = P.an;
  if (c.gone || c.wreck) { P.seq = null; return; }
  if (S.k === 'go') { const [dx, dz] = carLocal(c, S.sd * (c.S.wid / 2 + .55), c.g.doorInfo.zH - c.g.doorInfo.dl * .75); const ex = dx - P.x, ez = dz - P.z, d = Math.hypot(ex, ez);
    if (Math.abs(c.v) > 4 && !S.jack) { P.seq = null; return; } if (S.jack && Math.abs(c.v) > 1) { c.v *= .9; }
    if (d < .2 || S.t > 3) { P.x = dx; P.z = dz; S.k = 'open'; S.t = 0; c.holdDoor = { [S.sd]: 1 }; if (S.jack) { c.ai = 'stopped'; c.stopT = 99; } }
    else { const sp = Math.min(d / dt, 4.8); P.yaw += wrapA(Math.atan2(ex, ez) - P.yaw) * Math.min(1, dt * 12); P.x += ex / d * sp * dt; P.z += ez / d * sp * dt; A.mode = 'idle'; A.sp = sp; } }
  else { const face = c.yaw - S.sd * Math.PI / 2; P.yaw += wrapA(face - P.yaw) * Math.min(1, dt * 14); A.sp = 0; }
  if (S.k === 'open') { A.mode = 'reach'; c.dOpen[S.sd] = Math.min(1, S.t / .38); if (S.t > .1 && !S.snd) { S.snd = 1; sfx('door', c.x, c.z, .8); } placeCar(c); if (S.t > .4) { S.k = S.jack ? 'jack' : 'in'; S.t = 0; } }
  else if (S.k === 'jack') { A.mode = 'pull'; A.t = S.t; const d = S.jack; c.dOpen[S.sd] = 1; placeCar(c);
    if (S.t > .3 && !S.pulled) { S.pulled = 1; sfx('punch', c.x, c.z, .7); jackDriver(c, d, S.sd); }
    if (S.t > .95) { S.k = 'in'; S.t = 0; } }
  else if (S.k === 'in') { A.mode = 'getin'; c.dOpen[S.sd] = 1; const k = Math.min(1, S.t / .45); const [dx, dz] = carLocal(c, S.sd * (c.S.wid / 2 + .55), c.g.doorInfo.zH - c.g.doorInfo.dl * .75); const [sx, sz] = carLocal(c, S.sd * c.S.wid * .22, .15);
    P.x = lerp(dx, sx, k); P.z = lerp(dz, sz, k); P.y = k * (c.y + .1); P.yaw = c.yaw - S.sd * Math.PI / 2 * (1 - k); placeCar(c);
    if (S.t > .45) { c.holdDoor = null; c.drv = null; enterCar(c); P.seq = { k: 'close', car: c, t: 0, sd: S.sd }; c.dOpen[S.sd] = 1; c.doorT = { [S.sd]: 0 }; } }
  else if (S.k === 'close') { seatChar(c, P); if (S.t > .12 && !S.snd) { S.snd = 1; sfx('door', c.x, c.z, 1); } placeCar(c); if (S.t > .35) P.seq = null; return; }
  else if (S.k === 'out') { seatChar(c, P); c.holdDoor = { [S.sd]: 1 }; c.dOpen[S.sd] = Math.min(1, S.t / .3); placeCar(c); if (S.t > .05 && !S.snd) { S.snd = 1; sfx('door', c.x, c.z, .8); }
    if (S.t > .35) { leaveCarNow(); Radio.stop(); const [dx, dz] = carLocal(c, S.sd * (c.S.wid / 2 + .6), c.g.doorInfo.zH - c.g.doorInfo.dl * .6); P.x = dx; P.z = dz; P.y = 0; P.yaw = c.yaw + S.sd * Math.PI / 2; c.holdDoor = null; c.doorT = { [S.sd]: .25 }; P.seq = null; sfx('door', c.x, c.z, .8); } return; }
  animChar(P, dt); placeChar(P); }
// 운전자를 문 밖으로 끌어내서 바닥에 내동댕이쳐요
function jackDriver(c, d, sd) { exitToFoot(c, d); c.drv = null; d.g.rotation.set(0, 0, 0); const [ox, oz] = carLocal(c, sd * (c.S.wid / 2 + .9), c.g.doorInfo.zH - c.g.doorInfo.dl * .4); d.x = ox; d.z = oz;
  const fx = Math.sin(c.yaw - sd * Math.PI / 2 * -1), fz = Math.cos(c.yaw - sd * Math.PI / 2 * -1); d.vx = fx * 4.5; d.vz = fz * 4.5; d.ragT = 1.3; d.knock = true; d.an.mode = 'dead'; d.an.t = 0; d.an.fall = -1;
  if (d.cop) { crime('hitcop', c.x, c.z); if (!WANTED.cops.includes(d)) WANTED.cops.push(d); d.ped = false; }
  else if (d.enemy) { }
  else { Object.assign(d, { ped: true, st: Math.random() < .3 && !d.spec.female ? 'fight' : 'flee', fear: 25, threatX: PLAYER.x, threatZ: PLAYER.z, e: MAP.edges[0], s: 0, side: 1, dir: 1, sp0: 1.3 }); if (!PEDS.includes(d)) PEDS.push(d); bubble(d, d.st === 'fight' ? '야 이 미친놈아!' : pick(['내 차!!', '도둑이야!', '살려주세요!', '아악!'])); sfx('scream', d.x, d.z, .6, d.spec.female ? 1.6 : 1); crime('carjack', c.x, c.z); }
}

/* ---------- 영웅 바꾸기 (GTA5처럼) ---------- */
function switchHero(id, quiet, keepOld) {
  if (HERO === id) return; const old = PLAYER; if (old.inCar) leaveCarNow(); old.g.visible = !!keepOld; old.vx = old.vz = 0; old.an.mode = 'idle'; old.forceMode = null; if (keepOld) { old.ai = actorAI; old.act = 'idle'; }
  const nw = HEROES[id]; if (nw.hp <= 0) nw.hp = 100; nw.dead = false;
  if (!quiet) { GAME.switching = 1.2; fade(true); setTimeout(() => fade(false), 650); sfx('whoosh'); }
  setPlayer(id); placeChar(PLAYER); CAM.yaw = PLAYER.yaw; Radio.stop();
}

/* ---------- 카메라 ---------- */
function updateCamera(dt) {
  const P = PLAYER;
  // 시점 돌리기 (마우스 · 화면 드래그)
  const sens = MOBILE ? .0042 : .0026; if (IN.lx || IN.ly) { CAM.yaw -= IN.lx * sens; CAM.pitch = clamp(CAM.pitch + IN.ly * sens, -.45, 1.1); CAM.manualT = 1.6; } IN.lx = IN.ly = 0;
  if (!MOBILE && !IN.locked) { const k = IN.keys; if (k.has('KeyJ')) CAM.yaw += dt * 2.2; if (k.has('KeyL')) CAM.yaw -= dt * 2.2; }
  CAM.manualT -= dt;
  if (GAME.cut && GAME.cut.cam) { const cc = GAME.cut.cam; if (!cc.fixed) { cc.fixed = 1; const [lx, ly, lz] = cc.look; const bl = rayBlocked(lx, lz, cc.pos[0], cc.pos[2], Math.min(ly, cc.pos[1]) + .1); if (bl != null) { const f = Math.max(.15, bl - .08); cc.pos = [lerp(lx, cc.pos[0], f), lerp(ly, cc.pos[1], f), lerp(lz, cc.pos[2], f)]; } if (innerWidth < innerHeight) cc.fov = Math.max(cc.fov || 50, 72); } const k = Math.min(1, dt * (cc.snap ? 60 : 2.2)); CAM.x = lerp(CAM.x, cc.pos[0], k); CAM.y = lerp(CAM.y, cc.pos[1], k); CAM.z = lerp(CAM.z, cc.pos[2], k); cc.snap = false; camera.position.set(CAM.x, CAM.y, CAM.z); camera.lookAt(cc.look[0], cc.look[1], cc.look[2]); camera.fov += (cc.fov || 50) - camera.fov; camera.updateProjectionMatrix(); return; }
  let tx = P.x, ty = P.y + 1.55, tz = P.z, dist = 4.3, fov = innerWidth < innerHeight ? 78 : 62, side = 0;
  if (P.inCar) { const c = P.inCar, S = c.S; tx = c.x; tz = c.z; ty = c.y + (S.bus ? 3 : S.bike ? 1.6 : 1.7); dist = S.bus ? 13 : S.bike ? 4.8 : S.len * .7 + 3.6;
    if (CAM.manualT <= 0) { const back = c.v < -3 ? Math.PI : 0; CAM.yaw += wrapA(c.yaw + back - CAM.yaw) * Math.min(1, dt * (1.5 + Math.abs(c.v) * .05)); CAM.pitch += (.2 - CAM.pitch) * Math.min(1, dt * 2); }
    fov += Math.min(14, Math.abs(c.v) * .25); }
  else if (IN.held.aim && !WEP[P.wep].melee && !P.swim) { dist = 2.4; side = .62; ty = P.y + 1.62; fov -= 8; }
  else if (CAM.manualT <= 0 && P.sp > 1.5 && !MOBILE) { /* PC: 걸을 땐 마우스로만 */ }
  else if (CAM.manualT <= 0 && P.sp > 1.5 && MOBILE) { CAM.yaw += wrapA(P.yaw - CAM.yaw) * Math.min(1, dt * .9); }
  if (P.dead) { dist = 6; CAM.yaw += dt * .3; CAM.pitch += (.6 - CAM.pitch) * dt; }
  const cp = Math.cos(CAM.pitch), sp = Math.sin(CAM.pitch); const rx = -Math.cos(CAM.yaw), rz = Math.sin(CAM.yaw);
  tx += rx * side; tz += rz * side;
  let cx = tx - Math.sin(CAM.yaw) * cp * dist, cy = ty + sp * dist, cz = tz - Math.cos(CAM.yaw) * cp * dist;
  // 벽에 막히면 당겨요
  const bl = rayBlocked(tx, tz, cx, cz, Math.min(ty, cy) + .2); if (bl != null) { const f = Math.max(.12, bl - .06); cx = lerp(tx, cx, f); cz = lerp(tz, cz, f); cy = lerp(ty, cy, f); }
  cy = Math.max(cy, (isWater(cx, cz) ? WATER_Y : 0) + .35);
  const k = P.inCar ? Math.min(1, dt * 10) : 1; CAM.x = lerp(CAM.x, cx, k); CAM.y = lerp(CAM.y, cy, k); CAM.z = lerp(CAM.z, cz, k);
  // 흔들림
  if (SHAKE > 0) { SHAKE = Math.max(0, SHAKE - dt * 2.2); }
  const sh = SHAKE * .35; camera.position.set(CAM.x + rnd(-sh, sh), CAM.y + rnd(-sh, sh), CAM.z + rnd(-sh, sh));
  camera.lookAt(tx + Math.sin(CAM.yaw) * (P.inCar ? 3 : 0), ty + (P.inCar ? .2 : 0) - (side ? sp * 2 : 0), tz + Math.cos(CAM.yaw) * (P.inCar ? 3 : 0));
  if (side) { // 어깨 너머 조준: 카메라가 바라보는 방향 = CAM.yaw
    const look = new T.Vector3(CAM.x + Math.sin(CAM.yaw) * cp * 20, CAM.y - sp * 20 + .1, CAM.z + Math.cos(CAM.yaw) * cp * 20); camera.lookAt(look); }
  camera.fov += (fov - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix();
  Audio2.L.x = camera.position.x; Audio2.L.z = camera.position.z; Audio2.L.yaw = Math.PI - CAM.yaw;
}

/* ---------- 낮과 밤 ---------- */
const SKY = { day: [0x3d78c9, 0xb9d3ea, 0xe8d9c0], dusk: [0x2b3d73, 0xf08a4b, 0xffc68a], night: [0x05070f, 0x141c33, 0x23263a], dawn: [0x4a6fb0, 0xf3b6a0, 0xf6dcc0] };
const _c1 = new T.Color(), _c2 = new T.Color();
function mixPal(a, b, t, i) { return _c1.setHex(a[i]).lerp(_c2.setHex(b[i]), t).getHex(); }
function updateDayNight(P) {
  const h = GAME.clock / 60; const el = Math.sin((h - 6) / 12 * Math.PI); // 6시 해 뜨고 18시 짐
  const day = clamp(el * 3, 0, 1); let pal, pal2, t;
  if (h >= 5 && h < 7) { pal = SKY.night; pal2 = SKY.dawn; t = (h - 5) / 2; } else if (h >= 7 && h < 9) { pal = SKY.dawn; pal2 = SKY.day; t = (h - 7) / 2; } else if (h >= 9 && h < 17) { pal = pal2 = SKY.day; t = 0; } else if (h >= 17 && h < 19) { pal = SKY.day; pal2 = SKY.dusk; t = (h - 17) / 2; } else if (h >= 19 && h < 20.5) { pal = SKY.dusk; pal2 = SKY.night; t = (h - 19) / 1.5; } else { pal = pal2 = SKY.night; t = 0; }
  skyMat.uniforms.top.value.setHex(mixPal(pal, pal2, t, 0)); skyMat.uniforms.mid.value.setHex(mixPal(pal, pal2, t, 1)); skyMat.uniforms.bot.value.setHex(mixPal(pal, pal2, t, 2));
  scene.fog.color.setHex(mixPal(pal, pal2, t, 1)); scene.fog.far = 650 + day * 300;
  sun.intensity = .08 + day * 1.35; sun.color.setHex(day < .5 ? 0xffb27a : 0xfff1d8); hemi.intensity = .3 + day * .38; hemi.color.setHex(day > .2 ? 0xdfe9ff : 0x8090c0);
  const a = (h - 6) / 12 * Math.PI; const sx = Math.cos(a) * 160, sy = Math.max(40, Math.sin(Math.abs(a)) * 220); sun.position.set(P.x + sx, sy, P.z + 90); sun.target.position.set(P.x, 0, P.z);
  const night = 1 - clamp(day * 2.5, 0, 1); if (Math.abs(night - (UI.night || -1)) > .02) { UI.night = night; for (const k in MAP.wmats) MAP.wmats[k].emissiveIntensity = night * .95; if (D3.mats) D3.mats.lit.emissiveIntensity = night * .9; if (MAP.lampHead) MAP.lampHead.material.emissiveIntensity = night * 1.4; if (MAP.signMat) MAP.signMat.emissiveIntensity = .15 + night * .75; if (MAP.shopMats) for (const sm of MAP.shopMats) sm.emissiveIntensity = .1 + night * .85; }
}

/* ---------- HUD ---------- */
const miniCtx = $('miniC').getContext('2d');
function blips() {
  const P = PLAYER, out = [];
  for (const b of STORY.blips()) out.push(b);
  for (const c of ENEMIES) if (!c.dead) out.push({ x: c.x, z: c.z, c: '#ff3030', t: 'dot', r: 5 });
  if (WANTED.stars) { const on = (GAME.t * 4 | 0) % 2; for (const c of WANTED.copCars) if (!c.wreck) out.push({ x: c.x, z: c.z, c: on ? '#3a7bff' : '#ff3a3a', t: 'dot', r: 6 }); for (const c of WANTED.cops) if (!c.dead) out.push({ x: c.x, z: c.z, c: '#3a7bff', t: 'dot', r: 4 }); }
  if (UI.waypoint) out.push({ x: UI.waypoint[0], z: UI.waypoint[1], c: '#e056fd', t: '📍', r: 20, edge: 1 });
  for (const [k, ic] of [['hospital', '✚'], ['police', '🚓'], ['home', '🏠']]) out.push({ x: MAP.spawn[k][0], z: MAP.spawn[k][1], c: k === 'hospital' ? '#ff6a6a' : '#fff', t: ic, r: 16 });
  for (const p of PICKUPS) if (!p.hidden && p.kind === 'wep' && p.respawn) out.push({ x: p.x, z: p.z, c: '#ffd24a', t: '🔫', r: 13 });
  return out;
}
function drawRoute(ctx, px, pz, rot, sc, S) {
  const tgt = STORY.target() || UI.waypoint; if (!tgt) { UI.route = null; return; }
  if (!UI.route || GAME.t - UI.routeT > 1.5) { UI.route = route(px, pz, tgt[0], tgt[1]); UI.route.unshift([px, pz]); UI.routeT = GAME.t; } else UI.route[0] = [px, pz];
  ctx.save(); ctx.translate(S / 2, S / 2); ctx.rotate(rot); ctx.scale(sc * MM.s, sc * MM.s); ctx.translate(-px, -pz); ctx.strokeStyle = STORY.target() ? 'rgba(244,197,66,.9)' : 'rgba(224,86,253,.9)'; ctx.lineWidth = 7 / (sc * MM.s); ctx.lineJoin = 'round'; ctx.beginPath(); UI.route.forEach(([x, z], i) => i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)); ctx.stroke(); ctx.restore();
}
function updateHUD(dt) {
  const P = PLAYER;
  UI.hudT -= dt; if (UI.hudT <= 0) { UI.hudT = .1;
    const m = GAME.clock | 0; $('clock').textContent = String((m / 60 | 0) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    $('hpB').firstElementChild.style.width = clamp(P.hp, 0, 100) + '%'; $('hpB').style.opacity = P.hp < 25 && (GAME.t * 3 | 0) % 2 ? .4 : 1; $('armB').style.display = P.armor > 0 ? '' : 'none'; $('armB').firstElementChild.style.width = clamp(P.armor, 0, 100) + '%';
    const W = WEP[P.wep]; $('wepIcon').textContent = W.icon; const st = P.ammo[P.wep]; $('ammo').textContent = st ? `${st.clip} / ${st.total}` : '';
    $('whoS').textContent = STORY.active ? STORY.title() : '';
    // 지역 이름
    const a = areaAt(P.x, P.z); const an = a ? (typeof a === 'string' ? a : a.name) : ''; if (an && an !== UI.areaName) { UI.areaName = an; $('area').innerHTML = an + (a.sub ? `<small>${a.sub}</small>` : '<small>송파구</small>'); $('area').style.opacity = 1; UI.areaT = 3; } }
  UI.shownMoney += (UI.money - UI.shownMoney) * Math.min(1, dt * 6); if (Math.abs(UI.money - UI.shownMoney) < 50) UI.shownMoney = UI.money; $('money').textContent = fmtWon(UI.shownMoney);
  for (const [k, id] of [['areaT', 'area'], ['vehT', 'veh'], ['radioT', 'radio'], ['helpT', 'help']]) if (UI[k] > 0) { UI[k] -= dt; if (UI[k] <= 0) $(id).style.opacity = 0; }
  if (UI.subT > 0) { UI.subT -= dt; if (UI.subT <= 0) $('sub').innerHTML = ''; }
  // 미니맵 (내가 보는 방향이 위)
  const rot = Math.PI + CAM.yaw, sc = P.inCar ? 1.1 + Math.min(.6, 30 / (Math.abs(P.inCar.v) + 20)) : 1.7, S = 380; drawMinimap(miniCtx, P.x, P.z, rot, [], sc, S);
  drawRoute(miniCtx, P.x, P.z, rot, sc, S); drawMinimapBlips(miniCtx, P.x, P.z, rot, blips(), sc, S);
  // 조준 표시
  const W = WEP[P.wep]; const free = IN.held.aim && !W.melee && !P.inCar && !CAM.lock && !P.swim; $('cross').style.display = free ? 'block' : 'none';
  const L = CAM.lock; if (L && !P.inCar) { const v = new T.Vector3(L.x, L.y + 1.2, L.z).project(camera); $('lock').style.display = 'block'; $('lock').style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; $('lock').style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; $('lock').style.borderColor = L.hp > 50 ? '#3bff6a' : L.hp > 20 ? '#ffd23b' : '#ff3b3b'; } else $('lock').style.display = 'none';
}
// drawMinimap의 표시 그리기만 따로 (경로 위에 그리려고)
function drawMinimapBlips(ctx, px, pz, yaw, list, sc, S) { const c = Math.cos(yaw), s = Math.sin(yaw);
  for (const b of list) { const dx = (b.x - px) * MM.s * sc, dz = (b.z - pz) * MM.s * sc; let rx = dx * c - dz * s, rz = dx * s + dz * c; const R = S / 2 - 14, d = Math.hypot(rx, rz); if (d > R) { if (!b.edge) continue; rx *= R / d; rz *= R / d; }
    ctx.save(); ctx.translate(S / 2 + rx, S / 2 + rz); ctx.fillStyle = b.c; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; if (b.t === 'dot') { ctx.beginPath(); ctx.arc(0, 0, b.r || 5, 0, 7); ctx.fill(); ctx.stroke(); } else { ctx.font = `900 ${b.r || 22}px 'Black Han Sans',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeText(b.t, 0, 1); ctx.fillText(b.t, 0, 1); } ctx.restore(); }
  // 나 (화살표: 바라보는 방향)
  const hy = PLAYER.inCar ? PLAYER.inCar.yaw : PLAYER.yaw; const hx = Math.sin(hy), hz = Math.cos(hy); const ax = hx * c - hz * s, az = hx * s + hz * c; const ang = Math.atan2(ax, -az);
  ctx.save(); ctx.translate(S / 2, S / 2); ctx.rotate(ang); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(9, 10); ctx.lineTo(0, 5); ctx.lineTo(-9, 10); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.translate(S / 2 + Math.sin(yaw) * (S / 2 - 16), S / 2 - Math.cos(yaw) * (S / 2 - 16)); ctx.fillStyle = '#fff'; ctx.font = "bold 22px sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.strokeText('N', 0, 0); ctx.fillText('N', 0, 0); ctx.restore();
}

/* ---------- 큰 지도 ---------- */
function openMap() { if (GAME.state !== 'play') return; GAME.state = 'map'; $('map').classList.add('on'); document.exitPointerLock && document.exitPointerLock(); drawBigMap(); }
function closeMap() { $('map').classList.remove('on'); GAME.state = 'play'; }
function drawBigMap() {
  const cv = $('bigmap'), r = cv.getBoundingClientRect(); cv.width = r.width * 1.5; cv.height = r.height * 1.5; const g = cv.getContext('2d'); const W = cv.width, H = cv.height;
  const iw = MM.c.width, ih = MM.c.height; const s = Math.min(W / iw, H / ih) * 1.25; const P = PLAYER; let ox = W / 2 - ((P.x - MAP.X0) * MM.s) * s, oy = H / 2 - ((P.z - MM.z0) * MM.s) * s; ox = clamp(ox, W - iw * s, 0); oy = clamp(oy, H - ih * s, 0);
  if (iw * s < W) ox = (W - iw * s) / 2; if (ih * s < H) oy = (H - ih * s) / 2; UI.bm = { ox, oy, s };
  g.fillStyle = '#2f6a8a'; g.fillRect(0, 0, W, H); g.drawImage(MM.c, ox, oy, iw * s, ih * s);
  const X = x => ox + (x - MAP.X0) * MM.s * s, Z = z => oy + (z - MM.z0) * MM.s * s;
  for (const b of blips()) { g.fillStyle = b.c; g.strokeStyle = '#000'; g.lineWidth = 3; if (b.t === 'dot') { g.beginPath(); g.arc(X(b.x), Z(b.z), 6, 0, 7); g.fill(); g.stroke(); } else { g.font = "900 26px 'Black Han Sans',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText(b.t, X(b.x), Z(b.z)); g.fillText(b.t, X(b.x), Z(b.z)); } }
  g.save(); g.translate(X(P.x), Z(P.z)); g.rotate(Math.atan2(Math.sin(P.inCar ? P.inCar.yaw : P.yaw), -Math.cos(P.inCar ? P.inCar.yaw : P.yaw))); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -16); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.fill(); g.stroke(); g.restore();
  $('mapKey').innerHTML = '🟡 미션 · ✚ 병원(죽으면 여기) · 🚓 경찰서 · 🏠 집 · 🔫 무기 · <b>지도를 누르면 목적지(📍) 표시</b> — 미니맵에 길 안내가 나와요';
}
$('bigmap').addEventListener('pointerdown', e => { const r = e.target.getBoundingClientRect(), b = UI.bm; if (!b) return; const px = (e.clientX - r.left) * 1.5, py = (e.clientY - r.top) * 1.5; const x = (px - b.ox) / (b.s * MM.s) + MAP.X0, z = (py - b.oy) / (b.s * MM.s) + MM.z0;
  if (UI.waypoint && Math.hypot(UI.waypoint[0] - x, UI.waypoint[1] - z) < 40) UI.waypoint = null; else UI.waypoint = [x, z]; UI.route = null; sfx('click'); drawBigMap(); });
$('mClose').onclick = closeMap;

/* ---------- 일시정지 ---------- */
function pauseGame() { if (GAME.state !== 'play') return; GAME.state = 'pause'; $('pause').classList.add('on'); document.exitPointerLock && document.exitPointerLock(); Radio.stop(); hornOff();
  $('stats').innerHTML = `진행: <b>${STORY.progress()}</b><br>돈 ${fmtWon(UI.money)} · 처치 ${STATS.kills} · 경찰 처치 ${STATS.copsKilled} · 완료 미션 ${STATS.missions}<br>시각 ${$('clock').textContent}`;
  $('pVol').textContent = Audio2.on ? '소리 켬' : '소리 끔'; $('pMis').style.display = STORY.active || STORY.lastFailed ? '' : 'none'; $('ctl2').innerHTML = CONTROLS; }
function resume() { $('pause').classList.remove('on'); GAME.state = 'play'; if (PLAYER.inCar && !PLAYER.inCar.S.bike) Radio.start(); }
$('pRes').onclick = resume; $('pMap').onclick = () => { resume(); openMap(); };
$('pVol').onclick = () => { $('pVol').textContent = Audio2.toggle() ? '소리 켬' : '소리 끔'; };
$('pMis').onclick = () => { resume(); STORY.restart(); };
$('pQuit').onclick = () => { if (!confirmQuit()) return; SAVE.set(null); location.reload(); };
function confirmQuit() { const b = $('pQuit'); if (b.dataset.sure) return true; b.dataset.sure = 1; b.textContent = '정말? (저장 지움)'; setTimeout(() => { b.textContent = '처음부터'; delete b.dataset.sure; }, 3000); return false; }

/* ---------- 저장 · 불러오기 ---------- */
function saveGame() { if (!HEROES.doyun) return; const h = {}; for (const id in HEROES) { const c = HEROES[id]; h[id] = { x: c.x, z: c.z, yaw: c.yaw, hp: Math.max(30, c.hp), armor: c.armor, weps: c.weps, ammo: c.ammo }; }
  SAVE.set({ v: 3, idx: STORY.idx, money: UI.money, hero: HERO, h, clock: GAME.clock, stats: STATS, t: Date.now() }); }
function loadGame(d) { UI.money = UI.shownMoney = d.money || 0; GAME.clock = d.clock || 600; Object.assign(STATS, d.stats || {}); STORY.idx = (d.idx || 0) + (d.v === 3 ? 0 : d.v === 2 ? ((d.idx || 0) >= 1 ? 1 : 0) : 2);
  for (const id in HEROES) { const s = d.h && d.h[id]; if (!s) continue; const c = HEROES[id]; Object.assign(c, { x: s.x, z: s.z, yaw: s.yaw, hp: s.hp, armor: s.armor || 0, weps: s.weps || ['fist'], ammo: s.ammo || {} }); holdWeapon(c, 'fist'); placeChar(c); }
  setPlayer(d.hero || 'doyun'); }

/* ---------- 줍는 물건 배치 (무기 · 체력 · 방탄복 · 숨은 돈) ---------- */
function placePickups() {
  for (const [x, z, k, v] of [[MAP.spawn.hospital[0] + 6, MAP.spawn.hospital[1] + 4, 'health'], [MAP.spawn.police[0] + 8, MAP.spawn.police[1] - 4, 'armor'], [-905, -150, 'wep', 'bat'], [-610, 190, 'wep', 'pistol'], [640, 330, 'wep', 'smg'], [1080, -330, 'wep', 'shotgun'], [-1080, 700, 'wep', 'rifle'], [150, 560, 'health'], [-860, 5, 'health'], [880, 700, 'armor'], [-150, 360, 'cash', 50000], [420, -520, 'cash', 80000], [-1000, -560, 'cash', 120000]])
    dropPickup(x, z, k, v, k === 'cash' ? 600 : 90);
}

/* ---------- 메인 루프 ---------- */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); let dt = Math.min(.05, (now - last) / 1000); last = now; if (GAME.state === 'load') return;
  if (GAME.state === 'title') { const t = now / 1000 * .06; camera.position.set(150 + Math.cos(t) * 320, 120 + Math.sin(t * 1.3) * 30, 92 + Math.sin(t) * 320); camera.lookAt(150, 110, 92); GAME.clock = 18.3 * 60; updateDayNight({ x: 150, z: 92 }); renderer.render(scene, camera); return; }
  if (GAME.state === 'pause' || GAME.state === 'map' || GAME.state === 'chap') { if (GAME.state === 'map' && (pressed('map') || pressed('pause'))) closeMap(); else if (GAME.state === 'pause' && pressed('pause')) resume(); renderer.render(scene, camera); return; }
  const P = PLAYER; GAME.t += dt; if (!GAME.cut || !GAME.cut.freeze) GAME.clock = (GAME.clock + dt * (GAME.cut ? 0 : 1)) % 1440;
  readMove(); if (GAME.cut) { IN.mx = IN.my = 0; pressed('jump'); pressed('atk'); }
  if (GAME.state === 'play') {
    if (pressed('pause')) { pauseGame(); return; } if (pressed('map')) { openMap(); return; }
    if (pressed('wepNext') || IN.wheel > 0) { cycleWep(1); } if (pressed('wepPrev') || IN.wheel < 0) cycleWep(-1); IN.wheel = 0;
    if (pressed('sw') && !P.dead) { if (STORY.canSwitch()) switchHero(HERO === 'doyun' ? 'yujin' : 'doyun'); else toastHelp('지금은 교대할 수 없어요'); }
    if (!INT.active && !STORY.useF && pressed('car') && !P.dead && !GAME.cut) { if (P.inCar) { if (!STORY.blockExit()) exitCar(); } else { const c = nearestCar(P, 3.2); if (c) startEnter(c); } }
  } else { pressed('atk'); pressed('car'); pressed('jump'); }
  if (!P.dead) { if (P.seq) seqUpdate(P, dt); else if (P.inCar) carUpdate(P, dt); else if (P.walkTo) walkToUpdate(P, dt); else footUpdate(P, dt); } else { animChar(P, dt); if (P.inCar) seatChar(P.inCar, P); }
  updateInterior(P, dt); updatePeds(dt, P); if (!INT.active) updateCars(dt, P); updateEnemies(dt, P); if (!INT.active) updateWanted(dt, P); updatePickups(dt, P); FX.update(dt); STORY.update(dt);
  if (flashT > 0) { flashT -= dt; FLASH.intensity = Math.max(0, flashT * 16); }
  // 다른 영웅 (교대 전 자리에 그대로 서 있어요)
  for (const id in HEROES) { const c = HEROES[id]; if (c !== P && c.g.visible) { if (c.ai) c.ai(c, dt, P); else { animChar(c, dt); placeChar(c); } } }
  document.body.classList.toggle('playing', GAME.state === 'play' || GAME.state === 'dying');
  const isCut = !!GAME.cut; if (isCut !== UI.cutCls) { UI.cutCls = isCut; document.body.classList.toggle('cut', isCut); }
  updateCamera(dt); updateDayNight(P); updateHUD(dt); d3Update(camera.position.x, camera.position.z);
  renderer.render(scene, camera);
}
function cycleWep(d) { const P = PLAYER; if (P.weps.length < 2) return; const i = P.weps.indexOf(P.wep); const n = P.weps[(i + d + P.weps.length) % P.weps.length]; holdWeapon(P, n); sfx('click'); $('wepIcon').textContent = WEP[n].icon; toastHelp(WEP[n].n, 1.2); }

const CONTROLS = MOBILE ? '왼쪽 조이스틱 이동 · 오른쪽 화면 드래그 시점 · <b>공격</b> 주먹/총 · <b>조준</b> 자동 조준 켜고 끄기 · <b>타기</b> 차 타기/뺏기 · 차에서 조이스틱 위아래 가속/브레이크, <b>점프</b>=핸드브레이크 · <b>경적</b> 짧게 = 라디오 채널 · <b>교대</b> 도윤↔유진'
  : '<kbd>WASD</kbd> 이동 · <kbd>마우스</kbd> 시점 · <kbd>좌클릭</kbd> 주먹/총 · <kbd>우클릭</kbd> 조준 · <kbd>Shift</kbd> 전력질주 · <kbd>Space</kbd> 점프/핸드브레이크 · <kbd>F</kbd> 차 타기/뺏기 · <kbd>Q</kbd><kbd>E</kbd>/휠 무기 · <kbd>G</kbd> 재장전 · <kbd>H</kbd> 경적 · <kbd>R</kbd> 라디오 · <kbd>Tab</kbd> 도윤↔유진 교대 · <kbd>M</kbd> 지도 · <kbd>Esc</kbd> 일시정지 · <kbd>X</kbd> 컷신 건너뛰기';

/* ---------- 시작 ---------- */
function startPlay() { $('title').classList.remove('on'); $('hud').classList.remove('hide'); GAME.state = 'play'; try { Audio2.unlock(); } catch (e) { } }
let booted = false;
function boot() {
  if (booted) return; booted = true;
  try { buildMap(); setupLights(); } catch (e) { $('load').textContent = '맵 오류: ' + e.message; throw e; }
  HEROES.doyun = makeHero('doyun'); HEROES.yujin = makeHero('yujin');
  initDoors(); setPlayer('doyun'); respawnAt(MAP.spawn.home); d3Mats(); HEROES.yujin.x = MAP.spawn.home[0] - 3; HEROES.yujin.z = MAP.spawn.home[1]; placeChar(HEROES.yujin); placePickups(); STORY.init();
  $('ctl').innerHTML = CONTROLS; $('lfill').style.width = '100%';
  // 타이틀 메뉴 없음: 로딩이 끝나면 바로 시작 (저장이 있으면 이어서, 없으면 프롤로그부터)
  setTimeout(() => { const sv = SAVE.get(); $('load').classList.add('hide');
    if (sv) { loadGame(sv); startPlay(); toastHelp(`이어서 — 다음 미션: <b>${STORY.nextTitle()}</b>. 지도의 노란 표시로 가세요.`, 6); }
    else { STORY.idx = 0; UI.money = UI.shownMoney = 0; GAME.clock = 9 * 60; startPlay(); STORY.start(0); } }, 600);
  setInterval(() => { if (GAME.state === 'play' && !STORY.active && !PLAYER.dead) saveGame(); }, 30000);
  addEventListener('beforeunload', () => { if (GAME.state === 'play' && !STORY.active) saveGame(); });
}
$('skip').onclick = () => { setBtn('skip', true); setBtn('skip', false); };
// 간판 글꼴을 모두 받은 뒤에 지도를 만들어요 (최대 5초 기다림)
(function waitFonts() { let lp = 5; const li = setInterval(() => { if (HEROES.doyun) return clearInterval(li); lp = Math.min(90, lp + (90 - lp) * .12); const f = document.getElementById('lfill'); if (f) f.style.width = lp + '%'; }, 200); const fams = ['Nanum Myeongjo', 'Black Han Sans', 'Do Hyeon', 'Jua', 'Gaegu', 'Nanum Brush Script', 'Song Myung', 'Yeon Sung', 'Dokdo', 'Gamja Flower', 'Noto Sans KR'];
  if (!document.fonts || !document.fonts.load) { setTimeout(boot, 300); return; }
  Promise.race([Promise.all(fams.map(f => document.fonts.load(`900 40px '${f}'`, '떡볶이 치킨 잠실').catch(() => 0))), new Promise(r => setTimeout(r, 5000))]).then(() => setTimeout(boot, 30)); })();
setTimeout(() => { if (GAME.state === 'load' && !HEROES.doyun) boot(); }, 6000);
requestAnimationFrame(frame);
