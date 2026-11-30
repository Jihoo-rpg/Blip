'use strict';
/* ===================== 전투 · 수배 · 경찰 · 효과 ===================== */
/* ---------- 효과 (불 · 연기 · 피 · 불꽃 · 총구 화염 · 예광탄) ---------- */
const FX = (() => {
  const soft = canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.5, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const P = [], pool = [];
  function get(add) { let s = pool.find(q => !q.visible && q.add === add); if (!s) { s = new T.Sprite(new T.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending })); s.add = add; scene.add(s); pool.push(s); } s.visible = true; return s; }
  function spawn(x, y, z, o) { if (P.length > 260) return; const s = get(o.add); s.position.set(x, y, z); s.material.color.setHex(o.c); s.material.opacity = o.a || 1; s.scale.setScalar(o.s); P.push({ s, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, life: o.life, max: o.life, grow: o.grow || 0, a: o.a || 1, g: o.g || 0 }); }
  const lines = [];
  return {
    update(dt) { for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.life -= dt; if (p.life <= 0) { p.s.visible = false; P.splice(i, 1); continue; } p.vy -= p.g * dt; p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt; p.s.scale.multiplyScalar(1 + p.grow * dt); p.s.material.opacity = p.a * Math.min(1, p.life / p.max * 1.5); }
      for (let i = lines.length - 1; i >= 0; i--) { const l = lines[i]; l.t -= dt; l.m.material.opacity = Math.max(0, l.t / .08); if (l.t <= 0) { scene.remove(l.m); l.m.geometry.dispose(); lines.splice(i, 1); } } },
    smoke(x, y, z, s) { spawn(x, y, z, { c: 0x555555, s: s || 1, life: 1.6, vy: 1.2, vx: rnd(-.3, .3), vz: rnd(-.3, .3), grow: .9, a: .5 }); },
    fire(x, y, z) { spawn(x, y, z, { c: pick([0xff7a1a, 0xffb02e, 0xff4d1a]), s: rnd(.8, 1.6), life: .5, vy: 2.5, grow: -.5, add: 1 }); if (Math.random() < .3) this.smoke(x, y + 1, z, 1.2); },
    explosion(x, y, z) { for (let i = 0; i < 26; i++) spawn(x, y, z, { c: pick([0xffd24a, 0xff7a1a, 0xff3d1a]), s: rnd(1.5, 3.5), life: rnd(.4, .9), vx: rnd(-7, 7), vy: rnd(1, 9), vz: rnd(-7, 7), grow: .6, add: 1 }); for (let i = 0; i < 16; i++) spawn(x, y, z, { c: 0x333333, s: rnd(2, 4), life: rnd(1.5, 3), vx: rnd(-3, 3), vy: rnd(2, 6), vz: rnd(-3, 3), grow: .7, a: .7 }); flash(x, y, z); shake(Math.max(0, 1.2 - Math.hypot(x - camera.position.x, z - camera.position.z) / 60)); },
    blood(x, y, z) { for (let i = 0; i < 6; i++) spawn(x, y, z, { c: 0x8a0d0d, s: rnd(.15, .3), life: .5, vx: rnd(-2, 2), vy: rnd(0, 3), vz: rnd(-2, 2), g: 12 }); },
    bloodSpray(x, y, z, dx, dz, n) { for (let i = 0; i < (n || 14); i++) { const sp = rnd(1.2, 3.6); spawn(x, y, z, { c: pick([0x7a0606, 0x9a0b0b, 0x5a0303]), s: rnd(.04, .11), life: rnd(.45, .8), vx: dx * sp + rnd(-.8, .8), vy: rnd(.3, 2.4), vz: dz * sp + rnd(-.8, .8), g: 11 }); } },
    drip(x, y, z, dx, dz) { spawn(x, y, z, { c: pick([0x6a0505, 0x8a0909]), s: rnd(.035, .07), life: .55, vx: dx * rnd(.3, 1) + rnd(-.15, .15), vy: rnd(-.2, .4), vz: dz * rnd(.3, 1) + rnd(-.15, .15), g: 9 }); },
    wisp(x, y, z) { spawn(x, y, z, { c: 0xbfc4c8, s: rnd(.05, .08), life: 1.4, vy: .35, vx: rnd(-.06, .06), vz: rnd(-.06, .06), grow: 1.1, a: .28 }); },
    exhale(x, y, z, dx, dz) { spawn(x, y, z, { c: 0xc8ccd0, s: rnd(.07, .11), life: 1.3, vx: dx * rnd(.5, .9) + rnd(-.1, .1), vy: rnd(.05, .25), vz: dz * rnd(.5, .9) + rnd(-.1, .1), grow: 1.6, a: .35 }); },
    spark(x, y, z) { for (let i = 0; i < 4; i++) spawn(x, y, z, { c: 0xffe39a, s: .18, life: .18, vx: rnd(-4, 4), vy: rnd(0, 4), vz: rnd(-4, 4), add: 1, g: 10 }); },
    muzzle(x, y, z) { spawn(x, y, z, { c: 0xffd27a, s: .55, life: .05, add: 1 }); },
    splash(x, z) { for (let i = 0; i < 14; i++) spawn(x, WATER_Y + .2, z, { c: 0xdff1ff, s: rnd(.4, .9), life: .7, vx: rnd(-2, 2), vy: rnd(3, 6), vz: rnd(-2, 2), g: 12, a: .8 }); },
    dust(x, z) { spawn(x, .2, z, { c: 0xb0a690, s: .5, life: .5, vy: .6, grow: 1.2, a: .4 }); },
    tracer(x0, y0, z0, x1, y1, z1) { const g = new T.BufferGeometry().setFromPoints([new T.Vector3(x0, y0, z0), new T.Vector3(x1, y1, z1)]); const m = new T.Line(g, new T.LineBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 1 })); scene.add(m); lines.push({ m, t: .08 }); },
  };
})();
const FLASH = new T.PointLight(0xffa040, 0, 40); scene.add(FLASH); let flashT = 0;
function flash(x, y, z) { FLASH.position.set(x, y + 2, z); FLASH.intensity = 4; flashT = .25; }
let SHAKE = 0; function shake(a) { SHAKE = Math.max(SHAKE, a); }

/* ---------- 무기 ---------- */
const WEP = {
  fist: { n: '주먹', icon: '👊', melee: 1, dmg: 9 },
  bat: { n: '야구방망이', icon: '🏏', melee: 1, dmg: 26, bat: 1 },
  pistol: { n: '권총', icon: '🔫', clip: 12, dmg: 30, rate: .3, range: 70, spread: .025, snd: 'pistol' },
  smg: { n: '기관단총', icon: '🔫', clip: 30, dmg: 15, rate: .085, range: 55, spread: .06, snd: 'smg', two: 1, auto: 1 },
  shotgun: { n: '산탄총', icon: '💥', clip: 6, dmg: 13, pellets: 8, rate: .9, range: 26, spread: .14, snd: 'shotgun', two: 1 },
  rifle: { n: '돌격소총', icon: '🎯', clip: 30, dmg: 32, rate: .12, range: 120, spread: .02, snd: 'rifle', two: 1, auto: 1 },
};
const WORDER = ['fist', 'bat', 'pistol', 'smg', 'shotgun', 'rifle'];
function gunMesh(id) { const parts = []; const B = (w, h, d, x, y, z, c) => parts.push(boxGeo(w, h, d, x, y, z, c));
  if (id === 'bat') { const g = new T.CylinderGeometry(.045, .025, .85, 6); g.rotateX(Math.PI / 2); g.translate(0, -.02, .38); parts.push(tint(g, 0xb08850)); }
  else if (id === 'pistol') { B(.04, .07, .2, 0, .02, .1, 0x222222); B(.035, .1, .05, 0, -.04, .02, 0x333333); }
  else if (id === 'smg') { B(.05, .09, .36, 0, .02, .14, 0x1d1d1d); B(.035, .14, .04, 0, -.07, .1, 0x222222); B(.03, .1, .04, 0, -.04, .02, 0x333333); }
  else if (id === 'shotgun') { B(.05, .06, .75, 0, .03, .3, 0x2a2a2a); B(.06, .08, .3, 0, 0, -.05, 0x6b4a2f); B(.05, .05, .3, 0, -.02, .3, 0x4a3520); }
  else if (id === 'rifle') { B(.05, .1, .72, 0, .02, .26, 0x2b2b26); B(.04, .16, .05, 0, -.08, .2, 0x1d1d1d); B(.05, .09, .22, 0, 0, -.12, 0x3a3a30); }
  if (!parts.length) return null; const m = new T.Mesh(mergeGeos(parts), mat(0xffffff, { vertexColors: true })); return m; }
function holdWeapon(c, id) { if (c.wepMesh) { c.wepMesh.parent && c.wepMesh.parent.remove(c.wepMesh); c.wepMesh = null; } c.wep = id; const m = gunMesh(id); if (!m) return; m.position.set(0, -.08, .02); m.rotation.x = -Math.PI / 2; c.B.haR.add(m); c.wepMesh = m; }

/* ---------- 피해 ---------- */
const ENEMIES = [];
function hurtChar(ch, dmg, by, kind) { if (ch.bound) return;
  if (ch.dead || ch.god) return; if (ch.isPlayer) return hurtPlayer(dmg, by, kind);
  if (ch.armor > 0) { const a = Math.min(ch.armor, dmg * .7); ch.armor -= a; dmg -= a; }
  ch.hp -= dmg; FX.blood(ch.x, 1.3, ch.z); ch.an.mode = 'hit'; ch.an.t = 0;
  if (kind !== 'fall') sfx(kind === 'fist' || kind === 'bat' ? 'punch' : 'hit', ch.x, ch.z, .8);
  if (ch.hp <= 0) killChar(ch, by, kind);
  else { if (by === PLAYER && ch.ped && !ch.mission) { if (ch.aggro && kind === 'fist') { ch.st = 'fight'; bubble(ch, pick(PED_LINES.fight)); } else { ch.threatX = PLAYER.x; ch.threatZ = PLAYER.z; ch.st = 'flee'; ch.fear = 10; bubble(ch, pick(PED_LINES.fear)); sfx('scream', ch.x, ch.z, .7, ch.spec.female ? 1.6 : 1); } }
    if (ch.cop && by === PLAYER) crime('hitcop', ch.x, ch.z); if (ch.onHurt) ch.onHurt(by); }
}
function killChar(ch, by, kind) {
  ch.dead = true; ch.hp = 0; ch.an.mode = 'dead'; ch.an.t = 0; ch.an.fall = 1; ch.deadT = 0; sfx('grunt', ch.x, ch.z, .7, ch.spec.female ? 1.6 : .9);
  if (ch.inCar) { const c = ch.inCar; if (c.drv === ch) c.drv = null; ch.inCar = null; }
  if (ch.wepMesh && ch.wep && ch.wep !== 'fist' && Math.random() < .7) dropPickup(ch.x + .5, ch.z, 'wep', ch.wep);
  if (ch.ped || ch.enemy) { if (Math.random() < .6) dropPickup(ch.x - .4, ch.z + .3, 'cash', ch.money || rint(1, 6) * 5000); }
  if (by === PLAYER) { STATS.kills++; crime(ch.cop ? 'killcop' : 'kill', ch.x, ch.z); scare(ch.x, ch.z, 30, 'kill'); }
  if (ch.onDie) ch.onDie(by);
}
function hitByCar(ch, c) {
  const sp = Math.abs(c.v); if (ch.isPlayer && GAME.cut) return; const fx = Math.sin(c.yaw) * Math.sign(c.v), fz = Math.cos(c.yaw) * Math.sign(c.v);
  if (sp < 6) { ch.x += fx * .8; ch.z += fz * .8; if (!ch.isPlayer) { ch.an.mode = 'hit'; ch.an.t = 0; } return; }
  sfx('hit', ch.x, ch.z, 1); FX.blood(ch.x, 1, ch.z); ch.ragT = .6; ch.vx = fx * sp * .6; ch.vz = fz * sp * .6; c.v *= .85;
  hurtChar(ch, sp * 3.2, c.drv && c.drv.isPlayer ? PLAYER : c.drv, 'car'); if (c === PLAYER.car && !ch.dead && ch.ped) { ch.st = 'flee'; ch.fear = 8; }
}
function explosionDamage(x, z, r, src) {
  for (const ch of [...PEDS, ...ENEMIES, PLAYER]) { if (ch.dead) continue; const d = Math.hypot(ch.x - x, ch.z - z); if (d < r) { hurtChar(ch, (1 - d / r) * 140, src && src.byPlayer ? PLAYER : null, 'boom'); if (!ch.isPlayer) { ch.ragT = .8; ch.vx = (ch.x - x) / (d + .1) * 9; ch.vz = (ch.z - z) / (d + .1) * 9; } } }
  for (const c of CARS) if (c !== src && !c.wreck) { const d = Math.hypot(c.x - x, c.z - z); if (d < r) carDamage(c, (1 - d / r) * 120, 'boom'); }
  scare(x, z, 60, 'gun'); if (src && src.byPlayer) crime('explode', x, z);
}

/* ---------- 총 쏘기 ---------- */
// shooter: 사람, target: 사람(자동 조준) 또는 null(자유 조준 방향 yaw/pitch)
function fireWeapon(sh, target, yaw, pitch) {
  const W = WEP[sh.wep]; if (!W || W.melee) return false;
  const st = sh.ammo ? sh.ammo[sh.wep] : null; if (st) { if (st.clip <= 0) { if (st.total > 0) { reload(sh); } else { sfx('empty', sh.x, sh.z, .6); } return false; } st.clip--; }
  sh.an.mode = 'shoot'; sh.an.t = 0; sh.an.two = !!W.two;
  const hx = sh.x + Math.sin(sh.yaw) * .55 - Math.cos(sh.yaw) * .15, hz = sh.z + Math.cos(sh.yaw) * .55 + Math.sin(sh.yaw) * .15, hy = sh.y + 1.4 * (sh.sc || 1);
  FX.muzzle(hx, hy, hz); sfx(W.snd, sh.x, sh.z, sh.isPlayer ? 1 : .8); if (sh.isPlayer) shake(W.pellets ? .35 : .12);
  const n = W.pellets || 1;
  for (let k = 0; k < n; k++) {
    let dx, dy, dz; if (target) { const ty = target.y + (target.dead ? .3 : 1.25 * (target.sc || 1)) + (target.inCar ? 0 : 0); dx = target.x - hx; dy = ty - hy; dz = target.z - hz; const L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L; }
    else { dx = Math.sin(yaw) * Math.cos(pitch); dy = Math.sin(pitch); dz = Math.cos(yaw) * Math.cos(pitch); }
    // 퍼짐 (멀수록 · 뛰면서 · 적이면 더 많이)
    const acc = sh.isPlayer ? 1 : (sh.accuracy || .5); const sp = W.spread * (1 + (sh.an.sp > 2 ? 1.5 : 0)) / (sh.isPlayer ? 1 : acc * 1.4); dx += rnd(-sp, sp); dy += rnd(-sp, sp) * .7; dz += rnd(-sp, sp); const L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L;
    shotRay(sh, hx, hy, hz, dx, dy, dz, W.range, W.dmg, target);
  }
  if (sh.isPlayer) { crime('shoot', sh.x, sh.z); } scare(sh.x, sh.z, 45, 'gun'); return true;
}
function shotRay(sh, x0, y0, z0, dx, dy, dz, range, dmg, aimT) {
  let best = range, hitCh = null, hitCar = null;
  // 땅
  if (dy < -.01) { const t = (y0 - 0) / -dy; if (t < best) best = t; }
  // 건물
  const bl = rayBlocked(x0, z0, x0 + dx * range, z0 + dz * range, y0 + dy * range * .5); if (bl != null) { const t = bl * range; if (t < best && y0 + dy * t < 40) best = t; }
  // 사람 (원기둥 근사)
  for (const ch of [PLAYER, ...PEDS, ...ENEMIES]) { if (ch === sh || ch.gone) continue; if (ch.dead && ch !== aimT) continue; const px = ch.x - x0, pz = ch.z - z0; const t = px * dx + pz * dz; if (t < 0 || t > best) continue; const lx = x0 + dx * t - ch.x, lz = z0 + dz * t - ch.z; const y = y0 + dy * t - ch.y; if (lx * lx + lz * lz < .2 && y > -.1 && y < 1.9 * (ch.sc || 1)) { best = t; hitCh = ch; hitCar = null; } }
  // 차
  for (const c of CARS) { if (c === sh.inCar) continue; for (const [cx, cz] of carCircles(c)) { const px = cx - x0, pz = cz - z0; const t = px * dx + pz * dz; if (t < 0 || t > best) continue; const lx = x0 + dx * t - cx, lz = z0 + dz * t - cz; if (lx * lx + lz * lz < c.r * c.r && y0 + dy * t < 2) { best = t; hitCar = c; hitCh = null; } } }
  const ex = x0 + dx * best, ey = y0 + dy * best, ez = z0 + dz * best; if (Math.random() < .45) FX.tracer(x0, y0, z0, ex, ey, ez);
  if (hitCh) { if (hitCh.inCar && hitCh.inCar !== sh.inCar) { carDamage(hitCh.inCar, dmg * .4, 'bullet'); if (Math.random() < .35) hurtChar(hitCh, dmg * .8, sh, 'gun'); } else hurtChar(hitCh, dmg * (ey - hitCh.y > 1.55 * (hitCh.sc || 1) ? 2.2 : 1), sh, 'gun'); }
  else if (hitCar) { carDamage(hitCar, dmg * .45, 'bullet'); FX.spark(ex, ey, ez); if (Math.random() < .3) sfx('ric', ex, ez, .4); if (sh.isPlayer && hitCar.S.police) crime('hitcop', ex, ez); }
  else if (best < range) { FX.spark(ex, ey, ez); if (Math.random() < .2) sfx('ric', ex, ez, .3); }
}
function reload(sh) { const st = sh.ammo && sh.ammo[sh.wep]; const W = WEP[sh.wep]; if (!st || st.total <= 0 || st.clip >= W.clip) return; const n = Math.min(W.clip - st.clip, st.total); st.clip += n; st.total -= n; sh.reloadT = 1.1; sfx('reload', sh.x, sh.z, .7); }
// 주먹 · 방망이 (앞쪽 부채꼴 안의 사람)
const _hv = new T.Vector3();
function melee(sh, kick) {
  const W = WEP[sh.wep] || WEP.fist; const R = W.bat ? 2.1 : 1.6; let hit = null, best = 9;
  for (const ch of [PLAYER, ...PEDS, ...ENEMIES]) { if (ch === sh || ch.dead || ch.inCar || ch.gone) continue; const dx = ch.x - sh.x, dz = ch.z - sh.z, d = Math.hypot(dx, dz); if (d > R) continue; const a = Math.abs(wrapA(Math.atan2(dx, dz) - sh.yaw)); if (a > 1.0) continue; if (d < best) { best = d; hit = ch; } }
  sfx('whoosh', sh.x, sh.z, .5);
  if (sh.isPlayer && !hit && STORY.punchTarget) { const t = STORY.punchTarget, dx = t.x - sh.x, dz = t.z - sh.z, d = Math.hypot(dx, dz); if (d < 1.5 && Math.abs(wrapA(Math.atan2(dx, dz) - sh.yaw)) < 1.1) { setTimeout(() => STORY.onPunch && STORY.onPunch(t, kick), 120); return t; } }
  if (hit) { const runHit = sh.isPlayer && Math.hypot(sh.vx || 0, sh.vz || 0) > 5.2; const dmg = (W.dmg || 9) * (kick ? 1.6 : 1) * (sh.isPlayer ? (PLAYER.muscle || 1) : 1); setTimeout(() => { if (hit.dead && !hit.isPlayer) return; hurtChar(hit, dmg, sh, W.bat ? 'bat' : 'fist'); const down = (hit.knock && hit.ragT > 0) || hit.getupT > 0; if (!hit.isPlayer && !hit.dead && down) { hit.B.head.getWorldPosition(_hv); FX.bloodSpray(_hv.x, _hv.y + .05, _hv.z, Math.sin(sh.yaw), Math.cos(sh.yaw), 6); if (hit.ragT > 0) hit.ragT = Math.max(hit.ragT, .8); else hit.getupT = Math.max(hit.getupT, .4); }
        else if (!hit.isPlayer && !hit.dead) { const run = runHit, big = run || kick || W.bat; hit.yaw = Math.atan2(sh.x - hit.x, sh.z - hit.z); hit.getupT = 0;
        const v = run ? 8.5 : kick ? 6.2 : W.bat ? 5 : 2.4; hit.vx = Math.sin(sh.yaw) * v; hit.vz = Math.cos(sh.yaw) * v; hit.ragT = big ? (run ? 1.5 : 1.15) : .42; hit.knock = big; hit.an.fall = 1; if (run) { hit.vy = 3.4; hit.y = Math.max(hit.y || 0, .05); }
        hit.B.head.getWorldPosition(_hv); FX.bloodSpray(_hv.x, _hv.y + .08, _hv.z, Math.sin(sh.yaw), Math.cos(sh.yaw), big ? 12 : 6); if (big) shake(.2); } else if (hit.dead && !hit.isPlayer) { hit.B.head.getWorldPosition(_hv); FX.bloodSpray(_hv.x, _hv.y, _hv.z, Math.sin(sh.yaw), Math.cos(sh.yaw), 10); } }, 110);
    if (sh.isPlayer && hit.ped && !hit.mission) crime('punch', hit.x, hit.z); }
  return hit;
}

/* ---------- 수배 (별 1~5) ---------- */
const WANTED = { stars: 0, seenT: 0, lostT: 0, cops: [], copCars: [], heli: null, flash: false, reportT: 0 };
const STATS = { kills: 0, copsKilled: 0, missions: 0, money: 0, crashes: 0 };
function setStars(n, quiet) { n = clamp(n, 0, 5); if (n > WANTED.stars && !quiet) { sfx('star'); } WANTED.stars = n; if (n > 0) WANTED.lostT = 0; drawStars(); }
function drawStars() { const s = WANTED.stars; $('stars').innerHTML = '<b>★</b>'.repeat(s) + '<span>★</span>'.repeat(5 - s); $('stars').classList.toggle('flash', s > 0 && WANTED.flash); $('stars').style.visibility = s ? 'visible' : 'hidden'; }
function copNear(x, z, r) { for (const c of WANTED.cops) if (!c.dead && dist2(c.x, c.z, x, z) < r * r && !rayBlocked(c.x, c.z, x, z, 1.5)) return c; for (const car of WANTED.copCars) if (!car.wreck && dist2(car.x, car.z, x, z) < r * r) return car; for (const c of CARS) if (c.S.police && !c.wreck && c.drv && dist2(c.x, c.z, x, z) < r * r) return c; return null; }
function crime(type, x, z) {
  if (GAME.noCops || GAME.cut) return; const s = WANTED.stars; const seen = !!copNear(x, z, 60);
  if (type === 'killcop') { STATS.copsKilled++; setStars(Math.max(2, s + 1)); }
  else if (type === 'hitcop') setStars(Math.max(1, s));
  else if (type === 'kill') { if (seen) setStars(Math.max(2, s + 1)); else if (!s) WANTED.reportT = WANTED.reportT || 3; }
  else if (type === 'shoot') { if (seen) setStars(Math.max(2, s)); else if (!s && !WANTED.reportT) WANTED.reportT = 5; }
  else if (type === 'explode') setStars(Math.max(2, s));
  else if (type === 'punch' || type === 'carjack') { if (seen) setStars(Math.max(1, s)); else if (!s && Math.random() < .35 && !WANTED.reportT) WANTED.reportT = 6; }
}
const COP_SPEC = () => ({ topStyle: 'long', top: 0x23304a, pants: 0x1c2333, hat: 'cap', hatC: 0x1c2333, hairStyle: 'short', shoes: 0x111111, skin: pick(SKIN.slice(0, 4)) });
function spawnCopCar(P) {
  for (let t = 0; t < 14; t++) { const n = pick(MAP.nodes); const d = Math.hypot(n.x - P.x, n.z - P.z); if (d < 110 || d > 230 || n.z < -560) continue;
    const yaw = Math.atan2(P.x - n.x, P.z - n.z); const c = spawnCar('police', n.x, n.z, yaw, { ai: 'police', byCops: 1 }); c.sir = Audio2.siren();
    for (let k = 0; k < 2; k++) { const cop = makeChar(COP_SPEC()); Object.assign(cop, { cop: true, hp: 70, inCar: c, accuracy: .3 + WANTED.stars * .08, ammo: null }); holdWeapon(cop, 'pistol'); if (k === 0) c.drv = cop; else c.pas.push(cop); }
    c.aiFn = policeCarAI; WANTED.copCars.push(c); return c; }
}
function policeCarAI(c, dt, P) {
  const tx = P.inCar ? P.car.x + Math.sin(P.car.yaw) * P.car.v * .4 : P.x, tz = P.inCar ? P.car.z + Math.cos(P.car.yaw) * P.car.v * .4 : P.z; const d = Math.hypot(tx - c.x, tz - c.z);
  if (!P.inCar && d < 26 && Math.abs(c.v) < 6) { // 내려서 쫓아가요
    driveCar(c, dt, { thr: 0, brk: 1, steer: 0, hb: 1 }); if (Math.abs(c.v) < 1.5) { for (const cop of [c.drv, ...c.pas]) if (cop && !cop.dead) exitToFoot(c, cop); c.drv = null; c.pas = []; c.ai = 'parked'; } return; }
  steerTo(c, dt, tx, tz, { speed: WANTED.stars >= 3 ? 38 : 30 });
  // 3성 이상이면 창문 밖으로 쏴요
  if (WANTED.stars >= 3 && d < 30) { for (const cop of c.pas) if (!cop.dead) { cop.fireT = (cop.fireT || rnd(.5, 1.5)) - dt; if (cop.fireT <= 0) { cop.fireT = rnd(.6, 1.2); if (!rayBlocked(c.x, c.z, P.x, P.z, 1.4)) { const sv = cop.yaw; cop.yaw = Math.atan2(P.x - cop.x, P.z - cop.z); fireWeapon(cop, P); cop.yaw = sv; } } } }
}
function exitToFoot(car, ch) { ch.inCar = null; const sx = car.S.wid / 2 + .7; const cs = Math.cos(car.yaw), sn = Math.sin(car.yaw); const side = car.drv === ch ? 1 : -1; if (!ch.isPlayer && typeof pulseDoor === 'function') pulseDoor(car, side, .9); ch.x = car.x + cs * sx * side; ch.z = car.z - sn * sx * side; ch.y = 0; ch.g.rotation.set(0, 0, 0); ch.an.mode = 'idle';
  if (ch.cop) { if (!WANTED.cops.includes(ch)) WANTED.cops.push(ch); } }
function copFootAI(c, dt, P) {
  tickBubble(c, dt); if (c.dead) { c.an.mode = 'dead'; animChar(c, dt); return; }
  if (c.ragT > 0 || c.getupT > 0 || c.grabbed) { ragStep(c, dt); return; }
  const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz); const los = !rayBlocked(c.x, c.z, P.x, P.z, 1.4); let spd = 0;
  if (WANTED.stars === 0) { // 돌아가요
    c.an.mode = 'idle'; c.leaveT = (c.leaveT || 0) + dt; if (c.leaveT > 3) c.gone = true; animChar(c, dt); placeChar(c); return; }
  c.yaw = Math.atan2(dx, dz);
  if (WANTED.stars <= 1 && !P.inCar) { // 체포하러 와요
    if (d > 1.2) { spd = 5.2; c.an.mode = 'idle'; } else { c.an.mode = 'hands'; if (P.sp < 2.5) { P.arrestT = (P.arrestT || 0) + dt; if (P.arrestT > 1.1) busted(); } }
    if (d < 6 && !c.said) { c.said = 1; bubble(c, pick(['경찰이다! 멈춰!', '손 들어!', '거기 서!'])); } }
  else { const W = WEP.pistol; c.an.mode = 'aim'; c.an.pitch = 0;
    if (!los || d > 24) spd = 5; else if (d < 7) spd = 0;
    c.fireT = (c.fireT || rnd(.5, 1.2)) - dt; if (los && d < 40 && c.fireT <= 0 && !P.dead) { c.fireT = rnd(.55, 1.3) / (1 + WANTED.stars * .15); fireWeapon(c, P.inCar ? (P.car.drv || P) : P); } }
  if (spd) { c.x += dx / d * spd * dt; c.z += dz / d * spd * dt; } c.an.sp = spd; pushOut(c, c.r, 0); animChar(c, dt); placeChar(c);
}
// 헬기 (4성부터)
function makeHeli() { const g = new T.Group(); const body = new T.Mesh(mergeGeos([boxGeo(2.4, 2, 4.6, 0, 0, 0, 0x1b2a4a), boxGeo(2, 1.2, 2, 0, .3, 1.6, 0x1d2a33), boxGeo(.5, .6, 4.4, 0, .4, -4.2, 0x1b2a4a), boxGeo(.1, 1.4, .8, 0, 1, -6.2, 0x1b2a4a), boxGeo(2.8, .1, .1, 0, -1.3, 0, 0x333333), boxGeo(.1, .6, .1, -.9, -1, 0, 0x333333), boxGeo(.1, .6, .1, .9, -1, 0, 0x333333), boxGeo(3.6, .1, .1, 0, -1.4, .6, 0x333333)]), mat(0xffffff, { vertexColors: true })); g.add(body);
  const rot = new T.Mesh(new T.BoxGeometry(11, .06, .4), mat(0x222222)); rot.position.y = 1.3; g.add(rot); const light = new T.SpotLight(0xffffff, 2, 120, .35, .5); light.position.set(0, -1, 1); g.add(light); g.add(light.target); light.target.position.set(0, -40, 6); scene.add(g); return { g, rot, x: 0, z: 0, y: 60, yaw: 0, hp: 300, fireT: 2 }; }
function heliAI(h, dt, P) { const tx = P.x + Math.sin(GAME.t * .3) * 25, tz = P.z + Math.cos(GAME.t * .3) * 25; h.x += (tx - h.x) * Math.min(1, dt * .6); h.z += (tz - h.z) * Math.min(1, dt * .6); h.y += (38 - h.y) * dt * .5; h.yaw = Math.atan2(P.x - h.x, P.z - h.z); h.rot.rotation.y += dt * 30; h.g.position.set(h.x, h.y, h.z); h.g.rotation.y = h.yaw;
  if (!h.snd) { h.snd = Audio2.engine(); } if (h.snd) h.snd.set(3.2, .9, h.x, h.z, .12);
  if (WANTED.stars >= 5) { h.fireT -= dt; if (h.fireT <= 0) { h.fireT = .12; const sh = { x: h.x, z: h.z, y: h.y - 4, yaw: h.yaw, an: {}, sc: 1, accuracy: .25, wep: 'rifle', isHeli: 1 }; const dx = P.x - h.x, dy = 1.2 - (h.y - 2.6), dz = P.z - h.z, L = Math.hypot(dx, dy, dz); shotRay(sh, h.x, h.y - 2.6, h.z, dx / L + rnd(-.06, .06), dy / L, dz / L + rnd(-.06, .06), 120, 10, null); FX.muzzle(h.x, h.y - 2.6, h.z); sfx('smg', h.x, h.z, .6); } } }
function updateWanted(dt, P) {
  if (WANTED.reportT) { WANTED.reportT -= dt; if (WANTED.reportT <= 0) { WANTED.reportT = 0; if (WANTED.stars === 0) { setStars(1); toastHelp('누군가 경찰에 신고했어요!'); } } }
  const s = WANTED.stars;
  if (s > 0) { const seen = copNear(P.x, P.z, 70) || (WANTED.heli && Math.hypot(WANTED.heli.x - P.x, WANTED.heli.z - P.z) < 70); if (seen) { WANTED.lostT = 0; } else WANTED.lostT += dt; const lose = 8 + s * 5; const fl = WANTED.lostT > 2; if (fl !== WANTED.flash) { WANTED.flash = fl; drawStars(); } if (WANTED.lostT > lose) { setStars(0); toastHelp('경찰을 따돌렸어요'); } }
  // 경찰차 보내기
  const want = s ? Math.min(6, s * 2 - (s === 1 ? 1 : 0)) : 0; WANTED.copCars = WANTED.copCars.filter(c => !c.gone);
  if (WANTED.copCars.filter(c => !c.wreck && (c.drv || c.ai === 'parked')).length < want && Math.random() < dt * 1.2) spawnCopCar(P);
  if (s === 0) for (const c of WANTED.copCars) { if (c.ai === 'police') { c.ai = 'flee'; if (c.sir) { c.sir.stop(); c.sir = null; } } }
  // 사이렌 소리 (가까운 3대만)
  const sorted = WANTED.copCars.filter(c => c.sir).sort((a, b) => dist2(a.x, a.z, P.x, P.z) - dist2(b.x, b.z, P.x, P.z)); sorted.forEach((c, i) => c.sir.set(c.x, c.z, i < 3 ? .07 : 0));
  // 걸어 다니는 경찰
  for (let i = WANTED.cops.length - 1; i >= 0; i--) { const c = WANTED.cops[i]; if (c.gone || (c.dead && (c.deadT = (c.deadT || 0) + dt) > 30) || Math.hypot(c.x - P.x, c.z - P.z) > 200) { removeChar(c); WANTED.cops.splice(i, 1); continue; } copFootAI(c, dt, P); }
  // 헬기
  if (s >= 4 && !WANTED.heli) { WANTED.heli = makeHeli(); WANTED.heli.x = P.x + 120; WANTED.heli.z = P.z; }
  if (WANTED.heli) { if (s < 4) { const h = WANTED.heli; h.y += dt * 12; h.x += dt * 30; h.g.position.set(h.x, h.y, h.z); if (h.y > 140) { scene.remove(h.g); if (h.snd) h.snd.stop(); WANTED.heli = null; } } else heliAI(WANTED.heli, dt, P); }
  if (P.arrestT && !copNear(P.x, P.z, 2)) P.arrestT = Math.max(0, P.arrestT - dt);
}
function clearWanted() { setStars(0, true); for (const c of WANTED.copCars) { if (c.sir) { c.sir.stop(); c.sir = null; } removeCar(c); } WANTED.copCars = []; for (const c of WANTED.cops) removeChar(c); WANTED.cops = []; if (WANTED.heli) { scene.remove(WANTED.heli.g); if (WANTED.heli.snd) WANTED.heli.snd.stop(); WANTED.heli = null; } WANTED.reportT = 0; }

/* ---------- 적 (미션 조직원) ---------- */
const GANG = { seokchon: { top: 0x111111, topStyle: 'jacket', pants: 0x1f1f22, shoes: 0x111111 }, guard: { top: 0x2b2f36, topStyle: 'suit', pants: 0x1d1d1d, tie: 0x222222, glasses: true } };
function spawnEnemy(x, z, wep, opt) {
  const g = GANG[(opt && opt.gang) || 'seokchon']; const c = makeChar(Object.assign({}, g, { hairStyle: pick(['buzz', 'short', 'side']), hair: 0x111111, beard: Math.random() < .3 ? 'goatee' : null, skin: pick(SKIN.slice(0, 4)), fat: Math.random() < .25 ? .6 : 0 }, (opt && opt.spec) || {}));
  Object.assign(c, { x, z, enemy: true, mission: true, hp: (opt && opt.hp) || 80, accuracy: (opt && opt.acc) || .42, yaw: rnd(-3, 3), st: (opt && opt.st) || 'alert', money: rint(2, 8) * 10000 }, opt || {}); holdWeapon(c, wep || 'pistol'); c.ammo = null; ENEMIES.push(c); placeChar(c); return c;
}
function enemyAI(c, dt, P) {
  tickBubble(c, dt); if (c.dead) { c.an.mode = 'dead'; animChar(c, dt); c.deadT = (c.deadT || 0) + dt; return; }
  if (c.inCar) return; if (c.ragT > 0 || c.getupT > 0 || c.grabbed) { ragStep(c, dt); return; }
  const tgt = c.target && !c.target.dead ? c.target : P; const dx = tgt.x - c.x, dz = tgt.z - c.z, d = Math.hypot(dx, dz) || 1; let spd = 0;
  if (c.st === 'idle') { c.an.mode = c.idleMode || 'idle'; c.an.sp = 0; if (d < (c.notice || 18) || c.hp < (c.hp0 || 80)) { c.st = 'alert'; bubble(c, pick(['저 새끼다!', '쳐!', '마 사장님 명령이다!', '살려 보내지 마!'])); } animChar(c, dt); placeChar(c); return; }
  if (P.dead || GAME.cut) { c.an.mode = 'idle'; c.an.sp = 0; animChar(c, dt); placeChar(c); return; }
  c.yaw += wrapA(Math.atan2(dx, dz) - c.yaw) * Math.min(1, dt * 10); const W = WEP[c.wep];
  if (W.melee) { if (d > 1.3) { spd = 5.4; c.an.mode = 'idle'; } else { c.atkT = (c.atkT || 0) - dt; if (c.atkT <= 0) { c.atkT = rnd(.6, 1); c.an.mode = W.bat ? 'melee' : 'punch'; c.an.t = 0; c.an.side = (c.an.side + 1) % 2; melee(c); } } }
  else { const los = !rayBlocked(c.x, c.z, tgt.x, tgt.z, 1.4); const want = c.keep || 12;
    if (!los || d > W.range * .7) spd = 4.6; else if (d < want * .5) spd = -2.5; else if (c.strafe) { spd = 0; const sx = Math.cos(c.yaw) * c.strafe, sz = -Math.sin(c.yaw) * c.strafe; c.x += sx * dt * 2; c.z += sz * dt * 2; if (Math.random() < dt * .5) c.strafe = -c.strafe; }
    c.an.mode = 'aim'; c.an.two = !!W.two; c.an.pitch = 0; c.fireT = (c.fireT == null ? rnd(.6, 1.6) : c.fireT) - dt;
    if (los && d < W.range && c.fireT <= 0) { c.fireT = (W.auto ? rnd(.25, .5) : rnd(.7, 1.3)) / (c.rate || 1); if (W.auto) { let k = 0; const burst = () => { if (c.dead || k++ > 3) return; fireWeapon(c, tgt); setTimeout(burst, 90); }; burst(); } else fireWeapon(c, tgt); } }
  if (spd) { c.x += Math.sin(c.yaw) * spd * dt; c.z += Math.cos(c.yaw) * spd * dt; } c.an.sp = Math.abs(spd); pushOut(c, c.r, 0); animChar(c, dt); placeChar(c);
}
function updateEnemies(dt, P) { for (let i = ENEMIES.length - 1; i >= 0; i--) { const c = ENEMIES[i]; if (c.gone) { ENEMIES.splice(i, 1); continue; } if (c.ai) c.ai(c, dt, P); else enemyAI(c, dt, P); } }
function clearEnemies() { for (const c of ENEMIES) { if (c.inCar) { const car = c.inCar; c.inCar = null; } removeChar(c); } ENEMIES.length = 0; }

/* ---------- 줍는 물건 (체력 · 방탄복 · 무기 · 돈) ---------- */
const PICKUPS = [];
const PK_ICON = { health: ['❤', 0xff4040], armor: ['🛡', 0x4aa8ff], cash: ['₩', 0x40ff60], wep: ['🔫', 0xffd24a] };
function pickupMesh(kind, wep) { const g = new T.Group(); const s = new T.Mesh(new T.OctahedronGeometry(.32, 0), new T.MeshLambertMaterial({ color: PK_ICON[kind][1], emissive: PK_ICON[kind][1], emissiveIntensity: .5 })); g.add(s); if (kind === 'wep') { const m = gunMesh(wep); if (m) { m.scale.setScalar(2.2); m.position.y = .6; g.add(m); } } const ring = new T.Mesh(new T.RingGeometry(.45, .6, 16), new T.MeshBasicMaterial({ color: PK_ICON[kind][1], transparent: true, opacity: .6, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = .03; g.add(ring); scene.add(g); return g; }
function dropPickup(x, z, kind, val, respawn) { const g = pickupMesh(kind, val); g.position.set(x, .6, z); const p = { x, z, kind, val, g, respawn, t: 0 }; PICKUPS.push(p); return p; }
function updatePickups(dt, P) { for (let i = PICKUPS.length - 1; i >= 0; i--) { const p = PICKUPS[i]; if (p.hidden) { p.wait -= dt; if (p.wait <= 0) { p.hidden = false; p.g.visible = true; } continue; } p.t += dt; p.g.rotation.y += dt * 2; p.g.position.y = .6 + Math.sin(p.t * 3) * .12;
  if (!P.dead && !P.inCar && dist2(p.x, p.z, P.x, P.z) < 1.4) { if (takePickup(p)) { if (p.respawn) { p.hidden = true; p.wait = p.respawn; p.g.visible = false; } else { scene.remove(p.g); PICKUPS.splice(i, 1); } } } else if (!p.respawn && p.t > 60) { scene.remove(p.g); PICKUPS.splice(i, 1); } } }
function takePickup(p) {
  if (p.kind === 'health') { if (PLAYER.hp >= 100) return false; PLAYER.hp = 100; toastHelp('체력 회복'); }
  else if (p.kind === 'armor') { if (PLAYER.armor >= 100) return false; PLAYER.armor = 100; toastHelp('방탄복 착용'); }
  else if (p.kind === 'cash') { addMoney(p.val); }
  else if (p.kind === 'wep') { giveWeapon(PLAYER, p.val, WEP[p.val].clip * 3); toastHelp(WEP[p.val].n + ' 획득'); }
  sfx(p.kind === 'cash' ? 'cash' : 'pickup'); return true;
}
function giveWeapon(ch, id, ammo) { ch.ammo = ch.ammo || {}; if (!ch.weps.includes(id)) ch.weps.push(id); if (!WEP[id].melee) { const st = ch.ammo[id] || (ch.ammo[id] = { clip: 0, total: 0 }); st.total += ammo || WEP[id].clip * 2; if (st.clip === 0) { const n = Math.min(WEP[id].clip, st.total); st.clip = n; st.total -= n; } } }
