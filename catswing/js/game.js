// 게임 본체: 진자 물리 · 줄 잡기/놓기 · 무한 맵 (도달 가능 검증) · 장애물 · 코인 · 점수 · 카메라 · 파티클 · 그리기
(function () {
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const G = 2000;            // 중력 (세계 단위/초²)
const STEP = 1 / 240;      // 물리 한 걸음
const AMIN = .95;          // 매달려 있을 때 보장되는 최소 흔들림 (약 55°) → 언제나 다음 줄에 닿을 수 있음
const AMAX = 1.95;         // 너무 세게 돌지 않게
const GRAB_R = 36;         // 줄을 잡는 거리 (보이는 밧줄 어디든)
const CAT_S = .9;          // 고양이 크기
const HAND = 48 * CAT_S;   // 손 → 가슴 거리
const BODY_R = 30;         // 장애물 · 코인 충돌 반지름
const PERFECT = [30, 58];  // 놓는 각도(도) 이 안이면 PERFECT

const cv = document.getElementById('game'), g = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, SC = 1, VW = 1600, VH = 900;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1) * (STORE.set.quality === 'low' ? .6 : 1);
  W = innerWidth; H = innerHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  SC = Math.min(H / 800, W / (W < H ? 470 : 560)); VW = W / SC; VH = H / SC;
  BG.setScale(SC * DPR * (STORE.set.quality === 'low' ? .8 : 1));
}
addEventListener('resize', resize);

// ---------------- 상태 ----------------
const S = {
  mode: 'menu', t: 0, slow: 1, slowT: 0,
  cat: null, ropes: [], obs: [], coins: [], parts: [], pops: [], trail: [],
  cam: { x: 0, y: 0, z: 1, shake: 0 },
  score: 0, coinsRun: 0, combo: 0, maxCombo: 0, perfects: 0, grabs: 0, fades: 0, lastGrabT: -9, startX: 0, maxX: 0,
  theme: 0, themeFrom: 0, themeK: 1, gm: 1, gust: 0, gustT: 6, updrafts: [], nextIdx: 0, genX: 0, genY: 0, auto: false, tut: 0, dead: null,
};
window.GAME = { S, on: {}, CAT_S };
const emit = (k, ...a) => GAME.on[k] && GAME.on[k](...a);

// ---------------- 줄 ----------------
// 종류: static 고정 · moveX 좌우 · moveY 위아래 · rotate 원을 돌며 · fade 잡으면 잠시 뒤 끊어짐
function makeRope(i, x, y, len, type) {
  const r = { i, bx: x, by: y, len, type, amp: 0, spd: 0, ph: Math.random() * TAU, rad: 0, visited: false, broken: false, fadeT: 0, fadeMax: 0, seg: [], theme: themeAhead(i) };
  if (type === 'moveX') { r.amp = 45 + Math.random() * 35; r.spd = .9 + Math.random() * .6; }
  if (type === 'moveY') { r.amp = 40 + Math.random() * 30; r.spd = 1 + Math.random() * .6; }
  if (type === 'rotate') { r.rad = 55 + Math.random() * 20; r.spd = (Math.random() < .5 ? -1 : 1) * (1.1 + Math.random() * .5); }
  if (type === 'fade') r.fadeMax = 1.7 - Math.min(.5, i / 400);
  const a = anchor(r, 0), n = 12; for (let k = 0; k <= n; k++) r.seg.push({ x: a.x, y: a.y + len * k / n, px: a.x, py: a.y + len * k / n });
  return r;
}
// 이 줄에 닿을 때쯤의 지역 (지금 점수 + 남은 줄 수)
function themeAhead(i) { const cur = S.cat && S.cat.rope ? S.cat.rope.i : 0; return BG.themeFor((S.score || 0) + Math.max(0, i - cur)); }
function anchor(r, t) {
  if (r.type === 'moveX') return { x: r.bx + Math.sin(t * r.spd + r.ph) * r.amp, y: r.by };
  if (r.type === 'moveY') return { x: r.bx, y: r.by + Math.sin(t * r.spd + r.ph) * r.amp };
  if (r.type === 'rotate') return { x: r.bx + Math.cos(t * r.spd + r.ph) * r.rad, y: r.by + Math.sin(t * r.spd + r.ph) * r.rad };
  return { x: r.bx, y: r.by };
}
function anchorVel(r, t) { const a = anchor(r, t), b = anchor(r, t + .01); return { x: (b.x - a.x) / .01, y: (b.y - a.y) / .01 }; }

// ---------------- 도달 가능 검사 ----------------
// 앞 줄에서 '최소 흔들림'으로만 흔들려도, 어떤 타이밍에 놓으면 다음 줄에 닿는 궤적이 있어야 함
function reachPath(prev, nx, ny, nlen, margin) {
  const L = prev.len * .92, ax = prev.bx, ay = prev.by;
  let best = null;
  for (let k = 0; k <= 24; k++) {
    const th = -AMIN * .2 + (AMIN * 1.15) * k / 24; if (th > AMIN) break;
    const w = Math.sqrt(Math.max(0, 2 * G / L * (Math.cos(th) - Math.cos(AMIN)))); if (w < .3) continue;
    let x = ax + L * Math.sin(th), y = ay + L * Math.cos(th), vx = L * w * Math.cos(th), vy = -L * w * Math.sin(th);
    const pts = [];
    for (let s = 0; s < 180; s++) { // 3초
      vy += G / 60; vx *= .998; x += vx / 60; y += vy / 60; pts.push([x, y]);
      if (y > ay + 900) break;
      // 다음 줄(아래로 늘어진 선분)과 거리
      const dx = x - nx, dy = clamp(y, ny, ny + nlen) - y, d = Math.hypot(dx, dy);
      if (d < GRAB_R - margin && y > ny + 20) { if (!best || pts.length < best.pts.length) best = { th, pts, hit: [x, y] }; break; }
    }
  }
  return best;
}

// ---------------- 맵 만들기 (끝없이) ----------------
function difficulty(i) { return clamp(i / 140, 0, 1); }
function pickType(i) {
  const r = Math.random(), d = difficulty(i);
  if (i < 12) return 'static';
  const city = BG.THEMES[themeAhead(i)].id === 'city', snow = BG.THEMES[themeAhead(i)].id === 'snow';
  const pm = i > 12 ? (.12 + d * .14) * (city ? 2.2 : 1) : (city ? .3 : 0), pf = i > 28 ? (.08 + d * .12) * (snow ? 2 : 1) : 0, pr = i > 42 ? .06 + d * .12 : 0;
  if (r < pm) return Math.random() < .55 ? 'moveX' : 'moveY';
  if (r < pm + pf) return 'fade';
  if (r < pm + pf + pr) return 'rotate';
  return 'static';
}
function genNext() {
  const prev = S.ropes[S.ropes.length - 1], i = S.nextIdx++;
  const d = difficulty(i), easy = i < 6 ? .75 : 1;
  let type = pickType(i);
  let len = clamp(150 + Math.random() * (50 + d * 110) - (type === 'rotate' ? 20 : 0), 130, 300);
  let dx = (250 + d * 180 + (Math.random() - .5) * 60) * easy, dy = (Math.random() - .5) * (90 + d * 160);
  let ny = clamp(prev.by + dy, -230, 170), path = null;
  const margin = type === 'static' || type === 'fade' ? 6 : 14;
  for (let tries = 0; tries < 14 && !path; tries++) {
    path = reachPath(prev, prev.bx + dx, ny, len, margin);
    if (!path) { dx *= .9; ny = lerp(ny, prev.by - 20, .25); if (tries > 8) len = Math.min(300, len + 15); }
  }
  if (!path) { type = 'static'; dx = 200; ny = prev.by; len = Math.max(170, prev.len); path = reachPath(prev, prev.bx + dx, ny, len, 0); }
  const r = makeRope(i, prev.bx + dx, ny, len, type);
  S.ropes.push(r);
  // 코인: 확실히 닿는 궤적 위에 줄지어 놓음
  if (path && i > 2 && Math.random() < .55 + d * .2) {
    const pts = path.pts, n = 3 + (Math.random() * 3 | 0), a = Math.floor(pts.length * .25), b = Math.floor(pts.length * .8);
    for (let k = 0; k < n; k++) { const p = pts[Math.floor(a + (b - a) * k / Math.max(1, n - 1))]; if (p) S.coins.push({ x: p[0], y: p[1] - 6, big: false, got: false, t: Math.random() * 6 }); }
    if (Math.random() < .08 + d * .06) { const p = pts[Math.floor(pts.length * .5)]; if (p) S.coins.push({ x: p[0], y: p[1] - 60, big: true, got: false, t: 0 }); }
  }
  // 구름 위: 줄 사이에 상승기류
  if (BG.THEMES[r.theme].id === 'cloud' && Math.random() < .45) S.updrafts.push({ x: lerp(prev.bx, r.bx, .5), w: 80, y0: Math.min(prev.by, r.by) - 200, y1: Math.max(prev.by, r.by) + 650, t: Math.random() * 9 });
  // 장애물: 확실한 궤적에서 비켜난 곳에만
  if (path && i > 18 && Math.random() < .14 + d * .35) placeObstacle(prev, r, path.pts, i);
}
function placeObstacle(prev, r, pts, i) {
  const th = BG.themeFor(i);
  for (let tries = 0; tries < 12; tries++) {
    const x = lerp(prev.bx, r.bx, .3 + Math.random() * .45), kind = Math.random() < .5 ? 'flyer' : 'spike';
    const y = lerp(prev.by, r.by, .5) + (Math.random() < .5 ? -1 : 1) * (60 + Math.random() * 160) + 120;
    const amp = kind === 'flyer' ? 50 + Math.random() * 40 : 0, rad = kind === 'flyer' ? 24 : 26;
    // 궤적과 충분히 떨어져 있는지 (움직이는 범위까지)
    let ok = true;
    for (const p of pts) { const dx = Math.abs(p[0] - x); if (dx > 120) continue; const dy = Math.max(0, Math.abs(p[1] + 24 - y) - amp); if (Math.hypot(dx, dy) < rad + BODY_R + 56) { ok = false; break; } }
    // 다음 줄 근처는 피함
    if (Math.hypot(x - r.bx, y - (r.by + r.len / 2)) < 140 || Math.hypot(x - prev.bx, y - (prev.by + prev.len / 2)) < 140) ok = false;
    if (ok) { S.obs.push({ kind, x, y, amp, rad, th, ph: Math.random() * TAU, spd: 1.2 + Math.random(), hit: false }); return; }
  }
}
function obsPos(o, t) { return o.kind === 'flyer' ? { x: o.x + Math.sin(t * o.spd * .5 + o.ph) * 18, y: o.y + Math.sin(t * o.spd + o.ph) * o.amp } : { x: o.x, y: o.y + Math.sin(t * .8 + o.ph) * 6 }; }

// ---------------- 시작 ----------------
function reset(mode) {
  S.mode = mode; S.t = 0; S.slow = 1; S.slowT = 0; S.ropes = []; S.obs = []; S.coins = []; S.parts = []; S.pops = []; S.trail = [];
  S.boost = 1; S.score = 0; S.coinsRun = 0; S.combo = 0; S.maxCombo = 0; S.perfects = 0; S.grabs = 0; S.fades = 0; S.lastGrabT = -9; S.nextIdx = 1; S.dead = null; S.themesSeen = new Set([0]);
  S.theme = 0; S.themeFrom = 0; S.themeK = 1; S.gm = 1; S.gust = 0; S.gustT = 6; S.updrafts = [];
  const r0 = makeRope(0, 0, -60, 190, 'static'); r0.visited = true; S.ropes.push(r0);
  while (S.ropes.length < 8) genNext();
  // 첫 줄에 매달린 채로 시작 (살짝 흔들리는 중)
  const a = anchor(r0, 0), L = r0.len * .92, th = -.7;
  S.cat = { x: a.x + Math.sin(th) * L, y: a.y + Math.cos(th) * L, vx: 0, vy: 0, rope: r0, L, mode: 'hang', relT: -9, lastRope: null, blink: 0, blinkT: 2, mood: 'focus', up: 0, face: 1, tail: { x: 0, y: 0 }, happyT: 0, angle: 0 };
  S.cam.x = S.cat.x + VW * .12; S.cam.y = a.y + 230; S.cam.z = 1; S.startX = S.cat.x; S.maxX = S.cat.x;
  S.auto = mode === 'menu'; S.tut = mode === 'play' && !STORE.data.tutDone ? 1 : 0;
  SND.music.theme(0);
}
GAME.start = () => { reset('play'); emit('hud'); };
GAME.menu = () => reset('menu');

// ---------------- 입력: 탭 / 스페이스 = 줄 놓기 ----------------
function release() {
  const c = S.cat; if (S.mode !== 'play' || c.mode !== 'hang') return;
  const r = c.rope; c.mode = 'fly'; c.relT = S.t; c.lastRope = r; c.rope = null;
  const sp = Math.hypot(c.vx, c.vy), ang = Math.atan2(-c.vy, c.vx) * 180 / Math.PI;
  const perfect = c.vx > 0 && ang >= PERFECT[0] && ang <= PERFECT[1] && sp > 380;
  c.perfect = perfect;
  SND.release(sp / 900);
  if (perfect) {
    S.perfects++; S.slow = .45; S.slowT = .16; SND.perfect(); c.mood = 'happy'; c.happyT = .9;
    pop('PERFECT!', 0, -VH * .22, '#ffe14a', 1.3, true); burst(c.x, c.y, 18, ['#fff6b0', '#ffe14a', '#fff'], 260);
    S.cam.shake = Math.max(S.cam.shake, 4); emit('perfect');
  }
  if (r.type === 'fade' && !r.broken && r.fadeT > 0) {} // 끊어지기 전에 탈출
  if (S.tut === 1) S.tut = 2;
}
GAME.release = release;

// ---------------- 물리 ----------------
function physics(dt) {
  const c = S.cat;
  if (c.mode === 'hang') {
    const r = c.rope, a = anchor(r, S.t), av = anchorVel(r, S.t);
    // 줄을 따라 살짝 미끄러져 내려감 (잡은 순간 순간이동 없이)
    const ice = BG.THEMES[r.theme].rs === 'ice', target = r.len * (ice ? .99 : .92); if (c.L < target) c.L = Math.min(target, c.L + (ice ? 620 : 320) * dt);
    const GG = G * S.gm; c.vy += GG * dt;
    // 흔들림 유지: 너무 작으면 다리를 굴러 조금씩 힘을 보탬, 너무 크면 살짝 줄임
    const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    const tx = -uy, ty = ux, rvx = c.vx - av.x, rvy = c.vy - av.y, vt = rvx * tx + rvy * ty;
    const th = Math.atan2(dx, dy), ctheta = Math.cos(th), amp = Math.acos(clamp(ctheta - vt * vt / (2 * GG * c.L), -1, 1));
    if (amp < AMIN && Math.abs(th) < .6) { const s = Math.sign(vt) || 1, k = 260 * S.gm * dt; c.vx += tx * s * k; c.vy += ty * s * k; }
    if (amp > AMAX) { c.vx -= tx * vt * .8 * dt; c.vy -= ty * vt * .8 * dt; }
    c.vx *= 1 - .03 * dt; c.vy *= 1 - .03 * dt;
    c.x += c.vx * dt; c.y += c.vy * dt;
    // 밧줄 제약: 늘어나지 않음 (바깥쪽 속도만 없앰 → 관성 그대로)
    const ex = c.x - a.x, ey = c.y - a.y, e = Math.hypot(ex, ey);
    if (e > c.L) { const nx = ex / e, ny = ey / e; c.x = a.x + nx * c.L; c.y = a.y + ny * c.L; const vr = (c.vx - av.x) * nx + (c.vy - av.y) * ny; if (vr > 0) { c.vx -= vr * nx; c.vy -= vr * ny; } }
    // 끊어지는 줄
    if (r.type === 'fade') { r.fadeT += dt; if (r.fadeT >= r.fadeMax) { r.broken = true; c.mode = 'fly'; c.relT = S.t; c.lastRope = r; c.rope = null; SND.snap(); pop('뚝!', a.x, a.y + 20, '#ff8a8a', .9); burst(a.x, a.y + 10, 10, ['#c79a62', '#8a5a33'], 160); } }
  } else if (c.mode === 'fly' || c.mode === 'dead') {
    c.vy += G * S.gm * dt; c.vx *= 1 - .02 * dt;
    if (c.mode === 'fly') {
      // 모래바람: 앞으로 밀어줌
      if (S.gust > 0) c.vx += 300 * dt;
      // 상승기류: 기둥 안에 들어가면 위로 떠오름
      for (const u of S.updrafts) if (Math.abs(c.x - u.x) < u.w / 2 && c.y > u.y0 && c.y < u.y1) { c.vy -= 2600 * S.gm * dt; if (c.vy < -900) c.vy = -900; }
    }
    c.x += c.vx * dt; c.y += c.vy * dt;
    if (c.mode === 'fly') tryGrab();
  }
}
function tryGrab() {
  const c = S.cat;
  for (const r of S.ropes) {
    if (r.broken) continue;
    if (r === c.lastRope && S.t - c.relT < .45) continue;
    // 손과 '보이는 밧줄' (출렁이는 마디들) 사이 가장 가까운 거리
    const d = ropeDist(r, c.x, c.y);
    if (d < GRAB_R) { grab(r, anchor(r, S.t)); return; }
  }
}
function ropeDist(r, x, y, ox = 0, oy = 0) {
  const sg = r.seg; let best = 1e9;
  for (let k = 1; k < sg.length; k++) {
    const p = sg[k - 1], q = sg[k], ax = p.x + ox, ay = p.y + oy, sx = q.x - p.x, sy = q.y - p.y, l2 = sx * sx + sy * sy || 1;
    const t = clamp(((x - ax) * sx + (y - ay) * sy) / l2, 0, 1), d = Math.hypot(x - ax - sx * t, y - ay - sy * t);
    if (d < best && (k > 1 || t > .3)) best = d;
  }
  return best;
}
function grab(r, a) {
  const c = S.cat, isNew = !r.visited;
  c.mode = 'hang'; c.rope = r; c.L = clamp(Math.hypot(c.x - a.x, c.y - a.y), 40, r.len);
  // 속도는 그대로 두고 (제약이 다음 걸음에서 줄 방향 성분만 없앰) → 관성 유지
  SND.grab(S.combo + 1); burst(c.x, c.y - 10, 6, ['#ffffff', '#e8e8e8'], 120);
  c.mood = c.perfect ? 'happy' : 'focus'; if (c.perfect) c.happyT = .7; c.perfect = false;
  if (!isNew) return;
  r.visited = true; S.grabs++;
  if (r.type === 'fade') S.fades++;
  // 점수: 1점 + 빠르게 연속으로 잡으면 콤보
  const quick = S.t - S.lastGrabT < 2.2 && S.t - c.relT < 1.3;
  S.combo = quick ? S.combo + 1 : 1; S.maxCombo = Math.max(S.maxCombo, S.combo); S.lastGrabT = S.t;
  // 연속으로 잡을수록 빨라짐: 게임 속도 ↑ + 잡는 순간 앞으로 휙 밀어줌
  if (S.combo >= 2) {
    const tgt = boostFor(S.combo), up = tgt > S.boostT + .001; S.boostT = tgt;
    const sp = Math.hypot(c.vx, c.vy) || 1, add = Math.min(160, 40 + S.combo * 12); c.vx += c.vx / sp * add; c.vy += c.vy / sp * add * .5;
    if (up && (S.combo === 3 || S.combo === 6 || S.combo === 10 || S.combo === 15)) { pop('SPEED UP!', 0, -VH * .3, '#ff6a3a', 1.15, true); SND.speedUp(); S.cam.shake = Math.max(S.cam.shake, 5); }
  } else S.boostT = 1;
  const bonus = S.combo >= 3 ? Math.min(5, Math.floor((S.combo - 1) / 2)) : 0;
  S.score += 1 + bonus;
  pop('+' + (1 + bonus), a.x, a.y + 30, '#ffffff', .9);
  if (S.combo >= 3) { pop('COMBO x' + S.combo, 0, -VH * .14, comboColor(S.combo), 1, true); SND.combo(S.combo); }
  // 테마 바뀜
  const th = BG.themeFor(S.score); if (th !== S.theme) { S.themeFrom = S.theme; S.theme = th; S.themeK = 0; S.themesSeen.add(th); SND.music.theme(th); for (const q of S.ropes) if (!q.visited && q.bx > S.cam.x + VW * .55) q.theme = th; emit('theme', th); }
  if (S.tut === 2 && S.grabs >= 3) { S.tut = 0; STORE.data.tutDone = true; STORE.save(); emit('tutDone'); }
  emit('grab', S.combo); emit('hud');
}
// 콤보 → 빠르기 (최대 1.45배)
function boostFor(n) { return n < 2 ? 1 : Math.min(1.45, 1 + (n - 1) * .05); }
function comboColor(n) { return n >= 10 ? '#ff5ad1' : n >= 6 ? '#ff8a3a' : '#7fe7ff'; }

// ---------------- 줄 모양 (출렁이는 밧줄) ----------------
function ropeSim(dt) {
  const c = S.cat;
  for (const r of S.ropes) {
    const a = anchor(r, S.t), sg = r.seg, n = sg.length - 1;
    const held = c.rope === r && c.mode === 'hang';
    const L = held ? c.L : r.len, seg = L / n;
    if (r.broken) { for (const p of sg) { const vx = (p.x - p.px) * .99, vy = (p.y - p.py) * .99; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + G * .5 * dt * dt; } continue; }
    for (let k = 1; k <= n; k++) { const p = sg[k], vx = (p.x - p.px) * .985, vy = (p.y - p.py) * .985; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + G * .6 * dt * dt; }
    sg[0].x = a.x; sg[0].y = a.y;
    if (held) { sg[n].x = c.x; sg[n].y = c.y; }
    for (let it = 0; it < 6; it++) {
      for (let k = 0; k < n; k++) {
        const p = sg[k], q = sg[k + 1], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, df = (d - seg) / d;
        const wp = k === 0 ? 0 : .5, wq = (held && k + 1 === n) ? 0 : (k === 0 ? 1 : .5);
        const tot = wp + wq || 1; p.x += dx * df * wp / tot; p.y += dy * df * wp / tot; q.x -= dx * df * wq / tot; q.y -= dy * df * wq / tot;
      }
      sg[0].x = a.x; sg[0].y = a.y; if (held) { sg[n].x = c.x; sg[n].y = c.y; }
    }
  }
}

// ---------------- 파티클 ----------------
function part(o) { if (S.parts.length > (STORE.set.quality === 'low' ? 160 : 420)) S.parts.shift(); S.parts.push(o); }
function burst(x, y, n, cols, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (.3 + Math.random() * .7); part({ k: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .5 + Math.random() * .4, t: 0, r: 2 + Math.random() * 3, c: cols[i % cols.length], g: 300 }); } }
function pop(txt, x, y, col, s, scr) { if (scr) S.pops = S.pops.filter(p => !(p.scr && Math.abs(p.y - y) < 20)); S.pops.push({ txt, x, y, col, s: s || 1, t: 0, scr }); }
// 스킨마다 다른 비행 효과
function skinFx(dt) {
  const c = S.cat, sk = STORE.skin(), sp = Math.hypot(c.vx, c.vy), flying = c.mode === 'fly';
  if (!flying && sp < 500) return;
  const rate = (flying ? 60 : 20) * (STORE.set.quality === 'low' ? .4 : 1) * clamp(sp / 900, .3, 1.4);
  c._fx = (c._fx || 0) + rate * dt;
  const bx = c.x - c.vx * .02, by = c.y + 18 * CAT_S;
  while (c._fx > 1) {
    c._fx--;
    const j = () => (Math.random() - .5) * 16;
    switch (sk.fx) {
      case 'puff': part({ k: 'puff', x: bx + j(), y: by + j(), vx: -c.vx * .05, vy: -20, life: .6, t: 0, r: 5 + Math.random() * 5, c: 'rgba(255,255,255,.8)', g: -10 }); break;
      case 'shadow': part({ k: 'puff', x: bx + j(), y: by + j(), vx: -c.vx * .08, vy: -10, life: .7, t: 0, r: 7 + Math.random() * 6, c: Math.random() < .5 ? 'rgba(110,60,170,.55)' : 'rgba(40,20,70,.5)', g: -20 }); break;
      case 'star': part({ k: 'star', x: bx + j(), y: by + j(), vx: -c.vx * .1 + j() * 4, vy: j() * 4, life: .7, t: 0, r: 4 + Math.random() * 3, c: Math.random() < .6 ? '#ffe14a' : '#ffb13a', g: 120, rot: Math.random() * 6 }); break;
      case 'cosmo': part({ k: 'glint', x: bx + j() * 1.5, y: by + j() * 1.5, vx: -c.vx * .05, vy: 0, life: .8, t: 0, r: 3 + Math.random() * 4, c: Math.random() < .5 ? '#9fd6ff' : '#e0c8ff', g: 0 }); break;
      case 'leaf': if (Math.random() < .5) part({ k: 'leaf', x: bx + j(), y: by + j(), vx: -c.vx * .12 + j() * 3, vy: j() * 3, life: 1.1, t: 0, r: 6, c: Math.random() < .5 ? '#6fcf6a' : '#3f9a52', g: 80, rot: Math.random() * 6 }); else part({ k: 'puff', x: bx + j(), y: by + j(), vx: -c.vx * .05, vy: -10, life: .5, t: 0, r: 6, c: 'rgba(200,210,220,.6)', g: -10 }); break;
      case 'spark': part({ k: 'spark', x: bx + j(), y: by + j(), vx: -c.vx * .2 + j() * 12, vy: -60 + j() * 12, life: .45, t: 0, r: 2, c: Math.random() < .5 ? '#ffb13a' : '#fff3a0', g: 900 }); break;
      case 'rainbow': break; // 무지개는 아래 trail 로 그림
      case 'gold': part({ k: Math.random() < .3 ? 'coinp' : 'glint', x: bx + j(), y: by + j(), vx: -c.vx * .08 + j() * 3, vy: j() * 3, life: .8, t: 0, r: 3 + Math.random() * 3, c: '#ffd84a', g: Math.random() < .3 ? 500 : 0, rot: Math.random() * 6 }); break;
    }
  }
}
// 테마 분위기 입자 (낙엽 · 모래 · 눈 · 별)
function ambient(dt) {
  const th = BG.THEMES[S.theme], q = STORE.set.quality === 'low' ? .35 : 1;
  S._amb = (S._amb || 0) + dt * (th.amb === 'rain' ? 40 : 10) * q;
  if (S.gust > 0) for (let k = 0; k < 3; k++) part({ k: 'wind', amb: 1, x: S.cam.x - VW * .6, y: S.cam.y - VH / 2 + Math.random() * VH, vx: 1400 + Math.random() * 500, vy: Math.random() * 40, life: 1.2, t: 0, r: 40 + Math.random() * 50, c: 'rgba(255,225,170,.7)', g: 0, ang: 0 });
  while (S._amb > 1) { S._amb--;
    const x = S.cam.x - VW / 2 + Math.random() * VW * 1.2, y = S.cam.y - VH / 2 - 20;
    if (th.amb === 'leaf') part({ k: 'leaf', amb: 1, x, y, vx: -30 - Math.random() * 40, vy: 50 + Math.random() * 40, life: 8, t: 0, r: 6, c: Math.random() < .5 ? '#f0a43a' : '#7cc96a', g: 0, rot: Math.random() * 6 });
    else if (th.amb === 'snow') part({ k: 'dot', amb: 1, x, y, vx: -20 + Math.random() * 10, vy: 60 + Math.random() * 50, life: 9, t: 0, r: 1.5 + Math.random() * 2.5, c: '#fff', g: 0 });
    else if (th.amb === 'sand') part({ k: 'dot', amb: 1, x: S.cam.x + VW * .6, y: S.cam.y - VH / 2 + Math.random() * VH, vx: -160 - Math.random() * 120, vy: Math.random() * 20, life: 6, t: 0, r: 1.5 + Math.random() * 1.5, c: 'rgba(255,230,180,.8)', g: 0 });
    else if (th.amb === 'star' || th.amb === 'spark') { if (Math.random() < .5) part({ k: 'glint', amb: 1, x, y: S.cam.y - VH / 2 + Math.random() * VH, vx: -10, vy: 0, life: 2, t: 0, r: 2 + Math.random() * 3, c: th.amb === 'star' ? '#ffffff' : '#fff0fb', g: 0 }); }
    else if (th.amb === 'rain') { part({ k: 'rain', amb: 1, x, y, vx: -120, vy: 900, life: 1.4, t: 0, r: 14, c: 'rgba(170,200,255,.55)', g: 0 }); }
    else if (th.amb === 'light' && Math.random() < .3) part({ k: 'glint', amb: 1, x, y: S.cam.y + Math.random() * VH * .5, vx: 0, vy: -10, life: 3, t: 0, r: 2 + Math.random() * 2, c: '#ffe7b0', g: 0 });
  }
}

// ---------------- 한 프레임 ----------------
let acc = 0, last = 0;
function update(dtR) {
  dtR = Math.min(.05, dtR);
  if (S.slowT > 0) { S.slowT -= dtR; if (S.slowT <= 0) S.slow = 1; }
  const tutSlow = S.tut ? .8 : 1;
  S.boost = lerp(S.boost || 1, S.boostT || 1, Math.min(1, dtR * (S.boostT > S.boost ? 4 : 1.5)));
  const dt = dtR * S.slow * tutSlow * S.boost; SND.tempo = 1 + (S.boost - 1) * .5;
  acc += dt;
  while (acc >= STEP) { acc -= STEP; S.t += STEP; physics(STEP); }
  ropeSim(dt || .0001);
  const c = S.cat;
  // 자동 플레이 (메뉴 화면 배경 · 테스트)
  if (S.auto && c.mode === 'hang') autoPlay();
  // 지역 규칙: 중력 · 모래바람
  const TH = BG.THEMES[S.theme]; S.gm = lerp(S.gm, TH.g, dtR * 1.5);
  if (TH.id === 'desert' && S.mode === 'play') { S.gustT -= dtR; if (S.gust > 0) S.gust -= dtR; if (S.gustT <= 0) { S.gust = 1.8; S.gustT = 5 + Math.random() * 4; emit('gust'); SND.wind(.9); } } else S.gust = 0;
  S.updrafts = S.updrafts.filter(u => u.x > S.cam.x - VW);
  // 콤보 끊김
  if (S.combo > 0 && S.t - S.lastGrabT > 3.2 && c.mode === 'hang') { S.boostT = 1; if (S.combo >= 3) emit('comboEnd', S.combo); S.combo = 0; emit('hud'); }
  // 거리 · 맵
  if (c.x > S.maxX) S.maxX = c.x;
  while (S.ropes[S.ropes.length - 1].bx < S.cam.x + VW * 1.6) genNext();
  S.ropes = S.ropes.filter(r => r.bx > S.cam.x - VW * 1.2 || r === c.rope);
  S.obs = S.obs.filter(o => o.x > S.cam.x - VW);
  S.coins = S.coins.filter(o => o.x > S.cam.x - VW && !(o.got && o.gt > .5));
  // 코인
  const bp = bodyPos(c);
  for (const o of S.coins) { o.t += dt; if (o.got) { o.gt += dt; continue; } if ((Math.hypot(o.x - bp.x, o.y - bp.y) < (o.big ? 50 : 40) || Math.hypot(o.x - c.x, o.y - c.y) < 30) && c.mode !== 'dead') { o.got = true; o.gt = 0; const v = o.big ? 5 : 1; S.coinsRun += v; S._cs = (S._cs || 0) + 1; SND.coin(S._cs % 8); burst(o.x, o.y, o.big ? 14 : 6, ['#ffe14a', '#fff3a0'], 150); if (o.big) pop('+5', o.x, o.y - 30, '#ffe14a', .9); emit('hud'); } }
  if (S.t - (S._csT || 0) > .8) S._cs = 0; if (S.coinsRun) S._csT = S.t;
  // 장애물 충돌
  if (c.mode !== 'dead' && S.mode === 'play') for (const o of S.obs) { const p = obsPos(o, S.t); if (Math.hypot(p.x - bp.x, p.y - bp.y) < o.rad + BODY_R - 8 || Math.hypot(p.x - c.x, p.y - c.y) < o.rad + 8) { die('hit', o); break; } }
  // 떨어짐
  const floor = S.cam.y + VH / 2 / S.cam.z + 80;
  if (c.mode !== 'dead' && c.y > floor + 40 && c.mode === 'fly') die('fall');
  if (S.mode === 'menu' && c.y > floor + 200) reset('menu');
  // 고양이 표정 · 몸짓
  c.blinkT -= dtR; if (c.blinkT < 0) { c.blink = .12; c.blinkT = 2 + Math.random() * 3; } c.blink = Math.max(0, c.blink - dtR);
  c.happyT = Math.max(0, c.happyT - dtR);
  if (c.mode === 'fly') c.mood = c.happyT > 0 ? 'happy' : c.vy > 650 ? 'scared' : '';
  else if (c.mode === 'hang') c.mood = c.happyT > 0 ? 'happy' : (inPerfect() && S.tut ? 'happy' : 'focus');
  if (Math.abs(c.vx) > 60) c.face = c.vx > 0 ? 1 : -1;
  c.tail.x = lerp(c.tail.x, clamp(-c.vx * .03, -26, 26), dtR * 6); c.tail.y = lerp(c.tail.y, clamp(-c.vy * .02, -18, 18), dtR * 6);
  // 몸 방향: 매달리면 줄 쪽, 날면 천천히 바로 서면서 진행 방향으로 기울어짐
  let want;
  if (c.mode === 'hang') { const a = anchor(c.rope, S.t); want = Math.atan2(a.x - c.x, -(a.y - c.y)); }
  else if (c.mode === 'dead') want = c.angle + dtR * 9 * (c.vx >= 0 ? 1 : -1);
  else want = clamp(Math.atan2(c.vx, -c.vy) * .3, -.7, .7);
  let dA = Math.atan2(Math.sin(want - c.angle), Math.cos(want - c.angle)); c.angle += dA * Math.min(1, dtR * (c.mode === 'hang' ? 30 : 7));
  // 바람 · 속도선 · 무지개 꼬리
  const sp = Math.hypot(c.vx, c.vy);
  SND.wind(c.mode === 'fly' ? clamp((sp - 400) / 900, 0, 1) : 0);
  if (S.boost > 1.08 && Math.random() < dtR * 40 * (S.boost - 1) * (STORE.set.quality === 'low' ? .4 : 1)) part({ k: 'wind', x: S.cam.x + VW * .6, y: S.cam.y + (Math.random() - .5) * VH, vx: -2200, vy: 0, life: .5, t: 0, r: 60 + Math.random() * 80, c: 'rgba(255,255,255,.55)', g: 0, ang: 0 });
  if (c.mode === 'fly' && sp > 700 && Math.random() < dtR * 30 * (STORE.set.quality === 'low' ? .4 : 1)) part({ k: 'wind', x: c.x + (Math.random() - .5) * 140 + c.vx * .1, y: c.y + (Math.random() - .5) * 120, vx: -c.vx * .3, vy: -c.vy * .3, life: .3, t: 0, r: 30 + sp * .03, c: 'rgba(255,255,255,.7)', g: 0, ang: Math.atan2(c.vy, c.vx) });
  skinFx(dtR); ambient(dtR);
  const sk = STORE.skin();
  if (sk.fx === 'rainbow' && (c.mode === 'fly' || sp > 400)) { S.trail.push({ x: c.x, y: c.y + 16 * CAT_S, t: S.t }); }
  S.trail = S.trail.filter(p => S.t - p.t < .55);
  for (const p of S.parts) { p.t += dtR; p.vy += p.g * dtR; p.x += p.vx * dtR; p.y += p.vy * dtR; if (p.rot != null) p.rot += dtR * 4; }
  S.parts = S.parts.filter(p => p.t < p.life);
  for (const p of S.pops) p.t += dtR; S.pops = S.pops.filter(p => p.t < 1.1);
  // 테마 전환 (3초에 걸쳐)
  if (S.themeK < 1) { S.themeK = Math.min(1, S.themeK + dtR / 3); if (S.themeK >= 1) BG.prune([BG.THEMES[S.theme].id, BG.THEMES[Math.min(5, S.theme + 1)].id]); }
  // 카메라: 앞쪽을 더 보여줌 · 빠르면 살짝 멀리
  const cam = S.cam, lead = clamp(c.vx * .18, -80, 220);
  const ropeY = (c.rope ? anchor(c.rope, S.t).y : (c.lastRope ? c.lastRope.by : 0));
  const nextR = S.ropes.find(r => r.bx > c.x + 40);
  const ty = lerp(ropeY, nextR ? nextR.by : ropeY, .5) + 210;
  cam.x = lerp(cam.x, c.x + VW * (VW < 560 ? .2 : .14) + lead, dtR * 3.2);
  if (c.mode !== 'dead') cam.y = lerp(cam.y, clamp(ty, c.y - VH * .32, c.y + VH * .35), dtR * 2.2);
  cam.z = lerp(cam.z, clamp(1.04 - sp / 9000 - (S.boost - 1) * .2, .86, 1.04), dtR * 1.5);
  cam.shake = Math.max(0, cam.shake - dtR * 30);
  if (S.dead) { S.dead.t += dtR; if (S.dead.t > .9 && !S.dead.done) { S.dead.done = true; emit('over'); } }
}
function bodyPos(c) { return { x: c.x - Math.sin(c.angle) * HAND * 1.25, y: c.y + Math.cos(c.angle) * HAND * 1.25 }; }
function inPerfect() { const c = S.cat; const ang = Math.atan2(-c.vy, c.vx) * 180 / Math.PI; return c.vx > 0 && ang >= PERFECT[0] && ang <= PERFECT[1] && Math.hypot(c.vx, c.vy) > 380; }
GAME.inPerfect = inPerfect;
// 지금 놓으면 다음 줄에 닿는지 예측 (자동 플레이)
function autoPlay() {
  const c = S.cat; if (c.vx <= 0) return;
  const cur = c.rope; const nx = S.ropes.find(r => r !== cur && r.bx > cur.bx + 10 && !r.broken); if (!nx) return;
  let x = c.x, y = c.y, vx = c.vx, vy = c.vy;
  const a0 = anchor(nx, S.t);
  for (let s = 0; s < 150; s++) { vy += G * S.gm / 60; vx *= .9997; x += vx / 60; y += vy / 60; const t = S.t + s / 60, a = anchor(nx, t);
    const d = ropeDist(nx, x, y, a.x - a0.x, a.y - a0.y);
    if (d < GRAB_R - 9) { if (!inPerfect() && (c.autoW = (c.autoW || 0) + 1) < 40) return; c.autoW = 0; if (S.mode === 'menu') { c.mode = 'fly'; c.relT = S.t; c.lastRope = c.rope; c.rope = null; } else release(); return; }
    if (y > c.y + 700) break; }
}
function die(why, o) {
  const c = S.cat; if (c.mode === 'dead' || S.mode !== 'play') return;
  c.mode = 'dead'; c.mood = 'scared'; S.dead = { why, t: 0 }; S.boostT = 1;
  if (why === 'hit') { o.hit = true; c.vx = -Math.sign(c.vx || 1) * 300; c.vy = -500; SND.hit(); S.cam.shake = 14; burst(c.x, c.y, 20, ['#fff', '#ffd0d0', '#ffe14a'], 320); pop('아야!', c.x, c.y - 60, '#ff6a6a', 1.1); }
  else { SND.fall(); const sk = STORE.skin(); SND.meow(sk.voice, sk.robo); }
  if (navigator.vibrate && STORE.set.vibe) navigator.vibrate(why === 'hit' ? [40, 30, 60] : 60);
  SND.wind(0);
}

// ---------------- 그리기 ----------------
function draw() {
  const cam = S.cam, z = cam.z, sh = cam.shake;
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  // 배경 (세계 → 화면 비율 SC)
  g.save(); g.scale(SC, SC);
  if (S.themeK < 1) BG.drawTheme(g, BG.THEMES[S.themeFrom], cam.x, cam.y, VW, VH, 1, S.t);
  BG.drawTheme(g, BG.THEMES[S.theme], cam.x, cam.y, VW, VH, S.themeK < 1 ? S.themeK : 1, S.t);
  g.restore();
  // 세계
  g.save();
  g.translate(W / 2 + (Math.random() - .5) * sh, H / 2 + (Math.random() - .5) * sh); g.scale(SC * z, SC * z); g.translate(-cam.x, -cam.y);
  for (const p of S.parts) if (p.amb) drawPart(p);
  drawUpdrafts();
  for (const r of S.ropes) drawRope(r);
  for (const o of S.coins) drawCoin(o);
  for (const o of S.obs) drawObs(o);
  drawTrail();
  for (const p of S.parts) if (!p.amb && p.k !== 'wind') drawPart(p);
  drawCatNow();
  for (const p of S.parts) if (p.k === 'wind') drawPart(p);
  // 튜토리얼: PERFECT 구간일 때 고양이 주변에 빛
  if (S.tut && S.cat.mode === 'hang' && inPerfect()) { g.strokeStyle = 'rgba(255,240,120,.9)'; g.lineWidth = 4; g.beginPath(); g.arc(S.cat.x, S.cat.y + 10, 52 + Math.sin(S.t * 20) * 3, 0, TAU); g.stroke(); }
  for (const p of S.pops) if (!p.scr) drawPop(p);
  g.restore();
  // 화면에 고정된 글자 (PERFECT · COMBO)
  g.save(); g.translate(W / 2, H / 2); g.scale(SC, SC); for (const p of S.pops) if (p.scr) drawPop(p); g.restore();
}
function drawRope(r) {
  const th = BG.THEMES[r.theme], a = anchor(r, S.t), sg = r.seg;
  // 받침 (테마마다 다름)
  if (r.type === 'moveX' || r.type === 'moveY') { g.strokeStyle = 'rgba(60,60,80,.55)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); if (r.type === 'moveX') { g.moveTo(r.bx - r.amp - 14, r.by); g.lineTo(r.bx + r.amp + 14, r.by); } else { g.moveTo(r.bx, r.by - r.amp - 14); g.lineTo(r.bx, r.by + r.amp + 14); } g.stroke(); for (const s of [-1, 1]) { g.fillStyle = '#5a5f74'; g.beginPath(); g.arc(r.type === 'moveX' ? r.bx + s * (r.amp + 14) : r.bx, r.type === 'moveY' ? r.by + s * (r.amp + 14) : r.by, 6, 0, TAU); g.fill(); } }
  if (r.type === 'rotate') { g.strokeStyle = 'rgba(80,80,110,.35)'; g.lineWidth = 2; g.setLineDash([6, 8]); g.beginPath(); g.arc(r.bx, r.by, r.rad, 0, TAU); g.stroke(); g.setLineDash([]); g.strokeStyle = '#6b6f86'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(r.bx, r.by); g.lineTo(a.x, a.y); g.stroke(); g.fillStyle = '#8a8fa8'; g.beginPath(); g.arc(r.bx, r.by, 13, 0, TAU); g.fill(); g.fillStyle = '#4b4f63'; g.beginPath(); g.arc(r.bx, r.by, 5, 0, TAU); g.fill(); for (let k = 0; k < 8; k++) { const an = k / 8 * TAU + S.t * r.spd; g.fillStyle = '#8a8fa8'; g.fillRect(r.bx + Math.cos(an) * 13 - 3, r.by + Math.sin(an) * 13 - 3, 6, 6); } }
  else if (r.type === 'static' || r.type === 'fade') drawHook(th, a, r);
  // 밧줄
  const fade = r.type === 'fade', warn = fade && r.fadeT > 0 ? r.fadeT / r.fadeMax : 0;
  const col = fade ? (warn > 0 && Math.sin(S.t * (10 + warn * 30)) > 0 ? '#ff5a5a' : '#d98a4a') : th.rope, col2 = fade ? '#ffd2b0' : th.rope2;
  g.lineCap = 'round'; g.lineJoin = 'round';
  const path = () => { g.beginPath(); g.moveTo(sg[0].x, sg[0].y); for (let k = 1; k < sg.length - 1; k++) { const mx = (sg[k].x + sg[k + 1].x) / 2, my = (sg[k].y + sg[k + 1].y) / 2; g.quadraticCurveTo(sg[k].x, sg[k].y, mx, my); } g.lineTo(sg[sg.length - 1].x, sg[sg.length - 1].y); };
  const rs = fade ? 'rope' : th.rs;
  if (rs === 'cable') { g.shadowColor = '#7de3ff'; g.shadowBlur = 12; }
  if (rs === 'chain') { // 쇠사슬 고리
    path(); g.strokeStyle = 'rgba(20,15,30,.5)'; g.lineWidth = 7; g.stroke();
    let acc = 0; for (let k = 1; k < sg.length; k++) { const p = sg[k - 1], q = sg[k], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, an = Math.atan2(dy, dx); for (let u = 0; u < d; u += 9) { const x = p.x + dx * u / d, y = p.y + dy * u / d; g.save(); g.translate(x, y); g.rotate(an); g.strokeStyle = (acc++ % 2) ? '#c9cede' : '#8a90a6'; g.lineWidth = 2.6; g.beginPath(); g.ellipse(0, 0, 5.5, acc % 2 ? 3 : 1.2, 0, 0, TAU); g.stroke(); g.restore(); } }
  } else if (rs === 'ribbon') { // 리본
    path(); g.strokeStyle = 'rgba(120,40,80,.45)'; g.lineWidth = 10; g.stroke(); path(); g.strokeStyle = col; g.lineWidth = 7.5; g.stroke(); path(); g.strokeStyle = col2; g.lineWidth = 2; g.setLineDash([2, 9]); g.lineDashOffset = -S.t * 20; g.stroke(); g.setLineDash([]);
  } else {
    path(); g.strokeStyle = 'rgba(30,20,30,.55)'; g.lineWidth = 8; g.stroke();
    path(); g.strokeStyle = col; g.lineWidth = rs === 'vine' ? 6 : 5.5; g.stroke();
    g.shadowBlur = 0;
    if (rs === 'vine') { for (let k = 1; k < sg.length; k += 1) { const p = sg[k], q = sg[k - 1], an = Math.atan2(p.y - q.y, p.x - q.x) + (k % 2 ? 1.1 : -1.1); g.save(); g.translate(p.x, p.y); g.rotate(an); g.fillStyle = k % 3 ? '#6fcf5a' : '#3f9a3a'; g.beginPath(); g.ellipse(7, 0, 7, 3.4, 0, 0, TAU); g.fill(); g.restore(); } }
    else if (rs === 'ice') { path(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.setLineDash([2, 10]); g.stroke(); g.setLineDash([]); }
    else { path(); g.strokeStyle = col2; g.lineWidth = 2; g.setLineDash([5, 7]); g.stroke(); g.setLineDash([]); }
  }
  g.shadowBlur = 0;
  if (fade && warn > 0) { // 금이 가는 표시
    const m = sg[Math.floor(sg.length * .35)]; g.strokeStyle = '#fff'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(m.x - 6 + k * 4, m.y - 4); g.lineTo(m.x - 2 + k * 4, m.y + 4); g.stroke(); }
  }
  if (fade && !r.visited) { const m = sg[2]; g.fillStyle = '#fff'; g.beginPath(); g.arc(m.x + 14, m.y, 8, 0, TAU); g.fill(); g.strokeStyle = '#d9534f'; g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(m.x + 14, m.y); g.lineTo(m.x + 14, m.y - 5); g.moveTo(m.x + 14, m.y); g.lineTo(m.x + 18, m.y); g.stroke(); }
  // 끝 매듭
  if (!(S.cat.rope === r && S.cat.mode === 'hang')) { const e = sg[sg.length - 1]; if (rs === 'ribbon') { g.fillStyle = col; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(e.x + s * 12, e.y - 6); g.lineTo(e.x + s * 12, e.y + 6); g.closePath(); g.fill(); } } if (rs === 'ice') { g.fillStyle = 'rgba(220,245,255,.9)'; g.beginPath(); g.moveTo(e.x - 5, e.y); g.lineTo(e.x, e.y + 14); g.lineTo(e.x + 5, e.y); g.fill(); } g.fillStyle = col; g.beginPath(); g.arc(e.x, e.y, 5.5, 0, TAU); g.fill(); g.strokeStyle = 'rgba(30,20,30,.5)'; g.lineWidth = 1.5; g.stroke(); }
}
function drawHook(th, a, r) {
  const id = th.id; g.save(); g.translate(a.x, a.y);
  if (id === 'forest') { g.fillStyle = '#6b4426'; g.beginPath(); g.moveTo(-60, -14); g.quadraticCurveTo(0, -24, 60, -10); g.lineTo(60, -2); g.quadraticCurveTo(0, -12, -60, -4); g.fill(); g.fillStyle = '#4caf5a'; for (const [x, y, s] of [[-48, -18, 12], [-30, -22, 9], [40, -14, 13], [55, -18, 9]]) { g.beginPath(); g.ellipse(x, y, s, s * .55, -.4, 0, TAU); g.fill(); } }
  else if (id === 'city') { g.fillStyle = '#e8b931'; g.fillRect(-70, -26, 140, 12); g.strokeStyle = '#c7961b'; g.lineWidth = 2; for (let x = -66; x < 70; x += 14) { g.beginPath(); g.moveTo(x, -26); g.lineTo(x + 7, -14); g.stroke(); } g.fillStyle = '#5b5f6e'; g.fillRect(-4, -14, 8, 10); }
  else if (id === 'desert') { g.fillStyle = '#8a5a33'; g.fillRect(-46, -20, 92, 10); g.fillRect(-4, -60, 8, 50); g.fillStyle = '#6b4426'; g.fillRect(-48, -22, 96, 3); }
  else if (id === 'snow') { g.fillStyle = '#7a5a48'; g.fillRect(-50, -20, 100, 10); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(0, -21, 54, 7, 0, 0, TAU); g.fill(); g.fillStyle = '#cfefff'; for (const x of [-34, -12, 20, 38]) { g.beginPath(); g.moveTo(x - 4, -10); g.lineTo(x, 4 + (x % 7)); g.lineTo(x + 4, -10); g.fill(); } }
  else if (id === 'cloud') { const b = Math.sin(S.t * 2 + r.i) * 3; g.fillStyle = ['#ff7fb6', '#7fd0ff', '#ffd84a', '#9b8cff'][r.i % 4]; g.beginPath(); g.ellipse(0, -46 + b, 22, 26, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-7, -56 + b, 6, 9, -.4, 0, TAU); g.fill(); g.strokeStyle = 'rgba(80,60,90,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -20 + b); g.lineTo(0, 0); g.stroke(); }
  else if (id === 'space') { g.fillStyle = '#9aa3c0'; g.fillRect(-16, -18, 32, 14); g.fillStyle = '#3d6ad6'; g.fillRect(-56, -16, 34, 10); g.fillRect(22, -16, 34, 10); g.strokeStyle = '#7d93d6'; g.lineWidth = 1; for (let x = -54; x < -22; x += 6) { g.beginPath(); g.moveTo(x, -16); g.lineTo(x, -6); g.stroke(); } for (let x = 24; x < 56; x += 6) { g.beginPath(); g.moveTo(x, -16); g.lineTo(x, -6); g.stroke(); } g.fillStyle = (S.t * 2 | 0) % 2 ? '#ff5a5a' : '#ffb3b3'; g.beginPath(); g.arc(0, -22, 3, 0, TAU); g.fill(); }
  // 고리
  g.strokeStyle = '#444a5c'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.stroke(); g.strokeStyle = '#b8bfd1'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 6, -2.4, -.8); g.stroke();
  g.restore();
}
function drawCoin(o) {
  if (o.got && o.gt > .5) return;
  const s = o.got ? 1 + o.gt * 2 : 1, a = o.got ? 1 - o.gt * 2 : 1, spin = Math.cos(o.t * 4), r = o.big ? 20 : 12;
  g.save(); g.globalAlpha = Math.max(0, a); g.translate(o.x, o.y - (o.got ? o.gt * 60 : Math.sin(o.t * 3) * 3)); g.scale(Math.max(.15, Math.abs(spin)) * s, s);
  g.fillStyle = '#d9a21e'; g.beginPath(); g.arc(0, 1.5, r, 0, TAU); g.fill();
  const gr = g.createLinearGradient(-r, -r, r, r); gr.addColorStop(0, '#fff3a0'); gr.addColorStop(.5, '#ffd23a'); gr.addColorStop(1, '#f0a81e'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.strokeStyle = '#c98f12'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * .68, 0, TAU); g.stroke();
  // 고양이 발자국 무늬
  g.fillStyle = '#c98f12'; g.beginPath(); g.ellipse(0, r * .15, r * .26, r * .2, 0, 0, TAU); g.fill(); for (const [x, y] of [[-.28, -.2], [-.1, -.36], [.1, -.36], [.28, -.2]]) { g.beginPath(); g.arc(x * r, y * r, r * .1, 0, TAU); g.fill(); }
  g.restore();
}
function drawObs(o) {
  const p = obsPos(o, S.t), id = BG.THEMES[o.th].id, T = S.t;
  g.save(); g.translate(p.x, p.y); g.lineJoin = 'round';
  const ol = (w = 2) => { g.strokeStyle = 'rgba(59,35,20,.85)'; g.lineWidth = w; g.stroke(); };
  const angry = (y = -2, s = 1) => { g.fillStyle = '#fff'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * 7 * s, y, 5 * s, 6 * s, 0, 0, TAU); g.fill(); } g.fillStyle = '#1a1420'; for (const k of [-1, 1]) { g.beginPath(); g.arc(k * 6 * s, y + 1, 2.5 * s, 0, TAU); g.fill(); } g.strokeStyle = '#1a1420'; g.lineWidth = 2.5; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 13 * s, y - 8 * s); g.lineTo(k * 3 * s, y - 4 * s); g.stroke(); } };
  if (o.kind === 'spike') {
    if (id === 'forest') { // 밤송이
      g.rotate(T * .3 + o.ph); g.fillStyle = '#7a5a2a'; g.strokeStyle = '#4a3418'; g.lineWidth = 2; for (let k = 0; k < 22; k++) { const a = k / 22 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * o.rad * .7, Math.sin(a) * o.rad * .7); g.lineTo(Math.cos(a + .08) * o.rad * 1.25, Math.sin(a + .08) * o.rad * 1.25); g.stroke(); } g.fillStyle = '#9a7a3a'; g.beginPath(); g.arc(0, 0, o.rad * .78, 0, TAU); g.fill(); ol(); g.rotate(-(T * .3 + o.ph)); angry(-2, .9);
    } else if (id === 'city') { // 전기 구슬
      const fl = .7 + Math.sin(T * 20 + o.ph) * .3; g.shadowColor = '#3df2ff'; g.shadowBlur = 20 * fl; g.fillStyle = '#1b2a5a'; g.beginPath(); g.arc(0, 0, o.rad, 0, TAU); g.fill(); g.shadowBlur = 0; g.strokeStyle = '#3df2ff'; g.lineWidth = 2.5; for (let k = 0; k < 4; k++) { const a = T * 3 + k * 1.6; g.beginPath(); g.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); g.lineTo(Math.cos(a + .4) * o.rad * .7, Math.sin(a + .4) * o.rad * .7); g.lineTo(Math.cos(a) * o.rad * 1.25, Math.sin(a) * o.rad * 1.25); g.stroke(); } g.fillStyle = '#d8fbff'; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill();
    } else if (id === 'desert') { // 선인장 공
      g.fillStyle = '#5f9a4a'; g.beginPath(); g.arc(0, 0, o.rad, 0, TAU); g.fill(); ol(); g.strokeStyle = '#3f7a30'; g.lineWidth = 2; for (let k = -2; k <= 2; k++) { g.beginPath(); g.ellipse(k * 6, 0, 2, o.rad * .95, 0, 0, TAU); g.stroke(); } g.strokeStyle = '#fff6d0'; g.lineWidth = 1.5; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * o.rad, Math.sin(a) * o.rad); g.lineTo(Math.cos(a) * (o.rad + 7), Math.sin(a) * (o.rad + 7)); g.stroke(); } g.fillStyle = '#ff6fa8'; g.beginPath(); g.arc(0, -o.rad, 5, 0, TAU); g.fill(); angry(2, .8);
    } else if (id === 'snow') { // 얼음 결정
      g.rotate(T * .5 + o.ph); g.fillStyle = 'rgba(190,235,255,.9)'; g.strokeStyle = '#5aa9d6'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.save(); g.rotate(k / 6 * TAU); g.beginPath(); g.moveTo(-4, 0); g.lineTo(0, -o.rad * 1.25); g.lineTo(4, 0); g.closePath(); g.fill(); g.stroke(); g.restore(); } g.fillStyle = '#e8f8ff'; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill(); g.stroke();
    } else if (id === 'cloud') { // 번개 구름
      const zap = Math.sin(T * 3 + o.ph) > .55; g.fillStyle = zap ? '#5a5a7a' : '#7a7a9a'; for (const [x, y, r] of [[-14, 2, 14], [0, -6, 17], [14, 2, 14], [0, 8, 14]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } angry(0, .85); if (zap) { g.strokeStyle = '#ffe14a'; g.lineWidth = 4; g.shadowColor = '#ffe14a'; g.shadowBlur = 12; g.beginPath(); g.moveTo(-4, 18); g.lineTo(4, 30); g.lineTo(-3, 34); g.lineTo(6, 50); g.stroke(); g.shadowBlur = 0; }
    } else { // 소행성
      g.rotate(T * .8 + o.ph); g.fillStyle = '#6a5a7a'; g.beginPath(); for (let k = 0; k < 11; k++) { const a = k / 11 * TAU, rr = o.rad * (.85 + ((k * 37 + o.ph * 10) % 7) / 20); k ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); ol(); g.fillStyle = '#4a3f5a'; for (const [x, y, r] of [[-6, -5, 5], [7, 4, 4], [-2, 9, 3]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    }
  } else {
    const flap = Math.sin(T * 14 + o.ph), face = Math.cos(T * o.spd * .5 + o.ph) > 0 ? -1 : 1;
    g.scale(face, 1);
    if (id === 'forest') { // 벌
      g.fillStyle = 'rgba(220,240,255,.85)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(2, -12, 8, 12 * Math.abs(flap) + 3, s * .4, 0, TAU); g.fill(); }
      g.fillStyle = '#ffd23a'; g.beginPath(); g.ellipse(0, 0, 18, 13, 0, 0, TAU); g.fill(); ol(); g.save(); g.clip(); g.fillStyle = '#3b2314'; for (const x of [-6, 4]) g.fillRect(x, -14, 5, 28); g.restore(); g.fillStyle = '#3b2314'; g.beginPath(); g.moveTo(17, -2); g.lineTo(25, 0); g.lineTo(17, 3); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-10, -3, 4.5, 0, TAU); g.fill(); g.fillStyle = '#1a1420'; g.beginPath(); g.arc(-11, -3, 2.2, 0, TAU); g.fill();
    } else if (id === 'city') { // 드론
      g.fillStyle = '#2a2f40'; g.fillRect(-14, -6, 28, 12); g.strokeStyle = '#2a2f40'; g.lineWidth = 3; g.beginPath(); g.moveTo(-14, -4); g.lineTo(-24, -12); g.moveTo(14, -4); g.lineTo(24, -12); g.stroke(); g.fillStyle = 'rgba(200,210,230,.8)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 24, -13, 14 * Math.abs(flap) + 3, 2.5, 0, 0, TAU); g.fill(); } g.fillStyle = (T * 4 | 0) % 2 ? '#ff3a5a' : '#ffb3c0'; g.beginPath(); g.arc(8, 0, 3, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,60,90,.18)'; g.beginPath(); g.moveTo(8, 6); g.lineTo(-10, 60); g.lineTo(26, 60); g.fill();
    } else if (id === 'desert') { // 독수리
      g.fillStyle = '#5a3a24'; g.beginPath(); g.ellipse(0, 0, 20, 12, 0, 0, TAU); g.fill(); ol(); g.fillStyle = '#4a2e1c'; g.beginPath(); g.moveTo(-6, -4); g.quadraticCurveTo(8, -34 * flap, 30, -24 * flap); g.quadraticCurveTo(14, -4, 6, 0); g.fill(); ol(1.5); g.fillStyle = '#f2dcc0'; g.beginPath(); g.arc(-18, -6, 7, 0, TAU); g.fill(); g.fillStyle = '#ffb13a'; g.beginPath(); g.moveTo(-24, -6); g.lineTo(-32, -2); g.lineTo(-23, -2); g.fill(); g.fillStyle = '#1a1420'; g.beginPath(); g.arc(-19, -8, 2, 0, TAU); g.fill();
    } else if (id === 'snow') { // 눈 올빼미
      g.fillStyle = '#f4f8ff'; g.beginPath(); g.ellipse(0, 0, 17, 16, 0, 0, TAU); g.fill(); ol(); g.fillStyle = '#e1ebf8'; g.beginPath(); g.moveTo(4, -2); g.quadraticCurveTo(14, -26 * flap, 28, -18 * flap); g.quadraticCurveTo(16, 2, 8, 4); g.fill(); ol(1.5); g.fillStyle = '#ffd23a'; for (const x of [-12, -2]) { g.beginPath(); g.arc(x, -4, 5, 0, TAU); g.fill(); } g.fillStyle = '#1a1420'; for (const x of [-12, -2]) { g.beginPath(); g.arc(x, -4, 2.4, 0, TAU); g.fill(); } g.fillStyle = '#ff9a3c'; g.beginPath(); g.moveTo(-9, 1); g.lineTo(-7, 6); g.lineTo(-5, 1); g.fill();
    } else if (id === 'cloud') { // 종이비행기
      g.rotate(Math.sin(T * 2 + o.ph) * .15); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-26, 0); g.lineTo(22, -10); g.lineTo(6, 2); g.closePath(); g.fill(); ol(1.6); g.fillStyle = '#e6e2f2'; g.beginPath(); g.moveTo(-26, 0); g.lineTo(6, 2); g.lineTo(-2, 12); g.closePath(); g.fill(); ol(1.6);
    } else { // UFO
      g.fillStyle = 'rgba(160,255,200,.25)'; g.beginPath(); g.ellipse(0, -8, 14, 12, 0, 0, TAU); g.fill(); g.fillStyle = '#9aa3c0'; g.beginPath(); g.ellipse(0, 2, 28, 9, 0, 0, TAU); g.fill(); ol(); g.fillStyle = '#8ad0a0'; g.beginPath(); g.ellipse(0, -6, 11, 10, 0, Math.PI, 0); g.fill(); for (let k = -2; k <= 2; k++) { g.fillStyle = (T * 4 + k | 0) % 2 ? '#ffe14a' : '#ff5a8a'; g.beginPath(); g.arc(k * 10, 4, 2.5, 0, TAU); g.fill(); }
    }
  }
  g.restore();
}
// 상승기류 기둥 (구름 위)
function drawUpdrafts() {
  for (const u of S.updrafts) {
    const gr = g.createLinearGradient(u.x - u.w / 2, 0, u.x + u.w / 2, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(u.x - u.w / 2, u.y0, u.w, u.y1 - u.y0);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2.5; g.lineCap = 'round';
    for (let k = 0; k < 7; k++) { const y = u.y1 - ((S.t * 260 + k * 130 + u.t * 50) % (u.y1 - u.y0)), x = u.x + Math.sin(y * .03 + k) * u.w * .3; g.beginPath(); g.moveTo(x - 6, y + 10); g.lineTo(x, y); g.lineTo(x + 6, y + 10); g.stroke(); }
  }
}
function drawTrail() {
  const T = S.trail; if (T.length < 2) return;
  const cols = CAT.RB;
  for (let b = 0; b < cols.length; b++) {
    g.strokeStyle = cols[b]; g.lineWidth = 5; g.lineCap = 'round'; g.globalAlpha = .85;
    g.beginPath(); T.forEach((p, i) => { const k = (S.t - p.t) / .55, off = (b - 2.5) * 5 * (1 - k * .4); const x = p.x, y = p.y + off; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
  }
  g.globalAlpha = 1;
}
function drawCatNow() {
  const c = S.cat, sk = STORE.skin();
  // 가슴 위치: 손(물리 점)에서 몸 방향으로 아래
  const ux = Math.sin(c.angle), uy = -Math.cos(c.angle);
  const hang = c.mode === 'hang';
  const cx = c.x - ux * HAND, cy = c.y - uy * HAND;
  g.save(); g.translate(cx, cy); g.rotate(c.angle);
  const pose = c.mode === 'hang' ? 'hang' : c.mode === 'dead' ? 'fall' : c.vy > 500 ? 'fall' : 'fly';
  const swing = hang ? clamp(c.vx / 900, -1, 1) : 0;
  CAT.drawCat(g, sk, S.t, { pose, scale: CAT_S, face: c.face, mood: c.mood, blink: c.blink > 0 ? 1 : 0, swing, tailLag: { x: c.tail.x, y: c.tail.y }, look: { x: clamp(c.vx / 900, -1, 1) * c.face * (pose === 'fly' ? 1 : .5), y: clamp(c.vy / 900, -1, 1) }, earFlop: clamp(Math.hypot(c.vx, c.vy) / 1400, 0, 1) * (hang ? .3 : 1), headTilt: hang ? -swing * .15 : clamp(c.vx / 3000, -.2, .2), whisk: Math.sin(S.t * 6) * 1.5, ph: 0 });
  g.restore();
}
function drawPart(p) {
  const k = p.t / p.life, a = 1 - k;
  g.globalAlpha = Math.max(0, a);
  switch (p.k) {
    case 'dot': g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); break;
    case 'puff': g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * (1 + k * 1.2), 0, TAU); g.fill(); break;
    case 'glint': { const s = p.r * (1 - Math.abs(k - .5) * 1.6); g.fillStyle = p.c; g.beginPath(); g.moveTo(p.x, p.y - s * 2); g.lineTo(p.x + s * .5, p.y); g.lineTo(p.x, p.y + s * 2); g.lineTo(p.x - s * .5, p.y); g.closePath(); g.fill(); g.beginPath(); g.moveTo(p.x - s * 2, p.y); g.lineTo(p.x, p.y + s * .5); g.lineTo(p.x + s * 2, p.y); g.lineTo(p.x, p.y - s * .5); g.closePath(); g.fill(); break; }
    case 'star': g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.c; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? p.r * .45 : p.r, an = i / 10 * TAU - Math.PI / 2; i ? g.lineTo(Math.cos(an) * r, Math.sin(an) * r) : g.moveTo(Math.cos(an) * r, Math.sin(an) * r); } g.closePath(); g.fill(); g.restore(); break;
    case 'leaf': g.save(); g.translate(p.x, p.y); g.rotate(p.rot + Math.sin(p.t * 3) * .5); g.fillStyle = p.c; g.beginPath(); g.ellipse(0, 0, p.r, p.r * .45, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-p.r, 0); g.lineTo(p.r, 0); g.stroke(); g.restore(); if (p.amb) p.vx += Math.sin(p.t * 2 + p.x * .01) * 2; break;
    case 'spark': g.strokeStyle = p.c; g.lineWidth = 2.5; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .03, p.y - p.vy * .03); g.stroke(); break;
    case 'coinp': g.save(); g.translate(p.x, p.y); g.scale(Math.abs(Math.cos(p.rot)) + .1, 1); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(0, 0, p.r * 1.3, 0, TAU); g.fill(); g.restore(); break;
    case 'rain': g.strokeStyle = p.c; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .015, p.y - p.vy * .015); g.stroke(); break;
    case 'wind': g.strokeStyle = p.c; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - Math.cos(p.ang) * p.r, p.y - Math.sin(p.ang) * p.r); g.stroke(); break;
  }
  g.globalAlpha = 1;
}
function drawPop(p) {
  const k = p.t / 1.1, s = p.s * (k < .15 ? .6 + k / .15 * .5 : 1.1 - (k - .15) * .15);
  g.save(); g.translate(p.x, p.y - k * 50); g.scale(s, s); g.globalAlpha = k > .7 ? 1 - (k - .7) / .3 : 1;
  g.font = "34px 'Bagel Fat One', 'Sunflower', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 8; g.strokeStyle = '#3b2314'; g.lineJoin = 'round'; g.strokeText(p.txt, 0, 0); g.fillStyle = p.col; g.fillText(p.txt, 0, 0);
  g.restore();
}
// ---------------- 루프 ----------------
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = last ? (ts - last) / 1000 : 0; last = ts;
  if (GAME.paused) { draw(); return; }
  update(dt); draw(); emit('frame');
}
GAME.step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) update(dt); draw(); };
GAME.stepNoDraw = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) update(dt); };
GAME.boot = () => { resize(); reset('menu'); requestAnimationFrame(frame); };
GAME.resize = resize;
GAME.dist = () => Math.max(0, Math.round((S.maxX - S.startX) / 60));
})();
