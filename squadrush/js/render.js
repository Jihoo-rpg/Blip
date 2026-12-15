/* =====================================================================
   render.js — 그리기 (2.5D 위에서 내려다보는 시점)
   - 바닥은 맵마다 한 번 미리 그려두고, 벽/상자/풀숲/유닛은 줄(행) 순서대로 겹쳐 그려요
   - 영웅 8명은 모두 도형으로 직접 그린 동물 캐릭터예요
   ===================================================================== */
(function () {
  'use strict';
  const T = DATA.TILE;
  const THEMES = {
    grass: { g1: '#8fd06a', g2: '#84c862', dots: ['#7cbf58', '#a6e07c', '#ffffff', '#ffd84a'], wallTop: '#c98a52', wallSide: '#8a5a32', wallLine: '#5a3a1e', hard: ['#8a9098', '#5e646c'], bush: ['#3a9a3a', '#4ab84a', '#2a7a2a'], water: ['#3aa8e8', '#5ac0f8'], edge: '#5a3a1e' },
    cave: { g1: '#8a7a9a', g2: '#80708f', dots: ['#76668a', '#9a8aaa', '#c8a0ff', '#6fe0d0'], wallTop: '#6a5a88', wallSide: '#463a5e', wallLine: '#2a2038', hard: ['#5a5068', '#3a3248'], bush: ['#8a3ab8', '#b05ad8', '#6a2a90'], water: ['#3a5ad8', '#5a7af0'], edge: '#2a2038' },
    sand: { g1: '#f0d090', g2: '#e8c684', dots: ['#d8b070', '#fff0c0', '#c8905a', '#8fc84a'], wallTop: '#d89a5a', wallSide: '#a8683a', wallLine: '#6a3a1e', hard: ['#b89a7a', '#8a6a4a'], bush: ['#6aa83a', '#8ac84a', '#4a8a2a'], water: ['#3ac0d8', '#6ad8f0'], edge: '#6a3a1e' },
    snow: { g1: '#e8f2fa', g2: '#dceaf6', dots: ['#c8dcf0', '#ffffff', '#a8c8e8', '#ffffff'], wallTop: '#a8c8e8', wallSide: '#7898c0', wallLine: '#3a5880', hard: ['#9aaabb', '#6a7a8a'], bush: ['#2a8a7a', '#3aaa98', '#1a6a5a'], water: ['#2a7ad8', '#4a9af0'], edge: '#3a5880' },
    metal: { g1: '#8a9098', g2: '#80868e', dots: ['#70767e', '#a0a6ae', '#ffd23a', '#5a6068'], wallTop: '#a0a8b0', wallSide: '#6a7078', wallLine: '#3a3e44', hard: ['#5a6068', '#3a3e44'], bush: ['#4a7a3a', '#5a9a4a', '#3a5a2a'], water: ['#c84a2a', '#e86a3a'], edge: '#2a2e34' },
  };
  const TEAMC = { blue: '#3aa0ff', red: '#ff4a5a' };
  const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + (s | 0) * 97) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  const R = { fx: [], nums: [], cam: { x: 0, y: 0, k: 1 }, shake: 0, theme: THEMES.grass };

  /* ---------- 바닥 미리 그리기 ---------- */
  function buildFloor(w) {
    const th = R.theme = THEMES[w.map.theme] || THEMES.grass;
    const cv = mk(w.pw, w.ph), g = cv.getContext('2d');
    for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) {
      g.fillStyle = (x + y) % 2 ? th.g1 : th.g2; g.fillRect(x * T, y * T, T, T);
      for (let i = 0; i < 3; i++) {
        const r = hash(x, y, i);
        if (r > 0.55) continue;
        const px = x * T + hash(y, x, i + 3) * T, py = y * T + hash(x + 7, y, i) * T;
        g.fillStyle = th.dots[i === 0 && r < 0.08 ? 2 + ((r * 100) | 0) % 2 : (r * 2) | 0];
        if (th === THEMES.grass && r < 0.06) { // 꽃
          g.fillStyle = ['#ff8ab0', '#ffffff', '#ffd84a'][(r * 50 | 0) % 3];
          for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(px + Math.cos(k * 1.57) * 2.5, py + Math.sin(k * 1.57) * 2.5, 2, 0, 7); g.fill(); }
          g.fillStyle = '#ffb02e'; g.beginPath(); g.arc(px, py, 1.6, 0, 7); g.fill();
        } else { g.fillRect(px, py, 3, 2); g.fillRect(px + 2, py - 2, 1, 3); }
      }
    }
    // 모드 표시: 크리스탈 광산 / 점령 구역은 아래에서 실시간으로
    if (w.gem.mine) {
      const m = w.gem.mine;
      g.fillStyle = 'rgba(40,20,60,.55)'; g.beginPath(); g.ellipse(m.x, m.y, T * 1.1, T * 0.8, 0, 0, 7); g.fill();
      g.fillStyle = '#3a2a4a'; g.beginPath(); g.ellipse(m.x, m.y + 4, T * 0.8, T * 0.5, 0, 0, 7); g.fill();
      g.strokeStyle = '#8a6ab8'; g.lineWidth = 4; g.beginPath(); g.ellipse(m.x, m.y, T * 1.1, T * 0.8, 0, 0, 7); g.stroke();
    }
    // 시작 위치 표시
    for (const t of ['blue', 'red']) for (const s of w.spawns[t]) { g.fillStyle = t === 'blue' ? 'rgba(58,160,255,.22)' : 'rgba(255,74,90,.22)'; g.beginPath(); g.arc(s.x, s.y, T * 0.6, 0, 7); g.fill(); }
    R.floor = cv;
  }

  /* ---------- 카메라 ---------- */
  function setCam(w, cv, focus, aim) {
    const k0 = Math.min(cv.width / (17.5 * T), cv.height / (9.8 * T));
    const k = k0;
    let cx = focus.x + (aim ? Math.cos(aim.a) * Math.min(aim.d || 0, 2.5 * T) * 0.35 : 0);
    let cy = focus.y + (aim ? Math.sin(aim.a) * Math.min(aim.d || 0, 2.5 * T) * 0.35 : 0) - 0.3 * T;
    const vw = cv.width / k, vh = cv.height / k;
    let tx = cx - vw / 2, ty = cy - vh / 2;
    const mx = Math.max(0, w.pw - vw), my = Math.max(0, w.ph - vh + T);
    tx = w.pw < vw ? (w.pw - vw) / 2 : Math.max(-T * 0.5, Math.min(mx + T * 0.5, tx));
    ty = w.ph < vh ? (w.ph - vh) / 2 : Math.max(-T * 1.2, Math.min(my, ty));
    const c = R.cam;
    if (!c.init) { c.x = tx; c.y = ty; c.init = true; }
    c.x += (tx - c.x) * 0.14; c.y += (ty - c.y) * 0.14; c.k = k; c.vw = vw; c.vh = vh;
  }

  /* ---------- 메인 그리기 ---------- */
  function draw(g, cv, w, me, opt) {
    const c = R.cam, th = R.theme, t = w.t;
    R.wt = w.t;
    const now = performance.now(); R.dt = R.lastNow ? Math.min(0.05, (now - R.lastNow) / 1000) : 1 / 60; R.lastNow = now;
    if (opt && opt.dt) R.dt = opt.dt;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = th.edge; g.fillRect(0, 0, cv.width, cv.height);
    let sx = 0, sy = 0;
    if (META && META.S.set.noShake) R.shake = 0;
    if (R.shake > 0) { sx = (Math.random() - 0.5) * R.shake; sy = (Math.random() - 0.5) * R.shake; R.shake *= 0.86; if (R.shake < 0.3) R.shake = 0; }
    g.setTransform(c.k, 0, 0, c.k, (-c.x + sx) * c.k, (-c.y + sy) * c.k);
    // 바깥 테두리 바닥
    g.fillStyle = th.wallSide; g.fillRect(-T * 3, -T * 3, w.pw + T * 6, w.ph + T * 6);
    g.drawImage(R.floor, 0, 0);
    const x0 = Math.max(0, Math.floor(c.x / T) - 1), x1 = Math.min(w.W - 1, Math.ceil((c.x + c.vw) / T) + 1);
    const y0 = Math.max(0, Math.floor(c.y / T) - 1), y1 = Math.min(w.H - 1, Math.ceil((c.y + c.vh) / T) + 2);
    // 물
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (w.grid[y * w.W + x] === 4) drawWater(g, w, x, y, t);
    // 모드 바닥 표시
    if (w.mode === 'zone') drawZone(g, w, t);
    if (w.mode === 'gem') drawMine(g, w, t);
    // 장판·지뢰
    for (const a of w.areas) drawArea(g, a, t);
    for (const m of w.mines) drawMine2(g, m, t, me);
    // 보스 로켓 경고 원
    for (const p of w.proj) if (p.lob) drawLobWarn(g, p, me);
    // 줍는 것
    for (const p of w.picks) drawPick(g, p, t);
    // 그림자 먼저
    for (const u of w.units) if (u.alive && shown(w, me, u)) { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(u.x, u.y + u.r * 0.55, u.r * 0.95, u.r * 0.42, 0, 0, 7); g.fill(); }
    // 줄 순서로 벽 + 유닛
    const rows = [];
    for (const u of w.units) if (u.alive) { const ry = Math.max(0, Math.min(w.H - 1, Math.floor(u.y / T))); (rows[ry] = rows[ry] || []).push(u); }
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) { const tt = w.grid[y * w.W + x]; if (tt === 1 || tt === 2 || tt === 5) drawBlock(g, w, x, y, tt); }
      const list = rows[y];
      if (list) { list.sort((a, b) => a.y - b.y); for (const u of list) if (shown(w, me, u)) drawUnit(g, w, u, me, t); }
      // 풀숲은 그 줄 유닛 위에
      for (let x = x0; x <= x1; x++) if (w.grid[y * w.W + x] === 3) drawBush(g, w, x, y, t, me);
    }
    // 투사체
    for (const p of w.proj) drawProj(g, p, t);
    // 효과
    drawFx(g, t);
    // 독구름
    if (w.mode === 'solo' && w.poison.inset > 0) drawPoison(g, w, t);
    // 조준 가이드
    if (opt && opt.aim && me && me.alive) drawAim(g, w, me, opt.aim);
    // 머리 위 정보 (맨 위에)
    for (const u of w.units) if (u.alive && shown(w, me, u)) drawBars(g, w, u, me);
    drawNums(g);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (me) drawArrows(g, cv, w, me);
  }
  /** 화면 밖에 있는 우리 편/보이는 적/크리스탈 든 적 → 가장자리 화살표 */
  function drawArrows(g, cv, w, me) {
    const c = R.cam, W = cv.width, H = cv.height, pad = 34 * (cv.width > 1400 ? 1.4 : 1);
    for (const u of w.heroes) {
      if (!u.alive || u === me) continue;
      const ally = u.team === me.team;
      if (!ally && !ENG.visibleTo(w, me, u)) continue;
      if (w.mode === 'solo' && !ally && Math.hypot(u.x - me.x, u.y - me.y) > 14 * T) continue;
      const sx = (u.x - c.x) * c.k, sy = (u.y - 20 - c.y) * c.k;
      if (sx > 0 && sy > 0 && sx < W && sy < H) continue;
      const top = 80 * (W > 1400 ? 1.6 : 1), cx = W / 2, cy = (H + top) / 2, a = Math.atan2(sy - cy, sx - cx);
      const k = Math.min((W / 2 - pad) / Math.abs(Math.cos(a) || 1e-6), ((H - top) / 2 - pad) / Math.abs(Math.sin(a) || 1e-6));
      const x = cx + Math.cos(a) * k, y = cy + Math.sin(a) * k;
      const col = ally ? '#3aa0ff' : u.crystals > 0 ? '#c86aff' : '#ff4a5a';
      g.save(); g.translate(x, y);
      g.fillStyle = 'rgba(10,5,30,.6)'; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill();
      g.strokeStyle = col; g.lineWidth = 3; g.stroke();
      g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(24, 0); g.lineTo(16, -7); g.lineTo(16, 7); g.fill(); g.rotate(-a);
      g.font = '700 12px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
      g.fillText(u.crystals > 0 ? '💎' + u.crystals : u.hero.name.slice(0, 2), 0, 1);
      g.restore();
    }
  }
  function shown(w, me, u) {
    if (!me || u.kind !== 'hero') return true;
    if (u === me || u.team === me.team) return true;
    return ENG.visibleTo(w, me, u);
  }

  /* ---------- 타일 ---------- */
  function drawBlock(g, w, x, y, tt) {
    const th = R.theme, X = x * T, Y = y * T, H = tt === 5 ? 16 : 26;
    const below = y + 1 < w.H ? w.grid[(y + 1) * w.W + x] : 2;
    const solidBelow = below === 1 || below === 2 || below === 5;
    if (tt === 5) { // 나무 상자
      const hp = w.crate[y * w.W + x] || 0;
      g.fillStyle = '#6a4220'; g.fillRect(X + 3, Y - H + 6, T - 6, T - 4);
      g.fillStyle = '#c8823a'; g.fillRect(X + 3, Y - H + 3, T - 6, T - 10);
      g.fillStyle = '#e8a050'; g.fillRect(X + 3, Y - H + 3, T - 6, 5);
      g.strokeStyle = '#6a4220'; g.lineWidth = 3; g.strokeRect(X + 5, Y - H + 5, T - 10, T - 14);
      g.beginPath(); g.moveTo(X + 6, Y - H + 6); g.lineTo(X + T - 6, Y - H + T - 12); g.moveTo(X + T - 6, Y - H + 6); g.lineTo(X + 6, Y - H + T - 12); g.stroke();
      // 안에 든 배터리 빛
      g.fillStyle = 'rgba(120,255,140,.5)'; g.beginPath(); g.arc(X + T / 2, Y - H + T / 2 - 4, 5, 0, 7); g.fill();
      if (hp < 3600) { g.strokeStyle = 'rgba(40,20,0,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X + 14, Y - H + 8); g.lineTo(X + 22, Y - H + 18); g.lineTo(X + 18, Y - H + 26); if (hp < 1800) { g.moveTo(X + 34, Y - H + 10); g.lineTo(X + 28, Y - H + 22); } g.stroke(); }
      return;
    }
    const top = tt === 2 ? th.hard[0] : th.wallTop, side = tt === 2 ? th.hard[1] : th.wallSide;
    if (!solidBelow) { g.fillStyle = side; g.fillRect(X, Y + T - H, T, H); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(X, Y + T - 6, T, 6); }
    g.fillStyle = top; g.fillRect(X, Y - H, T, T);
    // 벽돌 무늬
    g.strokeStyle = tt === 2 ? 'rgba(0,0,0,.18)' : th.wallLine; g.globalAlpha = 0.35; g.lineWidth = 1.5;
    g.beginPath();
    const off = (y % 2) * T / 2;
    g.moveTo(X, Y - H + T / 2); g.lineTo(X + T, Y - H + T / 2);
    g.moveTo(X + (T / 2 + off) % T, Y - H); g.lineTo(X + (T / 2 + off) % T, Y - H + T / 2);
    g.moveTo(X + off % T + 0.01, Y - H + T / 2); g.lineTo(X + off % T + 0.01, Y - H + T);
    g.stroke(); g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(X, Y - H, T, 4);
    if (!solidBelow) { g.strokeStyle = th.wallLine; g.lineWidth = 2; g.beginPath(); g.moveTo(X, Y + T - H); g.lineTo(X + T, Y + T - H); g.stroke(); }
  }
  function drawWater(g, w, x, y, t) {
    const th = R.theme, X = x * T, Y = y * T;
    g.fillStyle = th.water[0]; g.fillRect(X, Y, T, T);
    g.strokeStyle = th.water[1]; g.lineWidth = 2;
    for (let i = 0; i < 2; i++) { const yy = Y + 12 + i * 20 + Math.sin(t * 2 + x + i) * 3; g.beginPath(); g.moveTo(X + 6, yy); g.quadraticCurveTo(X + T / 2, yy - 5, X + T - 6, yy); g.stroke(); }
    // 물가 테두리
    const n = (dx, dy) => { const xx = x + dx, yy = y + dy; return xx < 0 || yy < 0 || xx >= w.W || yy >= w.H ? 4 : w.grid[yy * w.W + xx]; };
    g.fillStyle = 'rgba(255,255,255,.55)';
    if (n(0, -1) !== 4) g.fillRect(X, Y, T, 4);
    g.fillStyle = 'rgba(0,0,0,.15)';
    if (n(-1, 0) !== 4) g.fillRect(X, Y, 3, T);
    if (n(1, 0) !== 4) g.fillRect(X + T - 3, Y, 3, T);
  }
  function drawBush(g, w, x, y, t, me) {
    const th = R.theme, X = x * T, Y = y * T;
    // 나나 우리 편이 안에 있으면 반투명
    let a = 1;
    if (me) for (const h of w.heroes) if (h.alive && h.team === me.team && Math.abs(h.x - (X + T / 2)) < T * 1.3 && Math.abs(h.y - (Y + T / 2)) < T * 1.3 && h.inBush) { a = 0.45; break; }
    g.globalAlpha = a;
    const sw = Math.sin(t * 1.6 + x * 0.7 + y) * 1.5;
    for (let i = 0; i < 4; i++) {
      const bx = X + 10 + (i % 2) * 26 + sw * (i < 2 ? 1 : 0.5), by = Y + 4 + Math.floor(i / 2) * 22 - 8;
      g.fillStyle = th.bush[2]; g.beginPath(); g.arc(bx, by + 4, 16, 0, 7); g.fill();
      g.fillStyle = th.bush[0]; g.beginPath(); g.arc(bx, by, 15, 0, 7); g.fill();
      g.fillStyle = th.bush[1]; g.beginPath(); g.arc(bx - 4, by - 5, 7, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
  function drawMine(g, w, t) {
    const m = w.gem.mine; if (!m) return;
    const p = 0.5 + 0.5 * Math.sin(t * 3);
    g.fillStyle = `rgba(200,106,255,${0.25 + p * 0.2})`; g.beginPath(); g.ellipse(m.x, m.y, T * 0.7, T * 0.45, 0, 0, 7); g.fill();
    // 광산 수정 장식
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; gemShape(g, m.x + Math.cos(a) * 20, m.y + Math.sin(a) * 12 - 6, 0.7, '#a86ae0'); }
  }
  function drawZone(g, w, t) {
    const z = w.zone, col = z.contest ? '#ffd23a' : z.owner ? TEAMC[z.owner] : '#ffffff';
    g.fillStyle = col; g.globalAlpha = 0.16 + (z.owner || z.contest ? 0.08 * Math.sin(t * 6) + 0.08 : 0); g.beginPath(); g.arc(z.x, z.y, z.r, 0, 7); g.fill(); g.globalAlpha = 1;
    g.setLineDash([14, 10]); g.lineDashOffset = -t * 30; g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(z.x, z.y, z.r, 0, 7); g.stroke(); g.setLineDash([]);
    // 깃발
    g.fillStyle = '#5a3a1e'; g.fillRect(z.x - 2, z.y - 46, 4, 46);
    g.fillStyle = z.owner ? TEAMC[z.owner] : '#ddd';
    g.beginPath(); g.moveTo(z.x + 2, z.y - 46); g.quadraticCurveTo(z.x + 18, z.y - 42 + Math.sin(t * 5) * 3, z.x + 30, z.y - 38); g.lineTo(z.x + 2, z.y - 30); g.fill();
  }
  function drawPoison(g, w, t) {
    const P = w.poison, i = P.inset;
    g.fillStyle = 'rgba(60,200,80,.38)';
    g.fillRect(-T * 3, -T * 3, w.pw + T * 6, i + T * 3);
    g.fillRect(-T * 3, w.ph - i, w.pw + T * 6, i + T * 3);
    g.fillRect(-T * 3, i, i + T * 3, w.ph - i * 2);
    g.fillRect(w.pw - i, i, i + T * 3, w.ph - i * 2);
    g.strokeStyle = 'rgba(40,160,60,.9)'; g.lineWidth = 5; g.setLineDash([16, 10]); g.lineDashOffset = t * 20;
    g.strokeRect(i, i, w.pw - i * 2, w.ph - i * 2); g.setLineDash([]);
    // 구름 덩어리
    g.fillStyle = 'rgba(80,220,100,.35)';
    for (let k = 0; k < 24; k++) {
      const side = k % 4, s = (k * 0.137 + t * 0.03) % 1;
      let x, y;
      if (side === 0) { x = s * w.pw; y = i - 10; } else if (side === 1) { x = s * w.pw; y = w.ph - i + 10; } else if (side === 2) { x = i - 10; y = s * w.ph; } else { x = w.pw - i + 10; y = s * w.ph; }
      g.beginPath(); g.arc(x, y, 26 + Math.sin(t * 2 + k) * 6, 0, 7); g.fill();
    }
  }
  function drawArea(g, a, t) {
    if (a.k === 'swamp') {
      g.fillStyle = 'rgba(70,110,40,.55)'; g.beginPath(); g.ellipse(a.x, a.y, a.r, a.r * 0.8, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(110,160,60,.5)'; g.beginPath(); g.ellipse(a.x - a.r * 0.2, a.y - a.r * 0.15, a.r * 0.6, a.r * 0.42, 0, 0, 7); g.fill();
      for (let k = 0; k < 6; k++) { const ph = (t * 0.8 + k * 0.17) % 1, x = a.x + Math.cos(k * 2.3) * a.r * 0.6, y = a.y + Math.sin(k * 2.3) * a.r * 0.45; g.strokeStyle = `rgba(200,240,140,${1 - ph})`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 3 + ph * 8, 0, 7); g.stroke(); }
      // 연잎
      g.fillStyle = '#3a8a2a'; g.beginPath(); g.arc(a.x + a.r * 0.4, a.y + a.r * 0.2, 9, 0.4, 5.9); g.lineTo(a.x + a.r * 0.4, a.y + a.r * 0.2); g.fill();
      return;
    }
    if (a.k === 'heal') {
      g.fillStyle = 'rgba(120,255,160,.2)'; g.beginPath(); g.arc(a.x, a.y, a.r, 0, 7); g.fill();
      g.strokeStyle = 'rgba(120,255,160,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(a.x, a.y, a.r * (0.9 + Math.sin(t * 4) * 0.05), 0, 7); g.stroke();
      // 구름과 빗방울
      g.fillStyle = 'rgba(255,255,255,.85)';
      for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(a.x - 40 + k * 20, a.y - a.r * 0.4 - 30 + Math.sin(t * 2 + k) * 4, 16, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(120,220,255,.8)';
      for (let k = 0; k < 10; k++) { const ph = (t * 1.5 + k * 0.137) % 1; g.fillRect(a.x - a.r * 0.7 + (k * 37 % (a.r * 1.4)), a.y - a.r * 0.4 - 10 + ph * a.r, 2, 8); }
      g.fillStyle = 'rgba(80,255,120,.9)'; for (let k = 0; k < 4; k++) { const ph = (t + k * 0.25) % 1; const x = a.x + Math.cos(k * 1.7) * a.r * 0.5, y = a.y + Math.sin(k * 1.7) * a.r * 0.4 - ph * 30; g.globalAlpha = 1 - ph; g.fillRect(x - 5, y - 1.5, 10, 3); g.fillRect(x - 1.5, y - 5, 3, 10); } g.globalAlpha = 1;
    }
  }
  function drawMine2(g, m, t, me) {
    if (me && m.team !== me.team && m.arm <= 0) { g.globalAlpha = 0.25; }
    g.fillStyle = '#6ad0ff'; g.beginPath(); g.arc(m.x, m.y, 10, 0, 7); g.fill();
    g.fillStyle = Math.sin(t * 10) > 0 ? '#ff4a4a' : '#ffffff'; g.beginPath(); g.arc(m.x, m.y, 4, 0, 7); g.fill();
    g.globalAlpha = 1;
  }
  function drawLobWarn(g, p, me) {
    if (!p.warn && !(me && p.team !== me.team)) return;
    const k = p.t / p.dur;
    g.strokeStyle = `rgba(255,60,40,${0.4 + k * 0.5})`; g.fillStyle = `rgba(255,60,40,${0.08 + k * 0.18})`; g.lineWidth = 3;
    g.beginPath(); g.arc(p.tx, p.ty, p.blast, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.arc(p.tx, p.ty, p.blast * k, 0, 7); g.stroke();
  }
  function gemShape(g, x, y, s, col) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = '#3a1a5a'; g.beginPath(); g.moveTo(0, -13); g.lineTo(10, -3); g.lineTo(0, 13); g.lineTo(-10, -3); g.closePath(); g.fill();
    g.fillStyle = col || '#c86aff'; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, -3); g.lineTo(0, 11); g.lineTo(-8, -3); g.closePath(); g.fill();
    g.fillStyle = '#efc8ff'; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, -3); g.lineTo(0, -3); g.closePath(); g.fill();
    g.fillStyle = '#ffffff'; g.fillRect(-3, -6, 2, 3);
    g.restore();
  }
  function drawPick(g, p, t) {
    const b = Math.sin(t * 4 + p.x) * 3 - 8;
    if (p.k === 'gem') {
      g.fillStyle = 'rgba(200,106,255,.3)'; g.beginPath(); g.arc(p.x, p.y + b, 16, 0, 7); g.fill();
      gemShape(g, p.x, p.y + b, 1, '#c86aff');
    } else {
      g.fillStyle = 'rgba(100,255,120,.3)'; g.beginPath(); g.arc(p.x, p.y + b, 16, 0, 7); g.fill();
      g.fillStyle = '#1a3a1a'; g.fillRect(p.x - 8, p.y + b - 12, 16, 24); g.fillRect(p.x - 4, p.y + b - 15, 8, 4);
      g.fillStyle = '#5aff6a'; g.fillRect(p.x - 6, p.y + b - 10, 12, 20);
      g.fillStyle = '#d8ffd8'; g.fillRect(p.x - 4, p.y + b - 8, 3, 16);
      g.fillStyle = '#1a3a1a'; g.beginPath(); g.moveTo(p.x + 2, p.y + b - 7); g.lineTo(p.x - 3, p.y + b + 1); g.lineTo(p.x + 1, p.y + b + 1); g.lineTo(p.x - 2, p.y + b + 8); g.lineTo(p.x + 4, p.y + b - 1); g.lineTo(p.x, p.y + b - 1); g.fill();
    }
  }

  /* ---------- 유닛 ---------- */
  function drawUnit(g, w, u, me, t) {
    if (u.kind === 'hero') return drawHero(g, w, u, me, t);
    if (u.kind === 'boss') return drawBoss(g, u, t);
    if (u.kind === 'minion') return drawMinion(g, u, t);
    if (u.kind === 'turret') return drawTurret(g, u, t);
    if (u.kind === 'dummy') return drawDummy(g, u, t);
  }
  function drawHero(g, w, h, me, t) {
    let a = 1;
    if (h.invisT > 0) a = 0.35;
    else if (h.inBush && me && h.team === me.team) a = 0.7;
    g.globalAlpha = a;
    const z = h.z || 0;
    // 발밑 팀 고리
    const col = h === me ? '#5aff7a' : TEAMC[h.team] || '#ff4a5a';
    g.strokeStyle = col; g.lineWidth = h === me ? 4 : 3;
    g.beginPath(); g.ellipse(h.x, h.y + h.r * 0.55, h.r * 0.95, h.r * 0.42, 0, 0, 7); g.stroke();
    if (h.superC >= 1) { g.strokeStyle = `rgba(255,210,60,${0.5 + 0.4 * Math.sin(t * 8)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(h.x, h.y + h.r * 0.55, h.r * 1.2, h.r * 0.55, 0, 0, 7); g.stroke(); }
    const skin = (h.hero.skins.find(s => s.id === h.skin) || h.hero.skins[0]).c;
    if (h.act && h.act.k === 'roll') {
      g.save(); g.translate(h.x, h.y - 20); g.rotate(h.rollA || 0);
      g.fillStyle = '#2a1a1a'; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fill();
      for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; g.fillStyle = skin[2]; g.beginPath(); g.moveTo(Math.cos(a - 0.2) * 20, Math.sin(a - 0.2) * 20); g.lineTo(Math.cos(a) * 32, Math.sin(a) * 32); g.lineTo(Math.cos(a + 0.2) * 20, Math.sin(a + 0.2) * 20); g.fill(); }
      g.fillStyle = skin[0]; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill(); g.fillStyle = skin[1]; g.beginPath(); g.arc(5, 4, 8, 0, 7); g.fill();
      g.restore();
    } else {
    g.save(); g.translate(h.x, h.y - z); g.scale(1.32, 1.32);
    drawCharacter(g, h.hero.animal, skin, 0, 0, h.face, h.walkT, h.aim, h.atkAnim, t, h);
    g.restore();
    }
    if (h.thornsT > 0) { g.strokeStyle = `rgba(200,160,100,${0.6 + 0.3 * Math.sin(t * 14)})`; g.lineWidth = 2; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + t; g.beginPath(); g.moveTo(h.x + Math.cos(a) * 30, h.y - 20 + Math.sin(a) * 30); g.lineTo(h.x + Math.cos(a) * 38, h.y - 20 + Math.sin(a) * 38); g.stroke(); } }
    // 상태 효과
    if (h.spawnShield > 0) { g.strokeStyle = 'rgba(140,220,255,.8)'; g.fillStyle = 'rgba(140,220,255,.15)'; g.lineWidth = 2; g.beginPath(); g.arc(h.x, h.y - 20 - z, 38, 0, 7); g.fill(); g.stroke(); }
    if (h.shieldT > 0) { g.strokeStyle = `rgba(255,200,80,${0.6 + 0.3 * Math.sin(t * 12)})`; g.lineWidth = 3; g.beginPath(); for (let k = 0; k <= 6; k++) { const an = k / 6 * Math.PI * 2; g.lineTo(h.x + Math.cos(an) * 30, h.y - 14 + Math.sin(an) * 30); } g.stroke(); }
    if (h.burn) for (let k = 0; k < 3; k++) { const ph = (t * 2 + k / 3) % 1; g.fillStyle = `rgba(255,${120 + k * 40},40,${1 - ph})`; g.beginPath(); g.arc(h.x - 10 + k * 10, h.y - 10 - ph * 30, 5 * (1 - ph) + 2, 0, 7); g.fill(); }
    if (h.slowT > 0) { g.fillStyle = 'rgba(120,200,255,.35)'; g.beginPath(); g.arc(h.x, h.y - 14, 24, 0, 7); g.fill(); }
    if (w.t - (h.hitAt || -9) < 0.1) { g.globalAlpha = a * 0.5; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(h.x, h.y - 26 - z, 22, 30, 0, 0, 7); g.fill(); g.globalAlpha = a; }
    if (h.emote && h.emote.t > 0) drawEmote(g, h, z);
    if (h.stunT > 0) for (let k = 0; k < 3; k++) { const an = t * 6 + k * 2.1; star(g, h.x + Math.cos(an) * 16, h.y - 50 + Math.sin(an) * 5, 4, '#ffe04a'); }
    g.globalAlpha = 1;
  }
  function drawEmote(g, h, z) {
    const e = h.emote, k = Math.min(1, (2.2 - e.t) * 6), y = h.y - 108 - z - (1 - k) * 10;
    g.save(); g.globalAlpha = Math.min(1, e.t * 3); g.translate(h.x + 30, y); g.scale(k, k);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#1a1030'; g.lineWidth = 3;
    g.beginPath(); g.arc(0, 0, 22, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-14, 14); g.lineTo(-24, 26); g.lineTo(-4, 20); g.fill();
    g.font = '28px system-ui,"Apple Color Emoji","Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e.e, 0, 2);
    g.restore();
  }
  function star(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }

  /** 동물 캐릭터: 머리 큰 귀여운 몸매. face = 1 오른쪽 / -1 왼쪽 */
  function drawCharacter(g, animal, c, x, y, face, walkT, aim, atk, t, h) {
    const bob = Math.abs(Math.sin(walkT * 9)) * 3;
    const step = Math.sin(walkT * 9);
    g.save(); g.translate(x, y - bob * 0.5); g.scale(face, 1);
    const O = '#2a1a1a';
    // 꼬리 (몸 뒤)
    tail(g, animal, c, t, O);
    // 발
    g.fillStyle = O;
    g.beginPath(); g.ellipse(-8 + step * 3, 8, 7, 5, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(8 - step * 3, 8, 7, 5, 0, 0, 7); g.fill();
    g.fillStyle = shade(c[0], animal === 'penguin' ? '#ffb02e' : null);
    g.beginPath(); g.ellipse(-8 + step * 3, 7, 5.5, 4, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(8 - step * 3, 7, 5.5, 4, 0, 0, 7); g.fill();
    // 몸
    g.fillStyle = O; g.beginPath(); g.ellipse(0, -6, 15, 15, 0, 0, 7); g.fill();
    g.fillStyle = c[0]; g.beginPath(); g.ellipse(0, -6, 13, 13.5, 0, 0, 7); g.fill();
    g.fillStyle = c[1]; g.beginPath(); g.ellipse(2, -3, 8, 9, 0, 0, 7); g.fill();
    // 무기/팔 (조준 방향)
    const la = face > 0 ? aim : Math.PI - aim; // 뒤집힌 좌표에서의 각도
    weapon(g, animal, c, la, atk, t, O);
    // 머리
    const hy = -27;
    ears(g, animal, c, hy, t, O);
    g.fillStyle = O; g.beginPath(); g.arc(0, hy, 17, 0, 7); g.fill();
    g.fillStyle = c[0]; g.beginPath(); g.arc(0, hy, 15.5, 0, 7); g.fill();
    face2(g, animal, c, hy, la, t, O, h);
    g.restore();
  }
  function shade(c, over) { return over || c; }
  function tail(g, an, c, t, O) {
    const sw = Math.sin(t * 5) * 0.25;
    g.save(); g.translate(-11, -4); g.rotate(sw);
    g.fillStyle = O;
    if (an === 'fox') { g.beginPath(); g.ellipse(-10, -4, 13, 7, -0.5, 0, 7); g.fill(); g.fillStyle = c[0]; g.beginPath(); g.ellipse(-10, -4, 11.5, 5.5, -0.5, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(-18, -9, 5, 3.5, -0.5, 0, 7); g.fill(); }
    else if (an === 'cat') { g.lineWidth = 6; g.strokeStyle = O; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-14, 2, -12, -16); g.stroke(); g.lineWidth = 3.5; g.strokeStyle = c[0]; g.stroke(); }
    else if (an === 'rabbit') { g.beginPath(); g.arc(-3, 2, 6, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-3, 2, 4.8, 0, 7); g.fill(); }
    else if (an === 'raccoon') { g.beginPath(); g.ellipse(-10, -2, 12, 6.5, -0.4, 0, 7); g.fill(); g.fillStyle = c[1]; g.beginPath(); g.ellipse(-10, -2, 10.5, 5, -0.4, 0, 7); g.fill(); g.fillStyle = c[2]; for (let k = 0; k < 3; k++) { g.save(); g.translate(-4 - k * 5, -1 - k * 2); g.rotate(-0.4); g.fillRect(-1.5, -5, 3, 10); g.restore(); } }
    else if (an === 'dragon') { g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(-14, 0, -20, -8); g.lineTo(-16, 2); g.quadraticCurveTo(-8, 6, 0, 4); g.fill(); g.fillStyle = c[0]; g.beginPath(); g.moveTo(0, -2); g.quadraticCurveTo(-12, 1, -17, -5); g.lineTo(-14, 1); g.quadraticCurveTo(-7, 4, 0, 2); g.fill(); g.fillStyle = c[2]; g.beginPath(); g.moveTo(-20, -8); g.lineTo(-24, -12); g.lineTo(-18, -4); g.fill(); }
    else if (an === 'bear' || an === 'penguin' || an === 'owl') { g.beginPath(); g.arc(-2, 2, 4, 0, 7); g.fill(); }
    else if (an === 'hedgehog') { // 등 가시: 몸과 머리 뒤로 삐죽삐죽
      g.restore(); g.save();
      for (let k = 0; k < 11; k++) {
        const a = Math.PI * 0.55 + k * 0.2, r1 = 13, r2 = 24 + (k % 2) * 4;
        const cx = -2, cy = -16;
        g.fillStyle = O; g.beginPath(); g.moveTo(cx + Math.cos(a - 0.16) * r1, cy - Math.sin(a - 0.16) * r1 * -1 * -1); 
        g.moveTo(cx + Math.cos(a - 0.18) * r1, cy + Math.sin(a - 0.18) * r1); g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); g.lineTo(cx + Math.cos(a + 0.18) * r1, cy + Math.sin(a + 0.18) * r1); g.fill();
        g.fillStyle = c[2]; g.beginPath(); g.moveTo(cx + Math.cos(a - 0.12) * r1, cy + Math.sin(a - 0.12) * r1); g.lineTo(cx + Math.cos(a) * (r2 - 3), cy + Math.sin(a) * (r2 - 3)); g.lineTo(cx + Math.cos(a + 0.12) * r1, cy + Math.sin(a + 0.12) * r1); g.fill();
      }
    }
    g.restore();
  }
  function ears(g, an, c, hy, t, O) {
    const E = (x, y, r, inner) => { g.fillStyle = O; g.beginPath(); g.arc(x, y, r + 1.5, 0, 7); g.fill(); g.fillStyle = c[0]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (inner) { g.fillStyle = inner; g.beginPath(); g.arc(x, y + 1, r * 0.55, 0, 7); g.fill(); } };
    const P = (x, y, w, hh, rot, inner) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = O; g.beginPath(); g.moveTo(-w - 1.5, 1); g.lineTo(0, -hh - 2); g.lineTo(w + 1.5, 1); g.fill(); g.fillStyle = c[0]; g.beginPath(); g.moveTo(-w, 0); g.lineTo(0, -hh); g.lineTo(w, 0); g.fill(); if (inner) { g.fillStyle = inner; g.beginPath(); g.moveTo(-w * 0.5, -1); g.lineTo(0, -hh * 0.65); g.lineTo(w * 0.5, -1); g.fill(); } g.restore(); };
    if (an === 'bear') { E(-11, hy - 11, 6, c[1]); E(11, hy - 11, 6, c[1]); }
    else if (an === 'fox') { P(-9, hy - 10, 6, 13, -0.25, '#ffffff'); P(9, hy - 10, 6, 13, 0.25, '#ffffff'); }
    else if (an === 'cat') { P(-9, hy - 10, 6, 10, -0.3, '#ffb0c0'); P(9, hy - 10, 6, 10, 0.3, '#ffb0c0'); }
    else if (an === 'rabbit') {
      for (const s of [-1, 1]) { g.save(); g.translate(s * 6, hy - 12); g.rotate(s * 0.18 + Math.sin(t * 3 + s) * 0.06); g.fillStyle = O; g.beginPath(); g.ellipse(0, -12, 6.5, 15, 0, 0, 7); g.fill(); g.fillStyle = c[0]; g.beginPath(); g.ellipse(0, -12, 5, 13.5, 0, 0, 7); g.fill(); g.fillStyle = c[2]; g.globalAlpha *= 0.6; g.beginPath(); g.ellipse(0, -12, 2.5, 10, 0, 0, 7); g.fill(); g.globalAlpha /= 0.6; g.restore(); }
    }
    else if (an === 'dragon') { g.fillStyle = c[2]; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 6, hy - 12); g.lineTo(s * 10, hy - 24); g.lineTo(s * 12, hy - 11); g.fill(); } }
    else if (an === 'owl') { P(-10, hy - 10, 5, 9, -0.5, null); P(10, hy - 10, 5, 9, 0.5, null); }
    else if (an === 'raccoon') { P(-10, hy - 9, 6, 8, -0.4, c[2]); P(10, hy - 9, 6, 8, 0.4, c[2]); }
    else if (an === 'hedgehog') { E(-9, hy - 11, 4.5, c[1]); E(9, hy - 11, 4.5, c[1]); }
    else if (an === 'frog') { // 머리 위로 튀어나온 큰 눈
      for (const [ex, ey] of [[-6, hy - 12], [9, hy - 12]]) { g.fillStyle = O; g.beginPath(); g.arc(ex, ey, 8.5, 0, 7); g.fill(); g.fillStyle = c[0]; g.beginPath(); g.arc(ex, ey, 7, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex + 0.5, ey - 0.5, 5, 0, 7); g.fill(); }
    }
  }
  function face2(g, an, c, hy, la, t, O, h) {
    const lx = Math.cos(la) * 1.6, ly = Math.sin(la) * 1.4;
    const blink = (t * 0.7 + (h ? h.uid * 0.37 : 0)) % 3.2 < 0.12;
    // 얼굴 무늬
    if (an === 'penguin') { g.fillStyle = c[1]; g.beginPath(); g.ellipse(3, hy + 3, 11, 10, 0, 0, 7); g.fill(); }
    if (an === 'raccoon') { g.fillStyle = c[1]; g.beginPath(); g.ellipse(3, hy + 5, 11, 8, 0, 0, 7); g.fill(); g.fillStyle = c[2]; g.beginPath(); g.ellipse(-2, hy - 1, 7, 5, -0.2, 0, 7); g.ellipse(10, hy - 1, 6, 5, 0.2, 0, 7); g.fill(); }
    if (an === 'fox' || an === 'cat' || an === 'bear' || an === 'rabbit') { g.fillStyle = c[1]; g.beginPath(); g.ellipse(5, hy + 6, 9, 6.5, 0, 0, 7); g.fill(); }
    if (an === 'owl') { g.fillStyle = c[1]; g.beginPath(); g.arc(-3, hy, 7.5, 0, 7); g.arc(9, hy, 7, 0, 7); g.fill(); g.fillStyle = c[2]; g.beginPath(); g.arc(-3, hy, 5.5, 0, 7); g.arc(9, hy, 5, 0, 7); g.fill(); }
    if (an === 'dragon') { g.fillStyle = c[1]; g.beginPath(); g.ellipse(7, hy + 5, 9, 6, 0, 0, 7); g.fill(); }
    if (an === 'hedgehog') { g.fillStyle = c[1]; g.beginPath(); g.ellipse(5, hy + 3, 11, 10, 0, 0, 7); g.fill(); }
    if (an === 'frog') {
      g.fillStyle = c[1]; g.beginPath(); g.ellipse(3, hy + 7, 12, 6, 0, 0, 7); g.fill();
      // 눈동자 (위쪽 큰 눈 안)
      for (const [ex, ey] of [[-5.5, hy - 12.5], [9.5, hy - 12.5]]) { g.fillStyle = O; g.beginPath(); g.ellipse(ex + lx, ey + ly, 2.6, 3.4, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + lx + 0.8, ey + ly - 1, 0.9, 0, 7); g.fill(); }
      g.strokeStyle = O; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, hy + 4); g.quadraticCurveTo(5, hy + 11, 15, hy + 3); g.stroke();
      g.fillStyle = 'rgba(255,120,140,.35)'; g.beginPath(); g.arc(-8, hy + 3, 3, 0, 7); g.fill();
      return;
    }
    // 눈
    const eyes = an === 'owl' ? [[-3, hy, 3.6], [9, hy, 3.4]] : [[-2, hy - 2, 3.2], [9, hy - 2, 3]];
    for (const [ex, ey, er] of eyes) {
      if (blink) { g.strokeStyle = O; g.lineWidth = 2; g.beginPath(); g.moveTo(ex - er, ey); g.lineTo(ex + er, ey); g.stroke(); continue; }
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, er, er * 1.15, 0, 0, 7); g.fill();
      g.fillStyle = O; g.beginPath(); g.arc(ex + lx, ey + ly, er * 0.62, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex + lx + 0.8, ey + ly - 1, er * 0.22, 0, 7); g.fill();
    }
    // 코/부리/입
    if (an === 'penguin' || an === 'owl') { g.fillStyle = an === 'penguin' ? c[2] : '#ffb02e'; g.beginPath(); g.moveTo(14, hy + 3); g.lineTo(21, hy + 6); g.lineTo(14, hy + 9); g.fill(); }
    else { g.fillStyle = an === 'cat' || an === 'rabbit' ? '#ff7a9a' : O; g.beginPath(); g.ellipse(13, hy + 4, 2.8, 2, 0, 0, 7); g.fill(); g.strokeStyle = O; g.lineWidth = 1.5; g.beginPath(); g.moveTo(13, hy + 6); g.quadraticCurveTo(11, hy + 9, 8, hy + 8); g.stroke(); }
    if (an === 'cat') { g.strokeStyle = 'rgba(40,20,20,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(14, hy + 5); g.lineTo(22, hy + 3); g.moveTo(14, hy + 7); g.lineTo(22, hy + 8); g.stroke(); }
    // 볼
    g.fillStyle = 'rgba(255,120,140,.35)'; g.beginPath(); g.arc(-6, hy + 6, 3, 0, 7); g.fill();
  }
  function weapon(g, an, c, la, atk, t, O) {
    const ext = atk > 0 ? 6 : 0;
    g.save(); g.translate(4, -8); g.rotate(la);
    const W = (fn) => fn();
    if (an === 'bear') W(() => { g.fillStyle = O; g.beginPath(); g.arc(14 + ext, 0, 8, 0, 7); g.fill(); g.fillStyle = '#e83a3a'; g.beginPath(); g.arc(14 + ext, 0, 6.5, 0, 7); g.fill(); g.fillStyle = '#ff8a8a'; g.beginPath(); g.arc(16 + ext, -2, 2.5, 0, 7); g.fill(); });
    else if (an === 'fox') W(() => { g.strokeStyle = '#6a3a1e'; g.lineWidth = 3; g.beginPath(); g.moveTo(8, -8); g.quadraticCurveTo(20, 0, 8, 8); g.stroke(); g.strokeStyle = '#eee'; g.lineWidth = 1; g.beginPath(); g.moveTo(8, -8); g.lineTo(8 - ext * 0.5, 0); g.lineTo(8, 8); g.stroke(); g.fillStyle = '#8a5a2a'; g.fillRect(4 - ext * 0.5, -1.5, 16, 3); });
    else if (an === 'penguin') W(() => { g.fillStyle = O; g.beginPath(); g.arc(13 + ext, 0, 7, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(13 + ext, 0, 5.8, 0, 7); g.fill(); g.fillStyle = '#c8e8ff'; g.beginPath(); g.arc(15 + ext, 2, 2.5, 0, 7); g.fill(); });
    else if (an === 'cat') W(() => { g.fillStyle = 'rgba(90,200,255,.85)'; g.beginPath(); g.arc(14 + ext, 0, 6.5, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(16 + ext, -2, 2, 0, 7); g.fill(); });
    else if (an === 'rabbit') W(() => { for (const s of [-1, 1]) { g.save(); g.rotate(s * (0.4 - ext * 0.06)); g.fillStyle = O; g.beginPath(); g.moveTo(6, -3); g.lineTo(26, 0); g.lineTo(6, 3); g.fill(); g.fillStyle = '#ff8a2a'; g.beginPath(); g.moveTo(7, -2); g.lineTo(24, 0); g.lineTo(7, 2); g.fill(); g.fillStyle = '#4ac04a'; g.fillRect(3, -3, 5, 6); g.restore(); } });
    else if (an === 'dragon') { if (atk > 0) { for (let k = 0; k < 3; k++) { g.fillStyle = ['#ff5a1e', '#ffb03a', '#fff2a0'][k]; g.beginPath(); g.arc(14 + k * 2, 0, 6 - k * 1.5, 0, 7); g.fill(); } } }
    else if (an === 'owl') W(() => { g.fillStyle = O; g.beginPath(); g.ellipse(13 + ext, 0, 10, 4, 0, 0, 7); g.fill(); g.fillStyle = c[2]; g.beginPath(); g.ellipse(13 + ext, 0, 8.5, 2.8, 0, 0, 7); g.fill(); });
    else if (an === 'hedgehog') W(() => { g.save(); g.translate(13 + ext, 0); g.rotate(atk > 0 ? t * 20 : 0.6); g.strokeStyle = O; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-7, -6); g.lineTo(0, 0); g.lineTo(-7, 6); g.stroke(); g.strokeStyle = '#d8a050'; g.lineWidth = 3.5; g.stroke(); g.restore(); });
    else if (an === 'frog') { }
    else if (an === 'raccoon') W(() => { g.fillStyle = O; g.beginPath(); g.ellipse(13 + ext, 0, 6, 7, 0, 0, 7); g.fill(); g.fillStyle = '#a8662a'; g.beginPath(); g.ellipse(13 + ext, 1, 4.8, 5.5, 0, 0, 7); g.fill(); g.fillStyle = '#6a3a1a'; g.fillRect(9 + ext, -6, 8, 3); });
    g.restore();
  }

  function drawBoss(g, b, t) {
    const x = b.x, y = b.y, warn = b.windT > 0, enr = b.hp < b.maxHp * 0.35;
    const fl = b.hitAt != null && R.wt - b.hitAt < 0.08;
    g.save(); g.translate(x, y);
    // 바퀴
    g.fillStyle = '#2a2a30'; g.fillRect(-48, 4, 22, 26); g.fillRect(26, 4, 22, 26);
    g.fillStyle = '#4a4a54'; for (let k = 0; k < 4; k++) { const o = ((t * 30 + k * 7) % 26); g.fillRect(-48, 4 + o, 22, 3); g.fillRect(26, 4 + o, 22, 3); }
    // 몸
    g.fillStyle = '#3a3e48'; g.fillRect(-40, -56, 80, 64);
    g.fillStyle = fl ? '#ffffff' : enr ? '#c84a3a' : '#7a8496'; g.fillRect(-36, -52, 72, 56);
    g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(-36, -52, 72, 8);
    // 볼트
    g.fillStyle = '#3a3e48'; for (const [a, c] of [[-30, -46], [30, -46], [-30, -2], [30, -2]]) { g.beginPath(); g.arc(a, c, 3, 0, 7); g.fill(); }
    // 눈 (바이저)
    g.fillStyle = '#1a1a22'; g.fillRect(-28, -40, 56, 18);
    const eye = warn ? '#ffe04a' : enr ? '#ff2a2a' : '#ff5a3a';
    const ex = Math.cos(b.aim) * 8;
    g.fillStyle = eye; g.fillRect(-14 + ex, -36, 28, 10);
    g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(-12 + ex, -35, 8, 3);
    // 팔
    const arm = Math.sin(t * 4) * 4;
    g.fillStyle = '#5a6070'; g.fillRect(-58, -40 + arm, 18, 36); g.fillRect(40, -40 - arm, 18, 36);
    g.fillStyle = '#3a3e48'; g.beginPath(); g.arc(-49, 0 + arm, 11, 0, 7); g.arc(49, 0 - arm, 11, 0, 7); g.fill();
    // 안테나
    g.strokeStyle = '#3a3e48'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -56); g.lineTo(0, -70); g.stroke();
    g.fillStyle = Math.sin(t * 8) > 0 ? '#ff4a4a' : '#ffd23a'; g.beginPath(); g.arc(0, -72, 5, 0, 7); g.fill();
    if (b.phase === 'spin') { g.strokeStyle = 'rgba(255,90,60,.5)'; g.lineWidth = 4; g.beginPath(); g.arc(0, -20, 64, b.spinA, b.spinA + 1); g.stroke(); }
    g.restore();
    if (warn && b.phase === 'charge') { g.strokeStyle = 'rgba(255,60,40,.6)'; g.lineWidth = b.r * 1.6; g.globalAlpha = 0.25; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b.aim) * 9 * T, y + Math.sin(b.aim) * 9 * T); g.stroke(); g.globalAlpha = 1; }
  }
  function drawMinion(g, m, t) {
    g.save(); g.translate(m.x, m.y - Math.abs(Math.sin(m.walkT * 10)) * 2);
    g.fillStyle = '#3a3e48'; g.fillRect(-14, -26, 28, 26); g.fillStyle = m.hitAt != null && R.wt - m.hitAt < 0.08 ? '#ffffff' : '#9aa4b4'; g.fillRect(-12, -24, 24, 22);
    g.fillStyle = '#1a1a22'; g.fillRect(-9, -20, 18, 7); g.fillStyle = '#ff5a3a'; g.fillRect(-5 + Math.cos(m.aim) * 3, -18, 10, 3);
    g.fillStyle = '#3a3e48'; g.fillRect(-12, 0, 8, 6); g.fillRect(4, 0, 8, 6);
    g.restore();
  }
  function drawTurret(g, u, t) {
    g.save(); g.translate(u.x, u.y);
    g.fillStyle = '#5a3a1e'; g.fillRect(-14, -10, 28, 16);
    g.fillStyle = '#8a5a32'; g.fillRect(-12, -30, 24, 22);
    g.fillStyle = '#c89a62'; g.fillRect(-12, -30, 24, 5);
    g.save(); g.translate(0, -30); g.rotate(u.aim);
    g.fillStyle = '#3a2a1a'; g.fillRect(0, -3, 24, 6); g.fillStyle = '#ffd23a'; g.fillRect(20, -2, 5, 4);
    g.restore();
    // 부엉이 깃털 장식
    g.fillStyle = TEAMC[u.team] || '#fff'; g.beginPath(); g.moveTo(-6, -40); g.lineTo(0, -52); g.lineTo(6, -40); g.fill();
    g.restore();
  }
  function drawDummy(g, u, t) {
    const wob = u.hurtT < 0.3 ? Math.sin(u.hurtT * 50) * 0.2 : 0;
    g.save(); g.translate(u.x, u.y + 6); g.rotate(wob);
    g.fillStyle = '#6a4a2a'; g.fillRect(-3, -40, 6, 42);
    g.fillStyle = '#d8b070'; g.fillRect(-18, -32, 36, 6);
    g.fillStyle = '#e8c890'; g.beginPath(); g.arc(0, -46, 12, 0, 7); g.fill();
    g.strokeStyle = '#c83a3a'; g.lineWidth = 3; g.beginPath(); g.arc(0, -46, 6, 0, 7); g.stroke();
    g.fillStyle = '#c83a3a'; g.beginPath(); g.arc(0, -46, 2, 0, 7); g.fill();
    g.fillStyle = '#8a5a32'; g.fillRect(-14, -60, 28, 4); g.fillRect(-8, -66, 16, 7);
    g.restore();
  }

  /* ---------- 머리 위 체력바 ---------- */
  function drawBars(g, w, u, me) {
    if (u.kind === 'boss') return; // 보스는 HUD 에
    const z = u.z || 0;
    const top = u.y - (u.kind === 'hero' ? 80 : u.kind === 'turret' ? 60 : u.kind === 'dummy' ? 80 : 40) - z;
    const bw = u.kind === 'hero' ? 54 : 40, bh = u.kind === 'hero' ? 9 : 6;
    const hp = Math.max(0, u.hp / u.maxHp);
    const col = u === me ? '#4ae04a' : (me && u.team === me.team) ? '#3aa0ff' : '#ff3a4a';
    g.fillStyle = 'rgba(0,0,0,.6)'; roundRect(g, u.x - bw / 2 - 2, top - 2, bw + 4, bh + 4, 4); g.fill();
    g.fillStyle = col; roundRect(g, u.x - bw / 2, top, bw * hp, bh, 3); g.fill();
    g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(u.x - bw / 2, top, bw * hp, bh / 3);
    if (u.kind === 'hero') {
      // 체력 숫자 + 이름
      g.font = '700 11px system-ui,sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.75)';
      g.strokeText(Math.ceil(u.hp), u.x, top + bh - 0.5); g.fillStyle = '#fff'; g.fillText(Math.ceil(u.hp), u.x, top + bh - 0.5);
      g.font = '700 11px system-ui,sans-serif';
      const nm = u.name; g.strokeText(nm, u.x, top - 6); g.fillStyle = u === me ? '#bfffbf' : (me && u.team === me.team) ? '#bfe0ff' : '#ffc8c8'; g.fillText(nm, u.x, top - 6);
      // 내 탄창
      if (u === me) {
        for (let i = 0; i < 3; i++) {
          const f = i < Math.floor(u.ammo) ? 1 : i === Math.floor(u.ammo) ? u.rl : 0;
          g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(u.x - 27 + i * 18.3, top + bh + 3, 16.5, 5);
          g.fillStyle = f >= 1 ? '#ffa62a' : '#a8642a'; g.fillRect(u.x - 27 + i * 18.3, top + bh + 3, 16.5 * f, 5);
        }
      }
      // 크리스탈/에너지
      if (u.crystals > 0) { gemShape(g, u.x + 36, top + 2, 0.7, '#c86aff'); g.strokeText(u.crystals, u.x + 46, top + 7); g.fillStyle = '#efc8ff'; g.fillText(u.crystals, u.x + 46, top + 7); }
      if (u.energy > 0) { g.fillStyle = '#5aff6a'; g.fillRect(u.x - 46, top - 2, 8, 12); g.strokeText(u.energy, u.x - 52, top + 7); g.fillStyle = '#c8ffc8'; g.fillText(u.energy, u.x - 52, top + 7); }
    }
  }
  function roundRect(g, x, y, w, h, r) { r = Math.min(r, h / 2, Math.max(0, w) / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  /* ---------- 투사체 ---------- */
  function drawProj(g, p, t) {
    const a = Math.atan2(p.vy || 0, p.vx || 0);
    if (p.lob) {
      const z = p.z || 0;
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(p.x, p.y, 8, 4, 0, 0, 7); g.fill();
      if (p.kind === 'rocket') { g.save(); g.translate(p.x, p.y - z); g.rotate(Math.atan2(p.ty - p.sy, p.tx - p.sx) + (p.t / p.dur - 0.5) * 1.2); g.fillStyle = '#5a5a64'; g.fillRect(-10, -4, 20, 8); g.fillStyle = '#ff4a3a'; g.beginPath(); g.moveTo(10, -4); g.lineTo(16, 0); g.lineTo(10, 4); g.fill(); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(-12, 0, 3 + Math.random() * 2, 0, 7); g.fill(); g.restore(); return; }
      const big = p.kind === 'bigbomb', r = big ? 16 : 10;
      g.fillStyle = '#2a3a4a'; g.beginPath(); g.arc(p.x, p.y - z, r + 2, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(p.x, p.y - z, r, 0, 7); g.fill();
      g.fillStyle = '#c8e8ff'; g.beginPath(); g.arc(p.x + 3, p.y - z + 3, r * 0.5, 0, 7); g.fill();
      if (big) { g.strokeStyle = '#5ac8ff'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y - z, r - 4, t * 6, t * 6 + 2); g.stroke(); }
      return;
    }
    g.save(); g.translate(p.x, p.y - 14); g.rotate(a);
    switch (p.kind) {
      case 'pellet': g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); g.fillStyle = '#ff5a4a'; g.beginPath(); g.arc(0, 0, 4.5, 0, 7); g.fill(); g.fillStyle = 'rgba(255,120,100,.4)'; g.fillRect(-14, -2, 12, 4); break;
      case 'snipe': g.fillStyle = 'rgba(255,200,120,.4)'; g.fillRect(-30, -2, 26, 4); g.fillStyle = '#6a3a1a'; g.beginPath(); g.ellipse(0, 0, 9, 5, 0, 0, 7); g.fill(); g.fillStyle = '#a8662a'; for (let k = -1; k <= 1; k++) { g.beginPath(); g.ellipse(k * 4, 0, 2, 4, 0, 0, 7); g.fill(); } break;
      case 'feather': g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 10, 3.5, 0, 0, 7); g.fill(); g.strokeStyle = '#8a6a4a'; g.lineWidth = 1; g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.stroke(); break;
      case 'drop': g.fillStyle = 'rgba(90,200,255,.35)'; g.beginPath(); g.arc(-10, 0, 9, 0, 7); g.fill(); g.fillStyle = '#5ad0ff'; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); g.fillStyle = '#c8f4ff'; g.beginPath(); g.arc(3, -4, 4, 0, 7); g.fill(); break;
      case 'flame': { const k = p.life / p.maxD; g.globalAlpha = 1 - k * 0.6; g.fillStyle = k < 0.3 ? '#fff2a0' : k < 0.6 ? '#ffb03a' : '#ff5a1e'; g.beginPath(); g.arc(0, 0, 8 + k * 12, 0, 7); g.fill(); g.globalAlpha = 1; break; }
      case 'nut': g.rotate(t * 15); g.fillStyle = '#6a3a1a'; g.beginPath(); g.ellipse(0, 1, 7, 8, 0, 0, 7); g.fill(); g.fillStyle = '#c8823a'; g.beginPath(); g.ellipse(0, 2, 5.5, 6, 0, 0, 7); g.fill(); g.fillStyle = '#5a3a1a'; g.fillRect(-7, -7, 14, 4); break;
      case 'beam': { const gr = g.createLinearGradient(-60, 0, 20, 0); gr.addColorStop(0, 'rgba(255,140,40,0)'); gr.addColorStop(1, 'rgba(255,200,80,.8)'); g.fillStyle = gr; g.fillRect(-60, -10, 70, 20); g.fillStyle = '#ffe8a0'; g.beginPath(); g.moveTo(22, 0); g.lineTo(0, -12); g.lineTo(4, 0); g.lineTo(0, 12); g.fill(); g.fillStyle = '#ff8a2a'; g.fillRect(-20, -3, 26, 6); break; }
      case 'tornado': g.rotate(-a + t * 12); for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(220,230,255,${0.8 - k * 0.2})`; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 14 + k * 12, k, k + 4); g.stroke(); } break;
      case 'boomer': g.rotate(t * 18); g.strokeStyle = '#3a2a1a'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(-10, -9); g.lineTo(0, 0); g.lineTo(-10, 9); g.stroke(); g.strokeStyle = '#e0a860'; g.lineWidth = 4; g.stroke(); break;
      case 'turretShot': g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); g.fillStyle = 'rgba(255,210,60,.4)'; g.fillRect(-12, -2, 10, 4); break;
      case 'bossShot': g.fillStyle = '#ff5a3a'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); g.fillStyle = '#ffd0a0'; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill(); break;
      default: g.fillStyle = p.col || '#fff'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill();
    }
    g.restore();
  }

  /* ---------- 조준 가이드 ---------- */
  function drawAim(g, w, me, aim) {
    const sup = aim.kind === 'sup';
    const H = me.hero, A = sup ? H.sup : H.atk;
    const col = sup ? 'rgba(255,210,60,' : 'rgba(255,255,255,';
    const a = aim.ang;
    g.save();
    if (A.type === 'lob' || A.type === 'bigLob' || A.type === 'healZone' || A.type === 'leap' || A.type === 'turret' || A.type === 'swamp') {
      const R2 = (A.range || 5) * T, d = Math.min(aim.dist == null ? R2 : aim.dist, R2);
      const px = me.x + Math.cos(a) * d, py = me.y + Math.sin(a) * d;
      g.strokeStyle = col + '.35)'; g.lineWidth = 2; g.setLineDash([8, 8]); g.beginPath(); g.arc(me.x, me.y, R2, 0, 7); g.stroke(); g.setLineDash([]);
      g.strokeStyle = col + '.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(me.x, me.y); g.quadraticCurveTo((me.x + px) / 2, (me.y + py) / 2 - 80, px, py); g.stroke();
      const br = (A.blast || A.rad || 1) * T;
      g.fillStyle = col + '.25)'; g.beginPath(); g.arc(px, py, br, 0, 7); g.fill(); g.strokeStyle = col + '.8)'; g.stroke();
    } else if (A.type === 'ring') {
      g.fillStyle = col + '.2)'; g.beginPath(); g.arc(me.x, me.y, A.rad * T, 0, 7); g.fill(); g.strokeStyle = col + '.8)'; g.lineWidth = 3; g.stroke();
    } else if (A.type === 'spread' || A.type === 'flame' || A.type === 'melee') {
      const R2 = A.range * T, sp = A.type === 'melee' ? A.arc : A.spread + 0.1;
      g.fillStyle = col + '.22)'; g.beginPath(); g.moveTo(me.x, me.y); g.arc(me.x, me.y, R2, a - sp / 2, a + sp / 2); g.closePath(); g.fill(); g.strokeStyle = col + '.7)'; g.lineWidth = 2; g.stroke();
    } else {
      const R2 = (A.range || 8) * T, wd = A.type === 'charge' || A.type === 'roll' ? me.r * 2 : A.type === 'tornado' ? A.rad * T * 2 : A.type === 'beam' ? 0.84 * T : 0.4 * T;
      g.translate(me.x, me.y); g.rotate(a);
      g.fillStyle = col + '.25)'; g.fillRect(0, -wd / 2, R2, wd); g.strokeStyle = col + '.7)'; g.lineWidth = 2; g.strokeRect(0, -wd / 2, R2, wd);
      if (A.type === 'bounce') { g.fillStyle = col + '.5)'; g.fillRect(R2 - 4, -wd, 4, wd * 2); }
    }
    g.restore();
  }

  /* ---------- 효과 ---------- */
  function fx(o) { R.fx.push(Object.assign({ t: 0, life: 0.5 }, o)); if (R.fx.length > 400) R.fx.shift(); }
  function burst(x, y, n, cols, sp, life, opt) { if (window.META && META.S.set.lite) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = sp * (0.3 + Math.random() * 0.7); fx(Object.assign({ k: 'p', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - sp * 0.3, col: cols[i % cols.length], s: 3 + Math.random() * 4, life: life * (0.6 + Math.random() * 0.4), g: 300 }, opt || {})); } }
  function num(x, y, v, col, big, uid) {
    if (uid != null && typeof v === 'number') {
      const n = R.nums.find(q => q.uid === uid && q.t < 0.22 && typeof q.v === 'number' && q.col === col);
      if (n && n.t < 0.22) { n.v += v; n.x = x; n.big = n.big || big; n.pop = 0.1; return; }
    }
    R.nums.push({ x: x + (Math.random() - 0.5) * 10, y, v, col, t: 0, big, uid }); if (R.nums.length > 40) R.nums.shift();
  }
  function drawFx(g, t) {
    const dt = R.dt || 1 / 60;
    for (let i = R.fx.length - 1; i >= 0; i--) {
      const f = R.fx[i]; f.t += dt;
      if (f.t >= f.life) { R.fx.splice(i, 1); continue; }
      const k = f.t / f.life;
      if (f.k === 'p') { f.vy += (f.g || 0) * dt; f.x += f.vx * dt; f.y += f.vy * dt; g.globalAlpha = 1 - k; g.fillStyle = f.col; g.fillRect(f.x - f.s / 2, f.y - f.s / 2 - 14, f.s, f.s); }
      else if (f.k === 'ring') { g.globalAlpha = 1 - k; g.strokeStyle = f.col; g.lineWidth = (f.w || 6) * (1 - k) + 1; g.beginPath(); g.ellipse(f.x, f.y, f.r * (0.3 + k * 0.7), f.r * (0.3 + k * 0.7) * (f.flat ? 0.6 : 1), 0, 0, 7); g.stroke(); }
      else if (f.k === 'boom') {
        g.globalAlpha = (1 - k) * 0.55;
        g.fillStyle = f.col || '#ffd23a'; g.beginPath(); g.arc(f.x, f.y, f.r * (0.4 + k * 0.6), 0, 7); g.fill();
        g.fillStyle = '#ffffff'; g.globalAlpha = Math.max(0, 1 - k * 2.5); g.beginPath(); g.arc(f.x, f.y, f.r * 0.5 * (1 - k), 0, 7); g.fill();
      }
      else if (f.k === 'slash') { g.globalAlpha = 1 - k; g.strokeStyle = f.col || '#ffffff'; g.lineWidth = 8 * (1 - k) + 2; g.beginPath(); g.arc(f.x, f.y - 10, f.r * (0.7 + k * 0.3), f.a - 0.8 + (f.flip ? 0.4 : -0.4) * k, f.a + 0.8 + (f.flip ? 0.4 : -0.4) * k); g.stroke(); }
      else if (f.k === 'tongue') { const L = f.len * (k < 0.5 ? k * 2 : (1 - k) * 2); g.strokeStyle = '#2a1a1a'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(f.x, f.y - 24); g.lineTo(f.x + Math.cos(f.a) * L, f.y - 24 + Math.sin(f.a) * L); g.stroke(); g.strokeStyle = '#ff7a9a'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#ff5a7a'; g.beginPath(); g.arc(f.x + Math.cos(f.a) * L, f.y - 24 + Math.sin(f.a) * L, 7, 0, 7); g.fill(); }
      else if (f.k === 'ghost') { g.globalAlpha = (1 - k) * 0.8; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(f.x, f.y - 30 - k * 50, 14, Math.PI, 0); g.lineTo(f.x + 14, f.y - 14 - k * 50); for (let s = 0; s < 4; s++) g.lineTo(f.x + 14 - (s + 0.5) * 7, f.y - (s % 2 ? 18 : 12) - k * 50); g.lineTo(f.x - 14, f.y - 14 - k * 50); g.fill(); g.fillStyle = '#2a1a1a'; g.fillRect(f.x - 6, f.y - 34 - k * 50, 3, 4); g.fillRect(f.x + 3, f.y - 34 - k * 50, 3, 4); }
      else if (f.k === 'text') { g.globalAlpha = Math.min(1, (1 - k) * 2); g.font = `900 ${f.size || 22}px system-ui,sans-serif`; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(f.txt, f.x, f.y - k * 30); g.fillStyle = f.col; g.fillText(f.txt, f.x, f.y - k * 30); }
      g.globalAlpha = 1;
    }
  }
  function drawNums(g) {
    const dt = R.dt || 1 / 60;
    for (let i = R.nums.length - 1; i >= 0; i--) {
      const n = R.nums[i]; n.t += dt;
      if (n.t > 0.9) { R.nums.splice(i, 1); continue; }
      const k = n.t / 0.9, s = n.big ? 22 : 16;
      const sc = n.t < 0.1 ? 0.6 + n.t * 6 : 1.2 - Math.min(0.2, n.t);
      g.globalAlpha = 1 - Math.max(0, k - 0.6) / 0.4;
      g.font = `900 ${Math.round(s * sc)}px system-ui,sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.75)';
      const y = n.y - 10 - k * 34;
      g.strokeText(n.v, n.x, y); g.fillStyle = n.col; g.fillText(n.v, n.x, y);
      g.globalAlpha = 1;
    }
  }
  /** 엔진 사건 → 효과 */
  function onEvent(e, w, me) {
    switch (e.e) {
      case 'dmg': { const u = w.units.find(x => x.uid === e.uid); const mine = me && u && u.team !== me.team; num(e.x, e.y - 24, e.v, u === me ? '#ff6a6a' : mine ? (e.crit ? '#ffd23a' : '#ffffff') : '#ffb0b0', e.crit, e.uid); burst(e.x, e.y + 14, 4, ['#ffffff', '#ffd8a0'], 120, 0.3); break; }
      case 'heal': num(e.x, e.y - 10, '+' + e.v, '#6aff8a'); break;
      case 'pHit': burst(e.x, e.y, e.unit ? 6 : 4, e.kind === 'drop' ? ['#5ad0ff', '#ffffff'] : e.kind === 'flame' ? ['#ffb03a', '#ff5a1e'] : ['#ffffff', e.col || '#ffd8a0', '#c8a080'], 130, 0.35); break;
      case 'boom': fx({ k: 'boom', x: e.x, y: e.y, r: e.r, life: 0.4, col: e.kind === 'rocket' ? '#ff7a3a' : e.kind === 'mine' ? '#8ae0ff' : e.big ? '#bfe8ff' : '#e8f6ff' }); fx({ k: 'ring', x: e.x, y: e.y, r: e.r * 1.2, col: '#ffffff', life: 0.4, flat: true }); burst(e.x, e.y, e.big ? 26 : 12, e.kind === 'rocket' ? ['#ff7a3a', '#ffd23a', '#5a5a5a'] : ['#ffffff', '#c8e8ff', '#5ac8ff'], e.big ? 320 : 200, 0.6); R.shake = Math.max(R.shake, e.big ? 14 : 5); break;
      case 'slash': fx({ k: 'slash', x: e.x, y: e.y, a: e.ang, r: e.r, life: 0.18, flip: e.k % 2, col: e.boss ? '#ff6a4a' : '#ffffff' }); break;
      case 'ring': fx({ k: 'ring', x: e.x, y: e.y, r: e.r, life: 0.5, col: e.heal ? '#6aff8a' : '#ff8a3a', w: 14, flat: true }); if (!e.heal) burst(e.x, e.y, 30, ['#ff5a1e', '#ffb03a', '#fff2a0'], 360, 0.6); else burst(e.x, e.y, 14, ['#6aff8a', '#ffffff'], 160, 0.6); R.shake = Math.max(R.shake, e.heal ? 0 : 10); break;
      case 'land': fx({ k: 'ring', x: e.x, y: e.y, r: e.r, life: 0.45, col: '#ffffff', w: 12, flat: true }); burst(e.x, e.y, 20, ['#d8c8a8', '#ffffff', '#a89878'], 260, 0.5); R.shake = Math.max(R.shake, 12); break;
      case 'bump': burst(e.x, e.y, e.big ? 24 : 10, ['#ffffff', '#ffd23a'], e.big ? 300 : 200, 0.4); R.shake = Math.max(R.shake, e.big ? 16 : 8); break;
      case 'wallBreak': burst(e.x, e.y, 14, e.crate ? ['#c8823a', '#6a4220', '#e8a050'] : [R.theme.wallTop, R.theme.wallSide, R.theme.wallLine], 260, 0.7, { g: 500 }); break;
      case 'crateHit': burst(e.x, e.y - 10, 3, ['#c8823a', '#e8a050'], 120, 0.3); break;
      case 'die': burst(e.x, e.y, 22, e.kind === 'boss' ? ['#ff5a3a', '#ffd23a', '#5a5a64', '#ffffff'] : ['#ffffff', '#ffd23a', '#c8c8d8'], e.kind === 'boss' ? 500 : 260, 0.8); if (e.kind === 'hero') fx({ k: 'ghost', x: e.x, y: e.y, life: 1.2 }); R.shake = Math.max(R.shake, e.kind === 'boss' ? 30 : 8); break;
      case 'respawn': fx({ k: 'ring', x: e.x, y: e.y, r: 60, life: 0.5, col: '#8ae0ff', flat: true }); break;
      case 'super': { const u = w.units.find(x => x.uid === e.uid); fx({ k: 'ring', x: e.x, y: e.y, r: 50, life: 0.35, col: '#ffd23a', w: 10, flat: true }); if (u && me && u.team !== me.team) {} break; }
      case 'gadget': fx({ k: 'ring', x: e.x, y: e.y, r: 44, life: 0.35, col: '#5aff8a', w: 8, flat: true }); break;
      case 'gem': burst(e.x, e.y, 8, ['#c86aff', '#efc8ff'], 140, 0.4); break;
      case 'energy': burst(e.x, e.y, 10, ['#5aff6a', '#d8ffd8'], 160, 0.5); fx({ k: 'text', x: e.x, y: e.y - 40, txt: '힘 +1', col: '#8aff8a', life: 0.9, size: 18 }); break;
      case 'tongue': fx({ k: 'tongue', x: e.x, y: e.y, a: e.ang, len: e.len, life: 0.2 }); break;
      case 'turret': burst(e.x, e.y, 12, ['#c89a62', '#ffffff'], 160, 0.5); break;
      case 'bounce': burst(e.x, e.y, 3, ['#ffffff'], 80, 0.2); break;
      case 'summon': fx({ k: 'ring', x: e.x, y: e.y, r: 110, life: 0.6, col: '#ff5a3a', w: 10, flat: true }); break;
      case 'gemSpawn': burst(e.x, e.y, 6, ['#c86aff', '#ffffff'], 90, 0.4); break;
    }
  }

  window.RND = { buildFloor, setCam, draw, onEvent, R, drawCharacter, gemShape, THEMES, TEAMC, fx, burst };
})();
