/* =====================================================================
   physics.js — 엠버 피크의 순수 물리 (그리기·소리 없음, node에서도 돌아감)
   - 방(room)을 읽어 월드를 만들고, 한 프레임(1/60초)씩 진행해요.
   - 플레이어: 달리기 · 점프(길게 누르면 높이) · 코요테 타임 · 점프 미리 누르기
               벽 미끄러짐 · 벽 점프 · 벽 잡기/오르기(스태미나) · 8방향 대시
               대시 점프(슈퍼/하이퍼) · 모서리 보정
   - 장치: 가시 · 대시 수정 · 이중 대시 수정 · 스프링 · 무너지는 발판
           고대 기계 블록(밟으면 날아감) · 한쪽 발판 · 바람 · 불씨(수집품)
   ===================================================================== */
(function (root) {
  'use strict';
  const TS = 8;
  const DT = 1 / 60;
  const K = {
    maxRun: 90, runAccel: 1000, runReduce: 400, airMult: 0.65,
    grav: 900, halfGrav: 40, maxFall: 160, fastFall: 240, fastFallAccel: 300, wallSlide: 38,
    jumpSpd: -105, jumpH: 40, varJump: 0.2, coyote: 0.1, buffer: 0.1,
    wallJumpH: 130, wallJumpForce: 0.16, wallJumpCheck: 3,
    dashSpd: 240, endDash: 160, dashTime: 0.15, dashFreeze: 0.05, dashCd: 0.2, dashRefillCd: 0.1,
    superX: 260, hyperX: 325,
    stamina: 110, climbUp: -45, climbDown: 80, climbUpCost: 45.45, climbStillCost: 10, climbJumpCost: 27.5,
    climbHop: -120, climbHopForce: 0.2,
    springUp: -185, springSideX: 240, springSideY: -140,
    crystalRespawn: 2.5, crumbleTime: 0.45, crumbleRespawn: 2.2,
    zipWait: 0.1, zipAccel: 1100, zipMax: 330, zipHold: 0.5, zipBack: 55,
  };

  const approach = (v, t, d) => (v < t ? Math.min(v + d, t) : Math.max(v - d, t));
  const sign = v => (v > 0 ? 1 : v < 0 ? -1 : 0);
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  /* ---------- 방 문자열 → 월드 ----------
     #  땅/벽          -  한쪽 발판(위에서만 밟힘)
     ^ v < >  가시 (뾰족한 방향)
     o  대시 수정      O  이중 대시 수정
     s  위 스프링      {  오른쪽으로 튕기는 스프링(왼쪽 벽에 붙음)   }  왼쪽으로
     c  무너지는 발판   z  고대 기계 블록(사각형으로 묶음, room.zip 에 이동량)
     e  불씨(수집품)    P  시작 위치
  */
  function build(room) {
    const rows = room.map;
    const h = rows.length, w = Math.max(...rows.map(r => r.length));
    const W = {
      room, w, h, pw: w * TS, ph: h * TS,
      grid: new Uint8Array(w * h), // 0 빈칸 1 땅 2 한쪽 발판
      spikes: [], crystals: [], springs: [], crumbles: [], zips: [], embers: [],
      spawn: { x: 16, y: 16 }, exit: room.exit || 'r', wind: room.wind || 0,
      time: 0,
    };
    const ch = (x, y) => (y >= 0 && y < h && x >= 0 && x < w ? (rows[y][x] || '.') : '#');
    const zipSeen = new Set();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = ch(x, y), px = x * TS, py = y * TS;
      if (c === '#') W.grid[y * w + x] = 1;
      else if (c === '-') W.grid[y * w + x] = 2;
      else if (c === '^') W.spikes.push({ x: px, y: py + 5, w: 8, h: 3, dir: 'u', tx: x, ty: y });
      else if (c === 'v') W.spikes.push({ x: px, y: py, w: 8, h: 3, dir: 'd', tx: x, ty: y });
      else if (c === '<') W.spikes.push({ x: px + 5, y: py, w: 3, h: 8, dir: 'l', tx: x, ty: y });
      else if (c === '>') W.spikes.push({ x: px, y: py, w: 3, h: 8, dir: 'r', tx: x, ty: y });
      else if (c === 'o' || c === 'O') W.crystals.push({ x: px - 1, y: py - 1, w: 10, h: 10, kind: c === 'O' ? 2 : 1, on: true, t: 0, cx: px + 4, cy: py + 4 });
      else if (c === 's') W.springs.push({ x: px, y: py + 3, w: 8, h: 5, dir: 'u', t: 0 });
      else if (c === '{') W.springs.push({ x: px, y: py, w: 5, h: 8, dir: 'r', t: 0 });
      else if (c === '}') W.springs.push({ x: px + 3, y: py, w: 5, h: 8, dir: 'l', t: 0 });
      else if (c === 'c') W.crumbles.push({ x: px, y: py, w: 8, h: 8, st: 0, t: 0 });
      else if (c === 'e') W.embers.push({ x: px, y: py, w: 8, h: 8, sx: px + 4, sy: py + 4, st: 0, id: W.embers.length });
      else if (c === 'P') W.spawn = { x: px, y: py - 3 };
      else if (c === 'z' && !zipSeen.has(y * w + x)) {
        let zw = 0, zh = 0;
        while (ch(x + zw, y) === 'z') zw++;
        while (ch(x, y + zh) === 'z') zh++;
        for (let yy = 0; yy < zh; yy++) for (let xx = 0; xx < zw; xx++) zipSeen.add((y + yy) * w + x + xx);
        const mv = (room.zip && room.zip[W.zips.length]) || [0, -8];
        W.zips.push({
          x: px, y: py, w: zw * TS, h: zh * TS, x0: px, y0: py, x1: px + mv[0] * TS, y1: py + mv[1] * TS,
          st: 0, t: 0, spd: 0, dx: 0, dy: 0, rx: 0, ry: 0, vx: 0, vy: 0,
        });
      }
    }
    return W;
  }

  /* ---------- 충돌 ---------- */
  function exitOpen(W, side) { return W.exit === side || (Array.isArray(W.exit) && W.exit.includes(side)); }
  function tileSolid(W, tx, ty) {
    if (tx < 0) return !exitOpen(W, 'l') || ty >= W.h;
    if (tx >= W.w) return !exitOpen(W, 'r') || ty >= W.h;
    if (ty < 0) return !exitOpen(W, 'u');
    if (ty >= W.h) return false;
    return W.grid[ty * W.w + tx] === 1;
  }
  /** 사각형 r가 단단한 것에 겹치는지. ignoreZip: 그 블록은 빼고 */
  function solidRect(W, x, y, w, h, ignoreZip) {
    const x0 = Math.floor(x / TS), x1 = Math.floor((x + w - 1) / TS), y0 = Math.floor(y / TS), y1 = Math.floor((y + h - 1) / TS);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (tileSolid(W, tx, ty)) return true;
    const r = { x, y, w, h };
    for (const c of W.crumbles) if (c.st < 2 && overlap(r, c)) return true;
    for (const z of W.zips) if (z !== ignoreZip && overlap(r, { x: Math.round(z.x), y: Math.round(z.y), w: z.w, h: z.h })) return true;
    return false;
  }
  /** 발밑 한쪽 발판: 바닥 줄이 정확히 발판 윗면일 때 */
  function onewayBelow(W, p) {
    const by = p.y + p.h;
    if (by % TS !== 0) return false;
    const ty = by / TS;
    if (ty < 0 || ty >= W.h) return false;
    const x0 = Math.floor(p.x / TS), x1 = Math.floor((p.x + p.w - 1) / TS);
    for (let tx = x0; tx <= x1; tx++) if (tx >= 0 && tx < W.w && W.grid[ty * W.w + tx] === 2) return true;
    return false;
  }
  const collide = (W, p, dx, dy) => solidRect(W, p.x + dx, p.y + dy, p.w, p.h);

  /* ---------- 플레이어 ---------- */
  function newPlayer(W, assist) {
    const a = assist || {};
    return {
      x: W.spawn.x, y: W.spawn.y, rx: 0, ry: 0, w: 8, h: 11, vx: 0, vy: 0,
      facing: 1, onGround: true, wasGround: true,
      maxDashes: a.dashes === 2 ? 2 : 1, dashes: a.dashes === 2 ? 2 : 1, stamina: K.stamina, infStamina: !!a.stamina, invincible: !!a.invincible,
      st: 'normal', dashT: 0, dashDx: 0, dashDy: 0, dashCd: 0, dashRefill: 0, dashBuf: 0,
      coyote: 0, buffer: 0, varT: 0, varSpd: 0, forceT: 0, forceX: 0,
      liftX: 0, liftY: 0, liftT: 0, freeze: 0, dead: false, exited: null,
      ember: null, emberGot: [], hopT: 0, lastClimb: 0, autoJ: 0,
    };
  }

  /** 정수 단위로 움직이며 막히면 멈춤. 반환: 막혔으면 true */
  function moveX(W, p, amt, onHit) {
    p.rx += amt;
    let m = Math.round(p.rx);
    if (!m) return false;
    p.rx -= m;
    const s = sign(m);
    while (m) {
      if (!collide(W, p, s, 0)) { p.x += s; m -= s; }
      else {
        // 대시로 낮은 모서리에 걸리면 살짝 위로 올려 줌
        if (p.st === 'dash' && p.dashDy <= 0) {
          let ok = false;
          for (let k = 1; k <= 4; k++) if (!collide(W, p, s, -k)) { p.y -= k; ok = true; break; }
          if (ok) continue;
        }
        p.rx = 0; if (onHit) onHit(); return true;
      }
    }
    return false;
  }
  function moveY(W, p, amt, onHit) {
    p.ry += amt;
    let m = Math.round(p.ry);
    if (!m) return false;
    p.ry -= m;
    const s = sign(m);
    while (m) {
      const blocked = collide(W, p, 0, s) || (s > 0 && onewayBelow(W, p));
      if (!blocked) { p.y += s; m -= s; }
      else {
        // 천장 모서리 보정: 머리가 살짝 걸리면 옆으로 밀어 줌
        if (s < 0) {
          let ok = false;
          for (let k = 1; k <= 4 && !ok; k++) for (const d of [k, -k]) {
            if ((p.vx === 0 || sign(p.vx) === sign(d) || p.st === 'dash') && !collide(W, p, d, -1)) { p.x += d; ok = true; break; }
          }
          if (ok) continue;
        }
        p.ry = 0; if (onHit) onHit(); return true;
      }
    }
    return false;
  }

  function ridingZip(W, p, z) {
    const zr = { x: Math.round(z.x), y: Math.round(z.y), w: z.w, h: z.h };
    if (p.y + p.h === zr.y && p.x + p.w > zr.x && p.x < zr.x + zr.w) return true;
    if (p.st === 'climb' && p.y + p.h > zr.y && p.y < zr.y + zr.h &&
      ((p.facing > 0 && p.x + p.w === zr.x) || (p.facing < 0 && p.x === zr.x + zr.w))) return true;
    return false;
  }

  /* ---------- 장치 업데이트 ---------- */
  function updateWorld(W, p, ev) {
    W.time += DT;
    for (const c of W.crystals) if (!c.on) { c.t -= DT; if (c.t <= 0) { c.on = true; ev.push(['crystalBack', c]); } }
    for (const s of W.springs) if (s.t > 0) s.t -= DT;
    for (const c of W.crumbles) {
      if (c.st === 1) { c.t -= DT; if (c.t <= 0) { c.st = 2; c.t = K.crumbleRespawn; ev.push(['crumbleBreak', c]); } }
      else if (c.st === 2) { c.t -= DT; if (c.t <= 0 && !overlap(p, c)) { c.st = 0; ev.push(['crumbleBack', c]); } }
    }
    for (const z of W.zips) {
      const ride = !p.dead && ridingZip(W, p, z);
      if (z.st === 0 && ride) { z.st = 1; z.t = K.zipWait; ev.push(['zipStart', z]); }
      let tx = z.x, ty = z.y;
      if (z.st === 1) { z.t -= DT; if (z.t <= 0) { z.st = 2; z.spd = 0; } }
      else if (z.st === 2) {
        z.spd = Math.min(K.zipMax, z.spd + K.zipAccel * DT);
        const dx = z.x1 - z.x, dy = z.y1 - z.y, d = Math.hypot(dx, dy);
        const st = z.spd * DT;
        if (d <= st) { tx = z.x1; ty = z.y1; z.st = 3; z.t = K.zipHold; ev.push(['zipHit', z]); }
        else { tx = z.x + dx / d * st; ty = z.y + dy / d * st; }
      } else if (z.st === 3) { z.t -= DT; if (z.t <= 0) z.st = 4; }
      else if (z.st === 4) {
        const dx = z.x0 - z.x, dy = z.y0 - z.y, d = Math.hypot(dx, dy), st = K.zipBack * DT;
        if (d <= st) { tx = z.x0; ty = z.y0; z.st = 0; ev.push(['zipHome', z]); } else { tx = z.x + dx / d * st; ty = z.y + dy / d * st; }
      }
      // 블록을 움직이고, 타고 있으면 같이, 부딪히면 밀기
      const ox = Math.round(z.x), oy = Math.round(z.y);
      z.vx = (tx - z.x) / DT; z.vy = (ty - z.y) / DT;
      z.x = tx; z.y = ty;
      const mx = Math.round(z.x) - ox, my = Math.round(z.y) - oy;
      if ((mx || my) && !p.dead) {
        const zr = { x: Math.round(z.x), y: Math.round(z.y), w: z.w, h: z.h };
        if (ride) {
          p.liftX = z.vx; p.liftY = Math.min(0, z.vy); p.liftT = 0.12;
          pushPlayer(W, p, mx, my, z, ev);
        } else if (overlap(p, zr)) {
          // 블록이 밀고 들어옴 → 밀린 방향으로 밀기
          let px = 0, py = 0;
          if (mx > 0) px = zr.x + zr.w - p.x; else if (mx < 0) px = zr.x - (p.x + p.w);
          if (my > 0) py = zr.y + zr.h - p.y; else if (my < 0) py = zr.y - (p.y + p.h);
          if (Math.abs(px) && (!py || Math.abs(px) <= Math.abs(py))) py = 0; else px = 0;
          pushPlayer(W, p, px, py, z, ev);
        }
      }
    }
  }
  function pushPlayer(W, p, mx, my, z, ev) {
    const sx = sign(mx), sy = sign(my);
    for (let i = 0; i < Math.abs(mx); i++) { if (solidRect(W, p.x + sx, p.y, p.w, p.h, z)) { if (overlapZ(p, z)) return kill(p, ev); break; } p.x += sx; }
    for (let i = 0; i < Math.abs(my); i++) { if (solidRect(W, p.x, p.y + sy, p.w, p.h, z)) { if (overlapZ(p, z)) return kill(p, ev); break; } p.y += sy; }
    if (overlapZ(p, z)) kill(p, ev);
  }
  const overlapZ = (p, z) => overlap(p, { x: Math.round(z.x), y: Math.round(z.y), w: z.w, h: z.h });

  function kill(p, ev) {
    if (p.dead) return;
    if (p.invincible) return;
    p.dead = true; ev.push(['die', p.x + 4, p.y + 6, p.vx, p.vy]);
  }

  /* ---------- 한 프레임 ----------
     inp: { x:-1|0|1, y:-1|0|1, jump:bool(누르고 있음), jumpP:bool(이번에 누름), dashP:bool, grab:bool } */
  function step(W, p, inp, ev) {
    ev = ev || [];
    if (p.dead || p.exited) return ev;
    if (p.freeze > 0) { p.freeze -= DT; return ev; }
    updateWorld(W, p, ev);
    if (p.dead) return ev;

    const ix = inp.x | 0, iy = inp.y | 0;
    // 땅 확인
    p.wasGround = p.onGround;
    p.onGround = p.vy >= 0 && (collide(W, p, 0, 1) || onewayBelow(W, p));
    if (p.onGround) {
      p.coyote = K.coyote;
      if (p.dashRefill <= 0 && p.st !== 'dash' && p.dashes < p.maxDashes) { p.dashes = p.maxDashes; ev.push(['refill']); }
      p.stamina = K.stamina;
      // 땅에 닿으면 불씨 확보
      if (p.ember && p.st !== 'dash') { p.ember.st = 2; p.emberGot.push(p.ember.id); ev.push(['emberGet', p.ember]); p.ember = null; }
    } else if (p.coyote > 0) p.coyote -= DT;
    if (p.infStamina) p.stamina = K.stamina;
    if (!p.wasGround && p.onGround) ev.push(['land', p.x + 4, p.y + p.h, p.lastVy || 0]);
    p.lastVy = p.vy;

    if (inp.jumpP) p.buffer = K.buffer; else if (p.buffer > 0) p.buffer -= DT;
    if (inp.dashP) p.dashBuf = 0.08; else if (p.dashBuf > 0) p.dashBuf -= DT;
    if (p.dashCd > 0) p.dashCd -= DT;
    if (p.dashRefill > 0) p.dashRefill -= DT;
    if (p.forceT > 0) p.forceT -= DT;
    if (p.liftT > 0) p.liftT -= DT; else { p.liftX = 0; p.liftY = 0; }
    if (ix && p.st === 'normal' && p.forceT <= 0) p.facing = ix;

    const wallAt = d => collide(W, p, d * K.wallJumpCheck, 0);
    const doJump = () => {
      p.vy = K.jumpSpd + (p.liftT > 0 ? p.liftY : 0);
      p.vx += ix * K.jumpH + (p.liftT > 0 ? p.liftX : 0);
      p.varT = K.varJump; p.varSpd = p.vy; p.buffer = 0; p.coyote = 0;
      ev.push(['jump', p.x + 4, p.y + p.h]);
    };
    const wallJump = d => { // d: 튀어 나갈 방향
      p.vx = d * K.wallJumpH + (p.liftT > 0 ? p.liftX : 0); p.vy = K.jumpSpd + (p.liftT > 0 ? p.liftY : 0);
      p.forceT = ix === d ? 0.08 : K.wallJumpForce; p.forceX = d; p.facing = d;
      p.varT = K.varJump; p.varSpd = p.vy; p.buffer = 0; p.st = 'normal';
      ev.push(['walljump', p.x + (d > 0 ? 0 : 8), p.y + 6, d]);
    };

    // 대시 시작
    if (p.dashBuf > 0 && p.dashes > 0 && p.dashCd <= 0) {
      let dx = ix, dy = iy;
      if (!dx && !dy) dx = p.facing;
      const n = Math.hypot(dx, dy);
      p.dashDx = dx / n; p.dashDy = dy / n;
      p.dashes--; p.dashBuf = 0; p.dashCd = K.dashCd; p.dashRefill = K.dashRefillCd;
      p.st = 'dash'; p.dashT = K.dashTime; p.varT = 0; p.autoJ = 0;
      p.vx = p.dashDx * K.dashSpd; p.vy = p.dashDy * K.dashSpd;
      if (dx) p.facing = sign(dx);
      p.freeze = K.dashFreeze;
      ev.push(['dash', p.x + 4, p.y + 6, p.dashDx, p.dashDy]);
      return ev;
    }

    if (p.st === 'dash') {
      p.dashT -= DT;
      // 대시 점프
      if (p.buffer > 0) {
        if (p.coyote > 0 && p.dashDy >= 0) {
          const hx = sign(p.dashDx) || p.facing;
          if (p.dashDy > 0 && p.dashDx) { p.vx = hx * K.hyperX; p.vy = K.jumpSpd * 0.5; ev.push(['hyper', p.x + 4, p.y + p.h]); }
          else { p.vx = hx * K.superX; p.vy = K.jumpSpd; ev.push(['super', p.x + 4, p.y + p.h]); }
          p.varT = K.varJump; p.varSpd = p.vy; p.buffer = 0; p.coyote = 0; p.st = 'normal';
          if (p.dashRefill <= 0 || true) { p.dashes = Math.max(p.dashes, p.maxDashes); }
        } else if (!p.onGround) {
          if (wallAt(1)) wallJump(-1); else if (wallAt(-1)) wallJump(1);
        }
      }
      if (p.st === 'dash' && p.dashT <= 0) {
        p.st = 'normal';
        p.vx = p.dashDx * K.endDash; p.vy = p.dashDy * K.endDash;
        if (p.vy < 0) p.vy *= 0.75;
      }
    } else if (p.st === 'climb') {
      const wallStill = collide(W, p, p.facing, 0);
      if (!inp.grab || p.stamina <= 0 || !wallStill) {
        p.st = 'normal';
        if (wallStill === false && iy < 0 && p.vy <= 0) { // 꼭대기 넘기
          p.vy = K.climbHop; p.forceT = K.climbHopForce; p.forceX = p.facing; p.vx = p.facing * 40; ev.push(['hop']);
        }
      } else if (p.buffer > 0) {
        if (ix === -p.facing) wallJump(-p.facing);
        else {
          p.stamina -= K.climbJumpCost;
          p.vy = K.jumpSpd + (p.liftT > 0 ? p.liftY : 0); p.vx = (p.liftT > 0 ? p.liftX : 0);
          p.varT = K.varJump; p.varSpd = p.vy; p.buffer = 0; p.st = 'normal';
          ev.push(['climbjump', p.x + 4, p.y + 6]);
        }
      } else {
        p.vx = 0;
        // 머리 위쪽에 벽이 끝났으면 넘어감
        const topWall = solidRect(W, p.x + p.facing, p.y, p.w, 5);
        let target = 0;
        if (iy < 0) {
          if (!topWall) { p.st = 'normal'; p.vy = K.climbHop; p.forceT = K.climbHopForce; p.forceX = p.facing; p.vx = p.facing * 40; ev.push(['hop']); }
          else { target = K.climbUp; p.stamina -= K.climbUpCost * DT; }
        } else if (iy > 0) target = K.climbDown;
        else p.stamina -= K.climbStillCost * DT;
        if (p.st === 'climb') {
          if (iy < 0 && collide(W, p, 0, -1)) target = 0;
          p.vy = approach(p.vy, target, 900 * DT);
          if (p.stamina < 0) p.stamina = 0;
        }
      }
    }

    if (p.st === 'normal') {
      // 벽 잡기
      if (inp.grab && p.stamina > 0 && p.vy >= -40 && !(p.onGround && iy > 0)) {
        let d = 0;
        if (collide(W, p, p.facing, 0)) d = p.facing;
        else if (ix && collide(W, p, ix, 0)) d = ix;
        if (d) { p.st = 'climb'; p.facing = d; p.vx = 0; p.vy = Math.max(Math.min(p.vy, 30), -10); p.varT = 0; ev.push(['grab']); }
      }
    }
    if (p.st === 'normal') {
      const fx = p.forceT > 0 ? p.forceX : ix;
      const mult = p.onGround ? 1 : K.airMult;
      if (Math.abs(p.vx) > K.maxRun && sign(p.vx) === fx) p.vx = approach(p.vx, K.maxRun * fx, K.runReduce * mult * DT);
      else p.vx = approach(p.vx, K.maxRun * fx, K.runAccel * mult * DT);
      // 떨어지기
      let mf = K.maxFall;
      if (iy > 0 && !p.onGround) mf = K.fastFall;
      if (ix && p.vy > 0 && !inp.grab && collide(W, p, ix, 0)) { mf = K.wallSlide; if (W.time % 0.1 < DT) ev.push(['slide', p.x + (ix > 0 ? 8 : 0), p.y + 8]); }
      const gm = Math.abs(p.vy) < K.halfGrav && inp.jump ? 0.5 : 1;
      if (p.vy > mf) p.vy = approach(p.vy, mf, K.fastFallAccel * DT * 2);
      else p.vy = approach(p.vy, mf, K.grav * gm * DT);
      if (p.autoJ > 0) p.autoJ -= DT;
      if (p.varT > 0) { if (inp.jump || p.autoJ > 0) p.vy = Math.min(p.vy, p.varSpd); else p.varT = 0; p.varT -= DT; }
      if (p.buffer > 0) {
        if (p.coyote > 0) doJump();
        else if (wallAt(1)) wallJump(-1);
        else if (wallAt(-1)) wallJump(1);
      }
    } else if (p.st === 'climb') {
      // (위에서 처리)
    }

    // 바람
    let wind = 0;
    if (W.wind && p.st !== 'climb') wind = W.wind * (p.onGround ? 0.5 : 1);

    const vyBefore = p.vy;
    moveX(W, p, (p.vx + wind) * DT, () => { if (p.st !== 'dash' || Math.abs(p.dashDx) > 0.5) p.vx = 0; });
    moveY(W, p, p.vy * DT, () => {
      if (p.vy > 0) { p.vy = 0; } else { p.vy = 0; p.varT = 0; }
    });
    if (p.st === 'dash' && p.dashDy > 0 && vyBefore > 0 && collide(W, p, 0, 1)) p.vy = 0;

    // 가시
    const hb = { x: p.x + 1, y: p.y + 1, w: p.w - 2, h: p.h - 2 };
    for (const s of W.spikes) {
      if (!overlap(hb, s)) continue;
      if ((s.dir === 'u' && p.vy >= 0) || (s.dir === 'd' && p.vy <= 0) || (s.dir === 'l' && p.vx >= 0) || (s.dir === 'r' && p.vx <= 0) || p.st === 'climb') { kill(p, ev); return ev; }
    }
    // 수정
    for (const c of W.crystals) {
      if (!c.on || !overlap(p, c)) continue;
      const need = c.kind === 2 ? 2 : p.maxDashes;
      if (p.dashes < need || p.stamina < 20) {
        p.dashes = Math.max(p.dashes, need); p.stamina = K.stamina;
        c.on = false; c.t = K.crystalRespawn; p.freeze = 0.05;
        ev.push(['crystal', c]);
      }
    }
    // 스프링
    for (const s of W.springs) {
      if (s.t > 0 || !overlap(p, s)) continue;
      s.t = 0.15; p.st = 'normal'; p.dashes = Math.max(p.dashes, p.maxDashes); p.stamina = K.stamina; p.varT = 0;
      if (s.dir === 'u') { p.vy = K.springUp; p.y = Math.min(p.y, s.y - p.h); p.varT = 0.2; p.varSpd = p.vy; p.autoJ = 0.2; }
      else { const d = s.dir === 'r' ? 1 : -1; p.vx = d * K.springSideX; p.vy = K.springSideY; p.forceT = 0.16; p.forceX = d; p.facing = d; p.varT = 0.15; p.varSpd = p.vy; p.autoJ = 0.15; }
      ev.push(['spring', s]);
    }
    // 무너지는 발판: 위에 서거나 잡으면 흔들림
    for (const c of W.crumbles) {
      if (c.st !== 0) continue;
      const on = (p.y + p.h === c.y && p.x + p.w > c.x && p.x < c.x + c.w) ||
        (p.st === 'climb' && p.y + p.h > c.y && p.y < c.y + c.h && ((p.facing > 0 && p.x + p.w === c.x) || (p.facing < 0 && p.x === c.x + c.w)));
      if (on) { c.st = 1; c.t = K.crumbleTime; ev.push(['crumble', c]); }
    }
    // 불씨
    for (const e of W.embers) if (e.st === 0 && !p.ember && overlap(p, e)) { e.st = 1; p.ember = e; ev.push(['emberTouch', e]); }

    // 방 밖으로
    if (p.y > W.ph + 4) { kill(p, ev); return ev; }
    if (p.x + p.w / 2 > W.pw && exitOpen(W, 'r')) p.exited = 'r';
    else if (p.x + p.w / 2 < 0 && exitOpen(W, 'l')) p.exited = 'l';
    else if (p.y + p.h / 2 < 0 && exitOpen(W, 'u')) p.exited = 'u';
    if (p.exited) {
      if (p.ember) { p.ember.st = 2; p.emberGot.push(p.ember.id); ev.push(['emberGet', p.ember]); p.ember = null; }
      ev.push(['exit', p.exited]);
    }
    return ev;
  }

  /** 풀이기를 위해 월드/플레이어 상태 복사 */
  function snap(W, p) {
    return {
      p: Object.assign({}, p, { emberGot: p.emberGot.slice() }),
      t: W.time,
      c: W.crystals.map(c => [c.on, c.t]), s: W.springs.map(s => s.t), k: W.crumbles.map(c => [c.st, c.t]),
      z: W.zips.map(z => [z.x, z.y, z.st, z.t, z.spd, z.vx, z.vy]), e: W.embers.map(e => e.st),
    };
  }
  function restore(W, S) {
    W.time = S.t;
    S.c.forEach((v, i) => { W.crystals[i].on = v[0]; W.crystals[i].t = v[1]; });
    S.s.forEach((v, i) => { W.springs[i].t = v; });
    S.k.forEach((v, i) => { W.crumbles[i].st = v[0]; W.crumbles[i].t = v[1]; });
    S.z.forEach((v, i) => { const z = W.zips[i]; [z.x, z.y, z.st, z.t, z.spd, z.vx, z.vy] = v; });
    S.e.forEach((v, i) => { W.embers[i].st = v; });
    const p = Object.assign({}, S.p, { emberGot: S.p.emberGot.slice() });
    if (p.ember) p.ember = W.embers[p.ember.id];
    return p;
  }

  const API = { TS, DT, K, build, newPlayer, step, solidRect, snap, restore, overlap };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.PHYS = API;
})(typeof window !== 'undefined' ? window : globalThis);
