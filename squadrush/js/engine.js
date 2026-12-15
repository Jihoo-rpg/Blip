/* =====================================================================
   engine.js — 전투 시뮬레이션 (그리기 없음, node 에서도 돌아감)
   월드 = 맵 타일 + 유닛(영웅/포탑/보스/졸개/허수아비) + 투사체 + 장판 + 줍는 것
   영웅 조작은 hero.in = { mx, my, fire:{ang,dist}|null, sfire:{ang,dist}|null, gad:bool } 로 넣어요.
   ===================================================================== */
(function (root) {
  'use strict';
  const D = root.DATA || (typeof require !== 'undefined' ? require('./data.js') : null);
  const T = D.TILE;
  const TG = { '.': 0, '#': 1, 'W': 2, 'B': 3, '~': 4, 'X': 5 };
  const SOLID = [false, true, true, false, true, true];      // 못 지나감
  const BLOCKP = [false, true, true, false, false, true];    // 총알 막음
  const DT = 1 / 60;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

  /* ---------------- 월드 만들기 ---------------- */
  let UID = 1;
  function create(o) {
    const M = D.MAP[o.map], mode = D.MODES[M.mode];
    const rows = M.rows, H = rows.length, W = rows[0].length;
    const w = {
      map: M, mode: M.mode, M: mode, W, H, pw: W * T, ph: H * T, grid: new Uint8Array(W * H), crate: {},
      t: 0, timeLeft: mode.time || 0, units: [], heroes: [], proj: [], areas: [], picks: [], mines: [], ev: [],
      spawns: { blue: [], red: [], solo: [] }, over: false, result: null, rankOut: [], bossLv: o.bossLv || 1,
      gem: { blue: 0, red: 0, cd: 0, team: null, mine: null, spawnT: 3, total: 0 },
      zone: { blue: 0, red: 0, x: 0, y: 0, r: 2.6 * T, owner: null },
      poison: { inset: 0, dps: 0 }, kills: [], stats: {}, endT: 0,
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = rows[y][x];
      w.grid[y * W + x] = TG[c] != null ? TG[c] : 0;
      if (c === 'X') w.crate[y * W + x] = 3600;
      const px = (x + 0.5) * T, py = (y + 0.5) * T;
      if (c === 'r') w.spawns.red.push({ x: px, y: py });
      if (c === 'b') w.spawns.blue.push({ x: px, y: py });
      if (c === 's') w.spawns.solo.push({ x: px, y: py });
      if (c === 'C') w.gem.mine = { x: px, y: py };
      if (c === 'Z') { w.zone.x = px; w.zone.y = py; }
      if (c === 'K') w.bossSpawn = { x: px, y: py };
    }
    // 생존전 시작 위치 섞기
    w.spawns.solo.sort(() => Math.random() - 0.5);
    o.players.forEach((p, i) => addHero(w, p, i));
    if (w.mode === 'boss') addBoss(w);
    if (w.mode === 'train') addDummies(w);
    return w;
  }
  function stats(h) {
    const H = h.hero, mul = D.lvMul(h.lvl);
    const pas = h.lvl >= D.PASSIVE_LV ? H.passive : null;
    h.pas = pas;
    h.baseHp = H.hp * mul * (pas && pas.type === 'hp' ? 1 + pas.v : 1);
    h.dmgMul = mul * (pas && pas.type === 'dmg' ? 1 + pas.v : 1);
    h.spd = H.speed * T * (pas && pas.type === 'speed' ? 1 + pas.v : 1);
    h.reloadT = H.atk.reload * (pas && pas.type === 'reload' ? 1 - pas.v : 1);
  }
  function addHero(w, p, i) {
    const H = D.HERO[p.hero];
    const h = {
      uid: UID++, kind: 'hero', name: p.name, hid: p.hero, hero: H, lvl: p.lvl || 1, team: p.team, bot: !!p.bot, me: !!p.me, skin: p.skin || 'base',
      x: 0, y: 0, r: 0.42 * T, hp: 0, maxHp: 0, ammo: 3, rl: 0, superC: 0, gad: (p.lvl || 1) >= D.GADGET_LV ? 3 : 0, gadCd: 0,
      aim: -Math.PI / 2, face: 1, mv: { x: 0, y: 0 }, alive: true, respawnT: 0, spawnShield: 2,
      inBush: false, revealT: 0, quietT: 9, hurtT: 9, regenAcc: 0,
      slowT: 0, stunT: 0, kb: null, invisT: 0, shieldT: 0, shieldV: 0, burn: null,
      act: null, burstQ: [], crystals: 0, energy: 0, kills: 0, deaths: 0, dmgDealt: 0, healDone: 0, supers: 0, gemsPicked: 0,
      in: { mx: 0, my: 0, fire: null, sfire: null, gad: false }, walkT: 0, atkAnim: 0, idx: i, diff: p.diff || 1,
    };
    stats(h);
    h.maxHp = h.baseHp; h.hp = h.maxHp;
    const sp = w.mode === 'solo' ? w.spawns.solo[i % w.spawns.solo.length] : (w.spawns[h.team] || w.spawns.blue)[i % 3] || { x: w.pw / 2, y: w.ph / 2 };
    h.sx = sp.x; h.sy = sp.y; h.x = sp.x; h.y = sp.y;
    h.aim = h.team === 'red' ? Math.PI / 2 : -Math.PI / 2;
    w.units.push(h); w.heroes.push(h);
    return h;
  }

  /* ---------------- 타일 ---------------- */
  const tileAt = (w, tx, ty) => (tx < 0 || ty < 0 || tx >= w.W || ty >= w.H) ? 2 : w.grid[ty * w.W + tx];
  const tileAtP = (w, x, y) => tileAt(w, Math.floor(x / T), Math.floor(y / T));
  const solidAt = (w, x, y) => SOLID[tileAtP(w, x, y)];
  const blocksP = (w, x, y) => BLOCKP[tileAtP(w, x, y)];
  function breakTile(w, tx, ty) {
    const t = tileAt(w, tx, ty);
    if (t === 1 || t === 5) {
      if (t === 5) crateDrop(w, tx, ty);
      w.grid[ty * w.W + tx] = 0; delete w.crate[ty * w.W + tx]; w.gv = (w.gv || 0) + 1;
      w.ev.push({ e: 'wallBreak', x: (tx + 0.5) * T, y: (ty + 0.5) * T, crate: t === 5 });
      return true;
    }
    return false;
  }
  function breakCircle(w, x, y, r) {
    const x0 = Math.floor((x - r) / T), x1 = Math.floor((x + r) / T), y0 = Math.floor((y - r) / T), y1 = Math.floor((y + r) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const cx = clamp(x, tx * T, tx * T + T), cy = clamp(y, ty * T, ty * T + T);
      if (Math.hypot(cx - x, cy - y) < r) breakTile(w, tx, ty);
    }
  }
  function crateDrop(w, tx, ty) {
    w.picks.push({ k: 'energy', x: (tx + 0.5) * T, y: (ty + 0.5) * T, t: 0 });
  }
  function hitCrate(w, tx, ty, dmg) {
    const k = ty * w.W + tx;
    if (w.crate[k] == null) return;
    w.crate[k] -= dmg;
    w.ev.push({ e: 'crateHit', x: (tx + 0.5) * T, y: (ty + 0.5) * T });
    if (w.crate[k] <= 0) breakTile(w, tx, ty);
  }
  /** 두 점 사이에 총알 막는 벽이 있는지 */
  function los(w, ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 10);
    for (let i = 1; i < n; i++) { const t = i / n; if (blocksP(w, ax + (bx - ax) * t, ay + (by - ay) * t)) return false; }
    return true;
  }

  /* ---------------- 원 이동 + 벽 밀어내기 ---------------- */
  function moveCircle(w, u, dx, dy, ignoreSolid) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (u.r * 0.5)));
    let blocked = false;
    for (let s = 0; s < steps; s++) {
      u.x += dx / steps; u.y += dy / steps;
      if (!ignoreSolid) blocked = pushOut(w, u) || blocked;
    }
    u.x = clamp(u.x, u.r, w.pw - u.r); u.y = clamp(u.y, u.r, w.ph - u.r);
    return blocked;
  }
  function pushOut(w, u) {
    let hit = false;
    for (let it = 0; it < 3; it++) {
      const x0 = Math.floor((u.x - u.r) / T), x1 = Math.floor((u.x + u.r) / T), y0 = Math.floor((u.y - u.r) / T), y1 = Math.floor((u.y + u.r) / T);
      let moved = false;
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        if (!SOLID[tileAt(w, tx, ty)]) continue;
        const cx = clamp(u.x, tx * T, tx * T + T), cy = clamp(u.y, ty * T, ty * T + T);
        let dx = u.x - cx, dy = u.y - cy, d = Math.hypot(dx, dy);
        if (d >= u.r) continue;
        if (d < 0.001) { dx = u.x - (tx + 0.5) * T; dy = u.y - (ty + 0.5) * T; d = Math.hypot(dx, dy) || 1; u.x += dx / d * u.r; u.y += dy / d * u.r; }
        else { u.x += dx / d * (u.r - d); u.y += dy / d * (u.r - d); }
        moved = hit = true;
      }
      if (!moved) break;
    }
    return hit;
  }

  /* ---------------- 보스 / 허수아비 ---------------- */
  function addBoss(w) {
    const lv = w.bossLv, s = w.bossSpawn;
    const b = { uid: UID++, kind: 'boss', name: `고철왕 MK-${lv}`, team: 'red', x: s.x, y: s.y, r: 1.15 * T, hp: 0, maxHp: 230000 * (1 + 0.5 * (lv - 1)), alive: true,
      dmgMul: 1.25 + 0.2 * (lv - 1), spd: 1.35 * T, aim: Math.PI / 2, phase: 'idle', pt: 2, cyc: 0, hurtT: 9, slowT: 0, stunT: 0, kb: null, burn: null, shieldT: 0, spinA: 0, mv: { x: 0, y: 0 } };
    b.hp = b.maxHp;
    w.units.push(b); w.boss = b;
  }
  function addDummies(w) {
    const spots = [[6, 6, 0], [14, 6, 0], [10, 8, 1], [3, 12, 0]];
    for (const [tx, ty, mv] of spots) w.units.push({ uid: UID++, kind: 'dummy', name: mv ? '움직이는 허수아비' : '허수아비', team: 'red', x: (tx + 0.5) * T, y: (ty + 0.5) * T, ox: (tx + 0.5) * T, r: 0.45 * T, hp: 12000, maxHp: 12000, alive: true, hurtT: 9, mvT: 0, moving: !!mv, slowT: 0, stunT: 0, kb: null, burn: null, shieldT: 0, dmgMul: 1 });
  }

  /* ---------------- 적/아군 판단 · 보이는지 ---------------- */
  const enemy = (a, b) => a.team !== b.team;
  function visibleTo(w, viewer, u) {
    if (!u.alive) return false;
    if (u.kind !== 'hero') return true;
    if (viewer.team === u.team) return true;
    if (u.invisT > 0) return false;
    if (!u.inBush) return true;
    if (u.revealT > 0) return true;
    // 같은 팀 누군가가 2칸 안에 있으면 보여요
    for (const h of w.heroes) if (h.alive && h.team === viewer.team && Math.hypot(h.x - u.x, h.y - u.y) < 2.2 * T) return true;
    for (const t of w.units) if (t.kind === 'turret' && t.team === viewer.team && Math.hypot(t.x - u.x, t.y - u.y) < 2.2 * T) return true;
    return false;
  }

  /* ---------------- 피해 / 회복 ---------------- */
  function damage(w, tgt, amt, src, o) {
    if (!tgt.alive || amt <= 0) return 0;
    if (tgt.kind === 'hero' && (tgt.spawnShield > 0 || (tgt.act && tgt.act.k === 'leap'))) return 0;
    o = o || {};
    if (tgt.shieldT > 0) amt *= 1 - (tgt.shieldV || 0.5);
    amt = Math.round(amt);
    tgt.hp -= amt; tgt.hurtT = 0; tgt.hitAt = w.t;
    if (tgt.thornsT > 0 && src && src.alive && src !== tgt && src.team !== tgt.team && !o.noCharge && src.kind !== 'boss_x') { const back = amt * tgt.thornsV; src.hp -= back; w.ev.push({ e: 'dmg', x: src.x, y: src.y - src.r, v: Math.round(back), uid: src.uid }); if (src.hp <= 0) kill(w, src, tgt); }
    if (tgt.kind === 'hero') { tgt.revealT = Math.max(tgt.revealT, 0.6); }
    if (src && src.kind === 'hero' && !o.noCharge && tgt.kind !== 'dummy_noc') {
      const ch = o.charge != null ? o.charge : src.hero.atk.charge;
      if (!o.isSuper) src.superC = Math.min(1, src.superC + ch * (w.mode === 'train' ? 3 : 1));
      src.dmgDealt += amt;
    } else if (src && src.owner && src.owner.kind === 'hero') src.owner.dmgDealt += amt;
    w.ev.push({ e: 'dmg', x: tgt.x, y: tgt.y - tgt.r, v: amt, uid: tgt.uid, crit: o.isSuper });
    if (tgt.hp <= 0) kill(w, tgt, src && src.owner ? src.owner : src);
    return amt;
  }
  function heal(w, tgt, amt, src) {
    if (!tgt.alive || tgt.hp >= tgt.maxHp) return 0;
    const v = Math.min(amt, tgt.maxHp - tgt.hp);
    tgt.hp += v;
    if (src && src.kind === 'hero') src.healDone += v;
    w.ev.push({ e: 'heal', x: tgt.x, y: tgt.y - tgt.r, v: Math.round(v) });
    return v;
  }
  function kill(w, u, by) {
    u.alive = false; u.hp = 0;
    w.ev.push({ e: 'die', x: u.x, y: u.y, uid: u.uid, kind: u.kind, team: u.team });
    if (u.kind === 'dummy') { u.alive = true; u.hp = u.maxHp; return; }
    if (u.kind === 'hero') {
      u.deaths++; u.act = null; u.burstQ.length = 0; u.burn = null;
      if (by && by.kind === 'hero' && by !== u) { by.kills++; }
      w.kills.push({ t: w.t, by: by ? (by.name || '독구름') : '독구름', byTeam: by ? by.team : null, byHid: by && by.hid, who: u.name, whoTeam: u.team, whoHid: u.hid });
      if (w.mode === 'gem' && u.crystals > 0) {
        for (let i = 0; i < u.crystals; i++) { const a = rnd(0, Math.PI * 2), d = rnd(0.4, 1.4) * T; dropPick(w, 'gem', u.x + Math.cos(a) * d, u.y + Math.sin(a) * d); }
        u.crystals = 0;
      }
      if (w.mode === 'solo') {
        const n = Math.max(1, u.energy);
        for (let i = 0; i < n; i++) dropPick(w, 'energy', u.x + rnd(-0.6, 0.6) * T, u.y + rnd(-0.6, 0.6) * T);
        const alive = w.heroes.filter(h => h.alive).length;
        u.rank = alive + 1; w.rankOut.push(u);
      } else if (w.M.respawn) u.respawnT = w.M.respawn;
      else u.respawnT = 3;
    }
    if (u.kind === 'boss') { w.ev.push({ e: 'bossDown', x: u.x, y: u.y }); }
    if (u.kind === 'turret' || u.kind === 'minion') u.dead = true;
  }
  function dropPick(w, k, x, y) {
    // 벽 안으로 떨어지지 않게
    for (let i = 0; i < 6 && solidAt(w, x, y); i++) { x += (w.pw / 2 - x) * 0.2; y += (w.ph / 2 - y) * 0.2; }
    w.picks.push({ k, x, y, t: 0 });
  }

  /* ---------------- 투사체 ---------------- */
  function shoot(w, owner, o) {
    const p = Object.assign({ x: owner.x, y: owner.y, r: 0.2 * T, life: 0, pierce: false, hit: new Set(), bounces: 0, team: owner.team, owner, t: 0, kind: 'shot', travelled: 0 }, o);
    p.vx = Math.cos(o.ang) * o.speed * T; p.vy = Math.sin(o.ang) * o.speed * T;
    p.maxD = o.range * T;
    w.proj.push(p);
    return p;
  }
  function stepProj(w, p) {
    if (p.lob) { // 포물선: 날아가는 동안 아무것도 안 맞아요
      p.t += DT;
      const k = Math.min(1, p.t / p.dur);
      p.x = p.sx + (p.tx - p.sx) * k; p.y = p.sy + (p.ty - p.sy) * k; p.z = Math.sin(k * Math.PI) * p.arc;
      if (k >= 1) { explode(w, p); p.dead = true; }
      return;
    }
    if (p.kind === 'tornado') {
      p.tick = (p.tick || 0) - DT;
      if (p.tick <= 0) {
        p.tick = 0.25;
        for (const u of w.units) {
          if (!u.alive || !enemy(u, p) || Math.hypot(u.x - p.x, u.y - p.y) > p.rad + u.r) continue;
          damage(w, u, p.dmg, p.owner, { isSuper: true });
          if (u.kind === 'hero' || u.kind === 'minion') { const a = Math.atan2(p.y - u.y, p.x - u.x); u.kb = { vx: Math.cos(a) * p.pull * T, vy: Math.sin(a) * p.pull * T, t: 0.25 }; }
        }
      }
    }
    const sp = Math.hypot(p.vx, p.vy), steps = Math.max(1, Math.ceil(sp * DT / 8));
    for (let s = 0; s < steps && !p.dead; s++) {
      const nx = p.x + p.vx * DT / steps, ny = p.y + p.vy * DT / steps;
      p.travelled += sp * DT / steps;
      // 벽
      const tx = Math.floor(nx / T), ty = Math.floor(ny / T), tt = tileAt(w, tx, ty);
      if (BLOCKP[tt]) {
        if (p.breakWalls && tt === 1) { breakTile(w, tx, ty); }
        else if (p.breakWalls && tt === 5) { breakTile(w, tx, ty); }
        else {
          if (tt === 5) hitCrate(w, tx, ty, p.dmg);
          if (p.bounces > 0) {
            p.bounces--;
            const ox = Math.floor(p.x / T), oy = Math.floor(p.y / T);
            if (ox !== tx && !BLOCKP[tileAt(w, tx, oy)]) p.vy *= -1;
            else if (oy !== ty && !BLOCKP[tileAt(w, ox, ty)]) p.vx *= -1;
            else { if (ox !== tx) p.vx *= -1; if (oy !== ty) p.vy *= -1; }
            p.hit.clear();
            w.ev.push({ e: 'bounce', x: p.x, y: p.y });
            continue;
          }
          if (p.boomer) { if (!p.back) { p.back = true; p.hit.clear(); } continue; }
          if (p.kind !== 'tornado') { p.dead = true; w.ev.push({ e: 'pHit', x: p.x, y: p.y, kind: p.kind, col: p.col }); return; }
        }
      }
      p.x = nx; p.y = ny;
      // 유닛
      for (const u of w.units) {
        if (!u.alive || p.hit.has(u.uid)) continue;
        if (u.act && u.act.k === 'leap') continue;
        const d = Math.hypot(u.x - p.x, u.y - p.y);
        if (d > u.r + p.r) continue;
        if (u.team === p.team) {
          if (p.heal && u !== p.owner && u.kind === 'hero') { heal(w, u, p.heal, p.owner); p.hit.add(u.uid); }
          continue;
        }
        if (p.kind === 'tornado') continue;
        p.hit.add(u.uid);
        let dmg = p.dmg;
        if (p.owner.pas && p.owner.pas.type === 'dmgFar' && p.travelled > 6 * T) dmg *= 1 + p.owner.pas.v;
        damage(w, u, dmg, p.owner, { isSuper: p.isSuper });
        if (p.burn && u.alive) u.burn = { t: 2, dps: p.burn, src: p.owner };
        if (p.knock && u.alive && u.kind !== 'boss') { const a = Math.atan2(p.vy, p.vx); u.kb = { vx: Math.cos(a) * p.knock * T * 4, vy: Math.sin(a) * p.knock * T * 4, t: 0.25 }; }
        w.ev.push({ e: 'pHit', x: p.x, y: p.y, kind: p.kind, col: p.col, unit: true });
        if (!p.pierce) { p.dead = true; return; }
      }
    }
    p.life += sp * DT;
    if (p.boomer) {
      if (!p.back && p.life >= p.maxD) { p.back = true; p.hit.clear(); }
      if (p.back) {
        const o = p.owner, a = Math.atan2(o.y - p.y, o.x - p.x), s = Math.hypot(p.vx, p.vy);
        p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s;
        if (!o.alive || Math.hypot(o.x - p.x, o.y - p.y) < o.r + 6 || p.life > p.maxD * 3) p.dead = true;
      }
      return;
    }
    if (p.life >= p.maxD) { p.dead = true; if (p.kind === 'drop' || p.kind === 'beam') w.ev.push({ e: 'fade', x: p.x, y: p.y, kind: p.kind }); }
  }
  function explode(w, p) {
    w.ev.push({ e: 'boom', x: p.x, y: p.y, r: p.blast, big: !!p.isSuper, kind: p.kind });
    if (p.breakWalls) breakCircle(w, p.x, p.y, p.blast * 0.9);
    // 상자
    const x0 = Math.floor((p.x - p.blast) / T), x1 = Math.floor((p.x + p.blast) / T), y0 = Math.floor((p.y - p.blast) / T), y1 = Math.floor((p.y + p.blast) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (tileAt(w, tx, ty) === 5) hitCrate(w, tx, ty, p.dmg);
    for (const u of w.units) {
      if (!u.alive || !enemy(u, p)) continue;
      if (Math.hypot(u.x - p.x, u.y - p.y) > p.blast + u.r * 0.6) continue;
      damage(w, u, p.dmg, p.owner, { isSuper: p.isSuper, charge: p.charge });
      if (p.slow && u.alive) u.slowT = Math.max(u.slowT, p.slow);
    }
  }

  /* ---------------- 공격 ---------------- */
  function aimPoint(h, ang, d, maxR) { const r = Math.min(maxR, d == null ? maxR : d); return { x: h.x + Math.cos(ang) * r, y: h.y + Math.sin(ang) * r }; }
  function attack(w, h, ang, dd) {
    const A = h.hero.atk, m = h.dmgMul * (1 + 0.1 * (h.energy || 0));
    h.ammo -= 1; h.quietT = 0; h.revealT = 1.1; h.aim = ang; h.atkAnim = 0.25; h.face = Math.cos(ang) >= 0 ? 1 : -1;
    w.ev.push({ e: 'atk', uid: h.uid, hid: h.hid, x: h.x, y: h.y, ang });
    const col = h.hero.skins[0].c[0];
    switch (A.type) {
      case 'spread':
        for (let i = 0; i < A.n; i++) { const a = ang + (i / (A.n - 1) - 0.5) * A.spread + rnd(-0.03, 0.03); shoot(w, h, { ang: a, speed: A.speed * rnd(0.92, 1.05), range: A.range * rnd(0.92, 1), dmg: A.dmg * m, r: 0.16 * T, kind: 'pellet', col }); }
        break;
      case 'shot': shoot(w, h, { ang, speed: A.speed, range: A.range, dmg: A.dmg * m, r: (A.r || 0.2) * T, kind: 'snipe', col }); break;
      case 'burst':
        for (let i = 0; i < A.n; i++) h.burstQ.push({ t: i * A.gap, fn: () => shoot(w, h, { ang: h.aim + rnd(-0.04, 0.04), speed: A.speed, range: A.range, dmg: A.dmg * m, r: (A.r || 0.18) * T, kind: 'feather', col }) });
        break;
      case 'lob': {
        const pt = aimPoint(h, ang, dd, A.range * T);
        const slow = h.pas && h.pas.type === 'slowBlast' ? h.pas.v : 0;
        w.proj.push({ lob: true, sx: h.x, sy: h.y, x: h.x, y: h.y, tx: pt.x, ty: pt.y, t: 0, dur: A.flight, arc: 70, blast: A.blast * T, dmg: A.dmg * m, owner: h, team: h.team, kind: 'bomb', slow, charge: A.charge });
        break;
      }
      case 'drop': shoot(w, h, { ang, speed: A.speed, range: A.range, dmg: A.dmg * m, heal: A.heal * h.dmgMul, r: (A.r || 0.3) * T, pierce: true, kind: 'drop', col: '#5ad0ff' }); break;
      case 'melee': {
        for (let k = 0; k < A.hits; k++) h.burstQ.push({ t: k * 0.14, fn: () => meleeHit(w, h, h.aim, A.range * T, A.arc, A.dmg * m, k) });
        break;
      }
      case 'flame': {
        const burn = h.pas && h.pas.type === 'burn' ? h.pas.v : 0;
        for (let i = 0; i < A.n; i++) { const a = ang + (i / (A.n - 1) - 0.5) * A.spread; shoot(w, h, { ang: a, speed: A.speed * rnd(0.9, 1.1), range: A.range * rnd(0.9, 1), dmg: A.dmg * m / A.n * 1.25, r: 0.34 * T, pierce: true, kind: 'flame', burn }); }
        break;
      }
      case 'boomer': shoot(w, h, { ang, speed: A.speed, range: A.range, dmg: A.dmg * m, r: (A.r || 0.3) * T, pierce: true, kind: 'boomer', boomer: true, col }); break;
      case 'tongue': tongue(w, h, ang, A.range * T, A.dmg * m, A.pull); break;
      case 'bounce':
        for (let i = 0; i < A.n; i++) { const a = ang + (i - (A.n - 1) / 2) * A.spread; shoot(w, h, { ang: a, speed: A.speed, range: A.range, dmg: A.dmg * m, r: (A.r || 0.24) * T, bounces: A.bounces, kind: 'nut', col }); }
        break;
    }
  }
  function tongue(w, h, ang, range, dmg, pull) {
    // 혀: 벽 전까지 직선으로, 처음 닿는 적 하나를 맞히고 끌어당겨요
    const step = 8; let hitU = null, end = range;
    for (let d = 0; d <= range; d += step) {
      const x = h.x + Math.cos(ang) * d, y = h.y + Math.sin(ang) * d;
      if (blocksP(w, x, y)) { end = d; const tt = tileAtP(w, x, y); if (tt === 5) hitCrate(w, Math.floor(x / T), Math.floor(y / T), dmg); break; }
      for (const u of w.units) { if (!u.alive || !enemy(u, h) || (u.act && u.act.k === 'leap')) continue; if (Math.hypot(u.x - x, u.y - y) < u.r + 10) { hitU = u; end = d; break; } }
      if (hitU) break;
    }
    w.ev.push({ e: 'tongue', x: h.x, y: h.y, ang, len: end, uid: h.uid });
    if (hitU) {
      damage(w, hitU, dmg, h);
      if (hitU.alive && hitU.kind !== 'boss' && hitU.kind !== 'turret' && hitU.kind !== 'dummy') { hitU.kb = { vx: -Math.cos(ang) * pull * T * 4, vy: -Math.sin(ang) * pull * T * 4, t: 0.25 }; }
    }
  }
  function meleeHit(w, h, ang, range, arc, dmg, k) {
    if (!h.alive) return;
    w.ev.push({ e: 'slash', x: h.x, y: h.y, ang, r: range, k });
    for (const u of w.units) {
      if (!u.alive || !enemy(u, h)) continue;
      const d = Math.hypot(u.x - h.x, u.y - h.y);
      if (d > range + u.r) continue;
      if (Math.abs(angDiff(Math.atan2(u.y - h.y, u.x - h.x), ang)) > arc / 2 + 0.25) continue;
      if (!los(w, h.x, h.y, u.x, u.y)) continue;
      damage(w, u, dmg, h);
    }
    // 상자도 베기
    const tx = Math.floor((h.x + Math.cos(ang) * range * 0.8) / T), ty = Math.floor((h.y + Math.sin(ang) * range * 0.8) / T);
    if (tileAt(w, tx, ty) === 5) hitCrate(w, tx, ty, dmg);
  }

  /* ---------------- 필살기 ---------------- */
  function superAtk(w, h, ang, dd) {
    const S = h.hero.sup, m = h.dmgMul * (1 + 0.1 * (h.energy || 0));
    h.superC = 0; h.supers++; h.quietT = 0; h.revealT = 1.2; h.aim = ang; h.atkAnim = 0.35; h.face = Math.cos(ang) >= 0 ? 1 : -1;
    w.ev.push({ e: 'super', uid: h.uid, hid: h.hid, x: h.x, y: h.y, ang, me: h.me });
    switch (S.type) {
      case 'charge': h.act = { k: 'charge', ang, left: S.range * T, hit: new Set(), dmg: S.dmg * m, knock: S.knock }; break;
      case 'beam': shoot(w, h, { ang, speed: 24, range: S.range, dmg: S.dmg * m, r: 0.42 * T, pierce: true, breakWalls: true, kind: 'beam', isSuper: true }); break;
      case 'bigLob': {
        const pt = aimPoint(h, ang, dd, S.range * T);
        w.proj.push({ lob: true, sx: h.x, sy: h.y, x: h.x, y: h.y, tx: pt.x, ty: pt.y, t: 0, dur: 1.0, arc: 120, blast: S.blast * T, dmg: S.dmg * m, owner: h, team: h.team, kind: 'bigbomb', breakWalls: true, isSuper: true, slow: 1.5 });
        break;
      }
      case 'healZone': {
        const pt = aimPoint(h, ang, dd, S.range * T);
        w.areas.push({ k: 'heal', x: pt.x, y: pt.y, r: S.rad * T, t: S.t, tick: 0, heal: S.heal * h.dmgMul, dmg: S.dmg * m, team: h.team, owner: h });
        break;
      }
      case 'leap': {
        let pt = aimPoint(h, ang, dd, S.range * T);
        // 벽 위에 내리지 않게 가장 가까운 빈 곳으로
        for (let i = 0; i < 12 && solidAt(w, pt.x, pt.y); i++) { pt = { x: pt.x - Math.cos(ang) * T * 0.5, y: pt.y - Math.sin(ang) * T * 0.5 }; }
        h.act = { k: 'leap', sx: h.x, sy: h.y, tx: pt.x, ty: pt.y, t: 0, dur: 0.55, dmg: S.dmg * m, rad: S.rad * T };
        break;
      }
      case 'ring': {
        w.ev.push({ e: 'ring', x: h.x, y: h.y, r: S.rad * T });
        for (const u of w.units) {
          if (!u.alive || !enemy(u, h) || Math.hypot(u.x - h.x, u.y - h.y) > S.rad * T + u.r) continue;
          damage(w, u, S.dmg * m, h, { isSuper: true });
          if (u.alive) u.burn = { t: 2.5, dps: S.burn * h.dmgMul, src: h };
        }
        breakCircle(w, h.x, h.y, S.rad * T * 0.75);
        break;
      }
      case 'turret': {
        let pt = aimPoint(h, ang, dd, S.range * T);
        for (let i = 0; i < 12 && solidAt(w, pt.x, pt.y); i++) pt = { x: pt.x - Math.cos(ang) * T * 0.4, y: pt.y - Math.sin(ang) * T * 0.4 };
        const tu = { uid: UID++, kind: 'turret', name: '포탑', team: h.team, owner: h, x: pt.x, y: pt.y, r: 0.42 * T, hp: S.hp * h.dmgMul, maxHp: S.hp * h.dmgMul, alive: true, t: S.t, cd: 0.5, dmg: S.dmg * m, rate: S.rate, range: S.trange * T, aim: ang, hurtT: 9, slowT: 0, stunT: 0, kb: null, burn: null, shieldT: 0, dmgMul: 1 };
        w.units.push(tu);
        w.ev.push({ e: 'turret', x: pt.x, y: pt.y });
        break;
      }
      case 'roll': h.act = { k: 'roll', ang, left: S.range * T, hit: new Map(), dmg: S.dmg * m, bounces: S.bounces }; break;
      case 'swamp': {
        const pt = aimPoint(h, ang, dd, S.range * T);
        w.areas.push({ k: 'swamp', x: pt.x, y: pt.y, r: S.rad * T, t: S.t, tick: 0, heal: 0, dmg: S.dmg * m, team: h.team, owner: h, slow: true });
        w.ev.push({ e: 'boom', x: pt.x, y: pt.y, r: S.rad * T, kind: 'swamp' });
        break;
      }
      case 'tornado': shoot(w, h, { ang, speed: S.speed, range: S.range, dmg: S.dmg * m, r: S.rad * T, rad: S.rad * T, pull: S.pull, pierce: true, kind: 'tornado', isSuper: true }); break;
    }
  }

  /* ---------------- 가젯 ---------------- */
  function gadget(w, h) {
    const G = h.hero.gadget;
    h.gad--; h.gadCd = 6;
    w.ev.push({ e: 'gadget', uid: h.uid, x: h.x, y: h.y, type: G.type, me: h.me });
    switch (G.type) {
      case 'heal': heal(w, h, G.amt * h.dmgMul, h); break;
      case 'invis': h.invisT = G.t; break;
      case 'mine': w.mines.push({ x: h.x, y: h.y, team: h.team, owner: h, dmg: G.dmg * h.dmgMul, arm: 0.6, r: 0.6 * T, t: 25 }); break;
      case 'teamHeal': for (const u of w.heroes) if (u.alive && u.team === h.team && Math.hypot(u.x - h.x, u.y - h.y) < G.rad * T) heal(w, u, G.amt * h.dmgMul, h); w.ev.push({ e: 'ring', x: h.x, y: h.y, r: G.rad * T, heal: true }); break;
      case 'dash': { const ang = Math.hypot(h.mv.x, h.mv.y) > 0.1 ? Math.atan2(h.mv.y, h.mv.x) : h.aim; moveCircle(w, h, Math.cos(ang) * G.d * T, Math.sin(ang) * G.d * T); break; }
      case 'shield': h.shieldT = G.t; h.shieldV = G.v; break;
      case 'knock':
        w.ev.push({ e: 'ring', x: h.x, y: h.y, r: G.rad * T });
        for (const u of w.units) {
          if (!u.alive || !enemy(u, h) || u.kind === 'boss' || Math.hypot(u.x - h.x, u.y - h.y) > G.rad * T) continue;
          const a = Math.atan2(u.y - h.y, u.x - h.x); u.kb = { vx: Math.cos(a) * G.knock * T * 4, vy: Math.sin(a) * G.knock * T * 4, t: 0.25 }; damage(w, u, 300 * h.dmgMul, h, { noCharge: true });
        }
        break;
      case 'thorns': h.thornsT = G.t; h.thornsV = G.v; break;
      case 'hop': { const ang = Math.hypot(h.mv.x, h.mv.y) > 0.1 ? Math.atan2(h.mv.y, h.mv.x) : h.aim; let tx = h.x + Math.cos(ang) * G.d * T, ty = h.y + Math.sin(ang) * G.d * T; for (let i = 0; i < 10 && solidAt(w, tx, ty); i++) { tx -= Math.cos(ang) * T * 0.4; ty -= Math.sin(ang) * T * 0.4; } h.act = { k: 'leap', sx: h.x, sy: h.y, tx, ty, t: 0, dur: 0.4, dmg: 0, rad: 0 }; break; }
      case 'nova': for (let i = 0; i < G.n; i++) shoot(w, h, { ang: i / G.n * Math.PI * 2, speed: 12, range: 5, dmg: G.dmg * h.dmgMul, r: 0.22 * T, bounces: 1, kind: 'nut', col: h.hero.skins[0].c[0] }); break;
    }
  }

  /* ---------------- 영웅 한 틱 ---------------- */
  function stepHero(w, h) {
    if (!h.alive) {
      if (h.respawnT > 0 && w.mode !== 'solo') {
        h.respawnT -= DT;
        if (h.respawnT <= 0) {
          h.alive = true; h.hp = h.maxHp; h.x = h.sx; h.y = h.sy; h.ammo = 3; h.spawnShield = 2; h.slowT = h.stunT = 0; h.kb = null; h.burn = null; h.invisT = 0;
          w.ev.push({ e: 'respawn', uid: h.uid, x: h.x, y: h.y });
        }
      }
      return;
    }
    const I = h.in;
    // 타이머
    h.quietT += DT; h.hurtT += DT;
    if (h.revealT > 0) h.revealT -= DT;
    if (h.spawnShield > 0) h.spawnShield -= DT;
    if (h.slowT > 0) h.slowT -= DT;
    if (h.stunT > 0) h.stunT -= DT;
    if (h.invisT > 0) h.invisT -= DT;
    if (h.shieldT > 0) h.shieldT -= DT;
    if (h.thornsT > 0) h.thornsT -= DT;
    if (h.gadCd > 0) h.gadCd -= DT;
    if (h.atkAnim > 0) h.atkAnim -= DT;
    // 장전
    if (h.ammo < 3) { h.rl += DT / h.reloadT; if (h.rl >= 1) { h.rl = 0; h.ammo = Math.min(3, h.ammo + 1); } }
    // 체력 회복
    if (h.quietT > 3 && h.hurtT > 3 && h.hp < h.maxHp) {
      const rate = 0.13 * (h.pas && h.pas.type === 'regen' ? h.pas.v : 1);
      h.regenAcc += h.maxHp * rate * DT;
      if (h.regenAcc > 1) { const v = Math.floor(h.regenAcc); h.regenAcc -= v; h.hp = Math.min(h.maxHp, h.hp + v); }
    }
    // 화상
    if (h.burn) { h.burn.t -= DT; h.burnAcc = (h.burnAcc || 0) + DT; if (h.burnAcc >= 0.5) { h.burnAcc = 0; damage(w, h, h.burn.dps * 0.5, h.burn.src, { noCharge: true }); } if (h.burn && h.burn.t <= 0) h.burn = null; if (!h.alive) return; }
    // 연사/베기 예약
    for (let i = h.burstQ.length - 1; i >= 0; i--) { const q = h.burstQ[i]; q.t -= DT; if (q.t <= 0) { h.burstQ.splice(i, 1); q.fn(); } }
    // 특수 동작 (돌진/도약)
    if (h.act) {
      const a = h.act;
      if (a.k === 'charge') {
        const sp = 15 * T * DT, ox = h.x, oy = h.y;
        // 지나가는 벽 부수기
        const nx = h.x + Math.cos(a.ang) * (h.r + sp), ny = h.y + Math.sin(a.ang) * (h.r + sp);
        const tt = tileAtP(w, nx, ny);
        if (tt === 1 || tt === 5) breakTile(w, Math.floor(nx / T), Math.floor(ny / T));
        const blocked = moveCircle(w, h, Math.cos(a.ang) * sp, Math.sin(a.ang) * sp);
        a.left -= sp;
        for (const u of w.units) {
          if (!u.alive || !enemy(u, h) || a.hit.has(u.uid)) continue;
          if (Math.hypot(u.x - h.x, u.y - h.y) < u.r + h.r + 4) {
            a.hit.add(u.uid); damage(w, u, a.dmg, h, { isSuper: true });
            if (u.alive && u.kind !== 'boss') { u.kb = { vx: Math.cos(a.ang) * a.knock * T * 5, vy: Math.sin(a.ang) * a.knock * T * 5, t: 0.22 }; u.stunT = 0.5; }
            w.ev.push({ e: 'bump', x: u.x, y: u.y });
          }
        }
        if (a.left <= 0 || (blocked && Math.hypot(h.x - ox, h.y - oy) < sp * 0.3)) h.act = null;
        h.walkT += DT * 3;
        return;
      }
      if (a.k === 'roll') {
        const sp = 12 * T * DT;
        const ox = h.x, oy = h.y;
        const blocked = moveCircle(w, h, Math.cos(a.ang) * sp, Math.sin(a.ang) * sp);
        a.left -= sp; h.rollA = (h.rollA || 0) + 0.5;
        if (blocked && Math.hypot(h.x - ox, h.y - oy) < sp * 0.6) {
          if (a.bounces-- <= 0) { h.act = null; return; }
          // 어느 쪽 벽인지 보고 튕기기
          const tx = Math.cos(a.ang), ty = Math.sin(a.ang);
          const hitX = solidAt(w, h.x + Math.sign(tx) * (h.r + 3), h.y), hitY = solidAt(w, h.x, h.y + Math.sign(ty) * (h.r + 3));
          let vx = tx, vy = ty; if (hitX) vx = -vx; if (hitY) vy = -vy; if (!hitX && !hitY) { vx = -vx; vy = -vy; }
          a.ang = Math.atan2(vy, vx); w.ev.push({ e: 'bump', x: h.x, y: h.y });
        }
        for (const u of w.units) {
          if (!u.alive || !enemy(u, h)) continue;
          const last = a.hit.get(u.uid) || -9;
          if (w.t - last < 0.5) continue;
          if (Math.hypot(u.x - h.x, u.y - h.y) < u.r + h.r + 2) { a.hit.set(u.uid, w.t); damage(w, u, a.dmg, h, { isSuper: true }); if (u.alive && u.kind !== 'boss') u.kb = { vx: Math.cos(a.ang) * 5 * T, vy: Math.sin(a.ang) * 5 * T, t: 0.2 }; w.ev.push({ e: 'bump', x: u.x, y: u.y }); }
        }
        if (a.left <= 0) h.act = null;
        h.walkT += DT * 3;
        return;
      }
      if (a.k === 'leap') {
        a.t += DT;
        const k = Math.min(1, a.t / a.dur);
        h.x = a.sx + (a.tx - a.sx) * k; h.y = a.sy + (a.ty - a.sy) * k; h.z = Math.sin(k * Math.PI) * 90;
        if (k >= 1) {
          h.z = 0; h.act = null; pushOut(w, h);
          w.ev.push({ e: 'land', x: h.x, y: h.y, r: a.rad });
          for (const u of w.units) if (u.alive && enemy(u, h) && Math.hypot(u.x - h.x, u.y - h.y) < a.rad + u.r) { damage(w, u, a.dmg, h, { isSuper: true }); if (u.alive) u.stunT = 0.4; }
        }
        return;
      }
    }
    // 넉백
    if (h.kb) { moveCircle(w, h, h.kb.vx * DT, h.kb.vy * DT); h.kb.t -= DT; if (h.kb.t <= 0) h.kb = null; }
    if (h.stunT > 0) return;
    // 이동
    let mx = I.mx || 0, my = I.my || 0;
    const ml = Math.hypot(mx, my);
    if (ml > 1) { mx /= ml; my /= ml; }
    h.mv.x = mx; h.mv.y = my;
    const sp = h.spd * (h.slowT > 0 ? 0.55 : 1) * (h.atkAnim > 0 && h.hero.atk.type === 'flame' ? 0.85 : 1);
    if (ml > 0.05) {
      moveCircle(w, h, mx * sp * DT, my * sp * DT);
      h.walkT += DT * Math.min(1, ml);
      if (Math.abs(mx) > 0.2 && h.atkAnim <= 0) h.face = mx > 0 ? 1 : -1;
    }
    // 풀숲
    h.inBush = tileAtP(w, h.x, h.y) === 3;
    // 공격
    if (I.fire && h.ammo >= 1 && h.burstQ.length === 0) attack(w, h, I.fire.ang, I.fire.dist);
    if (I.sfire && h.superC >= 1) superAtk(w, h, I.sfire.ang, I.sfire.dist);
    if (I.gad && h.gad > 0 && h.gadCd <= 0) gadget(w, h);
    I.fire = null; I.sfire = null; I.gad = false;
  }

  /* ---------------- 포탑 / 지뢰 / 장판 / 허수아비 ---------------- */
  function stepUnits(w) {
    for (const u of w.units) {
      if (!u.alive) continue;
      u.hurtT += DT;
      if (u.slowT > 0) u.slowT -= DT;
      if (u.stunT > 0) u.stunT -= DT;
      if (u.kind === 'turret') {
        u.t -= DT; u.hp -= u.maxHp / 60 * DT * 0.6;
        if (u.t <= 0 || u.hp <= 0) { u.alive = false; u.dead = true; w.ev.push({ e: 'die', x: u.x, y: u.y, uid: u.uid, kind: 'turret' }); continue; }
        u.cd -= DT;
        if (u.cd <= 0) {
          let best = null, bd = u.range;
          for (const e of w.units) {
            if (!e.alive || !enemy(e, u) || e.kind === 'dummy_x') continue;
            if (e.kind === 'hero' && !visibleTo(w, u, e)) continue;
            const d = Math.hypot(e.x - u.x, e.y - u.y);
            if (d < bd && los(w, u.x, u.y, e.x, e.y)) { bd = d; best = e; }
          }
          if (best) {
            u.aim = Math.atan2(best.y - u.y, best.x - u.x); u.cd = u.rate;
            shoot(w, u, { ang: u.aim, speed: 15, range: u.range / T + 0.5, dmg: u.dmg, r: 0.16 * T, kind: 'turretShot', col: '#ffd23a' });
            w.ev.push({ e: 'tshot', x: u.x, y: u.y });
          } else u.cd = 0.15;
        }
      } else if (u.kind === 'dummy') {
        if (u.hurtT > 3) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * DT);
        if (u.moving) { u.mvT += DT; u.x = u.ox + Math.sin(u.mvT * 0.8) * 3 * T; }
        if (u.burn) { u.burn.t -= DT; if (u.burn.t <= 0) u.burn = null; }
      } else if (u.kind === 'minion') stepMinion(w, u);
      else if (u.kind === 'boss') stepBoss(w, u);
      if (u.kind !== 'hero' && u.kb) { moveCircle(w, u, u.kb.vx * DT, u.kb.vy * DT); u.kb.t -= DT; if (u.kb.t <= 0) u.kb = null; }
      if (u.kind !== 'hero' && u.burn && u.kind !== 'dummy') { u.burn.t -= DT; u.bAcc = (u.bAcc || 0) + DT; if (u.bAcc > 0.5) { u.bAcc = 0; damage(w, u, u.burn.dps * 0.5, u.burn.src, { noCharge: true }); } if (u.burn && u.burn.t <= 0) u.burn = null; }
    }
    // 지뢰
    for (const m of w.mines) {
      m.t -= DT; if (m.arm > 0) { m.arm -= DT; continue; }
      for (const u of w.units) {
        if (!u.alive || !enemy(u, m) || Math.hypot(u.x - m.x, u.y - m.y) > m.r + u.r * 0.5) continue;
        m.t = 0; w.ev.push({ e: 'boom', x: m.x, y: m.y, r: 1.4 * T, kind: 'mine' });
        for (const v of w.units) if (v.alive && enemy(v, m) && Math.hypot(v.x - m.x, v.y - m.y) < 1.4 * T + v.r) { damage(w, v, m.dmg, m.owner, { noCharge: true }); v.slowT = 1.5; }
        break;
      }
    }
    w.mines = w.mines.filter(m => m.t > 0);
    // 장판
    for (const a of w.areas) {
      a.t -= DT; a.tick -= DT;
      if (a.tick <= 0) {
        a.tick = 0.5;
        for (const u of w.units) {
          if (!u.alive || Math.hypot(u.x - a.x, u.y - a.y) > a.r + u.r * 0.5) continue;
          if (u.team === a.team) { if (u.kind === 'hero') heal(w, u, a.heal * 0.5, a.owner); }
          else { damage(w, u, a.dmg * 0.5, a.owner, { isSuper: true }); if (a.slow && u.alive) u.slowT = Math.max(u.slowT, 0.6); }
        }
      }
    }
    w.areas = w.areas.filter(a => a.t > 0);
    w.units = w.units.filter(u => !u.dead);
  }

  /* ---------------- 보스 ---------------- */
  function nearestHero(w, u, vis) {
    let best = null, bd = 1e9;
    for (const h of w.heroes) { if (!h.alive) continue; if (vis && !visibleTo(w, u, h)) continue; const d = Math.hypot(h.x - u.x, h.y - u.y); if (d < bd) { bd = d; best = h; } }
    return best;
  }
  function stepBoss(w, b) {
    const enr = b.hp < b.maxHp * 0.35 ? 1.35 : 1;
    b.pt -= DT * enr;
    const tgt = nearestHero(w, b, false);
    if (!tgt) return;
    const toA = Math.atan2(tgt.y - b.y, tgt.x - b.x);
    if (b.stunT > 0) return;
    if (b.phase === 'idle' || b.phase === 'walk') {
      b.aim = toA;
      const d = Math.hypot(tgt.x - b.x, tgt.y - b.y);
      if (d > 3 * T) moveCircle(w, b, Math.cos(toA) * b.spd * DT * (b.slowT > 0 ? 0.6 : 1), Math.sin(toA) * b.spd * DT * (b.slowT > 0 ? 0.6 : 1));
      b.walkT = (b.walkT || 0) + DT;
      // 가까우면 주먹
      b.punchCd = (b.punchCd || 0) - DT;
      if (d < 2.3 * T && b.punchCd <= 0) {
        b.punchCd = 1.1 / enr; w.ev.push({ e: 'slash', x: b.x, y: b.y, ang: toA, r: 2.4 * T, boss: true });
        for (const h of w.heroes) if (h.alive && Math.hypot(h.x - b.x, h.y - b.y) < 2.4 * T + h.r && Math.abs(angDiff(Math.atan2(h.y - b.y, h.x - b.x), toA)) < 1) { damage(w, h, 900 * b.dmgMul, b); if (h.alive) h.kb = { vx: Math.cos(toA) * 6 * T, vy: Math.sin(toA) * 6 * T, t: 0.2 }; }
      }
      if (b.pt <= 0) {
        const pats = ['rockets', 'spin', 'charge', 'summon', 'rockets', 'spin'];
        b.phase = pats[b.cyc % pats.length]; b.cyc++;
        b.pt = { rockets: 2.2, spin: 3.2, charge: 1.6, summon: 1 }[b.phase];
        b.sub = 0; b.windT = 0.7;
        w.ev.push({ e: 'bossWarn', p: b.phase, x: b.x, y: b.y });
      }
      return;
    }
    if (b.windT > 0) { b.windT -= DT; if (b.phase === 'charge') b.aim = toA; return; }
    if (b.phase === 'rockets') {
      b.sub -= DT;
      if (b.sub <= 0) {
        b.sub = 0.28 / enr;
        for (const h of w.heroes) {
          if (!h.alive) continue;
          const tx = h.x + h.mv.x * h.spd * 0.9 + rnd(-0.8, 0.8) * T, ty = h.y + h.mv.y * h.spd * 0.9 + rnd(-0.8, 0.8) * T;
          w.proj.push({ lob: true, sx: b.x, sy: b.y - 30, x: b.x, y: b.y, tx, ty, t: 0, dur: 0.95, arc: 110, blast: 1.15 * T, dmg: 700 * b.dmgMul, owner: b, team: b.team, kind: 'rocket', warn: true });
        }
      }
    } else if (b.phase === 'spin') {
      b.spinA += DT * 2.4 * enr; b.sub -= DT;
      if (b.sub <= 0) {
        b.sub = 0.09;
        for (let k = 0; k < 3; k++) shoot(w, b, { ang: b.spinA + k * Math.PI * 2 / 3, speed: 7, range: 10, dmg: 380 * b.dmgMul, r: 0.24 * T, kind: 'bossShot', col: '#ff5a3a' });
      }
    } else if (b.phase === 'charge') {
      if (!b.chg) b.chg = { ang: b.aim, left: 9 * T };
      const sp = 11 * T * DT * enr;
      const bl = moveCircle(w, b, Math.cos(b.chg.ang) * sp, Math.sin(b.chg.ang) * sp);
      b.chg.left -= sp;
      for (const h of w.heroes) if (h.alive && Math.hypot(h.x - b.x, h.y - b.y) < b.r + h.r && !(b.chgHit || (b.chgHit = new Set())).has(h.uid)) {
        b.chgHit.add(h.uid); damage(w, h, 1400 * b.dmgMul, b); if (h.alive) { h.kb = { vx: Math.cos(b.chg.ang) * 9 * T, vy: Math.sin(b.chg.ang) * 9 * T, t: 0.25 }; h.stunT = 0.6; }
      }
      breakCircle(w, b.x + Math.cos(b.chg.ang) * b.r, b.y + Math.sin(b.chg.ang) * b.r, b.r * 0.8);
      if (bl || b.chg.left <= 0) { b.chg = null; b.chgHit = null; b.phase = 'idle'; b.pt = 2.2; w.ev.push({ e: 'bump', x: b.x, y: b.y, big: true }); }
      return;
    } else if (b.phase === 'summon') {
      if (b.sub === 0) {
        b.sub = 1;
        const n = Math.min(4, 2 + Math.floor(w.bossLv / 2));
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2;
          w.units.push({ uid: UID++, kind: 'minion', name: '고철 졸개', team: 'red', x: b.x + Math.cos(a) * 1.8 * T, y: b.y + Math.sin(a) * 1.8 * T, r: 0.36 * T, hp: 1800 * b.dmgMul, maxHp: 1800 * b.dmgMul, alive: true, spd: 2.2 * T, cd: 1, hurtT: 9, slowT: 0, stunT: 0, kb: null, burn: null, shieldT: 0, dmgMul: b.dmgMul, walkT: 0, aim: 0 });
        }
        w.ev.push({ e: 'summon', x: b.x, y: b.y });
      }
    }
    if (b.pt <= 0) { b.phase = 'idle'; b.pt = 1.8 + Math.random() * 1.2; }
  }
  function stepMinion(w, m) {
    if (m.stunT > 0) return;
    const t = nearestHero(w, m, false); if (!t) return;
    const a = Math.atan2(t.y - m.y, t.x - m.x), d = Math.hypot(t.x - m.x, t.y - m.y);
    m.aim = a; m.walkT += DT;
    if (d > 1.1 * T) moveCircle(w, m, Math.cos(a) * m.spd * DT * (m.slowT > 0 ? 0.55 : 1), Math.sin(a) * m.spd * DT * (m.slowT > 0 ? 0.55 : 1));
    m.cd -= DT;
    if (d < 1.3 * T && m.cd <= 0) { m.cd = 0.8; damage(w, t, 380 * m.dmgMul, m); w.ev.push({ e: 'slash', x: m.x, y: m.y, ang: a, r: 1.2 * T, small: true }); }
  }

  /* ---------------- 줍기 ---------------- */
  function stepPicks(w) {
    for (const p of w.picks) {
      p.t += DT;
      if (p.t < 0.4) continue;
      for (const h of w.heroes) {
        if (!h.alive || Math.hypot(h.x - p.x, h.y - p.y) > h.r + 0.35 * T) continue;
        if (p.k === 'gem') { h.crystals++; h.gemsPicked++; p.dead = true; w.ev.push({ e: 'gem', x: p.x, y: p.y, uid: h.uid, team: h.team }); }
        if (p.k === 'energy') {
          h.energy++; const add = h.baseHp * 0.08; h.maxHp += add; h.hp += add; p.dead = true;
          w.ev.push({ e: 'energy', x: p.x, y: p.y, uid: h.uid });
        }
        break;
      }
    }
    w.picks = w.picks.filter(p => !p.dead);
  }

  /* ---------------- 모드 규칙 ---------------- */
  function stepMode(w) {
    const M = w.M;
    if (M.time && !w.over) { w.timeLeft -= DT; }
    if (w.mode === 'gem') {
      const g = w.gem;
      g.spawnT -= DT;
      const inPlay = w.picks.filter(p => p.k === 'gem').length + w.heroes.reduce((s, h) => s + h.crystals, 0);
      if (g.spawnT <= 0 && inPlay < 29) {
        g.spawnT = 5; g.total++;
        const a = rnd(0, Math.PI * 2);
        w.picks.push({ k: 'gem', x: g.mine.x + Math.cos(a) * rnd(0.6, 1.4) * T, y: g.mine.y + Math.sin(a) * rnd(0.6, 1.4) * T, t: 0, fromMine: true });
        w.ev.push({ e: 'gemSpawn', x: g.mine.x, y: g.mine.y });
      }
      g.blue = w.heroes.filter(h => h.team === 'blue').reduce((s, h) => s + h.crystals, 0);
      g.red = w.heroes.filter(h => h.team === 'red').reduce((s, h) => s + h.crystals, 0);
      const lead = g.blue >= M.goal && g.blue > g.red ? 'blue' : g.red >= M.goal && g.red > g.blue ? 'red' : null;
      if (lead) {
        if (g.team !== lead) { g.team = lead; g.cd = M.hold; w.ev.push({ e: 'countdown', team: lead }); }
        g.cd -= DT;
        if (g.cd <= 0) finish(w, lead);
      } else if (g.team) { g.team = null; w.ev.push({ e: 'cdStop' }); }
      if (w.timeLeft <= 0 && !w.over) finish(w, g.blue > g.red ? 'blue' : g.red > g.blue ? 'red' : 'draw');
    } else if (w.mode === 'zone') {
      const z = w.zone;
      let nb = 0, nr = 0;
      for (const h of w.heroes) if (h.alive && Math.hypot(h.x - z.x, h.y - z.y) < z.r) { if (h.team === 'blue') nb++; else nr++; }
      z.contest = nb > 0 && nr > 0;
      z.owner = nb > 0 && nr === 0 ? 'blue' : nr > 0 && nb === 0 ? 'red' : null;
      if (z.owner) { const n = Math.max(nb, nr); z[z.owner] = Math.min(100, z[z.owner] + M.rate * DT * (1 + 0.25 * (n - 1))); }
      if (z.blue >= 100) finish(w, 'blue'); else if (z.red >= 100) finish(w, 'red');
      if (w.timeLeft <= 0 && !w.over) finish(w, z.blue > z.red + 0.5 ? 'blue' : z.red > z.blue + 0.5 ? 'red' : 'draw');
    } else if (w.mode === 'solo') {
      // 독구름: 25초 뒤부터 가장자리에서 좁혀와요
      const P = w.poison;
      if (w.t > 25) { P.inset = Math.min(w.pw / 2 - 2.5 * T, (w.t - 25) * 0.11 * T); P.dps = 900 + (w.t - 25) * 12; }
      if (P.inset > 0) for (const h of w.heroes) {
        if (!h.alive) continue;
        if (h.x < P.inset || h.y < P.inset || h.x > w.pw - P.inset || h.y > w.ph - P.inset) {
          h.poisonAcc = (h.poisonAcc || 0) + DT;
          if (h.poisonAcc >= 0.5) { h.poisonAcc = 0; damage(w, h, P.dps * 0.5, null, { noCharge: true }); h.inPoison = true; }
        } else h.inPoison = false;
      }
      const alive = w.heroes.filter(h => h.alive);
      const me = w.heroes.find(h => h.me);
      if (alive.length <= 1 && !w.over) { if (alive[0]) { alive[0].rank = 1; } finish(w, alive[0] ? alive[0].team : 'draw'); }
      else if (me && !me.alive && !w.over && !w.meOut) { w.meOut = true; w.ev.push({ e: 'meOut', rank: me.rank }); }
    } else if (w.mode === 'boss') {
      if (!w.boss.alive && !w.over) finish(w, 'blue');
      else if (w.timeLeft <= 0 && !w.over) finish(w, 'red');
    }
  }
  function finish(w, win) {
    if (w.over) return;
    w.over = true; w.result = win; w.endT = 0;
    w.ev.push({ e: 'over', win });
  }

  /* ---------------- 한 틱 ---------------- */
  function step(w) {
    w.t += DT;
    for (const h of w.heroes) stepHero(w, h);
    stepUnits(w);
    for (const p of w.proj) stepProj(w, p);
    w.proj = w.proj.filter(p => !p.dead);
    stepPicks(w);
    if (!w.over) stepMode(w); else w.endT += DT;
  }

  const API = { create, step, DT, T, tileAt, tileAtP, solidAt, blocksP, los, visibleTo, SOLID, BLOCKP, enemy, angDiff, clamp, nearestHero };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.ENG = API;
})(typeof window !== 'undefined' ? window : globalThis);
