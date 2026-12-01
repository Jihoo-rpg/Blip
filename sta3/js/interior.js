'use strict';
/* ===================== 실내 (모든 건물에 들어가요) =====================
   건물마다 문(노란 화살표)이 있고, 걸어 들어가면 그 건물에 맞는 실내가 만들어져요.
   실내는 지도 밖 먼 곳(7000, 7000)에 지어지고, 나오면 원래 문 앞으로 돌아와요. */
const DOORS = [];
const INT = { active: false, door: null, grp: null, boxes: [], chars: [], exit: null, acts: [], ox: 7000, oz: 7000, cool: 0, marks: [] };
const SHOPTYPE = { 'GS25': 'store', 'CU': 'store', '세븐일레븐': 'store', '편의점': 'store', '올리브영': 'store', '다이소': 'store', 'BBQ 치킨': 'chicken', '교촌치킨': 'chicken', '국밥': 'rest', '호프': 'hof', '삼겹살': 'grill', '떡볶이': 'snack', '김밥천국': 'snack', '족발 보쌈': 'rest', '곱창': 'grill', '횟집': 'rest', '마라탕': 'rest',
  '파리바게뜨': 'cafe', '스타벅스': 'cafe', '이디야커피': 'cafe', '약국': 'pharmacy', '병원': 'clinic', 'PC방': 'pc', '노래방': 'karaoke', '은행': 'bank', '미용실': 'salon', '부동산': 'shop', '휴대폰': 'shop', '안경': 'shop', '코인빨래': 'laundry', '태권도': 'dojang', '당구장': 'billiards' };
function addDoor(x, z, ry, type, name) { DOORS.push({ x, z, ry, type, name }); }
// 건물 문 정하기 (지도 만든 뒤 한 번): 가게 없는 건물은 길 쪽 면 가운데에 문
function initDoors() {
  const DG = [];
  for (const B of BLD) { if (SHOPB.some(s => Math.abs(s.x0 + .06 - B.x0) < .2 && Math.abs(s.z0 + .06 - B.z0) < .2)) continue; const [kind] = B.key.split(':'); if (B.h < 5) continue;
    const cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2; const faces = [[cx, B.z1, 0], [cx, B.z0, Math.PI], [B.x1, cz, Math.PI / 2], [B.x0, cz, -Math.PI / 2]];
    let f = faces.find(([x, z, ry]) => roadAt(x + Math.sin(ry) * 8, z + Math.cos(ry) * 8, 3)) || faces[0]; const [fx, fz, ry] = f; const nx = Math.sin(ry), nz = Math.cos(ry);
    if (pushOut({ x: fx + nx * 1.2, z: fz + nz * 1.2 }, .3, 0)) continue;
    const type = kind === 'villa' ? 'home' : kind === 'apt' || kind === 'old' ? 'apt' : kind === 'office' ? 'office' : 'office'; addDoor(fx + nx * .9, fz + nz * .9, ry, type, null);
    // 문틀 + 유리문 + 처마
    const al = (a, b) => [fx + Math.cos(ry) * a + nx * b, fz - Math.sin(ry) * a + nz * b]; const push = (w, h, d, a, y, b, c) => { const g = new T.BoxGeometry(w, h, d); g.rotateY(ry); const [px, pz] = al(a, b); g.translate(px, y, pz); DG.push(tint(g, c)); };
    push(2.2, 2.6, .12, 0, 1.3, .06, 0x3a3f45); DOORS[DOORS.length - 1].fx = fx; DOORS[DOORS.length - 1].fz = fz; DOORS[DOORS.length - 1].villa = kind === 'villa'; push(2.8, .14, 1.2, 0, 2.75, .6, kind === 'villa' ? 0x8a3a2a : 0xcfcfcf); }
  if (DG.length) { const m = new T.Mesh(mergeGeos(DG), new T.MeshLambertMaterial({ vertexColors: true })); m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); }
  // 닫힌 문짝 (문마다 하나, 열리는 문이 생기면 그 문 것만 숨김)
  { const g = new T.BoxGeometry(1.9, 2.35, .1); g.translate(0, 1.18, .07); const ds = DOORS.filter(d => d.fx != null); const im = new T.InstancedMesh(g, new T.MeshLambertMaterial({ color: 0x24313a }), ds.length); const M4 = new T.Matrix4();
    ds.forEach((d, i) => { d.inst = i; M4.makeRotationY(d.ry); M4.setPosition(d.fx, 0, d.fz); im.setMatrixAt(i, M4); }); im.instanceMatrix.needsUpdate = true; scene.add(im); INT.doorInst = im; }
  // 큰 건물 (이야기 장소)
  const L = [['police', 'police', Math.PI, '송파경찰서'], ['hospital', 'hospital', 0, '서울아산병원'], ['court', 'court', Math.PI, '서울동부지방법원 가정지원'], ['school', 'school', 0, '잠실초등학교'], ['gucheong', 'office', 0, '송파구청'], ['campaign', 'campaign', Math.PI, '차정만 선거사무소'], ['seokchon', 'seokchon', 0, '석촌건설'], ['home', 'myhome', Math.PI, '석촌빌라 302호']];
  for (const [k, type, ry, name] of L) { const p = MAP.spawn[k]; if (p) addDoor(p[0], p[1], ry, type, name); }
  { // 롯데월드몰 지하주차장 입구 (서쪽 면, 송파대로 쪽)
    const GG = [], gx = 28, gz = 112; const bx = (w, h, d, x, y, z, c) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); GG.push(tint(g, c)); };
    bx(.5, 3.4, 5.4, gx - .2, 1.7, gz, 0x3a3f45); bx(.3, 2.7, 4.2, gx - .32, 1.35, gz, 0x0b0c0e); bx(1.6, .25, 6.2, gx - .7, 3.45, gz, 0x2b2f35); bx(.2, 2.9, .25, gx - .5, 1.45, gz - 2.25, 0xf2c200); bx(.2, 2.9, .25, gx - .5, 1.45, gz + 2.25, 0xf2c200);
    for (let i = 0; i < 6; i++) bx(.21, .22, .27, gx - .5, .3 + i * .5, gz - 2.25, 0x111111), bx(.21, .22, .27, gx - .5, .3 + i * .5, gz + 2.25, 0x111111);
    const m = new T.Mesh(mergeGeos(GG), new T.MeshLambertMaterial({ vertexColors: true })); scene.add(m);
    const t = textPlane('garage1', '지하주차장 B1~B4', '#1d2f6b', '#ffffff', 3.6, .55); t.position.set(gx - 1.52, 3.25, gz); t.rotation.y = -Math.PI / 2; scene.add(t);
    const p = textPlane('garageP', 'P', '#1f5fd1', '#ffffff', .9, .9); p.position.set(gx - .9, 2.3, gz - 3.1); p.rotation.y = -Math.PI / 2; scene.add(p);
    addDoor(gx - .9, gz, -Math.PI / 2, 'garage', '롯데월드몰 지하주차장 B2'); }
  addDoor(125, 22.6, Math.PI, 'mall', '롯데월드몰'); addDoor(-150, 167, 0, 'mall', '롯데백화점');
  // 노란 화살표 (가까운 문 위에)
  const cone = new T.ConeGeometry(.28, .55, 4); cone.rotateX(Math.PI); const mat = new T.MeshBasicMaterial({ color: 0xffd23b, transparent: true, opacity: .9 });
  for (let i = 0; i < 14; i++) { const m = new T.Mesh(cone, mat); m.visible = false; scene.add(m); INT.marks.push(m); }
}
function updateDoorMarks(P, t) { if (GAME.cut) { INT.marks.forEach(m => m.visible = false); return; } if (INT.active) { INT.marks.forEach((m, i) => { const e = INT.exitM; m.visible = i === 0; if (i === 0) { m.position.set(INT.exit[0], .7 + Math.sin(t * 3) * .08, INT.exit[1]); m.rotation.y = t * 2; m.scale.setScalar(.6); } }); return; }
  const near = []; for (const d of DOORS) { const dd = Math.abs(d.x - P.x) + Math.abs(d.z - P.z); if (dd < 40) near.push([dd, d]); } near.sort((a, b) => a[0] - b[0]);
  INT.marks.forEach((m, i) => { const n = near[i]; m.scale.setScalar(1); m.visible = !!n && !P.inCar; if (n) { m.position.set(n[1].x, 1.35 + Math.sin(t * 3 + i) * .12, n[1].z); m.rotation.y = t * 2; } }); }

/* ---------- 실내 만들기 도구 (빛을 미리 칠한 색: 위 밝게 · 옆 중간 · 아래 어둡게) ---------- */
let IB = null; const IGEO = [];
// 실내 좌표 → 세상 좌표 (문 방향에 맞춰 90° 단위로 돌림)
function IW(x, z) { const th = INT.th || 0, c = Math.round(Math.cos(th)), s = Math.round(Math.sin(th)); return [INT.ox + x * c + z * s, INT.oz - x * s + z * c]; }
function IWbox(x0, z0, x1, z1) { const a = IW(x0, z0), b = IW(x1, z1); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; }
function ishade(c, k) { const col = new T.Color(c); col.multiplyScalar(k); return col.getHex(); }
function ibox(x0, y0, z0, x1, y1, z1, c, skip) { skip = skip || 0; const [X0, Z0, X1, Z1] = IWbox(x0, z0, x1, z1); if (INT.th) skip &= 12; const b = IB;
  if (!(skip & 2)) dbFace(b, [X1, y0, Z1], [X1, y0, Z0], [X1, y1, Z0], [X1, y1, Z1], 1, 0, 0, ishade(c, .82));
  if (!(skip & 1)) dbFace(b, [X0, y0, Z0], [X0, y0, Z1], [X0, y1, Z1], [X0, y1, Z0], -1, 0, 0, ishade(c, .78));
  if (!(skip & 8)) dbFace(b, [X0, y1, Z1], [X1, y1, Z1], [X1, y1, Z0], [X0, y1, Z0], 0, 1, 0, ishade(c, 1));
  if (!(skip & 4)) dbFace(b, [X0, y0, Z0], [X1, y0, Z0], [X1, y0, Z1], [X0, y0, Z1], 0, -1, 0, ishade(c, .55));
  if (!(skip & 32)) dbFace(b, [X0, y0, Z1], [X1, y0, Z1], [X1, y1, Z1], [X0, y1, Z1], 0, 0, 1, ishade(c, .9));
  if (!(skip & 16)) dbFace(b, [X1, y0, Z0], [X0, y0, Z0], [X0, y1, Z0], [X1, y1, Z0], 0, 0, -1, ishade(c, .7)); }
const ib = (x, y, z, w, h, d, c, solid) => { ibox(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, c); if (solid && y < 1.2) { const [a0, b0, a1, b1] = IWbox(x - w / 2, z - d / 2, x + w / 2, z + d / 2); INT.boxes.push(addBox(a0, b0, a1, b1, h + y, 'int')); } };
function iplane(text, x, y, z, w, h, ry, bg, fg) { // 글씨 대신 모양: 테두리 있는 판 + 색 띠 (메뉴판 · 간판 느낌)
  const g = new T.Group(); const col = new T.Color(bg || '#333333'), acc = new T.Color(fg || '#ffffff'); const B = (bw, bh, bd, px, py, pz, c) => { const m = new T.Mesh(new T.BoxGeometry(bw, bh, bd), new T.MeshBasicMaterial({ color: c })); m.position.set(px, py, pz); g.add(m); };
  B(w + .06, h + .06, .03, 0, 0, -.01, 0x2a2a2a); B(w, h, .035, 0, 0, 0, col); const n = Math.max(1, Math.round(w / Math.max(.3, h)) ); for (let i = 0; i < Math.min(6, n); i++) B(w / Math.min(6, n) * .6, h * .22, .04, -w / 2 + (i + .5) * w / Math.min(6, n), 0, .005, acc);
  const [px, pz] = IW(x, z); g.position.set(px, y, pz); g.rotation.y = (ry || 0) + (INT.th || 0); INT.grp.add(g); }
// 방: 바닥 타일 · 벽 · 걸레받이 · 천장 · 조명 패널. 문은 남쪽(+z) 벽 가운데
function room(W, D, H, wall, fa, fb, ceil, tile) { tile = tile || 1;
  if (INT.dry) { INT.dry.W = W; INT.dry.D = D; throw 'DRY'; }
  const F2 = INT.fit; if (F2) { const w0 = W, d0 = D; W = Math.max(W, Math.min(F2.W, 28, w0 * 1.6, w0 + 8)); D = Math.max(D, Math.min(F2.D, 24, d0 * 1.6, d0 + 6)); H = Math.max(H, Math.min(3.6, F2.h - .3)); INT.H = H; INT.th = F2.ry;
    const place = () => { INT.ox = F2.fx - Math.sin(F2.ry) * (D / 2 + .26); INT.oz = F2.fz - Math.cos(F2.ry) * (D / 2 + .26); };
    // 다른 건물과 겹치면 겹치지 않을 때까지 줄이기 (방이 옆 건물 속으로 파고들지 않게)
    const hits = () => { const [a0, b0, a1, b1] = IWbox(-W / 2 - .3, -D / 2 - .3, W / 2 + .3, D / 2 + .3); return BLD.some(B => B !== F2.bld && !(B.x0 <= F2.o.x0 + .01 && B.x1 >= F2.o.x1 - .01 && B.z0 <= F2.o.z0 + .01 && B.z1 >= F2.o.z1 - .01) && B.x1 > a0 && B.x0 < a1 && B.z1 > b0 && B.z0 < b1); };
    place(); for (let k = 0; k < 40 && hits() && (W > w0 || D > d0); k++) { if (W > w0) W = Math.max(w0, W - 1); if (D > d0) D = Math.max(d0, D - 1); place(); } } for (let x = -W / 2; x < W / 2 - .01; x += tile) for (let z = -D / 2; z < D / 2 - .01; z += tile) ibox(x, -.02, z, Math.min(W / 2, x + tile), .018, Math.min(D / 2, z + tile), (Math.round(x / tile) + Math.round(z / tile)) % 2 ? fa : fb, 4);
  ib(0, 0, -D / 2 - .1, W + .4, H, .2, wall, true); ib(-W / 2 - .1, 0, 0, .2, H, D, wall, true); ib(W / 2 + .1, 0, 0, .2, H, D, wall, true);
  ib(-W / 4 - .7, 0, D / 2 + .1, W / 2 - 1.2, H, .2, wall, true); ib(W / 4 + .7, 0, D / 2 + .1, W / 2 - 1.2, H, .2, wall, true); ib(0, 2.4, D / 2 + .1, 2.8, H - 2.4, .2, wall, true); // 문 있는 벽
  if (!F2) { ib(0, 0, D / 2 + .1, 2.8, 2.4, .2, 0x2a3540, true); ib(.9, 1, D / 2 - .02, .05, .3, .06, 0xc9ced3); } // 문 (밖에서 열고 들어오는 건물은 문틀만)
  for (const [x, z, w, d] of [[0, -D / 2 + .02, W, .04], [-W / 2 + .02, 0, .04, D], [W / 2 - .02, 0, .04, D]]) ib(x, 0, z, w, .12, d, ishade(wall, .6));
  ibox(-W / 2, H, -D / 2, W / 2, H + .05, D / 2, ceil || 0xf2f2ee, 8); for (let x = -W / 2 + 2; x < W / 2 - 1; x += 3) for (let z = -D / 2 + 2; z < D / 2 - 1; z += 3) ibox(x - .5, H - .03, z - .5, x + .5, H, z + .5, 0xffffff, 8);
  INT.exit = IW(0, D / 2 - .4); INT.spawn = [...IW(0, D / 2 - 1.6), Math.PI + (INT.th || 0)]; INT.W = W; INT.D = D; }
// 가구
const F = {
  table(x, z, c, rot) { const w = rot ? .8 : 1.2, d = rot ? 1.2 : .8, col = c || 0x8a6a4a; ib(x, .7, z, w, .05, d, ishade(col, 1), true); ib(x, .63, z, w - .08, .07, d - .08, ishade(col, .7)); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ib(x + a * (w / 2 - .07), 0, z + b * (d / 2 - .07), .05, .63, .05, 0x3a3a3a); },
  stool(x, z, c) { ib(x, 0, z, .36, .45, .36, c || 0x2e7dd1, true); (INT.seats = INT.seats || []).push([x, z]); },
  chair(x, z, ry, c) { (INT.seats = INT.seats || []).push([x, z]); const nx = Math.sin(ry), nz = Math.cos(ry); ib(x, .44, z, .44, .06, .44, c || 0x5a3a2a, true); ib(x - nx * .2, .5, z - nz * .2, Math.abs(nz) > .5 ? .44 : .06, .5, Math.abs(nz) > .5 ? .06 : .44, c || 0x5a3a2a); for (const [a, b] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) ib(x + a, 0, z + b, .04, .44, .04, 0x333333); },
  shelf(x, z, len, ry) { const along = Math.abs(Math.sin(ry)) > .5; const w = along ? .5 : len, d = along ? len : .5; ib(x, 0, z, w, 1.7, d, 0xdedede, true); for (let k = 0; k < 4; k++) { const y = .2 + k * .4; for (let i = 0; i < len / .22 - 1; i++) { const o = -len / 2 + .2 + i * .22; ib(along ? x + .27 : x + o, y, along ? z + o : z + .27, along ? .06 : .16, .26, along ? .16 : .06, pick([0xe74c3c, 0xf1c40f, 0x2e86de, 0x27ae60, 0xffffff, 0xe67e22, 0x8e44ad])); ib(along ? x - .27 : x + o, y, along ? z + o : z - .27, along ? .06 : .16, .26, along ? .16 : .06, pick([0xe74c3c, 0xf1c40f, 0x2e86de, 0x27ae60, 0xffffff, 0xe67e22])); } } },
  fridge(x, z, len) { ib(x, 0, z, len, 2, .7, 0xcfd6dc, true); for (let i = 0; i < len / .7; i++) { ib(x - len / 2 + .35 + i * .7, .1, z + .36, .62, 1.8, .02, 0x9fc5e8); for (let k = 0; k < 5; k++) for (let j = 0; j < 4; j++) ib(x - len / 2 + .12 + i * .7 + j * .15, .2 + k * .36, z + .2, .08, .22, .08, pick([0xd61f2b, 0x2a9a4a, 0xf4c542, 0x2e86de, 0xffffff])); } },
  counter(x, z, len, c) { ib(x, 0, z, len, 1, .7, c || 0x7a5a3a, true); ib(x, 1, z, len + .1, .05, .8, 0xe8e8e8); },
  sofa(x, z, ry, c) { const al = Math.abs(Math.sin(ry)) > .5; for (let k = -1; k <= 1; k++) (INT.seats = INT.seats || []).push([x + (al ? 0 : k * .7), z + (al ? k * .7 : 0)]); ib(x, 0, z, al ? .9 : 2, .45, al ? 2 : .9, c || 0x3a4a6a, true); ib(x - Math.sin(ry) * .35, .45, z - Math.cos(ry) * .35, al ? .2 : 2, .45, al ? 2 : .2, c || 0x3a4a6a); },
  desk(x, z, ry, pc) { ib(x, .74, z, 1.4, .05, .7, 0xd8d0c0, true); ib(x - .6, 0, z, .05, .74, .65, 0x888888); ib(x + .6, 0, z, .05, .74, .65, 0x888888); if (pc) { ib(x, .79, z - .2, .55, .36, .04, 0x111111); ib(x, .79, z - .2 + .025, .5, .3, .01, pick([0x2e86de, 0x3affd8, 0x1a1a1a, 0x7a4adf])); ib(x, .79, z + .1, .45, .02, .15, 0x222222); } },
  plant(x, z) { ib(x, 0, z, .4, .45, .4, 0x8e5a3a, true); ib(x, .45, z, .6, .7, .6, 0x3f8a3a); },
  bed(x, z, c) { ib(x, 0, z, 1.5, .5, 2.1, 0x6b4a2f, true); ib(x, .5, z + .1, 1.4, .12, 1.8, c || 0xf2f2f2); ib(x, .5, z - .85, 1.3, .15, .4, 0xffffff); ib(x, 0, z - 1.05, 1.5, 1.1, .08, 0x6b4a2f); },
  tv(x, z, ry) { ib(x, 0, z, 1.6, .5, .45, 0x3a2a1a, true); ib(x, .5, z, 1.4, .8, .06, 0x111111); },
};
// 실내 사람 (손님 · 직원)
function iperson(x, z, yaw, mode, spec) { if (mode === 'sit' && !(INT.seats || []).some(([a, b]) => Math.hypot(a - x, b - z) < .45)) F.chair(x, z, yaw, 0x4a3a2a); const c = makeChar(spec || pedSpec()); const [wx, wz] = IW(x, z); yaw += INT.th || 0; Object.assign(c, { x: wx, z: wz, yaw, ped: true, st: 'spot', spot: { yaw }, spotMode: mode, fidget: mode !== 'sit', inInt: true, money: rint(1, 20) * 1000 }); c.an.mode = mode; placeChar(c); PEDS.push(c); INT.chars.push(c); return c; }
function iact(x, z, text, fn) { const [wx, wz] = IW(x, z); INT.acts.push({ x: wx, z: wz, text, fn }); }
const buy = (cost, hp, msg) => () => { if (UI.money < cost) { toastHelp('돈이 부족해요'); sfx('fail'); return; } addMoney(-cost); PLAYER.hp = Math.min(100, PLAYER.hp + hp); sfx('cash'); toastHelp(msg + ` (-${fmtWon(cost)})`, 3); };
const STAFF = { cast: 1, topStyle: 'tee', top: 0x2e7d32, pants: 0x222222, hairStyle: 'short', hair: 0x1a1512, skin: 0xd9ab84 };

/* ---------- 건물 종류별 실내 ---------- */
const INTERIORS = {
  store(n) { room(12, 9, 3.2, 0xf4f4f0, 0xe8e8e8, 0xdcdcdc); F.fridge(0, -4, 10); for (const x of [-3.5, 0, 3.5]) F.shelf(x, -.8, 3.6, Math.PI / 2); F.counter(-3.8, 2.6, 2.4, 0xeeeeee); ib(-4.4, 1.05, 2.6, .4, .3, .35, 0x222222);
    iperson(-3.8, 1.9, 0, 'idle', Object.assign({}, STAFF, { top: n === 'CU' ? 0x6c2c8f : n === 'GS25' ? 0x0aa0d8 : 0x2e7d32 })); iperson(2, .8, Math.PI / 2, 'idle'); iperson(-1.6, -2.6, Math.PI, 'phone');
    iplane(n || '편의점', 0, 2.75, -4.38, 5, .5, 0, '#ffffff', '#1a1a1a'); iplane('1+1 행사', 3.5, 2.2, 4.38, 2, .5, Math.PI, '#e8352f', '#ffffff'); iact(-3.8, 3.3, '<b>타기(F)</b> 삼각김밥 · 음료 사기 ₩3,500 (체력 +30)', buy(3500, 30, '냠냠, 삼각김밥!')); },
  chicken(n) { INTERIORS.rest(n, 0xf6e3c4, 0xd61f2b, '치킨 한 마리 ₩20,000 (체력 가득)', 20000); },
  hof(n) { INTERIORS.rest(n, 0x3a2a1a, 0xd8891c, '생맥주 + 안주 ₩15,000 (체력 +60)', 15000, true); },
  grill(n) { INTERIORS.rest(n, 0xe8dcc8, 0xc0392b, '삼겹살 2인분 ₩28,000 (체력 가득)', 28000, false, true); },
  snack(n) { INTERIORS.rest(n, 0xfff3d6, 0xf39c12, '떡볶이 · 김밥 ₩7,000 (체력 +50)', 7000); },
  rest(n, wallC, acc, menu, cost, dark, grill) { room(12, 9, 3, wallC || 0xf0e6d6, 0x9a7a5a, 0x8a6a4a, 0xeeeeee, .6); ib(0, 2.2, -4.38, 11, .7, .04, acc || 0x8a5a2b);
    iplane(n || '식당', 0, 2.55, -4.34, 4.5, .55, 0, '#1a1a1a', '#ffd23b'); iplane('메뉴 · 오늘의 추천', -3.5, 1.9, -4.34, 3, .45, 0, '#ffffff', '#c0392b');
    F.counter(4, -3.6, 3, 0x5a3a22); iperson(4, -4.1, 0, 'idle', Object.assign({}, STAFF, { top: 0xffffff, pants: 0x222222, hat: 'cap', hatC: 0xffffff }));
    const seats = [[-3.5, -1.5], [0, -1.5], [-3.5, 1.4], [0, 1.4], [3.5, 1.4]]; for (const [x, z] of seats) { F.table(x, z, dark ? 0x3a2414 : 0x8a6a4a); if (grill) ib(x, .75, z, .4, .06, .4, 0x333333); for (const s of [-1, 1]) { F.stool(x + s * .9, z, 0xc0392b); if (Math.random() < .6) iperson(x + s * .9, z, -s * Math.PI / 2, 'sit'); } ib(x + .3, .75, z + .1, .07, .25, .07, 0x2e8b3e); }
    iact(4, -2.9, `<b>타기(F)</b> ${menu}`, buy(cost, cost >= 20000 ? 100 : cost >= 15000 ? 60 : 50, '잘 먹었습니다!')); },
  cafe(n) { room(11, 8, 3.2, 0xf2ebe0, 0x8a6a4a, 0x7a5a3a, 0x3a2a1a, .5); F.counter(2.5, -3, 4, 0x2a2018); ib(1.5, 1.05, -3, .5, .5, .4, 0x444444); ib(3.6, 1.05, -3.1, .8, .35, .35, 0xf0d8b0);
    iperson(2.5, -3.6, 0, 'idle', Object.assign({}, STAFF, { top: 0x1a1a1a, pants: 0x1a1a1a })); iplane(n || '카페', 2.5, 2.5, -3.88, 3.5, .5, 0, '#00704a', '#ffffff');
    for (const [x, z] of [[-3.5, -2], [-3.5, .5], [-1, 1.5], [2, 1.5], [-3.5, 2.6]]) { ib(x, 0, z, .7, .72, .7, 0xffffff, true); F.chair(x - .7, z, Math.PI / 2, 0x6b4a2f); F.chair(x + .7, z, -Math.PI / 2, 0x6b4a2f); if (Math.random() < .55) iperson(x - .7, z, Math.PI / 2, 'sit'); if (Math.random() < .4) iperson(x + .7, z, -Math.PI / 2, 'sit'); }
    F.plant(-5, -3.5); F.sofa(-4.6, 0, Math.PI / 2, 0x6b3a2a); iact(2.5, -2.3, '<b>타기(F)</b> 아메리카노 ₩4,500 (체력 +20)', buy(4500, 20, '커피 한 잔, 기운 난다!')); },
  pharmacy(n) { room(9, 7, 3, 0xffffff, 0xeef4f0, 0xe0ece4); F.shelf(-3.2, -.5, 4, Math.PI / 2); F.shelf(3.2, -.5, 4, Math.PI / 2); F.counter(0, -2.4, 3, 0xffffff); iperson(0, -3, 0, 'idle', Object.assign({}, STAFF, { topStyle: 'long', top: 0xffffff, glasses: true }));
    iplane('약국 · 처방전 접수', 0, 2.4, -3.38, 3.5, .5, 0, '#1f8a3e', '#ffffff'); iact(0, -1.7, '<b>타기(F)</b> 구급약 ₩8,000 (체력 +50)', buy(8000, 50, '약 먹고 괜찮아졌다')); },
  clinic(n) { INTERIORS.hospital(n, true); },
  pc(n) { room(14, 10, 3, 0x1a1a24, 0x2a2a32, 0x222228, 0x111116); for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const x = -5 + i * 2.3, z = -3.5 + r * 2.6; F.desk(x, z, 0, true); F.chair(x, z + .7, Math.PI, 0x111111); if (Math.random() < .7) iperson(x, z + .7, Math.PI, 'sit'); }
    F.counter(5, 3.6, 2.5, 0x111111); iperson(5, 3.1, Math.PI, 'idle'); iplane('PC방 · 1시간 ₩1,500', 0, 2.5, -4.88, 4, .5, 0, '#000000', '#3affd8'); iact(5, 2.6, '<b>타기(F)</b> 1시간 게임 ₩1,500', buy(1500, 5, '한 판 이겼다!')); },
  karaoke(n) { room(8, 7, 2.8, 0x2a0a3a, 0x3a1a4a, 0x2a0a3a, 0x12021c); F.sofa(-3.4, 0, Math.PI / 2, 0xb02ec9); F.sofa(0, 2.8, Math.PI, 0xb02ec9); F.tv(0, -3.2, 0); ib(0, .55, -3.2, 2.4, 1.4, .06, 0x3a6aff); ib(0, 0, 0, 1.4, .45, .8, 0x111111, true);
    for (const [x, z, r] of [[-3.4, -.8, Math.PI / 2], [-3.4, .8, Math.PI / 2], [-.8, 2.8, Math.PI], [.8, 2.8, Math.PI]]) if (Math.random() < .7) iperson(x, z, r, 'sit'); iperson(1.6, -.5, 0, 'talk'); iplane('♪ 노래방 ♪', 0, 2.3, -3.38, 3, .45, 0, '#12021c', '#ff5ae0');
    iact(-1.5, 1.2, '<b>타기(F)</b> 한 곡 부르기 ₩3,000', () => { if (UI.money < 3000) return toastHelp('돈이 부족해요'); addMoney(-3000); Radio.nextSt(); Radio.start(); toastHelp('🎤 신나게 한 곡!', 3); }); },
  bank(n) { room(14, 10, 3.6, 0xeef2f4, 0xd8d8d8, 0xcacaca); for (let i = 0; i < 4; i++) { const x = -4.5 + i * 3; F.counter(x, -3, 2.6, 0xdedede); ib(x, 1.05, -3, 2.6, .9, .04, 0xbfe0ff); iperson(x, -3.6, 0, 'idle', Object.assign({}, STAFF, { topStyle: 'suit', top: 0x1d2a4a, slacks: true })); if (Math.random() < .6) iperson(x, -2.2, Math.PI, 'idle'); }
    for (let i = 0; i < 3; i++) F.sofa(-3 + i * 3, 2.5, Math.PI, 0x3a5a7a); ib(6, 0, 3, .8, 1.8, .7, 0x16a085, true); iplane('은행 · 번호표를 뽑아 주세요', 0, 2.9, -4.88, 6, .55, 0, '#0e7c6b', '#ffffff'); iact(6, 3.8, '<b>타기(F)</b> ATM 잔액 확인', () => toastHelp(`잔액: <b>${fmtWon(UI.money)}</b>`, 3)); },
  salon(n) { room(10, 7, 3, 0xfde6f3, 0xffffff, 0xf0e0ea); for (let i = 0; i < 4; i++) { const x = -3.6 + i * 2.4; ib(x, .9, -3.3, 1.4, 1.3, .05, 0xdff1ff); F.chair(x, -2.4, Math.PI, 0x222222); if (Math.random() < .6) { iperson(x, -2.4, Math.PI, 'sit'); iperson(x + .6, -2, -Math.PI / 2, 'idle', Object.assign({}, STAFF, { female: true, top: 0x111111, hairStyle: 'pony' })); } }
    F.sofa(-3, 2.4, Math.PI, 0xc2187a); iact(0, 0, '<b>타기(F)</b> 머리 손질 ₩15,000', buy(15000, 10, '멋있어졌다!')); },
  shop(n) { room(8, 6, 3, 0xf4f4f4, 0xdcdcdc, 0xcfcfcf); F.counter(0, -1.8, 3.5, 0xffffff); for (let i = 0; i < 3; i++) ib(-2.5 + i * 2.5, 1, -2.8, 1.2, .6, .3, 0x2e86de); iperson(0, -2.4, 0, 'idle', Object.assign({}, STAFF, { topStyle: 'shirt', top: 0xffffff })); iperson(-1, -.9, Math.PI, 'talk'); iplane(n || '가게', 0, 2.4, -2.88, 3, .5, 0, '#2e86de', '#ffffff'); },
  laundry(n) { room(9, 6, 3, 0xe8f6ff, 0xffffff, 0xdcefff); for (let i = 0; i < 5; i++) { ib(-3.2 + i * 1.6, 0, -2.4, 1.2, 1.2, .9, 0xffffff, true); ib(-3.2 + i * 1.6, .5, -1.94, .6, .6, .02, 0x5dade2); } F.sofa(0, 1.8, Math.PI, 0x5dade2); iperson(-.6, 1.8, Math.PI, 'sit'); iperson(.6, 1.8, Math.PI, 'phone'); },
  dojang(n) { room(12, 9, 3.2, 0xffffff, 0x2e6bb8, 0xd61f2b, 0xffffff, 1.5); for (let i = 0; i < 6; i++) iperson(-3 + (i % 3) * 3, -1 + (i / 3 | 0) * 2.2, Math.PI, 'guard', Object.assign({}, STAFF, { kid: true, topStyle: 'long', top: 0xffffff, pants: 0xffffff })); iperson(0, -3.4, 0, 'idle', Object.assign({}, STAFF, { topStyle: 'long', top: 0xffffff, pants: 0xffffff })); iplane('태권! 바른 마음 굳센 몸', 0, 2.5, -4.38, 5, .55, 0, '#ffffff', '#d61f2b'); },
  billiards(n) { room(12, 9, 3, 0x1a3a2a, 0x3a2a1a, 0x2a1a10, 0x111111); for (const [x, z] of [[-3, -2], [3, -2], [-3, 2], [3, 2]]) { ib(x, 0, z, 1.5, .8, 2.7, 0x0f5a3a, true); ib(x, .8, z, 1.3, .02, 2.5, 0x127a4a); if (Math.random() < .7) { iperson(x + 1.1, z, -Math.PI / 2, 'idle'); iperson(x - 1.1, z + .5, Math.PI / 2, 'talk'); } } },
  office(n) { room(16, 11, 3, 0xeef0f2, 0x9aa3ab, 0x8e979f, 0xffffff, .6); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const x = -5.4 + i * 3, z = -3.5 + r * 2.6; F.desk(x, z, 0, true); F.chair(x, z + .6, Math.PI, 0x222222); if (Math.random() < .65) iperson(x, z + .6, Math.PI, 'sit', Object.assign(pedSpec(), {})); }
    ib(6.5, 0, -3.5, .1, 2.6, 3, 0xbfe0ff, true); F.table(6.6, 0, 0xd8d0c0); F.plant(-7.4, 4.6); iplane(n || '사무실', 0, 2.4, -5.38, 4, .5, 0, '#1d2a4a', '#ffffff'); F.counter(-5.5, 3.6, 2.2, 0xd8d0c0); iperson(-5.5, 3, 0, 'idle'); },
  apt(n) { room(7, 6, 2.8, 0xe8e2d6, 0xb0a898, 0xa8a090); ib(-2.6, 0, -2.4, 1.2, 2.2, 1.2, 0x9aa0a6, true); ib(-2.6, .2, -1.78, .95, 2, .02, 0x7a8a96); ib(1.6, 0, -2.4, 1.2, 2.2, 1.2, 0x9aa0a6, true); ib(1.6, .2, -1.78, .95, 2, .02, 0x7a8a96); // 엘리베이터 2대
    for (let i = 0; i < 12; i++) ib(3.1, .9 + (i % 4) * .25, -1 + (i / 4 | 0) * .45, .2, .2, .4, 0xb8a46a); F.counter(-2.6, 1.6, 1.4, 0x6b4a2f); iperson(-2.6, 1, 0, 'idle', Object.assign({}, STAFF, { old: true, top: 0x2a3a5a, hat: 'cap', hatC: 0x2a3a5a })); iplane('엘리베이터', -.5, 2.4, -2.98, 2, .4, 0, '#222', '#ffd23b'); },
  home(n, mine) { room(10, 8, 2.6, mine ? 0xf2ebe0 : pick([0xf2ebe0, 0xe8eef2, 0xf4f0e8]), 0xb08a60, 0xa07a50, 0xffffff, .4); F.sofa(-2.5, 1.5, Math.PI, 0x5a6a7a); F.tv(-2.5, -.6, 0); ib(-2.5, 0, .5, 1.2, .4, .6, 0x8a6a4a, true);
    ib(3.4, 0, -3.4, 3, .9, .6, 0xeeeeee, true); ib(4.5, 0, -3.4, .8, 1.9, .7, 0xdcdcdc, true); F.table(2.8, -.8, 0xd8c8a8); F.chair(2.2, -.8, Math.PI / 2, 0x8a6a4a); F.chair(3.4, -.8, -Math.PI / 2, 0x8a6a4a); ib(.2, 0, -1, .1, 2.6, 6, 0xd8d0c0, true); F.bed(-3.8, -2.6, mine ? 0xc9e0f6 : 0xf6e0e0); F.plant(4.5, 3.2);
    if (!mine) { if (Math.random() < .7) iperson(-2.5, 1.5, Math.PI, 'sit'); if (Math.random() < .5) iperson(3.4, -2.8, 0, 'idle'); }
    else { iplane('서우 방 · 우리 가족', 4.5, 1.8, 3.88, 2.2, .45, Math.PI, '#ffe066', '#333'); iact(-3.8, -1.2, '<b>타기(F)</b> 잠자기 (체력 회복 · 저장 · 8시간 지남)', () => { fade(true); setTimeout(() => { GAME.clock = (GAME.clock + 480) % 1440; PLAYER.hp = 100; saveGame(); fade(false); toastHelp('푹 잤다. 저장했어요!', 3); }, 700); }); } },
  myhome(n) { INTERIORS.home(n, true); },
  police(n) { room(16, 11, 3, 0xe8eef4, 0xb0b8c0, 0xa0a8b0); for (let i = 0; i < 4; i++) { F.desk(-5 + i * 3, -2.5, 0, true); F.chair(-5 + i * 3, -1.9, Math.PI, 0x111111); iperson(-5 + i * 3, -1.9, Math.PI, 'sit', COP_SPEC); } for (let i = 0; i < 3; i++) { const x = 3 + i * 1.8; for (let k = 0; k < 8; k++) ib(x - .8 + k * .23, 0, 3.2, .05, 2.6, .05, 0x555555, true); }
    F.counter(-5, 3.4, 3, 0xdedede); iperson(-5, 2.8, 0, 'idle', COP_SPEC); iplane('송파경찰서 · 민원실', 0, 2.4, -5.38, 4.5, .55, 0, '#0d2a6b', '#ffffff'); iact(-5, 4.1, '<b>타기(F)</b> 방탄조끼 받기 (무료)', () => { PLAYER.armor = 100; sfx('pickup'); toastHelp('방탄조끼 착용!', 2); }); },
  hospital(n, small) { room(small ? 10 : 18, small ? 8 : 12, 3, 0xffffff, 0xe6eef4, 0xdce6ee); F.counter(0, small ? -3 : -4.6, 4, 0xffffff); iperson(0, small ? -3.6 : -5.2, 0, 'idle', Object.assign({}, STAFF, { female: true, topStyle: 'long', top: 0xffffff, pants: 0xffffff, hairStyle: 'short' }));
    for (let i = 0; i < (small ? 2 : 5); i++) { F.bed(-6 + i * 3, small ? 1.5 : 3, 0xdff1ff); if (Math.random() < .6) iperson(-6 + i * 3, small ? 1.3 : 2.8, 0, 'cower'); } for (let i = 0; i < 4; i++) F.chair(-3 + i * .7, small ? -1 : -2, 0, 0x2e86de); iplane(n || '병원', 0, 2.4, (small ? -3.88 : -5.88), 4, .55, 0, '#0a7d4a', '#ffffff');
    iact(0, small ? -2.3 : -3.9, '<b>타기(F)</b> 치료받기 (체력 가득 · 무료)', () => { PLAYER.hp = 100; sfx('pickup'); toastHelp('치료 완료!', 2); }); },
  court(n) { room(16, 14, 5, 0x6b4a2f, 0x8a6a4a, 0x7a5a3a, 0xf4ecd8, .8); ib(0, 0, -5.5, 6, 1.2, 1.4, 0x4a2f1a, true); F.chair(0, -6, 0, 0x2a1a10); iperson(0, -6, 0, 'sit', { cast: 1, topStyle: 'suit', top: 0x111111, pants: 0x111111, old: true, glasses: true, hairStyle: 'side', hair: 0x9a9a9a });
    for (let r = 0; r < 3; r++) { ib(0, 0, 1 + r * 1.6, 9, .45, .5, 0x5a3a22, true); ib(0, .45, 1.25 + r * 1.6, 9, .5, .08, 0x5a3a22); for (let i = 0; i < 4; i++) if (Math.random() < .5) iperson(-3 + i * 2, 1 + r * 1.6, Math.PI, 'sit'); }
    F.table(-3.5, -2.8, 0x5a3a22); F.table(3.5, -2.8, 0x5a3a22); iplane('서울동부지방법원 가정지원 · 제1법정', 0, 4, -6.88, 7, .7, 0, '#3e2723', '#f5e6c8'); },
  school(n) { room(12, 9, 3, 0xf4f0e0, 0x9a7a5a, 0x8a6a4a); ib(0, 1, -4.38, 6, 1.4, .04, 0x1f4f2f); iplane('오늘의 숙제: 가족 그림 그리기', 0, 1.7, -4.33, 5, .5, 0, '#1f4f2f', '#ffffff'); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const x = -3.6 + i * 2.4, z = -1.6 + r * 1.8; ib(x, .6, z, .9, .05, .55, 0xd8c8a8, true); F.chair(x, z + .5, Math.PI, 0x2e86de); if (Math.random() < .6) iperson(x, z + .5, Math.PI, 'sit', Object.assign(pedSpec(), { kid: true, pool: undefined })); } iperson(0, -3.6, 0, 'talk', { cast: 1, female: true, topStyle: 'shirt', top: 0xe0e8f0, pants: 0x3a3a4a, hairStyle: 'long', hair: 0x2a1a10 }); },
  campaign(n) { INTERIORS.office('기호 1번 차정만 선거사무소'); for (let i = 0; i < 4; i++) iplane('서울을 새롭게! 차정만', -6 + i * 4, 1.8, 5.38, 3.2, .8, Math.PI, '#0d47a1', '#ffffff'); },
  seokchon(n) { room(14, 10, 3.2, 0x2a2420, 0x4a3a2a, 0x3a2a1a, 0x1a1410, .8); ib(0, 0, -3, 3, .78, 1.2, 0x3a2414, true); F.chair(0, -3.9, 0, 0x111111); F.sofa(-4.5, 1, Math.PI / 2, 0x6a1a1a); F.sofa(4.5, 1, -Math.PI / 2, 0x6a1a1a); ib(0, 0, 1, 1.6, .45, .9, 0x2a1a10, true);
    iplane('信用 · 석촌건설', 0, 2.5, -4.88, 4, .6, 0, '#0f1418', '#f4c542'); for (let i = 0; i < 4; i++) iperson(-5 + i * 3.4, 4, Math.PI, 'idle', Object.assign({}, CAST.guard)); },
  gangoffice(n) { // 진 실장 사무실: 어두운 벽 · 블라인드 · 책상 · 가죽 소파 · 가운데 의자 하나 · 바닥 비닐
    room(10, 8, 2.8, 0x2c2822, 0x33271c, 0x2d2219, 0x1c1a17, .5); ib(0, 0, -3.6, 3.2, .76, .9, 0x3a2618, true); ib(0, .76, -3.6, 3.3, .05, 1, 0x2a1a10); ib(-1.1, .81, -3.7, .25, .45, .25, 0x1a1a1a); ib(-1.1, 1.2, -3.6, .35, .18, .35, 0x2e4a2a);
    F.chair(0, -2.8, Math.PI, 0x1a1a1a); F.sofa(-4.2, -.4, Math.PI / 2, 0x2a1a12); F.sofa(4.2, -.4, -Math.PI / 2, 0x2a1a12); ib(0, 0, .2, 2.4, .02, 2.4, 0x2a5a8a); // 바닥 비닐
    ib(0, 0, -.5, .5, .45, .5, 0x6a6e72); ib(0, .45, -.75, .5, .55, .05, 0x6a6e72); for (const [a, b] of [[-.22, -.72], [.22, -.72], [-.22, -.28], [.22, -.28]]) ib(a, 0, b, .04, .45, .04, 0x333333); // 철제 의자
    ibox(-.05, 1.9, -.55, .05, 2.8, -.45, 0x111111); ibox(-.12, 1.75, -.62, .12, 1.9, -.38, 0xfff2c0); // 전구 하나
    for (let i = 0; i < 9; i++) ib(-2.6, 1 + i * .15, -3.95, 2.2, .1, .04, 0x8a8070); ib(2.6, 1, -3.95, 2.2, 1.4, .04, 0x6e6457); // 블라인드 · 캐비닛
    iplane('進興商事', 0, 2.25, -3.98, 2.4, .5, 0, '#1a1410', '#c9a24a'); for (let i = 0; i < 3; i++) ib(4.9, 0, -3 + i * .8, .5, 1.8, .7, 0x5a5550, true); },
  garage(n) { // 지하주차장 B2: 초록 에폭시 바닥 · 기둥 · 주차선 · 형광등 · 동쪽 출구 경사로
    const W = 34, D = 24, H = 3.4, wall = 0x6c7073;
    for (let x = -W / 2; x < W / 2; x += 2) for (let z = -D / 2; z < D / 2; z += 2) ibox(x, -.02, z, x + 2, 0, z + 2, ((x + z) / 2 & 1) ? 0x2c4a3c : 0x29463a, 4);
    ibox(-W / 2, -.005, -1.6, W / 2, .002, 1.6, 0x353f3a, 4); for (let x = -W / 2 + 1; x < W / 2; x += 3) ibox(x, 0, -.06, x + 1.4, .004, .06, 0xe8e8e8, 4); // 차로 + 가운데 점선
    for (const s of [-1, 1]) for (let x = -W / 2 + .2; x < W / 2 - 3; x += 2.7) { ibox(x - .05, 0, s > 0 ? 6 : -D / 2, x + .05, .004, s > 0 ? D / 2 : -6, 0xf2f2f2, 4); } // 주차선
    ib(0, 0, -D / 2 - .1, W + .4, H, .2, wall, true); ib(-W / 2 - .1, 0, 0, .2, H, D, wall, true);
    ib(W / 2 + .1, 0, -D / 4 - 1.5, .2, H, D / 2 - 3, wall, true); ib(W / 2 + .1, 0, D / 4 + 1.5, .2, H, D / 2 - 3, wall, true); ib(W / 2 + .1, 2.9, 0, .2, H - 2.9, 6, 0x2b2f35); // 동쪽 출구 (차만)
    ibox(W / 2 + .2, 0, -3, W / 2 + 9, .02, 3, 0x2e3236, 4); for (let k = 0; k < 9; k++) ibox(W / 2 + .2 + k, k * .3, -3, W / 2 + 1.2 + k, k * .3 + .3, 3, ishade(0x3a3f44, 1 - k * .06)); ib(W / 2 + 4.5, 0, -3.2, 9, 3.4, .2, 0x55595d); ib(W / 2 + 4.5, 0, 3.2, 9, 3.4, .2, 0x55595d); ibox(W / 2 + .2, 3.2, -3.2, W / 2 + 9, 3.4, 3.2, 0x1a1c1e);
    ib(-W / 4 - .7, 0, D / 2 + .1, W / 2 - 1.2, H, .2, wall, true); ib(W / 4 + .7, 0, D / 2 + .1, W / 2 - 1.2, H, .2, wall, true); ib(0, 2.4, D / 2 + .1, 2.8, H - 2.4, .2, wall, true); ib(0, 0, D / 2 + .1, 2.8, 2.4, .2, 0x3a4048, true);
    for (const [x, z, w, d] of [[0, -D / 2 + .02, W, .04], [-W / 2 + .02, 0, .04, D]]) ib(x, 0, z, w, 1.1, d, 0x2f6fb0); // 벽 아래 파란 띠
    ibox(-W / 2, H, -D / 2, W / 2, H + .05, D / 2, 0x45484b, 8);
    for (let x = -W / 2 + 3; x < W / 2 - 1; x += 5.4) for (const z of [-3.6, 3.6]) { ib(x, 0, z, .7, H, .7, 0xa9a9a3, true); for (let k = 0; k < 4; k++) ib(x, .1 + k * .3, z, .72, .15, .72, k % 2 ? 0x111111 : 0xf2c200); }
    let pi = 0; for (let x = -W / 2 + 3; x < W / 2 - 1; x += 5.4) for (const z of [-3.6, 3.6]) iplane('B2 · ' + 'ABCDEFGH'[pi++ % 8] + (z < 0 ? '1' : '2'), x, 2.2, z + (z < 0 ? .36 : -.36), .6, .3, z < 0 ? 0 : Math.PI, '#f2c200', '#111111');
    for (let x = -W / 2 + 2; x < W / 2 - 1; x += 4) for (const z of [-7, 0, 7]) ibox(x - .9, H - .06, z - .08, x + .9, H, z + .08, 0xfafff5, 8); // 형광등
    iplane('출구 EXIT →', W / 2 - .5, 2.6, -1.8, 1.6, .4, -Math.PI / 2, '#0b8a3a', '#ffffff'); iplane('비상구', -4, 2.6, D / 2 - .15, 1.1, .4, Math.PI, '#0b8a3a', '#ffffff'); iplane('주차 후 시동을 꺼 주세요', -W / 2 + .15, 2.2, -3, 3, .4, Math.PI / 2, '#1d2f6b', '#ffffff');
    // 세워 둔 차들
    const mat = new T.MeshLambertMaterial({ vertexColors: true }); const R0 = () => Math.random();
    for (const s of [-1, 1]) for (let x = -W / 2 + 1.55; x < W / 2 - 3; x += 2.7) { if (Math.random() < .3 || (s > 0 && Math.abs(x) < 3)) continue; const type = pick(['sedan', 'sedan', 'suv', 'compact', 'van']); const { geo, S } = carGeo(type, pick(CAR_COLORS), R0, true);
      const yaw = s > 0 ? Math.PI : 0; geo.rotateY(yaw); const z = s * (D / 2 - S.L / 2 - .5); geo.translate(INT.ox + x, 0, INT.oz + z); const m = new T.Mesh(geo, mat); INT.grp.add(m); INT.boxes.push(addBox(INT.ox + x - S.W / 2, INT.oz + z - S.L / 2, INT.ox + x + S.W / 2, INT.oz + z + S.L / 2, 1.5, 'int')); }
    INT.exit = [INT.ox, INT.oz + D / 2 - .4]; INT.spawn = [INT.ox, INT.oz + D / 2 - 1.6, Math.PI]; },
  mall(n) { room(30, 24, 7, 0xf4f4f4, 0xe8e2d6, 0xd8d0c0, 0xffffff, 2); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x = -12 + i * 6, z = s * 9; ib(x, 0, z, 5, 3.4, .2, 0xd8d8d8); ib(x, 3.2, z - s * .2, 5, .6, .05, pick([0xd61f2b, 0x1d2f6b, 0x00704a, 0xf39c12, 0x8e44ad])); for (let k = 0; k < 2; k++) if (Math.random() < .7) iperson(x + rnd(-2, 2), z - s * rnd(1.5, 4), rnd(0, 6.28), pick(['idle', 'talk', 'phone'])); }
    ib(0, 0, 0, 4, .5, 4, 0x9fc5e8, true); ib(0, .5, 0, 3, 2.5, .2, 0x3f8a3a); iplane(n || '롯데월드몰', 0, 5.5, -11.88, 8, 1.2, 0, '#1a1a1a', '#e9e9e9'); for (let i = 0; i < 8; i++) iperson(rnd(-12, 12), rnd(-6, 6), rnd(0, 6.28), pick(['idle', 'talk', 'phone'])); F.counter(-8, 6, 3, 0xffffff); iact(-8, 6.8, '<b>타기(F)</b> 푸드코트 식사 ₩9,000 (체력 가득)', buy(9000, 100, '배부르다!')); },
};
/* ---------- 들어가기 · 나오기 ---------- */
function enterBuilding(door) { const P = PLAYER; if (INT.active || INT.cool > 0) return; teardownInPlace(); INT.cool = 1; INT.door = door; GAME.state = 'dying';
  fade(true); sfx('door'); setTimeout(() => { buildInterior(door); P.x = INT.spawn[0]; P.z = INT.spawn[1]; P.yaw = INT.spawn[2]; P.vx = P.vz = 0; CAM.yaw = P.yaw; CAM.pitch = .35; placeChar(P); INT.active = true; GAME.state = 'play'; fade(false);
    $('area').innerHTML = (door.name || ({ home: '빌라', apt: '아파트 로비', office: '빌딩' })[door.type] || '실내') + '<small>들어왔어요 · 노란 화살표로 나가요</small>'; $('area').style.opacity = 1; UI.areaT = 3; }, 450); }
function buildInterior(door) { IB = DB(); INT.grp = new T.Group(); INT.boxes = []; INT.chars = []; INT.acts = []; INT.seats = []; const f = INTERIORS[door.type] || INTERIORS.office; f(door.name);
  const m = new T.Mesh(dbGeo(IB), new T.MeshBasicMaterial({ vertexColors: true })); INT.grp.add(m); scene.add(INT.grp); }
function exitBuilding() { const P = PLAYER, d = INT.door; INT.cool = 1.2; GAME.state = 'dying'; fade(true); sfx('door'); setTimeout(() => { scene.remove(INT.grp); INT.grp.traverse(o => { if (o.geometry && o.isMesh && !o.material.map) o.geometry.dispose(); });
    for (const b of INT.boxes) colRemove(b); for (const c of INT.chars) { removeChar(c); } INT.boxes = []; INT.chars = []; INT.acts = []; INT.active = false;
    P.x = d.x + Math.sin(d.ry) * 1.4; P.z = d.z + Math.cos(d.ry) * 1.4; P.yaw = d.ry; CAM.yaw = d.ry; placeChar(P); GAME.state = 'play'; fade(false); }, 450); }
function colRemove(o) { const c = COL.cell; for (let i = Math.floor(o.x0 / c); i <= Math.floor(o.x1 / c); i++) for (let j = Math.floor(o.z0 / c); j <= Math.floor(o.z1 / c); j++) { const a = COL.grid.get(i * 4096 + j); if (a) { const k = a.indexOf(o); if (k >= 0) a.splice(k, 1); } } const k = MAP.boxes.indexOf(o); if (k >= 0) MAP.boxes.splice(k, 1); }

/* ---------- 문을 열고 걸어 들어가는 건물 (순간이동 없음) ----------
   - 가까운 문은 진짜 문짝(양쪽 여닫이)으로 바뀌고, 다가가면 안쪽으로 열려요
   - 문이 열리기 시작하면 그 건물 안(건물 크기 그대로)에 실내를 지어요
   - 건물 벽은 문 자리만 '구멍'(스텐실)으로 뚫려 보여서 밖에서도 안이 보여요
   - 걸어서 나오면 끝, 멀어지면 실내를 치워요 */
// 큰 건물: 템플릿 바깥 빈 공간을 쓰임에 맞게 채우기 (기둥 · 엘리베이터 · 책상 줄 · 테이블 · 진열대 · 대기 의자)
function elevator(x, z) { ib(x, 0, z, 1.5, 2.5, .25, 0x8d949b, true); ib(x, .02, z + .13, 1.1, 2.2, .02, 0xb9c0c7); ib(x, .02, z + .145, .02, 2.2, .02, 0x6a7178); ib(x + .95, 1.1, z + .14, .12, .25, .02, 0x333a40); ib(x + .95, 1.15, z + .15, .05, .05, .02, 0xffcc44); ib(x, 2.35, z + .14, .5, .1, .02, 0x111111); }
function furnish(type, need) { const W = INT.W, D = INT.D, cw = need.W / 2 + .9, cd = need.D / 2 + .9; const free = (x, z, r) => (Math.abs(x) > cw + r || z < -cd - r || z > D / 2 - 1.8 && Math.abs(x) > 2.2) && Math.abs(x) < W / 2 - .6 - r && z > -D / 2 + .6 + r && z < D / 2 - 1.2;
  if (W < need.W + 2 && D < need.D + 2) return;
  for (let x = -W / 2 + 5; x < W / 2 - 3; x += 7) for (let z = -D / 2 + 5; z < D / 2 - 3; z += 7) if (free(x, z, .5)) { ib(x, 0, z, .6, INT.H || 3.2, .6, 0xdedad2, true); ib(x, 0, z, .66, .12, .66, 0x8a8478); } // 기둥
  if (D > need.D + 2.5 && ['office', 'apt', 'hospital', 'police', 'court', 'school'].includes(type)) for (let x = -Math.min(W / 2 - 2, 4.5); x <= Math.min(W / 2 - 2, 4.5) + .01; x += 2.2) elevator(x, -D / 2 + .15); // 뒷벽 엘리베이터
  const big = type === 'office' || type === 'apt' || type === 'home' || type === 'police' || type === 'court' || type === 'school' || type === 'hospital';
  const eat = ['rest', 'chicken', 'hof', 'grill', 'snack', 'cafe'].includes(type), shop = ['store', 'pharmacy', 'shop', 'mall'].includes(type);
  for (let x = -W / 2 + 2.2; x < W / 2 - 1.8; x += eat ? 3.2 : shop ? 3 : 3.4) for (let z = -D / 2 + 2.6; z < D / 2 - 2.5; z += eat ? 2.8 : shop ? 2.4 : 3) { if (!free(x, z, 1.2)) continue;
    if (eat) { F.table(x, z, 0x6b4a2f); F.chair(x - .75, z, Math.PI / 2, 0x3a2a1a); F.chair(x + .75, z, -Math.PI / 2, 0x3a2a1a); if (Math.random() < .5) iperson(x - .75, z, Math.PI / 2, 'sit'); }
    else if (shop) F.shelf(x, z, 2.2, 0);
    else if (big && Math.random() < .75) { F.desk(x, z, 0, true); F.chair(x, z + .6, Math.PI, 0x222222); if (Math.random() < .45) iperson(x, z + .6, Math.PI, 'sit'); }
    else if (Math.random() < .5) { F.sofa(x, z, 0, 0x4a5a6a); F.plant(x + 1.3, z - .4); } }
  for (const [x, z] of [[-W / 2 + .8, -D / 2 + .8], [W / 2 - .8, -D / 2 + .8], [-W / 2 + .8, D / 2 - 1.6], [W / 2 - .8, D / 2 - 1.6]]) if (free(x, z, .2)) F.plant(x, z); }
const REMOTE = { garage: 1, gangoffice: 1, mall: 1 };
const HOLE_MAT = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: T.AlwaysStencilFunc, stencilZPass: T.ReplaceStencilOp });
function doorFit(d) { if (d.fx == null) return null; const nx = Math.sin(d.ry), nz = Math.cos(d.ry); const px = d.fx - nx * 1.2, pz = d.fz - nz * 1.2;
  const o = colNear(px, pz, 1).find(o => !o.circ && o.h > 4 && px > o.x0 && px < o.x1 && pz > o.z0 && pz < o.z1 && !['int', 'int2', 'median'].includes(o.tag)); if (!o || o.tag) return null; // 랜드마크(복잡한 건물)는 따로 지은 실내로
  let D, half; if (Math.abs(nz) > .5) { D = nz > 0 ? d.fz - o.z0 : o.z1 - d.fz; half = Math.min(d.fx - o.x0, o.x1 - d.fx); } else { D = nx > 0 ? d.fx - o.x0 : o.x1 - d.fx; half = Math.min(d.fz - o.z0, o.z1 - d.fz); }
  return { o, fx: d.fx, fz: d.fz, ry: d.ry, W: half * 2 - .6, D: D - .6, h: o.h }; }
function buildInPlace(d) { const fit = doorFit(d); const f = INTERIORS[d.type] || INTERIORS.office; if (!fit) { d.remote = true; return false; }
  INT.dry = {}; try { f(d.name); } catch (e) { if (e !== 'DRY') { INT.dry = null; d.remote = true; return false; } } const need = INT.dry; INT.dry = null;
  if (!need.W || need.W > fit.W || need.D > fit.D) { d.remote = true; return false; }
  IB = DB(); INT.grp = new T.Group(); INT.boxes = []; INT.chars = []; INT.acts = []; INT.seats = []; INT.fit = fit; try { f(d.name); furnish(d.type, need); } finally { INT.fit = null; }
  INT.grp.add(new T.Mesh(dbGeo(IB), new T.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24 }))); scene.add(INT.grp); // 실내가 바깥 땅(잔디 · 보도)보다 항상 위에 그려지게
  // 건물 충돌 상자를 방 모양만큼 비우기
  const o = fit.o; o.off = true; const [r0, s0, r1, s1] = IWbox(-INT.W / 2 - .25, -INT.D / 2 - .25, INT.W / 2 + .25, INT.D / 2 + .25); INT.strips = [];
  for (const [a, b, c, e] of [[o.x0, o.z0, r0, o.z1], [r1, o.z0, o.x1, o.z1], [r0, o.z0, r1, s0], [r0, s1, r1, o.z1]]) if (c - a > .05 && e - b > .05) INT.strips.push(addBox(a, b, c, e, o.h, 'int2'));
  const hole = new T.Mesh(new T.PlaneGeometry(1.9, 2.35), HOLE_MAT); hole.position.set(d.fx + Math.sin(d.ry) * .02, 1.18, d.fz + Math.cos(d.ry) * .02); hole.rotation.y = d.ry; hole.renderOrder = -5; scene.add(hole);
  INT.inplace = { door: d, o, hole }; return true; }
function teardownInPlace() { const IP = INT.inplace; if (!IP) return; scene.remove(INT.grp); INT.grp.traverse(o => { if (o.geometry && o.isMesh) o.geometry.dispose(); }); for (const b of INT.boxes) colRemove(b); for (const b of INT.strips || []) colRemove(b);
  for (const c of INT.chars) { const i = PEDS.indexOf(c); if (i >= 0) PEDS.splice(i, 1); removeChar(c); } INT.boxes = []; INT.strips = []; INT.chars = []; INT.acts = []; IP.o.off = false; scene.remove(IP.hole); INT.inplace = null; INT.active = false; INT.th = 0; INT.ox = 7000; INT.oz = 7000; }
// 여닫이 문짝 (가까운 문 몇 개만 진짜 문)
const DOORM = new Map();
function doorLeaf(d) { const g = new T.Group(); g.position.set(d.fx, 0, d.fz); g.rotation.y = d.ry; const leaves = [];
  const frameC = d.villa ? 0x5a3a22 : 0x2b3138, glassM = new T.MeshPhongMaterial({ color: d.villa ? 0x6b4a2f : 0x355060, transparent: !d.villa, opacity: d.villa ? 1 : .55, shininess: 90, specular: 0x666666 });
  for (const sd of [-1, 1]) { const piv = new T.Group(); piv.position.set(sd * .95, 0, .1); const P = [];
    const bx = (w, h, dd, x, y, z, c) => { const b = new T.BoxGeometry(w, h, dd); b.translate(x, y, z); P.push(tint(b, c)); };
    bx(.07, 2.33, .06, -sd * .035, 1.17, 0, frameC); bx(.07, 2.33, .06, -sd * .915, 1.17, 0, frameC); bx(.95, .08, .06, -sd * .475, .04, 0, frameC); bx(.95, .08, .06, -sd * .475, 2.3, 0, frameC); bx(.95, .14, .065, -sd * .475, 1.0, 0, frameC);
    bx(.03, .4, .05, -sd * .82, 1.15, .06, 0xc9ced3); bx(.03, .4, .05, -sd * .82, 1.15, -.06, 0xc9ced3);
    const fm = new T.Mesh(mergeGeos(P.map(q => q.index ? q.toNonIndexed() : q)), new T.MeshLambertMaterial({ vertexColors: true })); piv.add(fm);
    const gl = new T.Mesh(new T.PlaneGeometry(.8, 2.1), glassM); gl.position.set(-sd * .475, 1.18, 0); piv.add(gl); const gl2 = gl.clone(); gl2.rotation.y = Math.PI; piv.add(gl2); g.add(piv); leaves.push([piv, sd]); }
  scene.add(g); return { g, leaves, open: 0 }; }
function setInst(d, show) { const im = INT.doorInst; if (!im || d.inst == null) return; const M4 = new T.Matrix4(); if (show) { M4.makeRotationY(d.ry); M4.setPosition(d.fx, 0, d.fz); } else M4.makeScale(0, 0, 0); im.setMatrixAt(d.inst, M4); im.instanceMatrix.needsUpdate = true; }
function updateDoorsLive(P, dt) {
  // 가까운 문 3개만 진짜 문짝
  const near = DOORS.filter(d => d.fx != null && Math.abs(d.x - P.x) < 14 && Math.abs(d.z - P.z) < 14).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)).slice(0, 3);
  for (const [d, m] of DOORM) if (!near.includes(d) && !(INT.inplace && INT.inplace.door === d)) { scene.remove(m.g); DOORM.delete(d); setInst(d, true); }
  for (const d of near) if (!DOORM.has(d)) { DOORM.set(d, doorLeaf(d)); setInst(d, false); }
  for (const [d, m] of DOORM) { const nx = Math.sin(d.ry), nz = Math.cos(d.ry); const dx = P.x - d.fx, dz = P.z - d.fz; const front = dx * nx + dz * nz, side = Math.abs(dx * nz - dz * nx);
    const want = !P.inCar && side < 1.6 && front > -3.5 && front < 2.4 ? 1 : 0; m.open += (want - m.open) * Math.min(1, dt * (want ? 5 : 3)); if (want && m.open > .05 && !m.snd) { m.snd = 1; sfx('door', d.fx, d.fz, .5); } if (!want && m.open < .05) m.snd = 0;
    for (const [piv, sd] of m.leaves) piv.rotation.y = sd * 1.45 * (m.open * m.open * (3 - 2 * m.open));
    if (m.open > .03 && !d.remote && !REMOTE[d.type] && (!INT.inplace || INT.inplace.door !== d) && !INT.active) { teardownInPlace(); buildInPlace(d); } }
  // 실내: 안에 있는지 · 멀어지면 치우기
  const IP = INT.inplace; if (IP) { const th = INT.th, c = Math.cos(th), s = Math.sin(th); const lx = (P.x - INT.ox) * c - (P.z - INT.oz) * s, lz = (P.x - INT.ox) * s + (P.z - INT.oz) * c;
    const inside = Math.abs(lx) < INT.W / 2 + .1 && lz > -INT.D / 2 - .1 && lz < INT.D / 2 + .15; if (inside !== INT.active) { INT.active = inside; if (inside) { $('area').innerHTML = (IP.door.name || ({ home: '빌라', apt: '아파트 로비', office: '빌딩' })[IP.door.type] || '실내') + '<small>들어왔어요</small>'; $('area').style.opacity = 1; UI.areaT = 3; } }
    if (!inside && Math.hypot(P.x - IP.door.fx, P.z - IP.door.fz) > 16) teardownInPlace(); } }
// 매 프레임: 문 들어가기 · 실내 상호작용 · 나가기
function updateInterior(P, dt) { INT.cool -= dt; updateDoorMarks(P, GAME.t); if (GAME.state === 'play' && !(INT.active && !INT.inplace)) updateDoorsLive(P, dt); if (P.inCar || P.dead || GAME.cut || P.seq || GAME.state !== 'play') return;
  if (INT.active) { const e = INT.exit; if (!INT.inplace && Math.hypot(P.x - e[0], P.z - e[1]) < .8 && INT.cool <= 0) { exitBuilding(); return; }
    let near = null; for (const a of INT.acts) if (Math.hypot(P.x - a.x, P.z - a.z) < 1.3) near = a; if (near) { if (UI.actShown !== near) { UI.actShown = near; toastHelp(near.text, 2.5); } if (pressed('car')) near.fn(); } else UI.actShown = null; return; }
  if (INT.cool > 0 || (STORY.active && STORY.st && STORY.st.t !== 'goto' && !(STORY.st.t === 'until' && STORY.st.doors))) return; const sp = Math.hypot(P.vx || 0, P.vz || 0); if (sp < .5) return;
  for (const d of DOORS) { if (!(d.remote || REMOTE[d.type] || d.fx == null)) continue; if (Math.abs(d.x - P.x) > 1.2 || Math.abs(d.z - P.z) > 1.2) continue; if (Math.hypot(d.x - P.x, d.z - P.z) > .85) continue; const into = -(P.vx * Math.sin(d.ry) + P.vz * Math.cos(d.ry)) / sp; if (into > .55) { enterBuilding(d); return; } } }
