'use strict';
/* ===================== 잠실 지도 =====================
   x = 동쪽(+) · z = 남쪽(+) · 원점 = 잠실역 사거리 (송파대로 × 올림픽로). 1 = 1m, 실제 잠실을 약 1:2로 줄였어요.
   북쪽(z < -560)은 한강, 남쪽 끝은 석촌동·송파동 빌라촌. */
const MAP = { spots: [], X0: -1150, X1: 1150, Z0: -1500, Z1: 780, roads: [], nodes: [], edges: [], areas: [], water: [], boxes: [], spawn: {}, signs: [] };
let _seed = 20261129; const srand = () => (_seed = (_seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const sr = (a, b) => a + srand() * (b - a), spick = a => a[Math.floor(srand() * a.length)];

// ---------- 충돌 (격자에 상자 · 원 등록) ----------
const COL = { cell: 24, grid: new Map(), q: 0 };
function colAdd(o) { const c = COL.cell; for (let i = Math.floor(o.x0 / c); i <= Math.floor(o.x1 / c); i++) for (let j = Math.floor(o.z0 / c); j <= Math.floor(o.z1 / c); j++) { const k = i * 4096 + j; let a = COL.grid.get(k); if (!a) COL.grid.set(k, a = []); a.push(o); } }
function addBox(x0, z0, x1, z1, h, tag) { const o = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), h: h == null ? 40 : h, tag }; colAdd(o); MAP.boxes.push(o); return o; }
function addCirc(x, z, r, h) { const o = { x0: x - r, z0: z - r, x1: x + r, z1: z + r, cx: x, cz: z, r, h: h || 5, circ: 1 }; colAdd(o); return o; }
function colNear(x, z, r) { const c = COL.cell, out = []; COL.q++; for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++) for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) { const a = COL.grid.get(i * 4096 + j); if (a) for (const o of a) if (o._q !== COL.q) { o._q = COL.q; out.push(o); } } return out; }
// 원(사람·차)을 장애물 밖으로 밀어내요. y: 발 높이(이보다 낮은 건 넘어감)
function pushOut(p, r, y) {
  let hit = null; y = y || 0;
  for (const o of colNear(p.x, p.z, r + 2)) { if (o.h <= y + 0.45 || o.off) continue;
    if (o.circ) { const dx = p.x - o.cx, dz = p.z - o.cz, d = Math.hypot(dx, dz), m = r + o.r; if (d < m && d > 1e-6) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); hit = { nx: dx / d, nz: dz / d, o }; } continue; }
    const cx = clamp(p.x, o.x0, o.x1), cz = clamp(p.z, o.z0, o.z1); let dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
    if (d < r) { if (d < 1e-6) { const l = p.x - o.x0, rr = o.x1 - p.x, t = p.z - o.z0, b = o.z1 - p.z, m = Math.min(l, rr, t, b); if (m === l) { p.x = o.x0 - r; dx = -1; dz = 0; } else if (m === rr) { p.x = o.x1 + r; dx = 1; dz = 0; } else if (m === t) { p.z = o.z0 - r; dx = 0; dz = -1; } else { p.z = o.z1 + r; dx = 0; dz = 1; } hit = { nx: dx, nz: dz, o }; }
      else { p.x = cx + dx / d * r; p.z = cz + dz / d * r; hit = { nx: dx / d, nz: dz / d, o }; } } }
  return hit;
}
// 총알 · 시야용: 선분이 막히는지 (높이 y에서)
function rayBlocked(x0, z0, x1, z1, y) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 6); let best = null;
  for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t); for (const o of colNear(x, z, 4)) { if (o.h < y || o.off) continue;
    const hit = o.circ ? segCirc(x0, z0, x1, z1, o.cx, o.cz, o.r) : segBox(x0, z0, x1, z1, o); if (hit != null && (best == null || hit < best)) best = hit; } if (best != null && best < (i + 1) / n) break; }
  return best; // 0~1 (막힌 지점) 또는 null
}
function segBox(x0, z0, x1, z1, o) { let t0 = 0, t1 = 1; const dx = x1 - x0, dz = z1 - z0;
  for (const [p, q] of [[-dx, x0 - o.x0], [dx, o.x1 - x0], [-dz, z0 - o.z0], [dz, o.z1 - z0]]) { if (p === 0) { if (q < 0) return null; } else { const r = q / p; if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; } } } return t0; }
function segCirc(x0, z0, x1, z1, cx, cz, r) { const dx = x1 - x0, dz = z1 - z0, fx = x0 - cx, fz = z0 - cz; const a = dx * dx + dz * dz, b = 2 * (fx * dx + fz * dz), c = fx * fx + fz * fz - r * r; const D = b * b - 4 * a * c; if (D < 0) return null; const t = (-b - Math.sqrt(D)) / (2 * a); return t >= 0 && t <= 1 ? t : null; }

// ---------- 물 (한강 · 석촌호수) ----------
const WATER_Y = -1.6;
function isWater(x, z) { for (const w of MAP.water) if (x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1) { if (w.onBridge && w.onBridge(x, z)) return false; return true; } return false; }
const BRIDGES = [{ x: 0, hw: 22, name: '잠실대교' }, { x: 1000, hw: 18, name: '올림픽대교' }];
function onBridge(x, z) { if (z > -560) return null; for (const b of BRIDGES) if (Math.abs(x - b.x) < b.hw) return b; return null; }
function groundY(x, z) { return isWater(x, z) ? WATER_Y : 0; }

// ---------- 도로 (중심선 · 폭) ----------
function road(x1, z1, x2, z2, w, name, kind) { const r = { x1, z1, x2, z2, w, name, kind: kind || (w >= 26 ? 'big' : w >= 16 ? 'mid' : 'small'), h: z1 === z2 }; MAP.roads.push(r); return r; }
road(0, -1480, 0, 760, 40, '송파대로');           // 잠실대교 ~ 잠실역 ~ 남쪽
road(-1150, 0, 1150, 0, 32, '올림픽로');
road(-1150, -540, 1150, -540, 28, '올림픽대로');
road(-1150, 180, 1150, 180, 24, '잠실로');
road(-760, 360, 1150, 360, 22, '석촌호수로');
road(-1150, 560, 1150, 560, 22, '가락로');
road(-430, -540, -430, 760, 26, '백제고분로');
road(430, -540, 430, 760, 22, '삼학사로');
road(830, -540, 830, 760, 28, '양재대로');
road(1000, -1480, 1000, -540, 32, '올림픽대교');
road(-1060, -540, -1060, 760, 20, '탄천동로');
road(-1060, -300, 830, -300, 16, '잠실나루로');
road(-750, -540, -750, 360, 16, '종합운동장로');
road(230, -540, 230, 0, 14, '주공5단지길');
road(-200, -540, -200, 0, 14, '리센츠길');
road(-200, 360, -200, 760, 12, '석촌동길');
road(230, 360, 230, 760, 12, '송파동길');
road(620, 0, 620, 760, 12, '방이동 먹자골목');
road(-600, 0, -600, 180, 10, '새내 먹자골목');
road(-1060, 90, -430, 90, 10, '새내로');
road(430, 100, 830, 100, 10, '방이로');
road(-1060, 470, 830, 470, 12, '석촌동로');
road(-1060, 660, 830, 660, 12, '송파로');
const R_ = MAP.roads;
function roadAt(x, z, pad) { pad = pad || 0; for (const r of R_) { const hw = r.w / 2 + pad; if (r.h) { if (Math.abs(z - r.z1) < hw && x >= Math.min(r.x1, r.x2) - pad && x <= Math.max(r.x1, r.x2) + pad) return r; } else if (Math.abs(x - r.x1) < hw && z >= Math.min(r.z1, r.z2) - pad && z <= Math.max(r.z1, r.z2) + pad) return r; } return null; }

// ---------- 도로망 (교차점 = 노드, 사이 = 간선) — 차 · 사람 길찾기 ----------
(function buildGraph() {
  const key = (x, z) => Math.round(x) + ',' + Math.round(z); const N = new Map();
  const node = (x, z) => { const k = key(x, z); let n = N.get(k); if (!n) { n = { id: MAP.nodes.length, x, z, e: [] }; N.set(k, n); MAP.nodes.push(n); } return n; };
  for (const r of R_) { const pts = [[r.x1, r.z1], [r.x2, r.z2]];
    for (const o of R_) { if (o === r || o.h === r.h) continue; const ix = r.h ? o.x1 : r.x1, iz = r.h ? r.z1 : o.z1;
      if (ix >= Math.min(r.x1, r.x2) && ix <= Math.max(r.x1, r.x2) && iz >= Math.min(r.z1, r.z2) && iz <= Math.max(r.z1, r.z2) && ix >= Math.min(o.x1, o.x2) && ix <= Math.max(o.x1, o.x2) && iz >= Math.min(o.z1, o.z2) && iz <= Math.max(o.z1, o.z2)) pts.push([ix, iz]); }
    pts.sort((a, b) => r.h ? a[0] - b[0] : a[1] - b[1]);
    for (let i = 0; i + 1 < pts.length; i++) { const a = node(pts[i][0], pts[i][1]), b = node(pts[i + 1][0], pts[i + 1][1]); if (a === b) continue; const L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 1) continue; const e = { id: MAP.edges.length, a, b, r, L, dx: (b.x - a.x) / L, dz: (b.z - a.z) / L }; MAP.edges.push(e); a.e.push(e); b.e.push(e); } }
})();
const LANES = r => r.w >= 36 ? [3.2, 6.6, 10.2, 13.6] : r.w >= 26 ? [2.8, 6.2, 9.6] : r.w >= 20 ? [2.6, 6] : r.w >= 14 ? [2.8] : [2.4];

// ---------- 동네 이름 (지역 표시 · 지도) ----------
function area(name, x0, z0, x1, z1, sub) { MAP.areas.push({ name, x0, z0, x1, z1, sub }); }
area('잠실역', -60, -50, 60, 50, '2호선 · 8호선');
area('롯데월드', -230, 10, -20, 200, '어드벤처 · 매직아일랜드');
area('롯데월드타워', 20, 10, 230, 175, '123층 · 555m');
area('석촌호수', -240, 190, 310, 350, '서호 · 동호');
area('잠실주공5단지', 20, -530, 420, -15, '재건축 예정');
area('트리지움', -190, -530, -20, -15);
area('리센츠', -420, -530, -210, -15);
area('잠실엘스', -740, -290, -440, -15);
area('아시아선수촌', -740, -530, -440, -310);
area('잠실종합운동장', -1050, -530, -760, -15, '주경기장 · 야구장');
area('잠실새내 먹자골목', -760, 10, -440, 175);
area('파크리오', 440, -530, 820, -15, '잠실나루');
area('서울아산병원', 840, -530, 1150, -330);
area('올림픽공원', 840, -320, 1150, 780, '평화의 문 · 몽촌토성');
area('방이동 먹자골목', 440, 10, 820, 350);
area('석촌동', -1050, 370, 220, 780);
area('송파동', 240, 370, 820, 780, '송파구청');
area('잠실한강공원', -1150, -600, 1150, -555);
area('한강', -1150, -1500, 1150, -600);
area('잠실동', -1050, 10, -20, 360);
area('신천동', 20, 175, 440, 360);
function areaAt(x, z) { if (onBridge(x, z)) return onBridge(x, z).name; for (const a of MAP.areas) if (x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1) return a; return null; }

/* ===================== 텍스처 =====================
   건물 벽 텍스처 한 장 = 창문 4칸 × 3층. 칸마다 커튼 · 불빛 · 에어컨 실외기 · 화분 · 빨래가 달라서 반복이 티 나지 않아요.
   종류(kind)마다 모양이 다른 변형(variant) 여러 개 → 건물마다 골라 써요. */
const TEX = {};
const FACADE = {
  apt: [{ wall: '#ece7da', band: '#cfc8b6', glass: ['#7f9fb3', '#a9c3d3'], frame: '#f7f7f2', acc: '#2f6fa8' }, { wall: '#f3f3ef', band: '#d9d9d3', glass: ['#6f8ea3', '#9cb8c9'], frame: '#ffffff', acc: '#3a8a5c' }, { wall: '#e6dccb', band: '#b9a98f', glass: ['#7b93a1', '#a8bccb'], frame: '#efe9dd', acc: '#8a5a3b' }, { wall: '#dfe3e6', band: '#bfc6cc', glass: ['#6d879a', '#97b0c1'], frame: '#f3f5f6', acc: '#3d4f8c' }],
  old: [{ wall: '#e8d5c0', band: '#c9b39a', glass: ['#4f5f68', '#7d8d96'], frame: '#d9d2c6', acc: '#b5533c' }, { wall: '#d7e3d3', band: '#b5c4b0', glass: ['#4f5f68', '#7d8d96'], frame: '#d2d8cf', acc: '#4f7d5c' }, { wall: '#eadfc3', band: '#cbbd98', glass: ['#4f5f68', '#7d8d96'], frame: '#ded6c2', acc: '#8a6a2a' }],
  office: [{ style: 'glass', glass: ['#3f6f92', '#8fc0de'], frame: '#25313b' }, { style: 'ribbon', wall: '#c9cdd1', glass: ['#355a52', '#7fb0a2'], frame: '#9aa1a6' }, { style: 'grid', wall: '#b8b1a6', glass: ['#34434f', '#6c8292'], frame: '#8f877b' }, { style: 'glass', glass: ['#1c252e', '#4a5f72'], frame: '#0e1418' }, { style: 'fins', wall: '#d9d4c8', glass: ['#43627a', '#89a9c0'], frame: '#efebe2' }],
  villa: [{ style: 'brick', wall: '#9f4a35', mortar: '#7a3424', glass: ['#3c4c55', '#6e8490'], frame: '#e6e1d6' }, { style: 'brick', wall: '#7c5340', mortar: '#5d3c2d', glass: ['#3c4c55', '#6e8490'], frame: '#d9d2c4' }, { style: 'stucco', wall: '#e3d9c3', glass: ['#3c4c55', '#6e8490'], frame: '#8a6a4a' }, { style: 'tile', wall: '#c9c3b8', glass: ['#3c4c55', '#6e8490'], frame: '#f0efe9' }],
  hotel: [{ style: 'tile', wall: '#d8cfbd', glass: ['#41607a', '#8aa8bf'], frame: '#efe9dc' }, { style: 'tile', wall: '#e9e9e6', glass: ['#3a5f8a', '#86a9cc'], frame: '#ffffff' }, { style: 'ribbon', wall: '#9aa3ab', glass: ['#2f4b5e', '#7d9bb0'], frame: '#c7ccd0' }],
  shop: [{}],
};
const CELL = { apt: [3.6, 2.9], old: [3.6, 2.8], office: [4, 3.7], villa: [3.8, 2.9], hotel: [4, 3.3], shop: [4.2, 3.6] };
const CURT = ['#e8dcc5', '#d9e2ea', '#c9b6a0', '#f0e6d2', '#b7c7a8', '#d8b6b6', '#9fb3c8'];
function facadeTex(kind, vi) {
  const V = FACADE[kind][vi]; const W = 512, H = kind === 'shop' ? 192 : 384, cw = W / 4, ch = H / 3; const R = mulberry(kind.length * 977 + vi * 131);
  const draw = lit => (g) => { const rr = mulberry(kind.length * 977 + vi * 131 + 7);
    const glass = (x, y, w, h, i) => { if (lit) { g.fillStyle = rr() < .42 ? pick2(rr, ['#ffd98a', '#fff1c9', '#ffe7b0', '#d9ecff']) : '#000'; g.fillRect(x, y, w, h); return; } const gr = g.createLinearGradient(x, y, x + w * .6, y + h); gr.addColorStop(0, V.glass[1]); gr.addColorStop(1, V.glass[0]); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(x + w * .15, y); g.lineTo(x + w * .45, y); g.lineTo(x + w * .2, y + h); g.lineTo(x, y + h); g.fill(); };
    const dark = () => { g.fillStyle = '#000'; };
    if (kind === 'apt' || kind === 'old') { g.fillStyle = lit ? '#000' : V.wall; g.fillRect(0, 0, W, H);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = c * cw, y = r * ch; const old = kind === 'old';
        if (!lit) { g.fillStyle = V.band; g.fillRect(x, y + ch - (old ? 16 : 20), cw, old ? 16 : 20); }
        const wx = x + (old ? 16 : 10), wy = y + (old ? 20 : 12), ww = cw - (old ? 32 : 20), wh = ch - (old ? 46 : 38); glass(wx, wy, ww, wh, c);
        if (!lit) { // 커튼 · 창틀 · 난간 · 실외기 · 화분 · 빨래
          if (rr() < .55) { g.fillStyle = pick2(rr, CURT); g.globalAlpha = .9; g.fillRect(wx + (rr() < .5 ? 0 : ww * .55), wy, ww * .45, wh); g.globalAlpha = 1; }
          g.strokeStyle = V.frame; g.lineWidth = 4; g.strokeRect(wx, wy, ww, wh); g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.stroke();
          if (!old) { g.fillStyle = 'rgba(220,235,240,.45)'; g.fillRect(wx - 4, wy + wh * .55, ww + 8, wh * .45); g.strokeStyle = '#e8eef0'; g.lineWidth = 3; g.beginPath(); g.moveTo(wx - 4, wy + wh * .55); g.lineTo(wx + ww + 4, wy + wh * .55); g.stroke(); }
          else { g.strokeStyle = 'rgba(60,60,60,.7)'; g.lineWidth = 2; for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(wx + ww * k / 6, wy + wh * .5); g.lineTo(wx + ww * k / 6, wy + wh); g.stroke(); } if (rr() < .35) { g.fillStyle = pick2(rr, ['#f2f2f2', '#d96b6b', '#6b8fd9', '#e0c050']); for (let k = 0; k < 3; k++) g.fillRect(wx + 8 + k * 20, wy + wh * .55, 14, 22); } }
          if (rr() < .3) { g.fillStyle = '#d6d6d0'; g.fillRect(x + cw - 30, y + ch - (old ? 40 : 46), 22, 18); g.strokeStyle = '#888'; g.lineWidth = 1; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x + cw - 28, y + ch - 42 + k * 4); g.lineTo(x + cw - 10, y + ch - 42 + k * 4); g.stroke(); } }
          if (rr() < .25) { g.fillStyle = '#3f7a35'; g.beginPath(); g.arc(wx + 14, wy + wh - 6, 9, 0, 7); g.fill(); }
          if (old && rr() < .5) { g.fillStyle = 'rgba(90,70,50,.12)'; g.fillRect(wx + ww - 8, wy + wh, 5, ch - wh - 18); } } } }
    else if (kind === 'office') { const st = V.style; g.fillStyle = lit ? '#000' : (V.wall || V.frame); g.fillRect(0, 0, W, H);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = c * cw, y = r * ch;
        if (st === 'glass') { glass(x + 3, y + 3, cw - 6, ch - 6, c); if (!lit) { g.fillStyle = V.frame; g.fillRect(x, y + ch - 14, cw, 14); g.fillRect(x, y, 4, ch); if (rr() < .3) { g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + 10, y + 12, cw * .3, ch * .5); } } }
        else if (st === 'ribbon') { glass(x, y + 14, cw, ch * .56, c); if (!lit) { g.fillStyle = V.frame; for (let k = 0; k < 4; k++) g.fillRect(x + k * cw / 4, y + 14, 3, ch * .56); } }
        else if (st === 'grid') { glass(x + 18, y + 16, cw - 36, ch - 40, c); if (!lit) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 18, y + 16, 6, ch - 40); g.fillRect(x + 18, y + 16, cw - 36, 6); } }
        else { glass(x + 8, y + 6, cw - 28, ch - 12, c); if (!lit) { g.fillStyle = V.frame; g.fillRect(x + cw - 20, y, 16, ch); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + cw - 4, y, 4, ch); } } } }
    else if (kind === 'villa' || kind === 'hotel') { const st = V.style; g.fillStyle = lit ? '#000' : V.wall; g.fillRect(0, 0, W, H);
      if (!lit && st === 'brick') { for (let y = 0; y < H; y += 10) { g.fillStyle = V.mortar; g.fillRect(0, y, W, 2); for (let x = (y / 10 % 2) * 14; x < W; x += 28) g.fillRect(x, y, 2, 10); } for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(0,0,0,${rr() * .12})`; g.fillRect(rr() * W, rr() * H, 26, 8); } }
      if (!lit && st === 'stucco') { for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(0,0,0,${rr() * .06})`; g.fillRect(rr() * W, rr() * H, 3, 3); } }
      if (!lit && st === 'tile') { g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 1; for (let y = 0; y < H; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } for (let x = 0; x < W; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } }
      if (!lit && st === 'ribbon') { g.fillStyle = 'rgba(0,0,0,.08)'; for (let r = 0; r < 3; r++) g.fillRect(0, r * ch + ch - 18, W, 18); }
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = c * cw, y = r * ch; if (st === 'ribbon') { glass(x, y + 18, cw, ch * .5, c); continue; } const ww = cw * (kind === 'villa' ? .52 : .62), wh = ch * .52, wx = x + (cw - ww) / 2, wy = y + ch * .2; glass(wx, wy, ww, wh, c);
        if (!lit) { g.strokeStyle = V.frame; g.lineWidth = 5; g.strokeRect(wx, wy, ww, wh); g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.stroke(); if (rr() < .45) { g.fillStyle = pick2(rr, CURT); g.fillRect(wx + 3, wy + 3, ww / 2 - 5, wh - 6); }
          if (kind === 'villa' && rr() < .3) { g.strokeStyle = '#2a2a2a'; g.lineWidth = 2; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(wx + ww * k / 5, wy); g.lineTo(wx + ww * k / 5, wy + wh); g.stroke(); } }
          if (rr() < .25) { g.fillStyle = '#d6d6d0'; g.fillRect(wx + ww + 4, wy + wh - 18, 20, 16); }
          g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(wx - 4, wy + wh, ww + 8, 6); } } }
    else if (kind === 'shop') { g.fillStyle = lit ? '#000' : '#3b3b3b'; g.fillRect(0, 0, W, H);
      for (let c = 0; c < 4; c++) { const x = c * cw; const aw = pick2(rr, ['#c0392b', '#2e86de', '#27ae60', '#f39c12', '#8e44ad', '#16a085', '#d35400', '#2c3e50']);
        if (lit) { g.fillStyle = rr() < .8 ? '#ffe9b8' : '#000'; g.fillRect(x + 6, H * .3, cw - 12, H * .66); continue; }
        g.fillStyle = '#1d2329'; g.fillRect(x + 6, H * .3, cw - 12, H * .66); g.fillStyle = 'rgba(255,240,200,.28)'; g.fillRect(x + 6, H * .3, cw - 12, H * .66); // 가게 안 불빛
        g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(x + 14, H * .3); g.lineTo(x + 50, H * .3); g.lineTo(x + 24, H * .96); g.lineTo(x + 6, H * .96); g.fill();
        g.strokeStyle = '#9aa0a6'; g.lineWidth = 4; g.strokeRect(x + 6, H * .3, cw - 12, H * .66); g.beginPath(); g.moveTo(x + cw * .62, H * .3); g.lineTo(x + cw * .62, H * .96); g.stroke();
        for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? aw : '#f4f4f4'; g.fillRect(x + k * cw / 8, H * .14, cw / 8, H * .14); } g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, H * .27, cw, 5);
        if (rr() < .5) { g.fillStyle = pick2(rr, ['#e74c3c', '#f1c40f', '#3498db']); g.fillRect(x + 12, H * .7, 22, 28); } } }
  };
  const map = canvasTex(W, H, draw(false), true), em = canvasTex(W, H, draw(true), true); map.anisotropy = em.anisotropy = 8;
  return new T.MeshLambertMaterial({ map, emissiveMap: em, emissive: new T.Color(0xffffff), emissiveIntensity: 0, vertexColors: true });
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pick2 = (r, a) => a[Math.floor(r() * a.length)];
function groundMats() {
  TEX.road = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#3c3e41'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const c = 48 + Math.random() * 34 | 0; g.fillStyle = `rgb(${c},${c},${c + 3})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '20,20,22' : '75,76,78'},.35)`; g.fillRect(Math.random() * w, Math.random() * h, 40 + Math.random() * 90, 30 + Math.random() * 60); } // 보수한 자국
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; for (let i = 0; i < 8; i++) { let x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rnd(-20, 20); y += rnd(-20, 20); g.lineTo(x, y); } g.stroke(); } // 금
    g.fillStyle = '#2e2f31'; g.beginPath(); g.arc(380, 120, 14, 0, 7); g.fill(); g.strokeStyle = '#555'; g.lineWidth = 2; g.beginPath(); g.arc(380, 120, 14, 0, 7); g.stroke(); // 맨홀
    g.fillStyle = 'rgba(0,0,0,.18)'; for (const x of [140, 160, 330, 350]) g.fillRect(x, 0, 10, h); }, true);
  const paving = (base, line, bw, bh, jitter) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += bh) for (let x = ((y / bh) % 2) * bw / 2 - bw; x < w; x += bw) { const k = Math.random() * jitter; g.fillStyle = `rgba(${k > jitter / 2 ? '255,255,255' : '0,0,0'},${Math.abs(k - jitter / 2) * .5})`; g.fillRect(x + 1, y + 1, bw - 2, bh - 2); } g.strokeStyle = line; g.lineWidth = 2; for (let y = 0; y <= h; y += bh) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = ((y / bh) % 2) * bw / 2; x <= w; x += bw) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + bh); g.stroke(); } } }, true);
  TEX.walk = paving('#b9b3a8', '#9b958a', 64, 32, .14); TEX.brick = paving('#a86b58', '#7d4c3e', 48, 24, .18); TEX.slab = paving('#cfcac0', '#aaa49a', 128, 64, .08); TEX.base = paving('#9c9890', '#85817a', 128, 128, .1);
  TEX.grass = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5a883b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { g.fillStyle = pick(['#6b9a47', '#4e7834', '#7aa851', '#55823a']); g.fillRect(Math.random() * w, Math.random() * h, 2, 3 + Math.random() * 3); } for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(110,90,60,.2)'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 8 + Math.random() * 20, 0, 7); g.fill(); } }, true);
  TEX.lot = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#585b5e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { const c = 70 + Math.random() * 30 | 0; g.fillStyle = `rgb(${c},${c},${c})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.fillStyle = '#e8e8e8'; for (let i = 0; i < 8; i++) { g.fillRect(i * 32, 0, 3, 100); g.fillRect(i * 32, 156, 3, 100); } g.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 8; i++) g.fillRect(i * 32 + 8, 30, 16, 40); }, true);
  TEX.water = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#3a6b80'); gr.addColorStop(1, '#2a5065'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(210,235,245,.22)'; for (let i = 0; i < 90; i++) { const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 2, x + 16 + Math.random() * 18, y); g.stroke(); } }, true);
  TEX.track = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#b5473a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(Math.random() * w, Math.random() * h, 1, 1); } }, true);
}
/* ---------- 간판 아틀라스 (글자 텍스처 한 장에 모아 그려요) ---------- */
const ATLAS = { c: null, g: null, n: 0, cw: 256, ch: 64, cols: 8, rows: 64, tex: null, mat: null, cache: new Map() };
function atlasInit() { const c = document.createElement('canvas'); c.width = 2048; c.height = 4096; ATLAS.c = c; ATLAS.g = c.getContext('2d'); }
function signCell(text, bg, fg, font) {
  const key = text + '|' + bg + '|' + fg; if (ATLAS.cache.has(key)) return ATLAS.cache.get(key); if (ATLAS.n >= ATLAS.cols * ATLAS.rows) return ATLAS.cache.values().next().value;
  const i = ATLAS.n++, g = ATLAS.g, x = (i % ATLAS.cols) * ATLAS.cw, y = Math.floor(i / ATLAS.cols) * ATLAS.ch, w = ATLAS.cw, h = ATLAS.ch;
  const clear = bg.indexOf('rgba(0,0,0,0)') === 0; if (!clear) { g.fillStyle = bg; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, w - 4, h - 4); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 44; g.font = `900 ${fs}px ${font || "'Black Han Sans','Noto Sans KR',sans-serif"}`; while (g.measureText(text).width > w - 20 && fs > 14) { fs -= 2; g.font = `900 ${fs}px ${font || "'Black Han Sans','Noto Sans KR',sans-serif"}`; }
  if (clear) { g.lineWidth = 5; g.strokeStyle = fg === '#ffffff' ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.6)'; g.strokeText(text, x + w / 2, y + h / 2 + 2); }
  g.fillText(text, x + w / 2, y + h / 2 + 2);
  const H = ATLAS.c.height, r = [(x + 1) / 2048, 1 - (y + h - 1) / H, (x + w - 1) / 2048, 1 - (y + 1) / H]; ATLAS.cache.set(key, r); return r;
}
// 간판 판(앞면만) : (x,y,z) 중심, 폭 w, 높이 h, 바라보는 방향 ry
const SIGNGEO = [];
function sign(text, x, y, z, w, h, ry, bg, fg, font) { if (typeof sign3 === 'function' && !font) { sign3(text, x, y, z, w, h, ry, bg || '#1b3d8f', fg); return null; }
  return signFlat(text, x, y, z, w, h, ry, bg, fg, font); }
function signFlat(text, x, y, z, w, h, ry, bg, fg, font) {
  const uv = signCell(text, bg || '#1b3d8f', fg || '#fff', font); const g = new T.PlaneGeometry(w, h); const a = g.attributes.uv;
  a.setXY(0, uv[0], uv[3]); a.setXY(1, uv[2], uv[3]); a.setXY(2, uv[0], uv[1]); a.setXY(3, uv[2], uv[1]); const b = g.clone(); g.rotateY(ry || 0); g.translate(x, y, z); SIGNGEO.push(tint(g, 0xffffff)); b.rotateY((ry || 0) + Math.PI); b.translate(x, y, z); SIGNGEO.push(tint(b, 0xffffff)); return g;
}
const SHOPS = [['GS25', '#0aa0d8'], ['CU', '#6c2c8f'], ['세븐일레븐', '#e8352f'], ['BBQ 치킨', '#d61f2b'], ['교촌치킨', '#c9a24a'], ['올리브영', '#9bc53d'], ['다이소', '#e3242b'], ['파리바게뜨', '#1c3f94'], ['스타벅스', '#00704a'], ['이디야커피', '#1d2f6b'], ['노래방', '#b02ec9'], ['PC방', '#1a1a1a'], ['약국', '#2c9c4a'], ['국밥', '#8a5a2b'], ['호프', '#d8891c'], ['삼겹살', '#c0392b'], ['떡볶이', '#e74c3c'], ['부동산', '#2e86de'], ['미용실', '#e056fd'], ['김밥천국', '#f39c12'], ['족발 보쌈', '#6d4c41'], ['곱창', '#a93226'], ['안경', '#34495e'], ['휴대폰', '#e67e22'], ['은행', '#16a085'], ['편의점', '#27ae60'], ['횟집', '#2980b9'], ['마라탕', '#c0392b'], ['코인빨래', '#5dade2'], ['병원', '#ecf0f1'], ['태권도', '#2c3e50'], ['당구장', '#117a65']];

/* ===================== 만들기 ===================== */
const G = { walk: [], brick: [], slab: [], base: [], road: [], line: [], yline: [], grass: [], lot: [], b: {}, roof: [], solid: [], white: [], glass: [], track: [], dark: [], water: [], trees: [], lamps: [], cars: [], props: { bench: [], bin: [], bollard: [], hydrant: [], bush: [], table: [], tent: [], xban: [], cone: [], signp: [], signr: [], bike: [], vend: [], shelter: [], cart: [], crate: [], kiosk: [] } };
function quad(arr, x0, z0, x1, z1, y, u, color) { const w = x1 - x0, d = z1 - z0; const g = new T.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y || 0, (z0 + z1) / 2); const a = g.attributes.uv; const s = u || 8; for (let i = 0; i < a.count; i++) { const px = g.attributes.position.getX(i), pz = g.attributes.position.getZ(i); a.setXY(i, px / s, -pz / s); } arr.push(tint(g, color == null ? 0xffffff : color)); }
// 건물: 벽은 창문 텍스처(층마다 반복), 지붕은 단색
// 건물은 도로에서 4.5m 떨어지게 잘라요 (그 사이가 인도)
function clipToRoads(x0, z0, x1, z1) { for (const r of R_) { const hw = r.w / 2 + 4.5; if (r.h) { if (x1 > Math.min(r.x1, r.x2) - hw && x0 < Math.max(r.x1, r.x2) + hw && z0 < r.z1 + hw && z1 > r.z1 - hw) { if ((z0 + z1) / 2 > r.z1) z0 = r.z1 + hw; else z1 = r.z1 - hw; } }
    else if (z1 > Math.min(r.z1, r.z2) - hw && z0 < Math.max(r.z1, r.z2) + hw && x0 < r.x1 + hw && x1 > r.x1 - hw) { if ((x0 + x1) / 2 > r.x1) x0 = r.x1 + hw; else x1 = r.x1 - hw; } }
  return x1 - x0 < 5 || z1 - z0 < 5 ? null : [x0, z0, x1, z1]; }
function facadeBox(x0, z0, x1, z1, y0, h, key, cell, out) { const w = x1 - x0, d = z1 - z0; const g = new T.BoxGeometry(w, h, d); g.translate((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2); const uv = g.attributes.uv, pos = g.attributes.position, nor = g.attributes.normal; const TW = cell[0] * 4, TH = cell[1] * (key.startsWith('shop') ? 1 : 3);
  for (let i = 0; i < uv.count; i++) { const nx = nor.getX(i), ny = nor.getY(i); if (Math.abs(ny) > .5) { uv.setXY(i, .01, .01); continue; } const along = Math.abs(nx) > .5 ? pos.getZ(i) : pos.getX(i); uv.setXY(i, along / TW, (pos.getY(i) - (key.startsWith('shop') ? y0 : 0)) / TH); }
  (G.b[key] || (G.b[key] = [])).push(tint(g, 0xffffff)); const rec = { x0, z0, x1, z1, y0, h, key }; if (key === 'shop:0') SHOPB.push(rec); else BLD.push(rec); }
// 건물 이름 (길 쪽 면 꼭대기에 입체 글자): 오피스 · 호텔 · 빌라
const BNAMES = { office: ['송파타워', '잠실비즈센터', '삼학빌딩', '신천프라자', '올림픽오피스텔', '잠실 트윈타워', '한빛빌딩', '대성빌딩', '석촌 메디컬', '잠실 IT센터', '태평양빌딩', '동양타워'], hotel: ['잠실프라자', '송파빌딩', '미래빌딩', '현대상가', '중앙빌딩', '신천빌딩', '삼성상가', '제일빌딩', '그랜드빌딩', '우성빌딩'], villa: ['해피하우스', '그린빌', '청솔빌라', '한솔빌라', '송파하이츠', '드림빌', '로얄빌라', '대림빌라', '석촌캐슬', '은하빌라', '행복한빌', '스카이빌'] };
const BNC = ['#ffffff', '#f4c542', '#9fd3ff', '#ffffff', '#c9f0c0', '#ffd0a0'];
function bldName(x0, z0, x1, z1, h, kind) { const L = BNAMES[kind]; if (!L || h < 9 || srand() > (kind === 'villa' ? .75 : .8)) return; const nm = spick(L); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const faces = [[cx, z1, x1 - x0, 0], [cx, z0, x1 - x0, Math.PI], [x1, cz, z1 - z0, Math.PI / 2], [x0, cz, z1 - z0, -Math.PI / 2]].filter(([x, z, L2, ry]) => roadAt(x + Math.sin(ry) * 9, z + Math.cos(ry) * 9, 2)); if (!faces.length) return;
  const [fx, fz, L2, ry] = faces[0]; const hh = kind === 'villa' ? 1.1 : clamp(h * .05, 1.6, 3.2); const ww = Math.min(L2 * .7, hh * nm.length * .95); if (ww < 3) return;
  const y = kind === 'villa' ? h - .9 : h - hh * .9; sign3(nm, fx + Math.sin(ry) * .06, y, fz + Math.cos(ry) * .06, ww, hh, ry, 'rgba(0,0,0,0)', kind === 'villa' ? spick(['#ffffff', '#3a2a1a', '#1f4f8a', '#8a1f1f']) : spick(BNC), { one: true }); }
function building(x0, z0, x1, z1, h, kind, roofC, tag, noClip, opt) {
  if (!noClip) { const c = clipToRoads(x0, z0, x1, z1); if (!c) return null; [x0, z0, x1, z1] = c; }
  opt = opt || {}; const w = x1 - x0, d = z1 - z0, cxp = (x0 + x1) / 2, czp = (z0 + z1) / 2; const vi = opt.v != null ? opt.v : Math.floor(srand() * FACADE[kind].length); const key = kind + ':' + vi;
  facadeBox(x0, z0, x1, z1, 0, h, key, CELL[kind], G.b);
  if (opt.shop) facadeBox(x0 - .06, z0 - .06, x1 + .06, z1 + .06, 0, 3.6, 'shop:0', CELL.shop, G.b); // 1층 가게
  // 지붕 + 난간 + 옥상 설비
  const r = new T.PlaneGeometry(w, d); r.rotateX(-Math.PI / 2); r.translate(cxp, h + .02, czp); G.roof.push(tint(r, roofC || 0x8a8a86));
  if (h > 8 && !opt.noRoof) { const pc = kind === 'office' ? 0x6e767c : 0xbdb7aa; for (const [a, b, c2, e] of [[x0, z0, x1, z0 + .3], [x0, z1 - .3, x1, z1], [x0, z0, x0 + .3, z1], [x1 - .3, z0, x1, z1]]) solid(G.solid, c2 - a, .9, e - b, (a + c2) / 2, h + .45, (b + e) / 2, pc);
    const n = Math.min(4, Math.floor(w * d / 300) + 1); for (let k = 0; k < n; k++) { const ux = sr(x0 + 2, x1 - 4), uz = sr(z0 + 2, z1 - 4); if (srand() < .5) solid(G.solid, 2.4, 1.6, 1.6, ux, h + .8, uz, 0xc9c9c4); else { const t = new T.CylinderGeometry(1.2, 1.2, 2.6, 8); t.translate(ux, h + 1.3, uz); G.solid.push(tint(t, 0x8fa3b0)); } } }
  if (!opt.noName && !tag) bldName(x0, z0, x1, z1, h, kind);
  addBox(x0, z0, x1, z1, h, tag); return { x0, z0, x1, z1, h, vi };
}
function solid(arr, w, h, d, x, y, z, color, ry) { arr.push(boxGeo(w, h, d, x, y, z, color, ry)); }
// 아파트 동: 판상형(가로로 길게). 옆 벽에 커다란 동 번호, 옥상엔 브랜드 왕관
function aptBlock(x, z, w, d, floors, num, brand, kind, rot, vi, crownC) {
  const h = floors * (kind === 'old' ? 2.8 : 2.9); let x0 = x - (rot ? d : w) / 2, x1 = x + (rot ? d : w) / 2, z0 = z - (rot ? w : d) / 2, z1 = z + (rot ? w : d) / 2;
  const B = building(x0, z0, x1, z1, h, kind || 'apt', kind === 'old' ? 0x9a8f80 : 0xa8a39a, null, false, { v: vi, noRoof: true }); if (!B) return; ({ x0, z0, x1, z1 } = B); x = (x0 + x1) / 2; z = (z0 + z1) / 2;
  const long = (x1 - x0) >= (z1 - z0); const blue = kind === 'old' ? '#9c3b2b' : '#2b5aa6';
  // 옆 벽 동 번호 (아주 크게)
  const nh = Math.min(9, h * .14); if (long) { sign(String(num), x1 + .25, h - nh, z, (z1 - z0) * .8, nh, Math.PI / 2, 'rgba(0,0,0,0)', blue); sign(String(num), x0 - .25, h - nh, z, (z1 - z0) * .8, nh, -Math.PI / 2, 'rgba(0,0,0,0)', blue); }
  else { sign(String(num), x, h - nh, z1 + .25, (x1 - x0) * .8, nh, 0, 'rgba(0,0,0,0)', blue); sign(String(num), x, h - nh, z0 - .25, (x1 - x0) * .8, nh, Math.PI, 'rgba(0,0,0,0)', blue); }
  // 1층 필로티 (기둥 사이 어둡게)
  solid(G.dark, (x1 - x0) - .4, 2.6, (z1 - z0) - .4, x, 1.3, z, 0x3d3d3d);
  // 옥상: 승강기탑 · 물탱크 · 왕관 프레임
  const cc = crownC || (kind === 'old' ? 0xb5533c : 0x2f6fa8); solid(G.solid, Math.min(8, (x1 - x0) * .25), 4.5, Math.min(8, (z1 - z0) * .6), x - (long ? (x1 - x0) * .25 : 0), h + 2.2, z - (long ? 0 : (z1 - z0) * .25), 0xd6d1c4);
  solid(G.solid, Math.min(8, (x1 - x0) * .25), 4.5, Math.min(8, (z1 - z0) * .6), x + (long ? (x1 - x0) * .25 : 0), h + 2.2, z + (long ? 0 : (z1 - z0) * .25), 0xd6d1c4);
  if (kind !== 'old') { for (const s of [-1, 1]) solid(G.solid, long ? (x1 - x0) + .4 : .5, 1.2, long ? .5 : (z1 - z0) + .4, x + (long ? 0 : s * ((x1 - x0) / 2)), h + 4.5, z + (long ? s * ((z1 - z0) / 2) : 0), cc); }
  if (brand) { if (long) { sign(brand, x, h + 3.2, z1 + .3, Math.min(26, (x1 - x0) * .55), 3.6, 0, 'rgba(0,0,0,0)', '#ffffff'); sign(brand, x, h + 3.2, z0 - .3, Math.min(26, (x1 - x0) * .55), 3.6, Math.PI, 'rgba(0,0,0,0)', '#ffffff'); } }
}
// 상가 건물 (1층 간판 + 위층 창문)
function shopRow(x0, z0, x1, z1, floors, face) {
  const h = floors * 3.4; const k = srand() < .4 ? 'villa' : srand() < .7 ? 'hotel' : 'office'; const B = building(x0, z0, x1, z1, h, k, spick([0x777773, 0x8c867b, 0x6e7a80]), null, false, { shop: true }); if (!B) return; ({ x0, z0, x1, z1 } = B);
  const cxp = (x0 + x1) / 2, czp = (z0 + z1) / 2; let any = false;
  // 길 쪽을 바라보는 면마다 간판 (넓으면 가게 두세 개)
  const sides = [['s', cxp, z1 + 7, x1 - x0, 0], ['n', cxp, z0 - 7, x1 - x0, Math.PI], ['e', x1 + 7, czp, z1 - z0, Math.PI / 2], ['w', x0 - 7, czp, z1 - z0, -Math.PI / 2]];
  for (const [f, px, pz, len, ry] of sides) { if (!roadAt(px, pz, 2) && f !== face) continue; any = true; const n = Math.max(1, Math.round(len / 9)), seg = len / n;
    for (let i = 0; i < n; i++) { const s = spick(SHOPS); const off = -len / 2 + seg * (i + .5), w = seg - 1.2; if (w < 3) continue; const ox = Math.cos(ry) * off, oz = -Math.sin(ry) * off; const nx = Math.sin(ry) * .25, nz = Math.cos(ry) * .25;
      const bx = (f === 'e' ? x1 : f === 'w' ? x0 : cxp) + ox + nx, bz = (f === 's' ? z1 : f === 'n' ? z0 : czp) + oz + nz; if (!shopSign(s[0], s[1], bx + nx * 2.4, 3.8, bz + nz * 2.4, Math.min(w, 9), Math.min(w, 9) / 4, ry)) sign(s[0], bx + nx * 2.32, 3.75, bz + nz * 2.32, w, 1.5, ry, s[1]); if (typeof addDoor === 'function') addDoor(bx + nx * 3.6, bz + nz * 3.6, ry, SHOPTYPE[s[0]] || 'shop', s[0]);
      // 차양 (색 천막)
      if (srand() < .55) { const a = new T.BoxGeometry(w, .08, 1.6); a.rotateX(.25); a.rotateY(ry); a.translate(bx + nx * 3.4, 2.75, bz + nz * 3.4); G.solid.push(tint(a, spick([0xc0392b, 0x2e86c1, 0x27ae60, 0xf39c12, 0x7d3c98, 0xecf0f1]))); }
      // 튀어나온 세로 간판 (2층 이상): 좁고 긴 라이트박스, 글자는 위에서 아래로
      if (floors >= 3 && srand() < .5) { const s2 = spick(SHOPS); const vh = Math.min(h - 5, 6.5); if (vh > 2.5) { const al = w / 2 - .4; const vx = bx + nx * 4 + Math.cos(ry) * al, vz = bz + nz * 4 - Math.sin(ry) * al; sign3(s2[0].replace(/ /g, '').slice(0, 5), vx, 4.6 + vh / 2, vz, 1.1, vh, ry + Math.PI / 2, s2[1], '#ffffff', { depth: .3 }); const br = new T.BoxGeometry(.08, .08, 1.4); br.rotateY(ry); br.translate(vx - nx * 2.4, 4.6 + vh - .3, vz - nz * 2.4); G.solid.push(tint(br, 0x555555)); } }
      // 2층 창문 글씨 간판
      if (floors >= 2 && srand() < .45) { const s3 = spick([['노래연습장', '#b02ec9'], ['당구장', '#117a65'], ['PC방', '#222'], ['호프 · 소주', '#d8891c'], ['영어학원', '#2e86de'], ['한의원', '#6d4c41'], ['치과', '#16a085'], ['세무사', '#34495e'], ['필라테스', '#e056fd'], ['스크린골프', '#1e8449']]); sign(s3[0], bx + nx * .2, 5.6, bz + nz * .2, Math.min(w, 8), 1.3, ry, 'rgba(0,0,0,0)', s3[1]); } } }
  if (!any) return;
}
// 세워둔 차 (움직이지 않는 장식 · 부딪히면 막혀요)
function parkedCar(x, z, yaw, color) { const type = spick(['sedan', 'sedan', 'sedan', 'compact', 'compact', 'suv', 'suv', 'van', 'taxi', 'truck']); const c = color != null ? color : type === 'taxi' ? spick([0xf08a24, 0xe8e8e4]) : spick(CAR_COLORS); const { geo, S } = carGeo(type, c, srand, true);
  geo.rotateY(yaw); geo.translate(x, 0, z); G.cars.push(geo); const L = S.L, fx = Math.sin(yaw), fz = Math.cos(yaw); addCirc(x + fx * L * .28, z + fz * L * .28, .95, 1.6); addCirc(x - fx * L * .28, z - fz * L * .28, .95, 1.6); }
function nodeMarginMap(n, e) { let m = 0; for (const o of n.e) if (o.r.h !== e.r.h) m = Math.max(m, o.r.w / 2); return m + 1.5; }
function buildProps() { const P = G.props; const m4 = new T.Matrix4(), q = new T.Quaternion(), s1 = new T.Vector3(1, 1, 1), up = new T.Vector3(0, 1, 0);
  const mk = (list, parts, coll) => { if (!list.length) return; const im = new T.InstancedMesh(mergeGeos(parts), new T.MeshLambertMaterial({ vertexColors: true }), list.length); list.forEach(([x, z, ry, sc], i) => { m4.compose(new T.Vector3(x, 0, z), q.setFromAxisAngle(up, ry || 0), sc ? new T.Vector3(1, 1, 1) : s1); im.setMatrixAt(i, m4); if (coll) addCirc(x, z, coll, 1.2); }); im.castShadow = true; scene.add(im); };
  mk(P.bench, [boxGeo(1.8, .08, .5, 0, .45, 0, 0x8a5a33), boxGeo(1.8, .5, .08, 0, .75, -.22, 0x8a5a33), boxGeo(.08, .45, .45, -.8, .22, 0, 0x333333), boxGeo(.08, .45, .45, .8, .22, 0, 0x333333)], .5);
  mk(P.bin, [boxGeo(.5, .9, .5, 0, .45, 0, 0x2e6b3f), boxGeo(.55, .08, .55, 0, .92, 0, 0x1d4a2b), boxGeo(.5, .9, .5, .6, .45, 0, 0x3b6fb0)], .5);
  mk(P.hydrant, [new T.CylinderGeometry(.14, .16, .7, 8).translate(0, .35, 0), new T.SphereGeometry(.15, 8, 6).translate(0, .72, 0), new T.CylinderGeometry(.06, .06, .38, 6).rotateZ(Math.PI / 2).translate(0, .45, 0)].map(g => tint(g, 0xc0392b)), .2);
  mk(P.bollard, [tint(new T.CylinderGeometry(.1, .12, .8, 8).translate(0, .4, 0), 0x777777), tint(new T.CylinderGeometry(.105, .105, .08, 8).translate(0, .7, 0), 0xf2c230)], .14);
  // 색이 따로인 소품 (인스턴스마다 색)
  const mkC = (list, parts, coll) => { if (!list.length) return; const im = new T.InstancedMesh(mergeGeos(parts), new T.MeshLambertMaterial({ vertexColors: true }), list.length); const c = new T.Color(); list.forEach(([x, z, ry, col], i) => { m4.compose(new T.Vector3(x, 0, z), q.setFromAxisAngle(up, ry || 0), s1); im.setMatrixAt(i, m4); im.setColorAt(i, c.setHex(col || 0xffffff)); }); im.castShadow = true; scene.add(im); };
  const cyl = (rt, rb, h, x, y, z, c, seg) => tint(new T.CylinderGeometry(rt, rb, h, seg || 8).translate(x, y, z), c);
  const W = 0xffffff;
  // 플라스틱 테이블 + 의자 2 + 소주병 · 냄비
  mkC(P.table, [boxGeo(1, .05, .72, 0, .72, 0, W), ...[[-.45, -.32], [.45, -.32], [-.45, .32], [.45, .32]].map(([x, z]) => boxGeo(.04, .7, .04, x, .36, z, W)), ...[-.72, .72].flatMap(x => [cyl(.2, .17, .05, x, .45, 0, W, 10), cyl(.15, .2, .43, x, .22, 0, W, 10)]),
    cyl(.18, .16, .12, 0, .81, 0, 0x8a8a8a, 10), cyl(.035, .035, .22, .3, .86, .2, 0x2e8b3e, 6), cyl(.035, .035, .22, .36, .86, .12, 0x2e8b3e, 6), cyl(.03, .03, .08, -.3, .79, -.2, 0xe8e8e8, 6)]);
  // 포장마차 (주황 천막)
  mk(P.tent, [boxGeo(3.3, .08, 3.2, 0, 2.45, 0, 0xe8742a), ...[[-1.6, -1.55], [1.6, -1.55], [-1.6, 1.55], [1.6, 1.55]].map(([x, z]) => boxGeo(.06, 2.45, .06, x, 1.22, z, 0x777777)), boxGeo(3.3, 1.5, .04, 0, 1.7, -1.58, 0xf08a3a), boxGeo(.04, 1.4, 3.1, -1.62, 1.75, 0, 0xf08a3a), boxGeo(.04, 1.4, 3.1, 1.62, 1.75, 0, 0xf08a3a),
    boxGeo(3, .9, .6, 0, .45, -.9, 0x8a6a4a), boxGeo(3, .06, .7, 0, .92, -.9, 0xd9c8a8), cyl(.22, .2, .2, -.8, 1.05, -.9, 0x9a9a9a, 10), cyl(.2, .2, .18, .6, 1.04, -.9, 0xc0392b, 10), ...[-.9, .2, 1].map(x => cyl(.17, .17, .45, x, .22, .25, 0x2e7dd1, 8)), boxGeo(2.6, .05, .5, 0, .72, -.35, 0xe8e8e8)], 0);
  // 떡볶이 리어카
  mk(P.cart, [boxGeo(1.6, .8, .9, 0, .75, 0, 0xd9d9d9), boxGeo(1.4, .08, .75, 0, 1.16, 0, 0x555555), boxGeo(1.1, .1, .6, 0, 1.24, 0, 0xd63a1f), ...[-.4, .1, .45].map(x => boxGeo(.25, .05, .1, x, 1.3, (x * 7 % 2) * .1, 0xf05a30)), cyl(.3, .3, .06, 0, .3, .5, 0x222222, 12).rotateX(0), cyl(.03, .03, 1.6, .7, 1.9, 0, 0x777777, 6), tint(new T.ConeGeometry(1.1, .5, 8).translate(.7, 2.7, 0), 0xe8352f)]);
  // X배너
  mkC(P.xban, [boxGeo(.62, 1.5, .03, 0, 1, 0, W), boxGeo(.66, .06, .05, 0, 1.76, 0, 0xdddddd), tint(new T.BoxGeometry(.03, 1.8, .03).rotateZ(.25).translate(-.2, .9, -.12), 0x888888), tint(new T.BoxGeometry(.03, 1.8, .03).rotateZ(-.25).translate(.2, .9, -.12), 0x888888)]);
  mk(P.crate, [boxGeo(.5, .3, .35, 0, .15, 0, 0x2a8a3a), boxGeo(.5, .3, .35, .05, .45, 0, 0x2a8a3a), boxGeo(.5, .3, .35, -.55, .15, 0, 0xd8b020), ...[-.15, 0, .15].map(x => cyl(.03, .03, .2, x, .66, 0, 0x2e6b3e, 6))], .4);
  mk(P.cone, [cyl(.02, .18, .7, 0, .38, 0, 0xff6a00, 8), cyl(.11, .13, .1, 0, .45, 0, W, 8), boxGeo(.4, .04, .4, 0, .02, 0, 0x222222)]);
  mk(P.signp, [cyl(.04, .04, 2.6, 0, 1.3, 0, 0x8a8f96, 6), cyl(.36, .36, .04, 0, 2.55, 0, 0x1f5fa8, 16).rotateX(0), tint(new T.CylinderGeometry(.36, .36, .04, 16).rotateX(Math.PI / 2).translate(0, 2.5, .03), 0x1f5fa8), tint(new T.BoxGeometry(.06, .4, .02).translate(0, 2.5, .055), W)]);
  mk(P.signr, [cyl(.04, .04, 2.6, 0, 1.3, 0, 0x8a8f96, 6), tint(new T.CylinderGeometry(.36, .36, .04, 16).rotateX(Math.PI / 2).translate(0, 2.5, .03), 0xd61f2b), tint(new T.CylinderGeometry(.27, .27, .045, 16).rotateX(Math.PI / 2).translate(0, 2.5, .035), W), tint(new T.BoxGeometry(.3, .08, .02).translate(0, 2.5, .06), 0x222222)]);
  // 따릉이 거치대 + 자전거 5대
  const bikeParts = []; for (let i = 0; i < 5; i++) { const x = -1.8 + i * .9; for (const z of [-.5, .5]) bikeParts.push(tint(new T.TorusGeometry(.3, .03, 4, 12).rotateY(Math.PI / 2).translate(x, .32, z), 0x222222)); bikeParts.push(boxGeo(.05, .05, .9, x, .55, 0, 0x2aa84a), boxGeo(.05, .45, .05, x, .6, -.15, 0x2aa84a), boxGeo(.2, .05, .25, x, .85, -.2, 0x111111), boxGeo(.4, .04, .04, x, .95, .45, 0x333333), boxGeo(.3, .2, .2, x, .8, .55, 0x2aa84a)); }
  mk(P.bike, [boxGeo(4.6, .08, .08, 0, .6, -.1, 0x9a9a9a), ...bikeParts, boxGeo(.4, 1.3, .3, 2.3, .65, 0, 0x2aa84a)]);
  mk(P.vend, [boxGeo(.95, 1.85, .75, -.5, .93, 0, 0xd61f2b), boxGeo(.8, 1.1, .02, -.5, 1.2, .38, 0xeeeeee), ...[0, 1, 2].flatMap(r2 => [0, 1, 2, 3].map(c2 => boxGeo(.12, .2, .03, -.8 + c2 * .2, .85 + r2 * .3, .39, [0xf4c542, 0x2e86de, 0x27ae60, 0xe74c3c][(r2 + c2) % 4]))), boxGeo(.95, 1.85, .75, .5, .93, 0, 0x1f5fa8), boxGeo(.8, 1.1, .02, .5, 1.2, .38, 0xdff1ff)]);
  mk(P.kiosk, [boxGeo(1.8, 2.2, 1.3, 0, 1.1, 0, 0x2f6b4f), boxGeo(2.2, .1, 1.8, 0, 2.3, .2, 0x234f3a), boxGeo(1.5, .8, .02, 0, 1.4, .66, 0x9fc5e8), boxGeo(1.7, .5, .5, 0, .9, .9, 0xd8d0c0), ...[0, 1, 2, 3].map(i => boxGeo(.3, .4, .02, -.55 + i * .37, 1.45, .68, [0xf4c542, 0xe74c3c, 0xffffff, 0x2e86de][i]))]);
  // 버스정류장 쉘터 (지붕 · 뒷유리 · 광고판 · 의자 · 노선도)
  mk(P.shelter, [boxGeo(4.2, .12, 1.6, 0, 2.55, .25, 0xdddddd), ...[-2, 2].map(x => boxGeo(.1, 2.5, .1, x, 1.25, -.4, 0x666666)), boxGeo(3.9, 1.9, .05, 0, 1.3, -.45, 0xa9cbe0), boxGeo(.05, 2.2, 1.1, 2.05, 1.3, .1, 0x2e86de), boxGeo(.06, 1.6, .9, 2.08, 1.3, .1, 0xf4c542), boxGeo(3, .06, .4, 0, .48, -.2, 0x8a8a8a), ...[-1.2, 0, 1.2].map(x => boxGeo(.06, .46, .3, x, .23, -.2, 0x555555)), boxGeo(.9, 1.2, .04, -1.4, 1.5, -.42, 0xf2f2f2)]);
  mk(P.bush, [tint(new T.BoxGeometry(5.6, .7, .9).translate(0, .55, 0), 0x3f7a35), tint(new T.BoxGeometry(5.8, .3, 1).translate(0, .15, 0), 0x8f8a80)], 0);
}
function tree(x, z, s) { G.trees.push([x, z, s || sr(.8, 1.3)]); addCirc(x, z, .45, 4); }
function lamp(x, z, ry) { G.lamps.push([x, z, ry]); addCirc(x, z, .25, 7); }

function buildMap() {
  atlasInit(); groundMats();
  // ----- 바닥: 기본 흙/잔디, 블록마다 덮어요 -----
  quad(G.walk, -1150, -555, 1150, 780, -0.02, 8);
  // 도로 (아스팔트) + 차선
  for (const r of R_) { const hw = r.w / 2; if (r.h) quad(G.road, Math.min(r.x1, r.x2) - (r.w > 20 ? 0 : 0), r.z1 - hw, Math.max(r.x1, r.x2), r.z1 + hw, 0.01, 16); else quad(G.road, r.x1 - hw, Math.min(r.z1, r.z2), r.x1 + hw, Math.max(r.z1, r.z2), 0.012, 16); }
  for (const r of R_) { if (!r.h && (r.x1 === 1000 || r.x1 === 0) && Math.min(r.z1, r.z2) < -560) continue; const hw = r.w / 2; for (const sg of [-1, 1]) { if (r.h) quad(G.walk, Math.min(r.x1, r.x2), r.z1 + sg * hw + (sg > 0 ? 0 : -4.5), Math.max(r.x1, r.x2), r.z1 + sg * hw + (sg > 0 ? 4.5 : 0), .012, 4); else quad(G.walk, r.x1 + sg * hw + (sg > 0 ? 0 : -4.5), Math.max(-555, Math.min(r.z1, r.z2)), r.x1 + sg * hw + (sg > 0 ? 4.5 : 0), Math.max(r.z1, r.z2), .012, 4); } }
  // 차선 (흰 점선 · 노란 중앙선) — 교차로 안은 비워요
  const inX = (x, z) => { let n = 0; for (const r of R_) { if (r.h ? (Math.abs(z - r.z1) < r.w / 2 && x >= Math.min(r.x1, r.x2) && x <= Math.max(r.x1, r.x2)) : (Math.abs(x - r.x1) < r.w / 2 && z >= Math.min(r.z1, r.z2) && z <= Math.max(r.z1, r.z2))) n++; } return n > 1; };
  for (const r of R_) { if (r.w < 12) continue; const L = r.h ? Math.abs(r.x2 - r.x1) : Math.abs(r.z2 - r.z1); const s0 = r.h ? Math.min(r.x1, r.x2) : Math.min(r.z1, r.z2);
    for (let s = s0 + 2; s < s0 + L - 2; s += 2) { const x = r.h ? s : r.x1, z = r.h ? r.z1 : s; if (inX(x, z)) continue;
      // 중앙선 (노랑 두 줄)
      for (const o of [-.22, .22]) { const g = new T.PlaneGeometry(r.h ? 2 : .16, r.h ? .16 : 2); g.rotateX(-Math.PI / 2); g.translate(r.h ? x : x + o, .03, r.h ? z + o : z); G.yline.push(tint(g, 0xf2c230)); }
      if (Math.floor(s / 2) % 3 === 0) for (const lo of LANES(r).slice(0, -1)) for (const sg of [-1, 1]) { const off = sg * (lo + 1.7); const g = new T.PlaneGeometry(r.h ? 3 : .14, r.h ? .14 : 3); g.rotateX(-Math.PI / 2); g.translate(r.h ? x : x + off, .03, r.h ? z + off : z); G.line.push(tint(g, 0xffffff)); } } }
  // 횡단보도 (큰 교차로마다)
  for (const n of MAP.nodes) { const rs = n.e.map(e => e.r); const mx = Math.max(...rs.map(r => r.w)); if (mx < 20 || n.e.length < 3) continue;
    for (const e of n.e) { const r = e.r, other = rs.filter(q => q.h !== r.h).reduce((m, q) => Math.max(m, q.w), 0); const dir = e.a === n ? 1 : -1; const off = other / 2 + 2.5;
      for (let k = -r.w / 2 + 1; k < r.w / 2 - .5; k += 1.4) { const g = new T.PlaneGeometry(r.h ? 3 : .7, r.h ? .7 : 3); g.rotateX(-Math.PI / 2); g.translate(r.h ? n.x + dir * off : n.x + k, .035, r.h ? n.z + k : n.z + dir * off); G.line.push(tint(g, 0xf4f4f4)); } } }

  // ----- 한강 · 한강공원 · 다리 -----
  MAP.water.push({ x0: -3000, z0: -3200, x1: 3000, z1: -600, river: 1, onBridge: (x, z) => !!onBridge(x, z) });
  quad(G.grass, -1150, -600, 1150, -555, 0.0, 8);
  for (let x = -1120; x < 1120; x += sr(14, 26)) { if (Math.abs(x) < 30 || Math.abs(x - 1000) < 26 || Math.abs(x - 450) < 10) continue; tree(x, sr(-592, -560)); }
  // 강변 산책로 · 자전거길
  quad(G.track, -1150, -578, 1150, -574, .02, 4);
  for (const b of BRIDGES) { solid(G.solid, b.hw * 2 + 2, 2.2, 1500, b.x, -1.1, -1050, 0x9a9ca0); // 상판
    for (const s of [-1, 1]) { solid(G.solid, .5, 1.2, 940, b.x + s * (b.hw - .3), .6, -1030, 0xcfd3d6); addBox(b.x + s * (b.hw - .1) - .4, -1500, b.x + s * (b.hw - .1) + .4, -560, 1.4, 'rail'); }
    for (let z = -640; z > -1500; z -= 70) solid(G.solid, b.hw * 2 - 4, 14, 6, b.x, -8, z, 0x8e9196); // 교각
    for (let z = -600; z > -1500; z -= 60) for (const s of [-1, 1]) lamp(b.x + s * (b.hw - .8), z, s > 0 ? Math.PI : 0); }
  sign('잠실대교', 0, 5.4, -600, 18, 2.4, Math.PI, '#264a8a');
  // 올림픽대교 상징탑 (불꽃 모양 4개 기둥)
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const g = new T.CylinderGeometry(.9, 2.4, 70, 6); g.rotateZ(sx * .16); g.rotateX(sz * .16); g.translate(1000 + sx * 9, 35, -980 + sz * 9); G.white.push(tint(g, 0xf1f1ec)); }
  { const g = new T.ConeGeometry(4, 14, 8); g.translate(1000, 76, -980); G.solid.push(tint(g, 0xff8a1f)); const g2 = new T.SphereGeometry(4.2, 10, 8); g2.translate(1000, 70, -980); G.solid.push(tint(g2, 0xffb733)); }
  // 잠실철교 (2호선 철교 + 고가) — 지하철이 지나가요
  solid(G.solid, 12, 2, 940, 450, 6, -1030, 0x6d6f73); for (let z = -640; z > -1500; z -= 55) solid(G.solid, 8, 12, 5, 450, 0, z, 0x7a7c80);
  for (let z = -1490; z < -570; z += 10) { for (const s of [-1, 1]) { const g = new T.BoxGeometry(.4, 6, .4); g.rotateX(.6 * (Math.floor(z / 10) % 2 ? 1 : -1)); g.translate(450 + s * 5.8, 10, z); G.dark.push(tint(g, 0x3e5970)); } }
  for (let z = -560; z < -380; z += 18) solid(G.solid, 7, 7 - Math.max(0, (z + 520) / 30), 4, 450, (7 - Math.max(0, (z + 520) / 30)) / 2, z, 0x8f9195);
  solid(G.solid, 12, 2, 180, 450, 6, -470, 0x6d6f73); addBox(444, -560, 456, -390, 9, 'viaduct');
  building(468, -470, 488, -430, 10, 'office', 0x2f8f4f, true); sign('잠실나루역', 467.7, 8, -450, 16, 2, -Math.PI / 2, '#3b8d3b');

  // ----- 블록 채우기 -----
  // 아파트 단지들: (x0,z0,x1,z1, 층, 브랜드, 종류)
  // 단지: [x0, z0, x1, z1, 층, 이름, 종류, 외벽 변형, 왕관 색, 비스듬히 놓기]
  const complexes = [
    [-740, -525, -445, -312, 14, '아시아선수촌', 'old', 2, 0x8a6a2a, 0], [-740, -288, -445, -18, 33, '잠실엘스', 'apt', 2, 0x3a7a4a, .25], [-415, -525, -215, -18, 30, '리센츠', 'apt', 1, 0x2f5fa8, .2],
    [-185, -525, -18, -18, 26, '트리지움', 'apt', 2, 0x8a5a3b, .3], [20, -525, 215, -18, 15, '주공5단지', 'old', 0, 0xb5533c, 0], [245, -525, 415, -18, 15, '주공5단지', 'old', 1, 0x4f7d5c, 0], [445, -525, 815, -18, 35, '파크리오', 'apt', 3, 0x2f8f9a, .35],
  ];
  let num = 101;
  for (const [x0, z0, x1, z1, fl, brand, kind, vi, crown, rotP] of complexes) {
    quad(G.grass, x0, z0, x1, z1, .015, 12); num = kind === 'old' ? (x0 > 200 ? 520 : 501) : 101; const cz = (z0 + z1) / 2;
    // 단지 안 길 (둘레 + 가운데) · 주차장 · 놀이터
    quad(G.slab, x0 + 2, z0 + 2, x1 - 2, z0 + 7, .025, 6); quad(G.slab, x0 + 2, z1 - 7, x1 - 2, z1 - 2, .025, 6); quad(G.slab, x0 + 2, z0 + 2, x0 + 7, z1 - 2, .025, 6); quad(G.slab, x1 - 7, z0 + 2, x1 - 2, z1 - 2, .025, 6);
    quad(G.lot, x0 + 9, cz - 9, x1 - 9, cz + 9, .03, 24);
    for (let x = x0 + 14; x < x1 - 12; x += 3.2) for (const s of [-1, 1]) if (srand() < .62) parkedCar(x, cz + s * 5.2, s > 0 ? Math.PI : 0);
    const W = kind === 'old' ? 52 : 46, D = kind === 'old' ? 12 : 15, gx = kind === 'old' ? 68 : 64, gz = kind === 'old' ? 58 : 66; let row = 0;
    for (let z = z0 + 20; z < z1 - 12; z += gz, row++) { if (Math.abs(z - cz) < 16) { z += 6; } for (let x = x0 + 32 + (row % 2) * (gx / 3); x < x1 - 26; x += gx) {
      const rot = srand() < rotP; const f = Math.max(10, fl + rint(-4, 3)); const hz = (rot ? Math.min(W, x1 - x - 2) : D) / 2; if (z + hz > cz - 12 && z - hz < cz + 12) continue; aptBlock(x, z, Math.min(W, x1 - x - 2), D, f, num++, (num % 4 === 1) ? brand : null, kind, rot, vi, crown); } }
    // 놀이터 (알록달록)
    { const px = x0 + (x1 - x0) * .5 + sr(-30, 30), pz = cz + (srand() < .5 ? -26 : 26); quad(G.track, px - 9, pz - 7, px + 9, pz + 7, .04, 4); solid(G.solid, 3, 3, 3, px - 4, 1.5, pz, 0xf2c230); solid(G.solid, 1, 3.6, 1, px - 4, 3.3, pz, 0xe74c3c); const sl = new T.BoxGeometry(1.2, .2, 5); sl.rotateX(.5); sl.translate(px - 4, 1.6, pz + 3.2); G.solid.push(tint(sl, 0x2e86de)); for (const s of [-1, 1]) solid(G.solid, .15, 2.6, .15, px + 4 + s * 1.5, 1.3, pz, 0x27ae60); solid(G.solid, 3.2, .15, .15, px + 4, 2.6, pz, 0x27ae60); }
    for (let i = 0; i < (x1 - x0) / 7; i++) tree(sr(x0 + 4, x1 - 4), spick([z0 + 10, z1 - 10, cz - 13, cz + 13]) + sr(-2, 2));
    // 울타리 (도로 쪽) · 입구 · 경비실
    for (const [ax, az, bx, bz] of [[x0, z1, x1, z1], [x0, z0, x1, z0], [x0, z0, x0, z1], [x1, z0, x1, z1]]) { const L = Math.hypot(bx - ax, bz - az); for (let s = 0; s < L; s += 6) { const t = s / L, fx = lerp(ax, bx, t), fz = lerp(az, bz, t); if (Math.abs(fx - (x0 + x1) / 2) < 10 && az === bz) continue; if (Math.abs(fz - cz) < 10 && ax === bx) continue; G.props.bush.push([fx, fz, ax === bx ? Math.PI / 2 : 0]); } }
    sign(brand, (x0 + x1) / 2, 4.6, z1 + .3, 20, 2.6, 0, kind === 'old' ? '#5b6b4a' : '#1e3b5c'); solid(G.solid, 1, 5.5, 1, (x0 + x1) / 2 - 11, 2.75, z1 + .3, 0x555555); solid(G.solid, 1, 5.5, 1, (x0 + x1) / 2 + 11, 2.75, z1 + .3, 0x555555);
    building((x0 + x1) / 2 + 14, z1 - 9, (x0 + x1) / 2 + 18, z1 - 5, 3, 'villa', 0x666666, null, true, { v: 3, noRoof: true });
  }
  // 주공5단지 재건축 반대 현수막 (스토리)
  sign('재건축 강제철거 결사반대!', 120, 6, -18, 30, 3, 0, '#ffffff', '#c0392b');
  sign('신잠실 MICE 개발 · 석촌건설', 330, 6, -18, 30, 3, 0, '#f4c542', '#222');

  // 잠실종합운동장: 주경기장(타원) · 야구장(부채꼴) · 실내체육관
  quad(G.lot, -1048, -528, -762, -18, .015, 16);
  { const cx = -905, cz = -360, a = 92, b = 70; quad(G.grass, cx - a + 22, cz - b + 22, cx + a - 22, cz + b - 22, .04, 8);
    const g = new T.RingGeometry(40, 58, 40); g.rotateX(-Math.PI / 2); g.scale(1, 1, b / a); g.translate(cx, .05, cz); G.track.push(tint(g, 0xffffff));
    for (let i = 0; i < 48; i++) { const t = i / 48 * Math.PI * 2, t2 = (i + 1) / 48 * Math.PI * 2; const x = cx + Math.cos(t) * a, z = cz + Math.sin(t) * b, x2 = cx + Math.cos(t2) * a, z2 = cz + Math.sin(t2) * b; const L = Math.hypot(x2 - x, z2 - z) + .6;
      const w = new T.BoxGeometry(L, 26, 9); w.rotateZ(0); w.rotateY(-Math.atan2(z2 - z, x2 - x)); w.translate((x + x2) / 2, 13, (z + z2) / 2); G.white.push(tint(w, 0xe9ecef));
      const rf = new T.BoxGeometry(L, 1, 16); rf.rotateY(-Math.atan2(z2 - z, x2 - x)); rf.translate((x + x2) / 2 - Math.cos(t) * 7, 27, (z + z2) / 2 - Math.sin(t) * 7); G.white.push(tint(rf, 0xdfe5ea));
      if (i % 12 !== 3) addBox(Math.min(x, x2) - 2, Math.min(z, z2) - 2, Math.max(x, x2) + 2, Math.max(z, z2) + 2, 26, 'stadium'); }
    sign('잠실올림픽주경기장', cx, 20, cz + b + 5, 40, 5, 0, '#ffffff', '#1d4e89'); }
  { const cx = -900, cz = -130; quad(G.grass, cx - 55, cz - 60, cx + 40, cz + 30, .04, 8); const dia = new T.PlaneGeometry(36, 36); dia.rotateX(-Math.PI / 2); dia.rotateY(Math.PI / 4); dia.translate(cx - 10, .05, cz - 2); G.track.push(tint(dia, 0xc9894f));
    for (let i = 0; i < 20; i++) { const t = Math.PI * .15 + i / 20 * Math.PI * 1.2, t2 = Math.PI * .15 + (i + 1) / 20 * Math.PI * 1.2; const R = 70; const x = cx + Math.cos(t) * R, z = cz + Math.sin(t) * R * .9, x2 = cx + Math.cos(t2) * R, z2 = cz + Math.sin(t2) * R * .9;
      const w = new T.BoxGeometry(Math.hypot(x2 - x, z2 - z) + .5, 20, 12); w.rotateY(-Math.atan2(z2 - z, x2 - x)); w.translate((x + x2) / 2, 10, (z + z2) / 2); G.solid.push(tint(w, 0x2f5d9a)); addBox(Math.min(x, x2) - 3, Math.min(z, z2) - 3, Math.max(x, x2) + 3, Math.max(z, z2) + 3, 20, 'stadium'); }
    sign('잠실야구장', cx, 22, cz + 70, 28, 5, 0, '#0b2b55'); for (const s of [-1, 1]) { solid(G.solid, 1.2, 40, 1.2, cx + s * 60, 20, cz - 50, 0x777777); solid(G.white, 8, 4, 2, cx + s * 60, 41, cz - 50, 0xffffee); } }
  { building(-1040, -280, -960, -220, 18, 'office', 0xcfd6dc, 'arena', true); sign('잠실실내체육관', -1000, 15, -219.7, 30, 3.5, 0, '#ffffff', '#1d4e89'); building(-940, -70, -870, -30, 14, 'hotel', 0x9aa0a6, true); sign('잠실학생체육관', -905, 11, -29.7, 26, 3, 0, '#ffffff', '#1d4e89'); }
  MAP.spawn.stadium = [-860, -12];

  // 잠실역 사거리: 롯데월드(남서) · 롯데월드몰/타워(남동)
  quad(G.walk, -228, 14, -18, 170, .02, 6); quad(G.walk, 18, 14, 228, 170, .02, 6);
  building(-215, 30, -30, 165, 26, 'hotel', 0xb8c3cc, 'lotteworld', true); // 롯데월드 어드벤처 + 백화점
  { const g = new T.SphereGeometry(52, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1.3, .45, 1); g.translate(-125, 26, 100); G.glass.push(tint(g, 0xffffff)); }
  building(-80, 22, -30, 62, 115, 'hotel', 0x8b8f93, 'hotel', true); sign('LOTTE HOTEL WORLD', -55, 106, 62.3, 40, 5, 0, '#2a2a2a', '#f0c674'); sign('롯데백화점', -150, 18, 165.3, 30, 4, 0, '#c8102e');
  sign('롯데월드 어드벤처', -120, 22, 14.7, 40, 5, Math.PI, '#e2263c'); MAP.spawn.lotteworld = [-120, 8];
  building(28, 24, 220, 162, 34, 'office', 0x9ba7b0, 'mall', true); sign('LOTTE WORLD MALL', 125, 28, 23.7, 50, 5, Math.PI, '#1a1a1a', '#e9e9e9');
  // 롯데월드타워: 위로 갈수록 좁아지는 네모 기둥 + 꼭대기 격자
  { const H = 330, g = new T.CylinderGeometry(7, 31, H, 4, 12); g.rotateY(Math.PI / 4); g.translate(150, H / 2 + 34, 92); const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 10, pos.getY(i) / 11.1); G.tower = [tint(g, 0xe4edf3)];
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const f = new T.BoxGeometry(.8, 44, .8); f.rotateZ(Math.cos(a) * .12); f.rotateX(Math.sin(a) * .12); f.translate(150 + Math.cos(a) * 5, H + 34 + 18, 92 + Math.sin(a) * 5); G.white.push(tint(f, 0xeef3f6)); }
    addBox(122, 64, 178, 120, 360, 'tower'); MAP.tower = { x: 150, z: 92, h: H + 34 }; }
  sign('잠실역 2·8호선', -26, 3, -22, 10, 1.6, Math.PI / 2, '#3b8d3b'); sign('잠실역 2·8호선', 26, 3, 22, 10, 1.6, -Math.PI / 2, '#3b8d3b');
  for (const [x, z] of [[-28, -26], [28, -26], [-28, 26], [28, 26]]) { solid(G.solid, 4, 2.6, 6, x, 1.3, z, 0x2e7d32); addBox(x - 2, z - 3, x + 2, z + 3, 2.6); }

  // 석촌호수 (서호 · 동호) + 매직아일랜드 성
  for (const [x0, x1] of [[-232, -22], [22, 312]]) { MAP.water.push({ x0, z0: 196, x1, z1: 346 }); quad(G.water, x0, 196, x1, 346, WATER_Y + .1, 24);
    for (const [a, b, c, d] of [[x0 - 2, 192, x1 + 2, 196], [x0 - 2, 346, x1 + 2, 350], [x0 - 2, 192, x0, 350], [x1, 192, x1 + 2, 350]]) { solid(G.solid, c - a, 1.2, d - b, (a + c) / 2, .4, (b + d) / 2, 0xa8a196); addBox(a, b, c, d, 1.1, 'lakewall'); }
    for (let x = x0; x < x1; x += 11) { tree(x, 189); tree(x + 5, 353); } }
  { const ix = -125, iz = 270; const isl = new T.CylinderGeometry(30, 32, 3, 20); isl.translate(ix, -.4, iz); G.solid.push(tint(isl, 0x8a7d62)); addCirc(ix, iz, 30, 1.2); MAP.island = { x: ix, z: iz, r: 29 };
    for (const [dx, dz, h, r] of [[0, 0, 26, 6], [-12, 8, 16, 3.5], [12, 8, 16, 3.5], [-9, -10, 14, 3], [10, -9, 18, 3.4]]) { const c = new T.CylinderGeometry(r, r, h, 10); c.translate(ix + dx, h / 2, iz + dz); G.white.push(tint(c, 0xf7f1e8)); const k = new T.ConeGeometry(r * 1.35, r * 2.6, 10); k.translate(ix + dx, h + r * 1.3, iz + dz); G.solid.push(tint(k, 0x2b6cc4)); }
    const drop = new T.CylinderGeometry(1.2, 1.6, 74, 8); drop.translate(ix + 20, 37, iz - 14); G.white.push(tint(drop, 0xe74c3c)); const ring = new T.TorusGeometry(3.4, .9, 6, 14); ring.rotateX(Math.PI / 2); ring.translate(ix + 20, 30, iz - 14); G.solid.push(tint(ring, 0xf4c542));
    sign('매직아일랜드', ix, 4, iz + 31, 18, 2.4, 0, '#7b2fbf'); }
  quad(G.walk, -240, 186, 320, 196, .02, 6);

  // 석촌건설 빌딩 (악당 본사) · 동호 동쪽
  building(330, 205, 410, 270, 64, 'office', 0x222a33, 'seokchon', true); sign('석촌건설', 370, 58, 270.3, 30, 4, 0, '#0f1418', '#f4c542'); MAP.spawn.seokchon = [370, 282];
  building(330, 290, 410, 340, 22, 'hotel', 0x7f8a90);

  // 잠실새내 먹자골목 (작은 건물 빽빽 · 간판 많이)
  for (let x = -748; x < -446; x += sr(13, 19)) for (const [z0, z1, f] of [[16, 36, 's'], [44, 82, 'n'], [98, 134, 's'], [140, 172, 'n'], [196, 230, 's'], [240, 350, 'n']]) {
    if (Math.abs(x - -600) < 9) continue; const w = sr(9, 14); shopRow(x, z0, x + w, z1, rint(2, 5), f === 's' && z0 < 40 ? 'n' : f); }
  sign('잠실새내 먹자골목', -600, 6, 2.5, 18, 2.6, Math.PI, '#d35400'); MAP.spawn.saenae = [-600, 60];
  // 차정만 선거사무소 (올림픽로 남쪽 · 잠실동)
  building(-412, 22, -330, 62, 24, 'office', 0x5d6d7e, 'campaign', true); sign('기호 1번 차정만 · 서울을 새롭게', -371, 14, 21.7, 40, 6, Math.PI, '#0d47a1', '#ffffff'); MAP.spawn.campaign = [-371, 18];
  for (let x = -412; x < -238; x += sr(18, 28)) for (const [z0, z1] of [[76, 168], [196, 350]]) { if (x < -330 && z0 < 100) continue; shopRow(x, z0, x + sr(14, 20), z0 + sr(30, 60), rint(4, 9), z0 < 100 ? 'n' : 's'); }
  for (let x = -1046; x < -770; x += sr(16, 24)) for (const [z0, z1] of [[18, 80], [100, 170], [196, 350]]) building(x, z0 + sr(0, 8), x + sr(12, 16), z0 + sr(26, 50), rint(3, 5) * 2.9, 'villa', 0x7a5a48);

  // 방이동 먹자골목 · 모텔촌
  for (let x = 444; x < 816; x += sr(13, 18)) for (const [z0, z1, f] of [[16, 90, 's'], [110, 172, 'n'], [192, 270, 's'], [280, 350, 'n']]) { if (Math.abs(x - 620) < 8) continue; shopRow(x, z0 + sr(0, 6), x + sr(9, 13), z1 - sr(0, 10), rint(2, 6), f); }
  sign('방이동 먹자골목', 620, 6, 2.5, 18, 2.6, Math.PI, '#d35400'); MAP.spawn.bangi = [620, 50];
  // 신천동 사무실 (호수 사이 · 동쪽)
  for (const [x0, z0, x1, z1, h] of [[236, 18, 300, 90, 40], [236, 110, 410, 170, 28], [320, 18, 410, 90, 52], [-412, 196, -340, 260, 30]]) building(x0, z0, x1, z1, h, 'office', 0x63717a);

  // 서울아산병원 (사망 시 여기서 깨어나요)
  building(860, -520, 1010, -440, 48, 'hotel', 0xeeeeee, 'hospital', true); building(1030, -520, 1140, -400, 36, 'hotel', 0xe5e5e5, 'hospital', true);
  sign('서울아산병원', 935, 42, -439.7, 40, 5, 0, '#ffffff', '#0a7d4a'); { const c1 = boxGeo(8, 2, .5, 935, 34, -439.5, 0xd61f2b), c2 = boxGeo(2, 8, .5, 935, 34, -439.5, 0xd61f2b); G.solid.push(c1, c2); }
  MAP.spawn.hospital = [935, -425];
  // 올림픽공원: 잔디 · 몽촌토성 둔덕 · 평화의 문
  quad(G.grass, 845, -325, 1150, 780, .015, 8);
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; const g = new T.SphereGeometry(sr(10, 16), 8, 5, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1.6, .55, 1); g.translate(1000 + Math.cos(a) * 110, 0, 280 + Math.sin(a) * 160); G.grass.push(tint(g, 0x6a9a48)); }
  for (let i = 0; i < 140; i++) tree(sr(850, 1145), sr(-310, 775));
  { const gx = 900, gz = 40; for (const s of [-1, 1]) { solid(G.white, 5, 26, 5, gx + s * 26, 13, gz, 0xece8de); addBox(gx + s * 26 - 2.5, gz - 2.5, gx + s * 26 + 2.5, gz + 2.5, 26);
      const wing = new T.BoxGeometry(36, 2, 26); wing.rotateZ(s * -.22); wing.translate(gx + s * 18, 30, gz); G.solid.push(tint(wing, 0x2c3e50));
      const un = new T.PlaneGeometry(34, 24); un.rotateX(Math.PI / 2); un.rotateZ(s * -.22); un.translate(gx + s * 18, 28.9, gz); SIGNGEO.push(tint(un, 0xffffff)); const uv = signCell('평화의 문', '#c0392b', '#f4c542'); const a = un.attributes.uv; a.setXY(0, uv[0], uv[3]); a.setXY(1, uv[2], uv[3]); a.setXY(2, uv[0], uv[1]); a.setXY(3, uv[2], uv[1]); }
    sign('올림픽공원 · 평화의 문', gx, 4, gz + 14, 26, 3, 0, '#1b5e20'); quad(G.walk, gx - 60, gz - 22, gx + 60, gz + 60, .03, 6); MAP.spawn.gate = [gx, gz + 20]; }

  // 큰 건물 자리 (빌라를 안 지어요): 법원 앞 광장 · 학교 · 경찰서 · 우리 집 · 구청
  const RESV = [[-140, 664, -40, 750], [-345, 378, -235, 470], [-345, 568, -235, 652], [126, 570, 176, 612], [238, 372, 342, 452]];
  quad(G.slab, -138, 667, -42, 700, .03, 8); for (const x of [-130, -112, -68, -50]) tree(x, 680);
  // 남쪽: 석촌동 · 송파동 빌라촌 (4~5층 빨간 벽돌 빌라)
  for (let x = -1046; x < 816; x += sr(16, 22)) for (let z = 372; z < 776; z += sr(22, 30)) {
    if (roadAt(x + 7, z + 9, 3) || roadAt(x, z, 3) || roadAt(x + 15, z + 18, 3)) continue; if (RESV.some(r => x + 15 > r[0] && x < r[2] && z + 18 > r[1] && z < r[3])) continue; const big = srand() < .12;
    if (big) shopRow(x, z, x + 15, z + 18, rint(3, 6), spick(['n', 's'])); else building(x, z, x + sr(11, 15), z + sr(12, 17), rint(4, 5) * 2.9, 'villa', spick([0x5b4a40, 0x6d5a4b, 0x494949]));
    if (srand() < .3) tree(x - 2, z - 2); }
  // 송파구청 · 송파경찰서 · 우리 집
  building(250, 380, 330, 440, 30, 'office', 0x8d99a1, 'gucheong', true); sign('송파구청', 290, 24, 440.3, 20, 4, 0, '#ffffff', '#0d47a1'); MAP.spawn.gucheong = [290, 452];
  building(-330, 576, -250, 640, 20, 'hotel', 0xdfe6ec, 'police', true); sign('송파경찰서', -290, 16, 575.7, 22, 3.5, Math.PI, '#0d2a6b'); MAP.spawn.police = [-290, 568];
  MAP.spawn.home = [150, 578]; building(136, 582, 164, 604, 12, 'villa', 0x5b4a40, 'home', true); sign('석촌빌라 302호', 150, 3.4, 581.7, 10, 1.6, Math.PI, '#ffffff', '#333');
  building(-330, 390, -250, 440, 12, 'hotel', 0xd8cfc0, 'school', true); sign('잠실초등학교', -290, 9, 440.3, 18, 2.6, 0, '#ffffff', '#2e7d32'); MAP.spawn.school = [-290, 452];
  building(-120, 700, -60, 740, 16, 'office', 0x6b7b86, 'court', true); sign('서울동부지방법원 가정지원', -90, 12, 699.7, 30, 3, Math.PI, '#3e2723', '#f5e6c8'); MAP.spawn.court = [-90, 692];

  // 가로수 · 가로등 (큰 길 따라)
  for (const r of R_) { if (r.w < 20 || (!r.h && r.x1 === 1000)) continue; const L = r.h ? Math.abs(r.x2 - r.x1) : Math.abs(r.z2 - r.z1), s0 = r.h ? Math.min(r.x1, r.x2) : Math.min(r.z1, r.z2);
    for (let s = s0 + 10; s < s0 + L; s += 18) for (const sg of [-1, 1]) { const off = r.w / 2 + 1.6; const x = r.h ? s : r.x1 + sg * off, z = r.h ? r.z1 + sg * off : s; if (r.h ? z < -555 && z > -600 : false) continue; if (roadAt(x, z, 1.2)) continue; if (isWater(x, z)) continue;
      if ((s / 18 | 0) % 2) tree(x, z, sr(.9, 1.2)); else lamp(x, z, r.h ? (sg > 0 ? Math.PI : 0) : (sg > 0 ? -Math.PI / 2 : Math.PI / 2)); } }
  // 송파대로 버스중앙차로 정류장
  for (const z of [-260, 120, 420, 620]) { solid(G.solid, 3, .3, 30, 0, .15, z, 0x777777); solid(G.glass, 2.6, 2.6, 8, 0, 1.6, z, 0x9fc5e8); sign('버스정류장', 0, 3.3, z - 4.2, 3, .8, Math.PI, '#1f5fa8'); }
  // 북쪽 강 건너 스카이라인 (광진구) — 배경
  for (let x = -1400; x < 1400; x += sr(30, 60)) { const h = sr(20, 90); solid(G.dark, sr(20, 40), h, 20, x, h / 2 - 2, -1530 - sr(0, 60), spick([0x7d8c99, 0x8e9aa4, 0x6f7d88])); }

  // ----- 바닥 포장 (동네마다 다르게) -----
  for (const [x0, z0, x1, z1] of [[-760, 8, -440, 360], [440, 8, 820, 360], [-1050, 365, 820, 778]]) quad(G.brick, x0, z0, x1, z1, .008, 6);
  for (const [x0, z0, x1, z1] of [[-232, 10, -18, 190], [18, 10, 232, 190], [-1050, 8, -770, 360]]) quad(G.slab, x0, z0, x1, z1, .009, 8);
  // ----- 연석 · 중앙분리대 (큰길) -----
  const nearNode = (x, z, m) => MAP.nodes.some(n => Math.abs(n.x - x) < m && Math.abs(n.z - z) < m);
  for (const r of R_) { const L = r.h ? Math.abs(r.x2 - r.x1) : Math.abs(r.z2 - r.z1), s0 = r.h ? Math.min(r.x1, r.x2) : Math.min(r.z1, r.z2); if (!r.h && (r.x1 === 1000 || r.x1 === 0) && s0 < -560) continue;
    for (let s = s0; s < s0 + L; s += 4) { const xm = r.h ? s + 2 : r.x1, zm = r.h ? r.z1 : s + 2; const pad = r.w >= 20 ? 24 : 16; if (nearNode(xm, zm, pad)) continue;
      for (const sg of [-1, 1]) { const ox = r.h ? 0 : sg * (r.w / 2 + .12), oz = r.h ? sg * (r.w / 2 + .12) : 0; if (zm + oz < -555 && zm + oz > -600 || isWater(xm + ox, zm + oz)) continue; solid(G.white, r.h ? 4 : .24, .16, r.h ? .24 : 4, xm + ox, .08, zm + oz, 0xc9c6bf); }
      if (r.w >= 26 && !(r.name === '송파대로' && zm < -560)) { solid(G.solid, r.h ? 4 : 1.4, .3, r.h ? 1.4 : 4, xm, .15, zm, 0xb5b1a8); if ((s / 4 | 0) % 2 === 0) G.props.bush.push([xm, zm, r.h ? 0 : Math.PI / 2, 1]); addBox(xm - (r.h ? 2 : .7), zm - (r.h ? .7 : 2), xm + (r.h ? 2 : .7), zm + (r.h ? .7 : 2), .9, 'median'); } } }
  // ----- 인도 소품 (벤치 · 쓰레기통 · 소화전 · 볼라드) -----
  for (const r of R_) { if (r.w < 12) continue; const L = r.h ? Math.abs(r.x2 - r.x1) : Math.abs(r.z2 - r.z1), s0 = r.h ? Math.min(r.x1, r.x2) : Math.min(r.z1, r.z2);
    for (let s = s0 + 7; s < s0 + L; s += sr(22, 40)) for (const sg of [-1, 1]) { const off = r.w / 2 + 3.4; const x = r.h ? s : r.x1 + sg * off, z = r.h ? r.z1 + sg * off : s; if (roadAt(x, z, .5) || isWater(x, z) || nearNode(x, z, 14)) continue; const ry = r.h ? (sg > 0 ? Math.PI : 0) : (sg > 0 ? -Math.PI / 2 : Math.PI / 2); const k = srand();
      if (k < .3) G.props.bench.push([x, z, ry]); else if (k < .62) G.props.bin.push([x, z, ry]); else if (k < .74) G.props.hydrant.push([x, z, 0]); } }
  // ----- 거리 채우기: 먹자골목 테이블 · 포장마차 · 리어카 · X배너 · 맥주상자 / 큰길 정류장 · 표지판 · 따릉이 · 자판기 · 가판대 -----
  const P_ = G.props; const L2W = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
  const spot = (x, z, yaw, mode, p, inside) => MAP.spots.push({ x, z, yaw, mode, p: p == null ? .75 : p, inside: !!inside });
  for (const r of R_) { const L = r.h ? Math.abs(r.x2 - r.x1) : Math.abs(r.z2 - r.z1), s0 = r.h ? Math.min(r.x1, r.x2) : Math.min(r.z1, r.z2);
    for (let s = s0 + 10; s < s0 + L - 10; s += sr(5, 9)) for (const sg of [-1, 1]) { const at = (o) => [r.h ? s : r.x1 + sg * o, r.h ? r.z1 + sg * o : s]; const ry = r.h ? (sg > 0 ? Math.PI : 0) : (sg > 0 ? -Math.PI / 2 : Math.PI / 2);
      const [x, z] = at(r.w / 2 + 3.5); if (nearNode(x, z, 13) || isWater(x, z) || roadAt(x, z, .3)) continue; const a = areaAt(x, z), an = a && a.name || ''; const eat = an.indexOf('먹자') >= 0, town = eat || an === '잠실동' || an === '신천동' || an === '석촌동' || an === '송파동'; const k = srand();
      if (r.w <= 14 && eat) { // 먹자골목
        if (k < .42) { const tc = spick([0xe8742a, 0x2e7dd1, 0x2a9a4a, 0xd63a3a]); P_.table.push([x, z, ry, tc]); addCirc(x, z, .55, .8); for (const [lx, lz, ly] of [[-.72, 0, Math.PI / 2], [.72, 0, -Math.PI / 2]]) { const [sx, sz] = L2W(x, z, ry, lx, lz); spot(sx, sz, ry + ly, 'sit', .62); } }
        else if (k < .47) { const [tx, tz] = at(r.w / 2 + 3.2); P_.tent.push([tx, tz, ry]); addBox(tx - 1.6, tz - 1.6, tx + 1.6, tz + 1.6, 2.4); for (const lx of [-.9, .2, 1]) { const [sx, sz] = L2W(tx, tz, ry, lx, .25); spot(sx, sz, ry + Math.PI, 'sit', .7, true); } }
        else if (k < .52) { P_.cart.push([x, z, ry]); addCirc(x, z, .8, 1); const [vx, vz] = L2W(x, z, ry, 0, -.9); spot(vx, vz, ry, 'idle', .9); const [cx2, cz2] = L2W(x, z, ry, .4, 1.1); spot(cx2, cz2, ry + Math.PI, 'talk', .5); }
        else if (k < .66) { P_.xban.push([x + (r.h ? 0 : sg * .4), z + (r.h ? sg * .4 : 0), ry, spick([0xd61f2b, 0xf39c12, 0x2e86de, 0x8e44ad, 0x27ae60, 0xe056fd])]); }
        else if (k < .74) { P_.crate.push([x + (r.h ? 0 : sg * .3), z + (r.h ? sg * .3 : 0), ry + sr(-.3, .3)]); }
        else spot(x, z, ry + sr(-1, 1), pick(['phone', 'talk', 'idle']), .7); }
      else if (r.w <= 14 && town) { if (k < .08) P_.xban.push([x, z, ry, spick([0xd61f2b, 0xf39c12, 0x2e86de, 0x27ae60])]); else if (k < .2) spot(x, z, ry + sr(-1, 1), pick(['phone', 'idle', 'talk']), .5); else if (k < .14) P_.crate.push([x, z, ry]); }
      else if (r.w >= 20 && r.name !== '올림픽대교' && !(r.name === '송파대로' && s < -560) && r.name !== '올림픽대로') { // 큰길
        const [px, pz] = at(r.w / 2 + 1.2); const ii = Math.round(s / 7);
        if (ii % 34 === (sg > 0 ? 3 : 20)) { const [bx, bz] = at(r.w / 2 + 3.6); if (!roadAt(bx, bz, .2)) { P_.shelter.push([bx, bz, ry]); addBox(bx - (r.h ? 2 : .4), bz - (r.h ? .4 : 2), bx + (r.h ? 2 : .4), bz + (r.h ? .4 : 2), 2.6); sign('버스정류장 · ' + (r.name || ''), bx, 2.75, bz, 3.4, .45, ry, '#1f5fa8');
            for (const [lx, lz, m] of [[-1.1, 1.2, 'idle'], [.3, 1.4, 'phone'], [1.3, 1.1, 'idle'], [-.5, .1, 'sit'], [.8, .1, 'sit'], [-1.8, 1.6, 'talk']]) { const [sx, sz] = L2W(bx, bz, ry, lx, lz); spot(sx, sz, ry + (m === 'talk' ? sr(-2, 2) : 0), m, m === 'sit' ? .5 : .55, true); } } }
        else if (ii % 9 === 4) { P_[srand() < .5 ? 'signp' : 'signr'].push([px, pz, ry]); addCirc(px, pz, .12, 3); }
        else if (ii % 41 === 13 && town) { const [bx, bz] = at(r.w / 2 + 3.6); P_.bike.push([bx, bz, ry]); addBox(bx - (r.h ? 2.4 : .6), bz - (r.h ? .6 : 2.4), bx + (r.h ? 2.4 : .6), bz + (r.h ? .6 : 2.4), 1); }
        else if (ii % 37 === 7 && town) { const [bx, bz] = at(r.w / 2 + 4); P_.vend.push([bx, bz, ry]); addCirc(bx, bz, .7, 2); spot(...L2W(bx, bz, ry, 0, 1.1), ry + Math.PI, 'idle', .3); }
        else if (ii % 53 === 29 && town) { const [bx, bz] = at(r.w / 2 + 3.6); P_.kiosk.push([bx, bz, ry]); addCirc(bx, bz, 1.1, 2.5); spot(...L2W(bx, bz, ry, 0, 1.4), ry + Math.PI, 'talk', .5); }
        else if (k < .12) spot(...at(r.w / 2 + 3.3), ry + sr(-1.5, 1.5), pick(['phone', 'idle', 'talk']), .5); } } }
  // 광장 · 역 앞 · 호숫가 · 공원 입구: 무리 지어 서 있는 사람들
  for (const [x0, z0, x1, z1, n] of [[22, 20, 60, 44, 14], [-60, 20, -22, 44, 12], [22, -44, 60, -20, 10], [-60, -44, -22, -20, 10], [40, 12, 220, 20, 22], [-230, 186, 310, 196, 40], [850, 25, 950, 95, 22], [-930, -16, -800, -12, 14], [-130, 662, -50, 698, 6], [-380, 5, -300, 15, 10]]) {
    for (let i = 0; i < n; i++) { const x = sr(x0, x1), z = sr(z0, z1); if (roadAt(x, z, .5) || isWater(x, z)) continue; if (srand() < .45) { const a = sr(0, 6.28); for (let j = 0; j < 2 + (srand() < .4 ? 1 : 0); j++) { const b = a + j * 2.1; spot(x + Math.sin(b) * .7, z + Math.cos(b) * .7, b + Math.PI, 'talk', .8); } } else spot(x, z, sr(0, 6.28), pick(['idle', 'phone', 'idle']), .75); } }
  // 공사 라바콘 (5단지 재건축 · 길가 공사)
  for (let i = 0; i < 70; i++) { const x = sr(20, 415), z = srand() < .5 ? -13 : -545 + sr(0, 4); P_.cone.push([x, z, 0]); }
  for (let i = 0; i < 40; i++) { const r = spick(R_); if (r.w < 14) continue; const L = r.h ? Math.abs(r.x2 - r.x1) : Math.abs(r.z2 - r.z1); const s0 = (r.h ? Math.min(r.x1, r.x2) : Math.min(r.z1, r.z2)) + sr(20, L - 20); const sg = srand() < .5 ? -1 : 1; for (let j = 0; j < 5; j++) { const x = r.h ? s0 + j * 1.6 : r.x1 + sg * (r.w / 2 - .6), z = r.h ? r.z1 + sg * (r.w / 2 - .6) : s0 + j * 1.6; if (!nearNode(x, z, 20) && !isWater(x, z)) P_.cone.push([x, z, 0]); } }
  for (const n of MAP.nodes) { if (n.e.length < 3) continue; for (const e of n.e) { const dx = e.a === n ? e.dx : -e.dx, dz = e.a === n ? e.dz : -e.dz; const m2 = nodeMarginMap(n, e) + 1; for (const sg of [-1, 1]) { const off = e.r.w / 2 + .7; G.props.bollard.push([n.x + dx * m2 - dz * off * sg, n.z + dz * m2 + dx * off * sg, 0]); } } }
  // ----- 큰길 위 이정표 (파란 표지판) -----
  for (const [x, z, ry, a, b] of [[0, -220, 0, '↑ 잠실대교 · 강북', '올림픽대로 →'], [0, 240, Math.PI, '↑ 가락시장 · 성남', '← 석촌호수'], [-260, 0, -Math.PI / 2, '↑ 종합운동장 · 삼성동', '잠실새내역'], [520, 0, Math.PI / 2, '↑ 올림픽공원 · 천호동', '방이동 ↓'], [-640, -540, -Math.PI / 2, '↑ 성수 · 강남', '탄천주차장'], [640, -540, Math.PI / 2, '↑ 강동 · 하남', '올림픽대교 ←']]) {
    const r = roadAt(x, z); if (!r) continue; const half = r.w / 2; const along = Math.abs(Math.sin(ry)) > .5; for (const sg of [-1, 1]) { const px = along ? x : x + sg * (half + 1), pz = along ? z + sg * (half + 1) : z; solid(G.solid, .5, 8, .5, px, 4, pz, 0x7c858c); addCirc(px, pz, .4, 8); }
    solid(G.solid, along ? .5 : r.w + 2, .5, along ? r.w + 2 : .5, x, 7.8, z, 0x7c858c); const sx = (dx, dz) => [x + (along ? 0 : dx), z + (along ? dx : 0)];
    const [ax, az] = sx(-r.w * .2), [bx, bz] = sx(r.w * .22); sign(a, ax + (along ? Math.sin(ry) * .4 : 0), 6.2, az + (along ? 0 : Math.cos(ry) * .4), r.w * .44, 2.6, ry, '#1a4fa0'); sign(b, bx + (along ? Math.sin(ry) * .4 : 0), 6.2, bz + (along ? 0 : Math.cos(ry) * .4), r.w * .36, 2.6, ry, '#1a4fa0'); }
  // ----- 선거 현수막 (가로등 기둥마다) · 옥상 광고판 -----
  G.lamps.forEach(([x, z, ry], i) => { if (i % 3) return; const r = roadAt(x, z, 4); if (!r || r.name === '송파대로' && z < -560) return; sign(i % 6 ? '기호1번 차정만 · 신잠실 MICE' : '서울을 새롭게! 차정만', x, 5.2, z, .9, 2.4, ry + Math.PI / 2, i % 6 ? '#0d47a1' : '#c62828', '#ffffff'); });
  const ADS = [['바삭치킨 1588-0000', '#e67e22'], ['BLIP 콜라', '#c0392b'], ['롯데월드 야간개장', '#8e44ad'], ['잠실 레이븐스 우승!', '#1a237e'], ['신잠실 MICE 분양', '#00695c'], ['차정만 · 서울시장', '#0d47a1'], ['석촌건설 · 미래를 짓다', '#263238']];
  let ai = 0; for (const b of MAP.boxes) { if (b.tag || b.h < 10 || b.h > 40 || srand() > .07) continue; const ad = ADS[ai++ % ADS.length]; const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; for (const s of [-1, 1]) solid(G.solid, .3, 5, .3, x + s * 5, b.h + 2.5, z, 0x555555); solid(G.solid, 12, 5, .3, x, b.h + 5.5, z - .2, 0x333333); sign(ad[0], x, b.h + 5.5, z + .05, 11.4, 4.4, 0, ad[1]); sign(ad[0], x, b.h + 5.5, z - .45, 11.4, 4.4, Math.PI, ad[1]); }
  // 전봇대 + 전깃줄 (작은 길 · 골목 · 아주 서울)
  for (const r of R_) { if (r.w > 16) continue; const L = r.h ? Math.abs(r.x2 - r.x1) : Math.abs(r.z2 - r.z1), s0 = r.h ? Math.min(r.x1, r.x2) : Math.min(r.z1, r.z2); const off = r.w / 2 + .6; let prev = null;
    for (let s = s0 + 8; s < s0 + L - 4; s += 26) { const x = r.h ? s : r.x1 + off, z = r.h ? r.z1 + off : s; if (nearNode(x, z, 12) || isWater(x, z)) { prev = null; continue; }
      solid(G.solid, .34, 10, .34, x, 5, z, 0x8b8b85); solid(G.solid, r.h ? .2 : 2.4, .18, r.h ? 2.4 : .2, x, 9.2, z, 0x6b6b66); solid(G.solid, r.h ? .2 : 1.6, .14, r.h ? 1.6 : .2, x, 8.4, z, 0x6b6b66);
      const tr = new T.CylinderGeometry(.32, .32, .9, 8); tr.translate(x + (r.h ? 0 : .45), 7.6, z + (r.h ? .45 : 0)); G.solid.push(tint(tr, 0x9aa0a4)); addCirc(x, z, .25, 10);
      if (srand() < .35) sign(spick(['원룸 임대 010-****', '전단 금지', '불법주차 단속', 'CCTV 녹화중', '대출 상담']), x + (r.h ? 0 : -.2), 2.6, z + (r.h ? -.2 : 0), .9, .5, r.h ? Math.PI : -Math.PI / 2, '#f5f5f5', '#222');
      if (prev) for (const [dy, dw] of [[9.25, -1], [9.25, 1], [8.45, 0], [9.6, 0]]) { const len = r.h ? x - prev[0] : z - prev[1]; const sag = new T.BoxGeometry(r.h ? len : .04, .04, r.h ? .04 : len); sag.translate(r.h ? (x + prev[0]) / 2 : x + dw * .9, dy - .25, r.h ? z + dw * .9 : (z + prev[1]) / 2); G.dark.push(tint(sag, 0x111111)); }
      prev = [x, z]; } }
  // 골목 오토바이 · 쓰레기봉투 · 화분
  for (const r of R_) { if (r.w > 14) continue; const L = r.h ? Math.abs(r.x2 - r.x1) : Math.abs(r.z2 - r.z1), s0 = r.h ? Math.min(r.x1, r.x2) : Math.min(r.z1, r.z2);
    for (let s = s0 + 12; s < s0 + L - 12; s += sr(6, 14)) { const sg = srand() < .5 ? -1 : 1, off = r.w / 2 + sr(1, 2.6); const x = r.h ? s : r.x1 + sg * off, z = r.h ? r.z1 + sg * off : s; if (nearNode(x, z, 12)) continue; const k = srand();
      if (k < .25) { const yaw = r.h ? 0 : Math.PI / 2; const c = spick([0xd35400, 0xecf0f1, 0x2c3e50, 0xc0392b]); for (const p of [boxGeo(.5, .5, 1.5, 0, .55, 0, c), boxGeo(.3, .7, .3, 0, 1, .55, 0x333333), boxGeo(.6, .5, .5, 0, 1.05, -.45, k < .12 ? 0xe74c3c : 0x2d2d2d), boxGeo(.7, .06, .06, 0, 1.35, .6, 0x222222)]) { p.rotateY(yaw); p.translate(x, 0, z); G.cars.push(p); } addCirc(x, z, .5, 1.2); }
      else if (k < .45) { for (let i = 0; i < rint(2, 5); i++) { const b = new T.SphereGeometry(sr(.3, .45), 6, 4); b.scale(1, 1.2, 1); b.translate(x + sr(-.6, .6), .35, z + sr(-.6, .6)); G.solid.push(tint(b, spick([0xf5f5f5, 0xe8e8d0, 0x5dade2]))); } }
      else if (k < .6) { const pot = new T.CylinderGeometry(.35, .28, .55, 8); pot.translate(x, .28, z); G.solid.push(tint(pot, 0x8e5a3a)); const pl = new T.IcosahedronGeometry(.5, 0); pl.translate(x, .9, z); G.solid.push(tint(pl, 0x4f8a3a)); }
      else if (k < .68) { solid(G.solid, 1.2, .9, .8, x, .45, z, 0x1e6fb8); solid(G.solid, 1.25, .1, .85, x, .95, z, 0x155a96); } } }
  // 빌라 골목에 세워둔 차
  for (const r of R_) { if (r.w > 12) continue; const L = r.h ? Math.abs(r.x2 - r.x1) : Math.abs(r.z2 - r.z1), s0 = r.h ? Math.min(r.x1, r.x2) : Math.min(r.z1, r.z2); for (let s = s0 + 20; s < s0 + L - 20; s += 5.5) { if (srand() > .45) continue; const off = r.w / 2 - 1.2; const x = r.h ? s : r.x1 + off, z = r.h ? r.z1 + off : s; if (nearNode(x, z, 18)) continue; parkedCar(x, z, r.h ? Math.PI / 2 : 0); } }
  // 종합운동장 · 롯데몰 주차장 차
  for (let x = -1030; x < -790; x += 3.2) for (const z of [-510, -490, -30]) if (srand() < .5) parkedCar(x, z, z < -500 ? 0 : Math.PI);
  // ----- 메시 만들기 (같은 재질끼리 합쳐서) -----
  // 320m 칸마다 따로 합쳐요 → 화면 밖 칸은 안 그려서 빨라요
  const add = (arr, m, opt) => { if (!arr.length) return null; const tiles = new Map(); for (const g of arr) { if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere; const k = s.radius > 260 ? 'big' : Math.floor(s.center.x / 320) + ',' + Math.floor(s.center.z / 320); let a = tiles.get(k); if (!a) tiles.set(k, a = []); a.push(g); }
    let mesh = null; for (const a of tiles.values()) { mesh = new T.Mesh(mergeGeos(a), m); mesh.receiveShadow = true; mesh.castShadow = !!(opt && opt.cast); mesh.matrixAutoUpdate = false; mesh.updateMatrix(); scene.add(mesh); } return mesh; };
  add(G.walk, new T.MeshLambertMaterial({ map: TEX.base, vertexColors: true }));
  add(G.brick, new T.MeshLambertMaterial({ map: TEX.brick, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -.5, polygonOffsetUnits: -2 }));
  add(G.slab, new T.MeshLambertMaterial({ map: TEX.slab, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -.8, polygonOffsetUnits: -4 }));
  add(G.cars, new T.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x333333 }), { cast: true });
  buildProps();
  add(G.road, new T.MeshLambertMaterial({ map: TEX.road, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6 }));
  add(G.grass, new T.MeshLambertMaterial({ map: TEX.grass, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -8 }));
  add(G.lot, new T.MeshLambertMaterial({ map: TEX.lot, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -10 }));
  add(G.track, new T.MeshLambertMaterial({ map: TEX.track, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -10 }));
  add(G.line, new T.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -14 }));
  add(G.yline, new T.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -14 }));
  MAP.wmats = {}; for (const k in G.b) { const [kind, vi] = k.split(':'); const m = facadeTex(kind, +vi); MAP.wmats[k] = m;
    // 창문 그림 상자는 160m 칸마다 따로 — 가까운 칸은 숨기고 입체 건물(map3d.js)로 바꿔요
    const tiles = new Map(); for (const g of G.b[k]) { g.computeBoundingSphere(); const c = g.boundingSphere.center; const tk = Math.floor(c.x / D3.T) + ',' + Math.floor(c.z / D3.T); let a = tiles.get(tk); if (!a) tiles.set(tk, a = []); a.push(g); }
    for (const [tk, a] of tiles) { const mesh = new T.Mesh(mergeGeos(a), m); mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; scene.add(mesh); let L = D3.fac.get(tk); if (!L) D3.fac.set(tk, L = []); L.push(mesh); } }
  if (!MAP.wmats['office:0']) MAP.wmats['office:0'] = facadeTex('office', 0); if (G.tower) add(G.tower, MAP.wmats['office:0'], { cast: true });
  add(G.roof, new T.MeshLambertMaterial({ vertexColors: true }));
  add(G.solid, new T.MeshLambertMaterial({ vertexColors: true }), { cast: true });
  add(G.white, new T.MeshLambertMaterial({ vertexColors: true }), { cast: true });
  add(G.dark, new T.MeshLambertMaterial({ vertexColors: true }));
  add(G.glass, new T.MeshLambertMaterial({ vertexColors: true, color: 0x9ccfe8, transparent: true, opacity: .8, emissive: 0x112233 }));
  ATLAS.tex = new T.CanvasTexture(ATLAS.c); ATLAS.tex.encoding = T.sRGBEncoding; ATLAS.tex.anisotropy = 8;
  MAP.signMat = new T.MeshLambertMaterial({ map: ATLAS.tex, vertexColors: true, emissive: new T.Color(0xffffff), emissiveMap: ATLAS.tex, emissiveIntensity: .15, side: T.FrontSide, alphaTest: .45 });
  add(SIGNGEO, MAP.signMat); shopSignMeshes(add);
  // 물 (한강 · 호수)
  const river = new T.Mesh(new T.PlaneGeometry(6000, 2600), new T.MeshLambertMaterial({ map: TEX.water, transparent: true, opacity: .93 })); river.rotation.x = -Math.PI / 2; river.position.set(0, WATER_Y, -1900); TEX.water.repeat.set(60, 26); scene.add(river); MAP.riverMesh = river;
  add(G.water, new T.MeshLambertMaterial({ map: TEX.water, vertexColors: true, transparent: true, opacity: .92 }));
  // 나무 · 가로등 (인스턴스로 한 번에)
  const TR = G.trees.length; const trunk = new T.InstancedMesh(new T.CylinderGeometry(.18, .28, 3, 5), mat(0x6b4a2f), TR), crown = new T.InstancedMesh(new T.IcosahedronGeometry(2.2, 0), mat(0x3f7a35, { flatShading: true }), TR);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), s3 = new T.Vector3(), p3 = new T.Vector3(); const col = new T.Color();
  G.trees.forEach(([x, z, s], i) => { m4.compose(p3.set(x, 1.5 * s, z), q.identity(), s3.set(s, s, s)); trunk.setMatrixAt(i, m4); m4.compose(p3.set(x, 3.9 * s, z), q.setFromAxisAngle(new T.Vector3(0, 1, 0), i), s3.set(s * 1.1, s * 1.25, s * 1.1)); crown.setMatrixAt(i, m4); crown.setColorAt(i, col.setHSL(.27 + (i % 7) * .012, .45, .28 + (i % 5) * .03)); });
  crown.castShadow = trunk.castShadow = true; scene.add(trunk); scene.add(crown);
  const LN = G.lamps.length; const pole = new T.InstancedMesh(new T.CylinderGeometry(.12, .16, 7, 5), mat(0x5b5f63), LN), head = new T.InstancedMesh(new T.BoxGeometry(1.6, .25, .5), new T.MeshLambertMaterial({ color: 0x555555, emissive: 0xffe6a8, emissiveIntensity: 0 }), LN);
  G.lamps.forEach(([x, z, ry], i) => { m4.compose(p3.set(x, 3.5, z), q.identity(), s3.set(1, 1, 1)); pole.setMatrixAt(i, m4); q.setFromAxisAngle(new T.Vector3(0, 1, 0), ry); m4.compose(p3.set(x + Math.cos(ry) * .7, 7, z - Math.sin(ry) * .7), q, s3.set(1, 1, 1)); head.setMatrixAt(i, m4); });
  scene.add(pole); scene.add(head); MAP.lampHead = head;
  // 지도 경계 (보이지 않는 벽)
  addBox(-1200, -1600, -1150, 800, 99, 'edge'); addBox(1150, -1600, 1200, 800, 99, 'edge'); addBox(-1200, 780, 1200, 830, 99, 'edge'); addBox(-1200, -1560, 1200, -1500, 99, 'edge');
  buildMinimapImage();
}

/* ---------- 지도 이미지 (미니맵 · 큰 지도) ---------- */
const MM = { c: null, s: 0.5 }; // 1px = 2m
function buildMinimapImage() {
  const W = Math.ceil((MAP.X1 - MAP.X0) * MM.s), H = Math.ceil((780 + 1100) * MM.s); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); MM.c = c; MM.z0 = -1100;
  const X = x => (x - MAP.X0) * MM.s, Z = z => (z - MM.z0) * MM.s;
  g.fillStyle = '#5b6a52'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#2f6a8a'; g.fillRect(0, 0, W, Z(-600));
  g.fillStyle = '#4d7f3c'; g.fillRect(X(845), Z(-325), X(1150) - X(845), Z(780) - Z(-325)); g.fillRect(0, Z(-600), W, Z(-555) - Z(-600));
  for (const w of MAP.water) if (!w.river) { g.fillStyle = '#3c7fa3'; g.fillRect(X(w.x0), Z(w.z0), X(w.x1) - X(w.x0), Z(w.z1) - Z(w.z0)); }
  g.fillStyle = '#9b9b95'; for (const b of MAP.boxes) { if (b.tag === 'edge' || b.tag === 'rail' || b.h < 3) continue; g.fillRect(X(b.x0), Z(b.z0), Math.max(1, X(b.x1) - X(b.x0)), Math.max(1, Z(b.z1) - Z(b.z0))); }
  g.fillStyle = '#222'; for (const r of R_) { const hw = r.w / 2; if (r.h) g.fillRect(X(Math.min(r.x1, r.x2)), Z(r.z1 - hw), X(Math.max(r.x1, r.x2)) - X(Math.min(r.x1, r.x2)), r.w * MM.s); else g.fillRect(X(r.x1 - hw), Z(Math.min(r.z1, r.z2)), r.w * MM.s, Z(Math.max(r.z1, r.z2)) - Z(Math.min(r.z1, r.z2))); }
  g.fillStyle = '#f4c542'; g.beginPath(); g.arc(X(150), Z(92), 6, 0, 7); g.fill();
  g.font = "bold 13px 'Noto Sans KR',sans-serif"; g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.85)';
  for (const [n, x, z] of [['한강', 0, -900], ['잠실종합운동장', -905, -200], ['석촌호수', 140, 270], ['올림픽공원', 1000, 250], ['롯데월드타워', 150, 150], ['주공5단지', 220, -300], ['파크리오', 630, -300], ['새내 먹자골목', -600, 120], ['방이동', 620, 230], ['석촌동', -300, 520], ['송파동', 450, 620], ['잠실대교', 60, -1000], ['올림픽대교', 1000, -700]]) g.fillText(n, X(x), Z(z));
}
function drawMinimap(ctx, px, pz, yaw, blips, scale, size) {
  const S = size || ctx.canvas.width, sc = scale || 1.6; ctx.save(); ctx.fillStyle = '#5b6a52'; ctx.fillRect(0, 0, S, S); ctx.translate(S / 2, S / 2); ctx.rotate(yaw); ctx.scale(sc, sc);
  ctx.drawImage(MM.c, -(px - MAP.X0) * MM.s, -(pz - MM.z0) * MM.s); ctx.restore();
  // 표시 (미션 · 상점 · 적 · 경찰)
  for (const b of blips) { let dx = (b.x - px) * MM.s * sc, dz = (b.z - pz) * MM.s * sc; const c = Math.cos(yaw), s = Math.sin(yaw); let rx = dx * c - dz * s, rz = dx * s + dz * c; const R = S / 2 - 10, d = Math.hypot(rx, rz), edge = d > R; if (edge) { if (!b.edge) continue; rx *= R / d; rz *= R / d; }
    ctx.save(); ctx.translate(S / 2 + rx, S / 2 + rz); ctx.fillStyle = b.c; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
    if (b.t === 'dot') { ctx.beginPath(); ctx.arc(0, 0, b.r || 5, 0, 7); ctx.fill(); ctx.stroke(); } else { ctx.font = `${b.r || 22}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.t, 0, 0); } ctx.restore(); }
  // 나 (화살표)
  ctx.save(); ctx.translate(S / 2, S / 2); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(8, 9); ctx.lineTo(0, 4); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  // 북쪽 표시
  ctx.save(); ctx.translate(S / 2 + Math.sin(yaw) * (S / 2 - 14), S / 2 - Math.cos(yaw) * (S / 2 - 14)); ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.strokeText('N', 0, 0); ctx.fillText('N', 0, 0); ctx.restore();
}
