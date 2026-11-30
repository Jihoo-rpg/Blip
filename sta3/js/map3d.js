'use strict';
/* ===================== 가까운 건물은 진짜 입체로 =====================
   멀리 있는 건물: 창문을 그린 상자(가벼움).  가까운 건물(반경 안): 기둥 · 층마다 턱 · 들어간 창문 · 창틀 · 유리 ·
   아파트 발코니 슬래브와 난간 · 실외기 · 1층 유리 가게 · 간판 박스를 도형으로 직접 만들어요.
   160m 칸 단위로, 가까워지면 한 칸씩 만들고 멀어지면 버려요. */
const BLD = [];      // facadeBox 기록 {x0,z0,x1,z1,y0,h,key}
const SHOPB = [];    // 1층 가게 띠
const D3 = { T: 160, R: MOBILE ? 210 : 380, tiles: new Map(), fac: new Map(), mats: null, t: 0, busy: false };
const _col = new T.Color(); const d3shade = (c, k) => '#' + new T.Color(c).multiplyScalar(k).getHexString();
// 아주 빠른 상자 · 사각형 쌓기 (BoxGeometry 대신 배열에 바로)
function DB() { return { p: [], n: [], c: [], u: [] }; }
function dbFace(b, a, bb, c, d, nx, ny, nz, col) { _col.set(col); const r = _col.r, g = _col.g, bl = _col.b; const ax = Math.abs(nx) > .5 ? 2 : Math.abs(nz) > .5 ? 0 : -1; for (const v of [a, bb, c, a, c, d]) { b.p.push(v[0], v[1], v[2]); b.n.push(nx, ny, nz); b.c.push(r, g, bl); if (ax >= 0) b.u.push(v[ax] * .5, v[1] * .5); else b.u.push(v[0] * .5, v[2] * .5); } }
// 축 정렬 상자. skip 비트: 1 -x, 2 +x, 4 -y, 8 +y, 16 -z, 32 +z
function dbBox(b, x0, y0, z0, x1, y1, z1, col, skip) { skip = skip || 0;
  if (!(skip & 2)) dbFace(b, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 1, 0, 0, col);
  if (!(skip & 1)) dbFace(b, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], -1, 0, 0, col);
  if (!(skip & 8)) dbFace(b, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 0, 1, 0, col);
  if (!(skip & 4)) dbFace(b, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0, -1, 0, col);
  if (!(skip & 32)) dbFace(b, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0, 0, 1, col);
  if (!(skip & 16)) dbFace(b, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0, 0, -1, col); }
function dbGeo(b) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); if (b.u && b.u.length) g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.computeBoundingSphere(); return g; }

/* 건물 한 면의 좌표계: u(면을 따라) · y(위) · o(밖으로 나온 거리) */
function sideOf(B, k) { // k: 0 +z, 1 -z, 2 +x, 3 -x
  if (k < 2) { const s = k ? -1 : 1, f = k ? B.z0 : B.z1; return { a0: B.x0, a1: B.x1, L: B.x1 - B.x0, box(bf, u0, y0, o0, u1, y1, o1, col, sk) { const za = f + s * o0, zb = f + s * o1; dbBox(bf, u0, y0, Math.min(za, zb), u1, y1, Math.max(za, zb), col, (sk || 0) | (s > 0 ? 16 : 32)); }, quad(bf, u0, y0, u1, y1, o, col) { const z = f + s * o; if (s > 0) dbFace(bf, [u0, y0, z], [u1, y0, z], [u1, y1, z], [u0, y1, z], 0, 0, 1, col); else dbFace(bf, [u1, y0, z], [u0, y0, z], [u0, y1, z], [u1, y1, z], 0, 0, -1, col); } }; }
  const s = k === 2 ? 1 : -1, f = k === 2 ? B.x1 : B.x0; return { a0: B.z0, a1: B.z1, L: B.z1 - B.z0, box(bf, u0, y0, o0, u1, y1, o1, col, sk) { const xa = f + s * o0, xb = f + s * o1; dbBox(bf, Math.min(xa, xb), y0, u0, Math.max(xa, xb), y1, u1, col, (sk || 0) | (s > 0 ? 1 : 2)); }, quad(bf, u0, y0, u1, y1, o, col) { const x = f + s * o; if (s > 0) dbFace(bf, [x, y0, u1], [x, y0, u0], [x, y1, u0], [x, y1, u1], 1, 0, 0, col); else dbFace(bf, [x, y0, u0], [x, y0, u1], [x, y1, u1], [x, y1, u0], -1, 0, 0, col); } };
}
const GLASS_LIT = ['#c9d3da', '#d6d0c4', '#bfcad2', '#e0d8c8', '#d9cfc0'];
// 창문 하나: 창틀(튀어나옴) + 유리(밤엔 일부 불 켜짐) + 아래 창턱
function win(S, P, u, y, w, h, frame, glassC, sill) { S.box(P.solid, u - w / 2 - .12, y - .12, 0, u + w / 2 + .12, y + h + .12, .09, frame, 4);
  const lit = Math.random() < .38; S.quad(lit ? P.lit : P.glass, u - w / 2, y, u + w / 2, y + h, .095, lit ? pick(GLASS_LIT) : glassC);
  if (h > 1) S.box(P.solid, u - .03, y, .08, u + .03, y + h, .11, frame, 4); // 가운데 창살
  if (sill !== false) S.box(P.solid, u - w / 2 - .2, y - .2, 0, u + w / 2 + .2, y - .1, .24, sill || frame); }

/* 건물 하나를 입체로 */
function detailBuilding(B, P) {
  const [kind, vis] = B.key.split(':'); const vi = +vis; const pal = (FACADE[kind] || FACADE.hotel)[vi] || {}; const r = mulberry(Math.floor(B.x0 * 31 + B.z0 * 17));
  const h = B.h, W = B.x1 - B.x0, D = B.z1 - B.z0, long0 = W >= D; const hasShop = SHOPB.some(s => Math.abs(s.x0 + .06 - B.x0) < .2 && Math.abs(s.z0 + .06 - B.z0) < .2);
  const wallC = kind === 'office' && pal.style === 'glass' ? pal.glass[0] : pal.wall || '#cfc8b8', band = pal.band || d3shade(wallC, .85), frame = pal.frame || '#eeeeee', glassC = (pal.glass && pal.glass[0]) || '#4a5a66', acc = pal.acc || '#2f6fa8';
  // 몸체 (윗면 · 아랫면 없이)
  const WB = pal.style === 'brick' ? P.brick : pal.style === 'tile' ? P.tile : P.wall; dbBox(WB, B.x0 + .02, B.y0, B.z0 + .02, B.x1 - .02, B.y0 + h, B.z1 - .02, pal.style === 'brick' ? d3shade(wallC, 1.25) : wallC, 12);
  const floorH = CELL[kind] ? CELL[kind][1] : 3; const nF = Math.max(1, Math.round(h / floorH));
  for (let k = 0; k < 4; k++) { const S = sideOf(B, k); const L = S.L; if (L < 3) continue; const isLong = (k < 2) === long0;
    if (kind === 'apt' && isLong) { // 판상형 아파트 앞뒤: 층마다 발코니 슬래브 · 난간벽 · 확장 유리 · 세대 칸막이
      const unit = 3.6, n = Math.max(1, Math.floor((L - .4) / unit)), u0 = S.a0 + (L - n * unit) / 2;
      for (let f = 1; f < nF; f++) { const y = f * 2.9; S.box(P.solid, S.a0 + .1, y - .1, 0, S.a1 - .1, y + .12, 1.3, frame, 0);
        S.box(P.wall2, S.a0 + .15, y + .12, 1.12, S.a1 - .15, y + .95, 1.28, f % 2 ? band : wallC, 4);
        for (let i = 0; i < n; i++) { const ua = u0 + i * unit; const lit = r() < .36; S.quad(lit ? P.lit : P.glass, ua + .12, y + .95, ua + unit - .12, y + 2.7, 1.18, lit ? pick(GLASS_LIT) : (r() < .5 ? glassC : pal.glass[1] || glassC));
          S.box(P.solid, ua - .1, y + .12, 0, ua + .1, y + 2.8, 1.3, wallC, 4); S.box(P.solid, ua + unit / 2 - .03, y + .95, 1.14, ua + unit / 2 + .03, y + 2.7, 1.24, frame, 4);
          if (r() < .18) S.box(P.solid, ua + .5, y + .12, 1.3, ua + 1.3, y + .7, 1.65, '#e8e8e4', 4); } // 실외기
        S.box(P.solid, S.a1 - .1 - .2, y + .12, 0, S.a1 - .1, y + 2.8, 1.3, wallC, 4); }
      S.box(P.wall2, S.a0, 0, 0, S.a1, 2.6, .25, '#7a7a76', 0); } // 1층 필로티 기둥 띠
    else if (kind === 'old' && isLong) { // 주공 아파트: 열린 발코니 · 쇠 난간 · 안쪽 창문
      const unit = 3.6, n = Math.max(1, Math.floor((L - .4) / unit)), u0 = S.a0 + (L - n * unit) / 2;
      for (let f = 0; f < nF; f++) { const y = f * 2.8 + (f ? 0 : .3); for (let i = 0; i < n; i++) { const ua = u0 + i * unit; win(S, P, ua + unit * .5, y + .5, unit * .62, 1.7, frame, glassC, false); }
        if (f > 0) { S.box(P.solid, S.a0 + .1, y - .08, 0, S.a1 - .1, y + .1, 1.1, band, 0); S.box(P.solid, S.a0 + .1, y + .95, .98, S.a1 - .1, y + 1.03, 1.1, acc, 0); S.box(P.dark, S.a0 + .12, y + .1, 1.02, S.a1 - .12, y + .95, 1.05, acc, 4); for (let i = 0; i <= n; i++) S.box(P.solid, u0 + i * unit - .12, y + .1, 0, u0 + i * unit + .12, y + 2.7, 1.1, wallC, 4); } } }
    else if (kind === 'office') { // 커튼월: 세로 멀리언 · 층마다 스팬드럴 띠 · 칸마다 유리
      const bay = pal.style === 'fins' ? 1.4 : 1.6, n = Math.max(1, Math.round(L / bay)), bw = L / n; const fl = 3.7, nf = Math.floor(h / fl);
      for (let f = 0; f < nf; f++) { const y = f * fl; S.box(P.solid, S.a0, y, 0, S.a1, y + (pal.style === 'glass' ? .25 : .9), pal.style === 'glass' ? .12 : .18, pal.style === 'glass' ? frame : (pal.wall || frame), 4);
        if (pal.style !== 'glass' || 1) for (let i = 0; i < n; i++) { if (r() < .22) S.quad(P.lit, S.a0 + i * bw + .05, y + .9, S.a0 + (i + 1) * bw - .05, y + fl - .1, .03, pick(GLASS_LIT)); else if (pal.style !== 'glass') S.quad(P.glass, S.a0 + i * bw + .05, y + .9, S.a0 + (i + 1) * bw - .05, y + fl - .1, .03, r() < .5 ? glassC : pal.glass[1]); } }
      for (let i = 0; i <= n; i++) { const u = S.a0 + i * bw; S.box(P.solid, u - .06, 0, 0, u + .06, h, pal.style === 'fins' ? .55 : .16, frame, 4); } }
    else { // 빌라 · 호텔 · 상가 · 주공 옆면 · 아파트 옆면: 들어간 창문 + 층 턱
      const fh = kind === 'villa' ? 2.9 : kind === 'hotel' ? 3.3 : floorH; const step = kind === 'villa' ? 3.8 : kind === 'hotel' ? 4 : 3.6; const ww = kind === 'hotel' ? 2.4 : kind === 'villa' ? 1.6 : 1.4, wh = kind === 'hotel' ? 1.8 : 1.4;
      const n = Math.max(1, Math.floor((L - 1) / step)), u0 = S.a0 + (L - n * step) / 2 + step / 2; const nf = Math.max(1, Math.floor(h / fh));
      const side = !isLong && (kind === 'apt' || kind === 'old'); const cols = side ? [S.a0 + L * .22, S.a1 - L * .22] : null;
      for (let f = (hasShop ? 1 : 0); f < nf; f++) { const y = f * fh; if (kind === 'hotel' || kind === 'villa' && f > 0) S.box(P.solid, S.a0 - .05, y - .05, 0, S.a1 + .05, y + .18, kind === 'hotel' ? .3 : .16, kind === 'villa' ? frame : band, 0);
        for (const u of (cols || Array.from({ length: n }, (_, i) => u0 + i * step))) { if (side && kind === 'apt' && f === 0) continue; win(S, P, u, y + .9, side ? .9 : ww, side ? 1.1 : wh, frame, glassC);
          if (kind === 'villa' && f > 0 && r() < .16) { S.box(P.solid, u - 1.3, y - .05, 0, u + 1.3, y + .12, 1, frame, 0); S.box(P.dark, u - 1.3, y + .12, .92, u + 1.3, y + 1, .98, '#2b2b2b', 4); } // 작은 발코니
          if (kind === 'villa' && r() < .14) S.box(P.solid, u + ww / 2 + .3, y + .5, 0, u + ww / 2 + 1.1, y + 1.1, .4, '#e8e8e4', 4); } } // 실외기
      if (kind === 'villa' && L > 8 && !hasShop && r() < .5) { const u = S.a0 + L * .5; S.box(P.dark, u - .7, 0, -.02, u + .7, 2.2, .05, '#3a2a1f', 4); S.box(P.solid, u - 1, 2.25, 0, u + 1, 2.4, .9, frame, 0); } } // 현관
    // 1층 가게: 유리 진열창 · 문 · 기둥 · 처마 띠
    if (hasShop) { const n = Math.max(1, Math.round(L / 4.2)), bw = L / n; S.box(P.solid, S.a0 - .1, 3.15, 0, S.a1 + .1, 3.6, .45, d3shade(wallC, .8), 0); S.box(P.dark, S.a0, 0, 0, S.a1, .45, .12, '#3a3a3a', 4);
      for (let i = 0; i < n; i++) { const a = S.a0 + i * bw; const lit = r() < .7; S.quad(lit ? P.lit : P.glass, a + .2, .45, a + bw - .2, 3.1, .06, lit ? pick(['#5f6d76', '#56656f', '#6a6458', '#4f6470']) : '#2c363d'); if (r() < .45) S.box(P.dark, a + bw * .55, 0, .02, a + bw * .55 + 1.1, 2.4, .08, '#5a5a5a', 4); }
      for (let i = 0; i <= n; i++) S.box(P.solid, S.a0 + i * bw - .1, 0, 0, S.a0 + i * bw + .1, 3.15, .14, '#2b2b2b', 4); }
  }
}
/* ---------- 칸(160m) 단위로 만들고 · 보여주고 · 버리기 ---------- */
// 건물 재질: 문 구멍(스텐실 1) 자리는 그리지 않아요 → 열린 문으로 실내가 보임
const STENCIL_HOLE = { stencilWrite: true, stencilWriteMask: 0, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc };
function d3Mats() { if (D3.mats) return D3.mats; const L = o => new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, STENCIL_HOLE, o));
  const tx = (draw, n) => { const t = canvasTex(256, 256, draw); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
  const plaster = tx((g, w, h) => { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = 200 + Math.random() * 55 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } for (let i = 0; i < 14; i++) { const x = Math.random() * w; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(90,85,80,.12)'); gr.addColorStop(1, 'rgba(90,85,80,0)'); g.fillStyle = gr; g.fillRect(x, 0, 3 + Math.random() * 8, h * Math.random()); } g.strokeStyle = 'rgba(0,0,0,.06)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); });
  const brick = tx((g, w, h) => { g.fillStyle = '#c8c0b8'; g.fillRect(0, 0, w, h); const bh = h / 14, bw = w / 4; for (let r = 0; r < 14; r++) for (let i = -1; i < 5; i++) { const x = i * bw + (r % 2 ? bw / 2 : 0); const v = 210 + Math.random() * 45 | 0, k = Math.random() * 25 | 0; g.fillStyle = `rgb(${v},${v - k},${v - k * 1.3 | 0})`; g.fillRect(x + 1.5, r * bh + 1.5, bw - 3, bh - 3); } for (let i = 0; i < 2500; i++) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } });
  const tile = tx((g, w, h) => { g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * w / 8, 0); g.lineTo(i * w / 8, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); } for (let i = 0; i < 2000; i++) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } });
  D3.mats = { wall: L({ map: plaster }), brick: L({ map: brick }), tile: L({ map: tile }), wall2: L({ map: plaster }), solid: L(), dark: L(), glass: new T.MeshPhongMaterial({ ...STENCIL_HOLE, vertexColors: true, emissive: 0x0a1018, shininess: 120, specular: 0x8899aa }), lit: L({ emissive: 0xffd9a0, emissiveIntensity: 0 }) }; return D3.mats; }
function d3Build(key) { const P = { wall: DB(), brick: DB(), tile: DB(), wall2: DB(), solid: DB(), dark: DB(), glass: DB(), lit: DB() }; const [tx, tz] = key.split(',').map(Number);
  for (const B of BLD) { const cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2; if (Math.floor(cx / D3.T) !== tx || Math.floor(cz / D3.T) !== tz) continue; detailBuilding(B, P); }
  const M = d3Mats(), grp = new T.Group(); for (const k in P) { if (!P[k].p.length) continue; const m = new T.Mesh(dbGeo(P[k]), M[k]); m.castShadow = k === 'wall' || k === 'brick' || k === 'tile' || k === 'solid'; m.receiveShadow = true; m.matrixAutoUpdate = false; grp.add(m); } scene.add(grp); return grp; }
function d3Update(px, pz, force) {
  D3.t -= 1; if (D3.t > 0 && !force) return; D3.t = 8; const R = D3.R, T0 = D3.T; const want = new Set();
  for (let i = Math.floor((px - R) / T0); i <= Math.floor((px + R) / T0); i++) for (let j = Math.floor((pz - R) / T0); j <= Math.floor((pz + R) / T0); j++) { const cx = (i + .5) * T0, cz = (j + .5) * T0; if (Math.hypot(cx - px, cz - pz) < R + T0 * .5) want.add(i + ',' + j); }
  // 없앨 칸 (조금 더 멀어지면)
  for (const [k, g] of D3.tiles) { if (want.has(k)) continue; const [i, j] = k.split(',').map(Number); if (Math.hypot((i + .5) * T0 - px, (j + .5) * T0 - pz) < R + T0 * 1.2) continue; scene.remove(g); g.children.forEach(m => m.geometry.dispose()); D3.tiles.delete(k); setFac(k, true); }
  // 만들 칸 (가까운 것부터, 한 번에 하나 — 끊김 방지)
  let best = null, bd = 1e9; for (const k of want) { if (D3.tiles.has(k)) continue; const [i, j] = k.split(',').map(Number); const d = Math.hypot((i + .5) * T0 - px, (j + .5) * T0 - pz); if (d < bd) { bd = d; best = k; } }
  const n = force ? 99 : 1; let made = 0; while (best && made < n) { D3.tiles.set(best, d3Build(best)); setFac(best, false); made++; if (!force) break; best = null; bd = 1e9; for (const k of want) { if (D3.tiles.has(k)) continue; const [i, j] = k.split(',').map(Number); const d = Math.hypot((i + .5) * T0 - px, (j + .5) * T0 - pz); if (d < bd) { bd = d; best = k; } } }
}
function setFac(k, vis) { const L = D3.fac.get(k); if (L) for (const m of L) m.visible = vis; }
