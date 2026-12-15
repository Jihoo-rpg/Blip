/* =====================================================================
   ai.js — 봇 (같은 편/상대편 컴퓨터)
   - 길찾기: 목표 칸에서 퍼져 나가는 거리 지도(흐름장)를 만들어 따라가요 (벽이 부서지면 다시 계산)
   - 판단: 목표(크리스탈/구역/상자/보스) · 싸움(사거리 유지, 좌우 회피) · 후퇴(체력 낮을 때) · 총알 피하기
   - 실력(diff 0~2): 조준 오차, 반응 속도, 필살기 쓰는 판단
   ===================================================================== */
(function (root) {
  'use strict';
  const D = root.DATA || require('./data.js');
  const E = root.ENG || require('./engine.js');
  const T = D.TILE, DT = E.DT;
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- 흐름장 ---------- */
  function flow(w, tx, ty) {
    w.flows = w.flows || {};
    const key = ty * w.W + tx;
    const f = w.flows[key];
    if (f && f.gv === (w.gv || 0)) { f.used = w.t; return f.d; }
    const d = new Int16Array(w.W * w.H).fill(-1);
    const q = new Int32Array(w.W * w.H);
    let qh = 0, qt = 0;
    if (tx < 0 || ty < 0 || tx >= w.W || ty >= w.H) return d;
    d[key] = 0; q[qt++] = key;
    while (qh < qt) {
      const k = q[qh++], x = k % w.W, y = (k / w.W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w.W || ny >= w.H) continue;
        const nk = ny * w.W + nx;
        if (d[nk] >= 0 || E.SOLID[w.grid[nk]]) continue;
        d[nk] = d[k] + 1; q[qt++] = nk;
      }
    }
    // 캐시가 너무 커지지 않게
    const keys = Object.keys(w.flows);
    if (keys.length > 40) for (const k of keys) if (w.t - w.flows[k].used > 3) delete w.flows[k];
    w.flows[key] = { d, gv: w.gv || 0, used: w.t };
    return d;
  }
  /** (x,y)에서 목표 쪽으로 가는 방향 벡터 */
  function steer(w, u, gx, gy) {
    const tx = Math.floor(gx / T), ty = Math.floor(gy / T);
    const cx = Math.floor(u.x / T), cy = Math.floor(u.y / T);
    if (tx === cx && ty === cy) { const dx = gx - u.x, dy = gy - u.y, l = Math.hypot(dx, dy); return l < 4 ? [0, 0] : [dx / l, dy / l]; }
    // 바로 보이면 직선으로
    if (Math.hypot(gx - u.x, gy - u.y) < 6 * T && clearWalk(w, u.x, u.y, gx, gy, u.r)) { const dx = gx - u.x, dy = gy - u.y, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; }
    const d = flow(w, tx, ty);
    let cur = d[cy * w.W + cx];
    if (cur < 0) { // 벽 안 같은 이상한 곳 → 그냥 직선
      const dx = gx - u.x, dy = gy - u.y, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l];
    }
    // 내리막을 따라 최대 3칸 앞을 보고, 직선으로 갈 수 있는 가장 먼 칸으로
    let px = cx, py = cy, best = null;
    for (let s = 0; s < 4; s++) {
      let nb = null, nd = d[py * w.W + px];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = px + dx, ny = py + dy;
        if (nx < 0 || ny < 0 || nx >= w.W || ny >= w.H) continue;
        const v = d[ny * w.W + nx];
        if (v >= 0 && v < nd) { nd = v; nb = [nx, ny]; }
      }
      if (!nb) break;
      [px, py] = nb;
      const wx = (px + 0.5) * T, wy = (py + 0.5) * T;
      if (s === 0 || clearWalk(w, u.x, u.y, wx, wy, u.r * 0.9)) best = [wx, wy]; else break;
    }
    if (!best) { const dx = gx - u.x, dy = gy - u.y, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; }
    const dx = best[0] - u.x, dy = best[1] - u.y, l = Math.hypot(dx, dy) || 1;
    return [dx / l, dy / l];
  }
  function clearWalk(w, ax, ay, bx, by, r) {
    const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 12);
    const nx = -(by - ay) / (d || 1), ny = (bx - ax) / (d || 1);
    for (let i = 1; i <= n; i++) {
      const t = i / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
      if (E.solidAt(w, x, y) || E.solidAt(w, x + nx * r, y + ny * r) || E.solidAt(w, x - nx * r, y - ny * r)) return false;
    }
    return true;
  }

  /* ---------- 사거리 ---------- */
  function atkRange(h) { const A = h.hero.atk; return A.range * T; }
  function supRange(h) { const S = h.hero.sup; return (S.range || S.rad || 4) * T; }
  const isMelee = h => h.hero.atk.range < 4;

  /* ---------- 한 봇 판단 ---------- */
  function think(w, h) {
    const B = h.ai || (h.ai = { t: 0, strafe: rnd(0, 6), goal: null, stuck: 0, lx: h.x, ly: h.y, fireDelay: 0, react: 0, dodge: null, wander: null, sup: 0 });
    const I = h.in;
    if (!h.alive) { I.mx = I.my = 0; return; }
    const diff = h.diff == null ? 1 : h.diff;
    B.t += DT; B.fireDelay -= DT; B.react -= DT;
    // 적 찾기 (보이는 것만)
    let tgt = null, td = 1e9;
    const ar = atkRange(h);
    for (const u of w.units) {
      if (!u.alive || !E.enemy(u, h) || u.kind === 'dummy') continue;
      if (u.kind === 'hero' && !E.visibleTo(w, h, u)) continue;
      let d = Math.hypot(u.x - h.x, u.y - h.y);
      if (u.kind === 'turret') d *= 1.3;
      if (u.kind === 'hero') d *= 0.75 + 0.5 * (u.hp / u.maxHp); // 약한 적 먼저
      if (d < td) { td = d; tgt = u; }
    }
    const tdist = tgt ? Math.hypot(tgt.x - h.x, tgt.y - h.y) : 1e9;
    // 기억: 방금 본 적이 풀숲에 들어가면 그쪽으로 잠깐 쏴요
    if (tgt) B.last = { x: tgt.x, y: tgt.y, t: w.t, u: tgt };

    /* ---- 어디로 갈지 ---- */
    let gx = h.x, gy = h.y, want = 'goal';
    const hpR = h.hp / h.maxHp;
    const mode = w.mode;
    const enemiesNear = w.heroes.filter(e => e.alive && E.enemy(e, h) && Math.hypot(e.x - h.x, e.y - h.y) < 6 * T && E.visibleTo(w, h, e)).length;
    let retreat = hpR < 0.3 && enemiesNear > 0 && mode !== 'boss';
    if (mode === 'gem' && h.crystals >= 4 && hpR < 0.6 && enemiesNear) retreat = true;
    if (mode === 'solo' && hpR < 0.35 && enemiesNear) retreat = true;

    const goal = objective(w, h, B);
    if (goal) { gx = goal.x; gy = goal.y; }

    if (retreat) {
      want = 'retreat';
      // 적 반대쪽, 가능하면 우리 진영/풀숲
      let ax = 0, ay = 0;
      for (const e of w.heroes) if (e.alive && E.enemy(e, h)) { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < 8 * T) { ax += (h.x - e.x) / d; ay += (h.y - e.y) / d; } }
      if (mode === 'solo' || mode === 'boss') { gx = h.x + ax * 4 * T; gy = h.y + ay * 4 * T; }
      else { gx = h.sx; gy = h.sy; }
      if (mode === 'solo') { gx = Math.max(w.poison.inset + T * 2, Math.min(w.pw - w.poison.inset - 2 * T, gx)); gy = Math.max(w.poison.inset + 2 * T, Math.min(w.ph - w.poison.inset - 2 * T, gy)); }
    } else if (tgt && (tgt.kind === 'hero' || tgt.kind === 'boss' || tgt.kind === 'minion' || tgt.kind === 'turret')) {
      // 싸움: 사거리 유지
      const pref = isMelee(h) ? 0 : h.hero.atk.type === 'lob' ? ar * 0.8 : ar * 0.72;
      const engage = tdist < Math.max(ar * 1.6, 6 * T) || (goal && goal.fight);
      if (engage) {
        want = 'fight';
        const a = Math.atan2(tgt.y - h.y, tgt.x - h.x);
        const side = Math.sin(B.t * 1.3 + B.strafe) > 0 ? 1 : -1;
        let dd = tdist - pref;
        if (isMelee(h)) { gx = tgt.x; gy = tgt.y; }
        else {
          const k = Math.max(-1, Math.min(1, dd / (2 * T)));
          gx = h.x + Math.cos(a) * k * 2 * T + Math.cos(a + Math.PI / 2) * side * 1.4 * T;
          gy = h.y + Math.sin(a) * k * 2 * T + Math.sin(a + Math.PI / 2) * side * 1.4 * T;
          // 목표 지점(구역)을 너무 벗어나지 않게
          if (goal && goal.hold) { gx = (gx + goal.x) / 2; gy = (gy + goal.y) / 2; }
        }
      }
    }
    // 총알 피하기
    B.dodgeT = (B.dodgeT || 0) - DT;
    if (B.dodgeT <= 0 && Math.random() < 0.35 + 0.25 * diff) {
      B.dodgeT = 0.15;
      B.dodge = null;
      for (const p of w.proj) {
        if (p.team === h.team) continue;
        if (p.lob) {
          if (Math.hypot(p.tx - h.x, p.ty - h.y) < (p.blast || T) + h.r) { const a = Math.atan2(h.y - p.ty, h.x - p.tx); B.dodge = [Math.cos(a), Math.sin(a)]; break; }
          continue;
        }
        const rx = h.x - p.x, ry = h.y - p.y, sp = Math.hypot(p.vx, p.vy) || 1;
        const along = (rx * p.vx + ry * p.vy) / sp;
        if (along < 0 || along > sp * 0.45) continue;
        const perp = (rx * p.vy - ry * p.vx) / sp;
        if (Math.abs(perp) < h.r + p.r + 8) { const s = perp >= 0 ? 1 : -1; B.dodge = [p.vy / sp * s, -p.vx / sp * s]; break; }
      }
    }
    // 이동 벡터
    let mv;
    if (B.dodge) mv = B.dodge;
    else if (Math.hypot(gx - h.x, gy - h.y) < 0.35 * T) mv = [0, 0];
    else mv = steer(w, h, gx, gy);
    // 막혀서 못 움직이면 흔들기
    B.stuck += DT;
    if (B.stuck > 1) { const moved = Math.hypot(h.x - B.lx, h.y - B.ly); B.stuck = 0; B.lx = h.x; B.ly = h.y; if (moved < 0.3 * T && (mv[0] || mv[1])) B.wander = { t: 0.5, a: rnd(0, Math.PI * 2) }; }
    if (B.wander) { B.wander.t -= DT; mv = [Math.cos(B.wander.a), Math.sin(B.wander.a)]; if (B.wander.t <= 0) B.wander = null; }
    I.mx = mv[0]; I.my = mv[1];

    /* ---- 공격 ---- */
    const aimErr = [0.26, 0.15, 0.07][diff] || 0.15;
    if (tgt && B.react <= 0) {
      const A = h.hero.atk;
      const inRange = A.type === 'tongue' ? tdist < ar : A.type === 'lob' ? tdist < ar + tgt.r * 0.5 : A.type === 'melee' ? tdist < ar + tgt.r : tdist < ar * 0.97 + tgt.r * 0.5;
      const canSee = A.type === 'lob' || E.los(w, h.x, h.y, tgt.x, tgt.y);
      if (inRange && canSee && h.ammo >= 1 && B.fireDelay <= 0) {
        const sp = (A.speed || 12) * T;
        const tt = A.type === 'lob' ? A.flight : tdist / sp;
        const tv = tgt.kind === 'hero' ? [tgt.mv.x * tgt.spd, tgt.mv.y * tgt.spd] : [0, 0];
        const lead = diff >= 1 ? 0.9 : 0.4;
        const ax = tgt.x + tv[0] * tt * lead, ay = tgt.y + tv[1] * tt * lead;
        const ang = Math.atan2(ay - h.y, ax - h.x) + rnd(-aimErr, aimErr);
        I.fire = { ang, dist: Math.hypot(ax - h.x, ay - h.y) };
        B.fireDelay = h.ammo >= 2.5 ? rnd(0.15, 0.35) : rnd(0.35, 0.7) + (2 - diff) * 0.12;
      }
      // 필살기
      if (h.superC >= 1) {
        const S = h.hero.sup, sr = supRange(h);
        let use = false, ang = Math.atan2(tgt.y - h.y, tgt.x - h.x), d2 = tdist;
        if (S.type === 'charge') use = tdist < sr * 0.9;
        else if (S.type === 'roll') use = tdist < 5 * T;
        else if (S.type === 'swamp') use = tdist < sr;
        else if (S.type === 'beam') use = tdist < sr * 0.9;
        else if (S.type === 'bigLob' || S.type === 'tornado') use = tdist < sr;
        else if (S.type === 'leap') use = tdist < sr && (tgt.hp < tgt.maxHp * 0.7 || tgt.kind !== 'hero');
        else if (S.type === 'ring') use = tdist < S.rad * T * 0.85;
        else if (S.type === 'turret') { use = tdist < 7 * T; d2 = Math.min(tdist * 0.5, sr); }
        else if (S.type === 'healZone') {
          const hurt = w.heroes.filter(a => a.alive && a.team === h.team && a.hp < a.maxHp * 0.6 && Math.hypot(a.x - h.x, a.y - h.y) < sr);
          if (hurt.length) { const a = hurt[0]; ang = Math.atan2(a.y - h.y, a.x - h.x); d2 = Math.hypot(a.x - h.x, a.y - h.y); use = true; }
          else use = tdist < sr;
        }
        if (use && Math.random() < 0.25 + diff * 0.15) I.sfire = { ang: ang + rnd(-aimErr, aimErr) * 0.6, dist: d2 };
      }
      B.react = [0.3, 0.16, 0.08][diff] || 0.16;
    } else if (!tgt && B.last && w.t - B.last.t < 1.5 && h.ammo >= 2.5 && Math.random() < 0.02) {
      // 풀숲으로 사라진 적 쪽으로 찔러 보기
      I.fire = { ang: Math.atan2(B.last.y - h.y, B.last.x - h.x), dist: Math.hypot(B.last.x - h.x, B.last.y - h.y) };
    }
    // 상자 부수기 (생존전)
    if (!tgt && w.mode === 'solo' && goal && goal.crate && h.ammo >= 1 && B.fireDelay <= 0) {
      const d = Math.hypot(goal.cx - h.x, goal.cy - h.y);
      if (d < ar * 0.9 && (h.hero.atk.type === 'lob' || E.los(w, h.x, h.y, goal.cx - Math.cos(Math.atan2(goal.cy - h.y, goal.cx - h.x)) * T * 0.55, goal.cy - Math.sin(Math.atan2(goal.cy - h.y, goal.cx - h.x)) * T * 0.55))) {
        I.fire = { ang: Math.atan2(goal.cy - h.y, goal.cx - h.x), dist: d }; B.fireDelay = 0.3;
      }
    }
    // 가젯
    if (h.gad > 0 && h.gadCd <= 0) {
      const G = h.hero.gadget;
      let use = false;
      if (G.type === 'heal') use = hpR < 0.4;
      else if (G.type === 'invis') use = hpR < 0.35 && enemiesNear > 0;
      else if (G.type === 'mine') use = tgt && tdist < 3 * T;
      else if (G.type === 'teamHeal') use = w.heroes.filter(a => a.alive && a.team === h.team && a.hp < a.maxHp * 0.55 && Math.hypot(a.x - h.x, a.y - h.y) < 4 * T).length >= 1 && hpR < 0.8;
      else if (G.type === 'dash') use = (retreat && enemiesNear > 0) || (tgt && isMelee(h) && tdist > 2.5 * T && tdist < 5 * T);
      else if (G.type === 'shield') use = tgt && tdist < 4 * T && hpR < 0.7;
      else if (G.type === 'knock') use = tgt && tdist < 2.5 * T;
      else if (G.type === 'nova') use = tgt && tdist < 4 * T;
      else if (G.type === 'thorns') use = tgt && tdist < 3 * T && hpR < 0.8;
      else if (G.type === 'hop') use = retreat && enemiesNear > 0;
      if (use && Math.random() < 0.08) I.gad = true;
    }
  }

  /* ---------- 모드별 목표 ---------- */
  function objective(w, h, B) {
    const M = w.mode;
    if (M === 'gem') {
      const g = w.gem;
      // 우리 팀이 이기고 있으면(카운트다운) 뒤로 빠져서 버티기
      if (g.team === h.team && h.crystals > 0) return { x: h.sx + (h.x > w.pw / 2 ? -T : T), y: h.sy + (h.team === 'blue' ? -2 * T : 2 * T) };
      if (g.team && g.team !== h.team) { // 상대 카운트다운 → 공격하러
        const car = w.heroes.filter(e => e.alive && E.enemy(e, h) && e.crystals > 0).sort((a, b) => b.crystals - a.crystals)[0];
        if (car) return { x: car.x, y: car.y, fight: true };
      }
      // 땅에 떨어진 크리스탈
      let best = null, bd = 1e9;
      for (const p of w.picks) if (p.k === 'gem') { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < bd) { bd = d; best = p; } }
      if (best && bd < 9 * T && !(h.crystals >= 5 && bd > 3 * T)) return { x: best.x, y: best.y };
      if (h.crystals >= 5) return { x: (h.sx + g.mine.x) / 2, y: (h.sy + g.mine.y) / 2 };
      // 역할별 자리: 첫 번째 봇은 광산, 나머지는 조금 앞/옆
      const side = (h.idx % 3) - 1;
      const fwd = h.team === 'blue' ? 1 : -1;
      return { x: g.mine.x + side * 3 * T, y: g.mine.y + fwd * (h.idx % 3 === 1 ? 2.5 : 1.2) * T };
    }
    if (M === 'zone') {
      const z = w.zone, side = (h.idx % 3) - 1;
      return { x: z.x + side * 1.2 * T, y: z.y + (h.team === 'blue' ? 0.6 : -0.6) * T, hold: true };
    }
    if (M === 'solo') {
      const P = w.poison, safe = (x, y) => x > P.inset + 2 * T && y > P.inset + 2 * T && x < w.pw - P.inset - 2 * T && y < w.ph - P.inset - 2 * T;
      // 독구름이 가까우면 가운데로
      if (!safe(h.x, h.y)) return { x: w.pw / 2, y: w.ph / 2 };
      // 에너지 줍기
      let best = null, bd = 1e9;
      for (const p of w.picks) if (p.k === 'energy') { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < bd && safe(p.x, p.y)) { bd = d; best = p; } }
      if (best && bd < 10 * T) return { x: best.x, y: best.y };
      // 상자 부수기
      if (!B.crate || w.grid[B.crate.k] !== 5 || w.t - B.crate.t > 12) {
        B.crate = null; let cd = 1e9;
        for (const k in w.crate) { const x = (k % w.W + 0.5) * T, y = (((k / w.W) | 0) + 0.5) * T; const d = Math.hypot(x - h.x, y - h.y); if (d < cd && safe(x, y)) { cd = d; B.crate = { k: +k, x, y, t: w.t }; } }
      }
      if (B.crate) {
        const a = Math.atan2(h.y - B.crate.y, h.x - B.crate.x), stand = Math.min(atkRange(h) * 0.6, 3 * T);
        return { x: B.crate.x + Math.cos(a) * stand, y: B.crate.y + Math.sin(a) * stand, crate: true, cx: B.crate.x, cy: B.crate.y };
      }
      // 아무것도 없으면 가장 가까운 적에게
      const e = w.heroes.filter(x => x.alive && x !== h).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];
      if (e) return { x: e.x, y: e.y, fight: true };
      return { x: w.pw / 2, y: w.ph / 2 };
    }
    if (M === 'boss') {
      const b = w.boss; if (!b || !b.alive) return null;
      const a = (h.idx / 3) * Math.PI * 2 + w.t * 0.25;
      const r = isMelee(h) ? 1.5 * T : Math.min(atkRange(h) * 0.7, 5 * T);
      return { x: b.x + Math.cos(a) * r, y: b.y + Math.sin(a) * r, fight: true };
    }
    return null;
  }

  function stepBots(w) { for (const h of w.heroes) if (h.bot) think(w, h); }
  const API = { stepBots, think, steer, flow };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.AI = API;
})(typeof window !== 'undefined' ? window : globalThis);
