'use strict';
/* ===================== 차 =====================
   상자로 만든 PS2 느낌 차 10종 · 아케이드 운전 물리 · 신호 지키는 교통 · 경찰 추격용 길찾기 */
const CARS = [];
const CAR_COLORS_LATE = [0xf4f4f0, 0xeeeeea, 0xe8e8e4, 0xc9ccd0, 0xa9aeb3, 0x8a9097, 0x2b2f35, 0x16181b, 0x1f2c48, 0x2c4a7a, 0x6e1f24, 0x8a2a2a, 0x4a5a4a, 0xb9a98a, 0x2f6b8a];
const CT = {
  sedan: { n: '세단', len: 4.7, wid: 1.85, h1: .62, h2: .55, cab: [2.3, -.2], max: 46, acc: 9, grip: 7, hp: 100, cols: CAR_COLORS_LATE },
  compact: { n: '경차', len: 3.6, wid: 1.6, h1: .58, h2: .62, cab: [2, -.15], max: 38, acc: 8, grip: 7.5, hp: 80, cols: [0xf2d16b, 0xe86f8f, 0x8fd16b, 0xdadada, 0x6bb5e8] },
  taxi: { n: '택시', len: 4.7, wid: 1.85, h1: .62, h2: .55, cab: [2.3, -.2], max: 44, acc: 9, grip: 7, hp: 100, cols: [0xf08a24], taxi: 1 },
  suv: { n: 'SUV', len: 4.9, wid: 1.95, h1: .85, h2: .7, cab: [2.9, -.35], max: 44, acc: 9.5, grip: 6.5, hp: 140, cols: [0x111111, 0x1c1c1c, 0x3b3b3b, 0xe9e9e9] },
  police: { n: '경찰차', len: 4.8, wid: 1.88, h1: .64, h2: .56, cab: [2.3, -.2], max: 50, acc: 11, grip: 7.5, hp: 130, cols: [0x1b2a4a], police: 1 },
  pbus: { n: '법무부 호송버스', len: 11.6, wid: 2.5, h1: 1.1, h2: 2, cab: [11, 0], max: 24, acc: 3.5, grip: 5, hp: 400, cols: [0xe9ebee], bus: 1, prison: 1 },
  bus: { n: '시내버스', len: 11, wid: 2.5, h1: 1.1, h2: 1.9, cab: [10.6, 0], max: 26, acc: 4, grip: 5, hp: 260, cols: [0x2a6fc9, 0x3fa34d], bus: 1 },
  truck: { n: '1톤 트럭', len: 5.1, wid: 1.8, h1: .7, h2: .9, cab: [1.6, 1.5], max: 36, acc: 7, grip: 6, hp: 150, cols: [0x1f4fa8, 0xdadada], truck: 1 },
  sports: { n: '스포츠카', len: 4.5, wid: 1.95, h1: .5, h2: .45, cab: [1.9, -.3], max: 62, acc: 15, grip: 9, hp: 90, cols: [0xd61f2b, 0xf4c542, 0x111111, 0x1fa8d6] },
  van: { n: '승합차', len: 5.2, wid: 1.95, h1: .9, h2: 1.1, cab: [4.2, -.4], max: 38, acc: 7, grip: 6, hp: 140, cols: [0xeeeeee, 0x9aa3ad, 0x1f2f4f] },
  bike: { n: '스포츠 바이크', len: 2.1, wid: .75, h1: .6, h2: 0, cab: [0, 0], max: 62, acc: 16, grip: 8, hp: 60, cols: [0x1f2c48, 0xc0392b, 0x111111, 0xf4f4f0, 0x2a7a3a, 0xf39c12], bike: 1, sport: 1 },
  scooter: { n: '배달 스쿠터', len: 1.9, wid: .7, h1: .5, h2: 0, cab: [0, 0], max: 30, acc: 10, grip: 9, hp: 50, cols: [0xd61f2b, 0x1f6fd6, 0xffffff], bike: 1 },
};
const CAR_TXT = {};
function textPlane(key, text, bg, fg, w, h) { let t = CAR_TXT[key]; if (!t) { t = CAR_TXT[key] = new T.MeshBasicMaterial({ map: canvasTex(256, 64, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.font = "900 42px 'Black Han Sans','Noto Sans KR',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 2, W - 12); }), side: T.DoubleSide }); } return new T.Mesh(new T.PlaneGeometry(w, h), t); }
/* ---------- 차 모양: 옆모습 곡선을 둥글게 깎아 만든 차체 + 바퀴 · 등 · 그릴 · 거울 · 번호판 ---------- */
const CAR_COLORS = [0xf4f4f0, 0xeeeeea, 0xe8e8e4, 0xc9ccd0, 0xa9aeb3, 0x8a9097, 0x2b2f35, 0x16181b, 0x1f2c48, 0x2c4a7a, 0x6e1f24, 0x8a2a2a, 0x4a5a4a, 0xb9a98a, 0x2f6b8a, 0xd0b060, 0x5a3a5a];
// 종류마다 비율: L 길이, W 폭, R 바퀴, bh 차체 아래, belt 허리선, hood 보닛 높이, roof 지붕, f/r 앞뒤 오버행, hl 보닛 길이, ws 앞유리 기울기, rw 뒷유리, deck 트렁크 높이, style
const CAR_SHAPE = {
  sedan: { L: 4.7, W: 1.84, R: .33, bh: .3, hood: .86, belt: .95, roof: 1.45, hl: 1.25, ws: .75, rw: .62, deck: .98, tl: .9, style: 'sedan' },
  taxi: { L: 4.7, W: 1.82, R: .33, bh: .3, hood: .86, belt: .95, roof: 1.45, hl: 1.25, ws: .75, rw: .62, deck: .98, tl: .9, style: 'sedan' },
  police: { L: 4.8, W: 1.86, R: .34, bh: .3, hood: .88, belt: .96, roof: 1.47, hl: 1.25, ws: .75, rw: .6, deck: 1, tl: .9, style: 'sedan' },
  compact: { L: 3.6, W: 1.6, R: .29, bh: .28, hood: .82, belt: .92, roof: 1.52, hl: .7, ws: .7, rw: .2, deck: 1.5, tl: .12, style: 'hatch' },
  suv: { L: 4.8, W: 1.92, R: .38, bh: .42, hood: 1.08, belt: 1.15, roof: 1.75, hl: 1.15, ws: .65, rw: .25, deck: 1.72, tl: .18, style: 'hatch' },
  sports: { L: 4.5, W: 1.95, R: .34, bh: .22, hood: .72, belt: .8, roof: 1.2, hl: 1.55, ws: .95, rw: .9, deck: .86, tl: .55, style: 'sedan', wing: 1 },
  van: { L: 5.15, W: 1.95, R: .34, bh: .32, hood: 1.05, belt: 1.15, roof: 2.0, hl: .65, ws: .65, rw: .08, deck: 1.98, tl: .06, style: 'van' },
  truck: { L: 5.1, W: 1.78, R: .33, bh: .38, hood: 1.15, belt: 1.25, roof: 2.0, hl: .2, ws: .25, rw: .02, deck: 1.0, tl: 0, style: 'truck' },
  pbus: { L: 11.6, W: 2.5, R: .53, bh: .42, belt: 1.3, roof: 3.35, style: 'coach' },
  bus: { L: 11, W: 2.5, R: .5, bh: .45, hood: 1.2, belt: 1.35, roof: 3.15, hl: .1, ws: .15, rw: .05, deck: 3.1, tl: 0, style: 'bus' },
};
// 법무부 호송버스: 둥근 모서리 관광버스 몸체 + 남색 띠 + 철창 창문 + 크롬
function coachGeo(color, lite) { const S = Object.assign({}, CAR_SHAPE.pbus); const L = S.L, W = S.W, R = S.R, parts = [], gparts = [];
  const add = (g, c) => (c === 0x1d2a33 && !lite ? gparts : parts).push(tint(g, c)); const B = (w, h, d, x, y, z, c) => add(new T.BoxGeometry(w, h, d).translate(x, y, z), c);
  const zF0 = L / 2 - .18, zR0 = -L / 2 + .18, yb = S.bh, zwf = zF0 - 2.4, zwr = zR0 + 2.75, Ra = R + .1, top0 = S.roof - .15; const zF = L / 2 + .02, zR = -L / 2 - .02, top = S.roof;
  const white = color || 0xe9ebee, navy = 0x1b2b55, blue = 0x2f6fd0, dark = 0x121417, chrome = 0xcfd4d9, gl = 0x1d2a33, tint2 = 0x2a3238;
  const ext = (shape, depth, bev, c) => { const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: lite ? 2 : 4, curveSegments: lite ? 4 : 10 }); g.rotateY(-Math.PI / 2); g.translate(depth / 2, 0, 0); add(g, c); };
  // 옆모습: 바퀴 아치 · 살짝 기운 앞 유리 · 둥근 지붕 끝
  const sh = new T.Shape(); sh.moveTo(zR0 + .2, yb); sh.lineTo(zwr - Ra, yb); sh.lineTo(zwr - Ra, R); sh.absarc(zwr, R, Ra, Math.PI, 0, true); sh.lineTo(zwr + Ra, yb); sh.lineTo(zwf - Ra, yb); sh.lineTo(zwf - Ra, R); sh.absarc(zwf, R, Ra, Math.PI, 0, true);
  sh.lineTo(zwf + Ra, yb); sh.lineTo(zF0 - .25, yb); sh.quadraticCurveTo(zF0 + .05, yb, zF0 + .05, yb + .35); sh.lineTo(zF0 + .02, 1.15); sh.quadraticCurveTo(zF0 - .05, 2.6, zF0 - .32, top0 - .18); sh.quadraticCurveTo(zF0 - .45, top0, zF0 - .9, top0);
  sh.lineTo(zR0 + .5, top0); sh.quadraticCurveTo(zR0 + .05, top0, zR0, top0 - .4); sh.lineTo(zR0, yb + .3); sh.quadraticCurveTo(zR0, yb, zR0 + .2, yb); ext(sh, W - .3, .15, white);
  const sx = W / 2 + .004; // 옆면 (둥근 모서리 바깥)
  for (const s of [-1, 1]) { const X = s * sx;
    B(.02, .62, L - 1.2, X, yb + .5, -.25, navy); B(.022, .07, L - 1, X, yb + .9, -.2, blue); B(.022, .03, L - 1, X, yb + .98, -.2, 0xffffff); // 남색 띠 · 파란 줄
    B(.02, .06, L - .8, X, top - .28, -.3, navy); // 지붕 아래 줄
    // 창문 (어두운 유리) + 철창
    const w0 = zR + .6, w1 = zF - 1.55, wy0 = S.belt + .15, wy1 = top - .5; B(.018, wy1 - wy0, w1 - w0, X, (wy0 + wy1) / 2, (w0 + w1) / 2, tint2);
    for (let z = w0; z <= w1 + .01; z += (w1 - w0) / 6) B(.05, wy1 - wy0 + .08, .09, s * (sx + .015), (wy0 + wy1) / 2, z, 0x3a3f45); // 창틀 기둥
    if (!lite) { for (let z = w0 + .15; z < w1; z += .22) B(.014, wy1 - wy0, .022, s * (sx + .04), (wy0 + wy1) / 2, z, 0x4e555c); for (let y = wy0 + .18; y < wy1; y += .3) B(.014, .02, w1 - w0, s * (sx + .045), y, (w0 + w1) / 2, 0x4e555c); }
    else for (let z = w0 + .2; z < w1; z += .4) B(.012, wy1 - wy0, .03, s * (sx + .04), (wy0 + wy1) / 2, z, 0x9aa1a8);
    // 짐칸 문 (아래) · 반사판 · 바퀴 위 몰딩
    for (const z of [-2.2, -.6, 1]) { B(.012, .5, 1.3, s * (sx + .012), yb + .38, z, 0x14234a); B(.016, .03, .22, s * (sx + .02), yb + .55, z + .45, chrome); }
    for (const z of [zwf, zwr]) { const a = new T.TorusGeometry(Ra + .03, .04, 4, 16, Math.PI); a.rotateY(Math.PI / 2); a.translate(X - s * .02, R, z); add(a, 0x1a1a1a); }
    B(.02, .08, .14, s * (sx + .01), yb + .2, zR + .25, 0xff6a00); B(.02, .08, .14, s * (sx + .01), yb + .2, zF - .6, 0xff9a00); }
  // 오른쪽(보도 쪽, -x) 앞문: 유리 + 철창
  B(.025, top - yb - .55, .95, -sx - .01, (top + yb) / 2 - .2, zF - 1.05, gl); if (!lite) for (let z = zF - 1.45; z < zF - .6; z += .12) B(.012, top - yb - .7, .02, -sx - .03, (top + yb) / 2 - .2, z, 0x9aa1a8); B(.03, top - yb - .5, .05, -sx - .01, (top + yb) / 2 - .2, zF - 1.55, dark); B(.03, top - yb - .5, .05, -sx - .01, (top + yb) / 2 - .2, zF - .55, dark);
  B(.02, top - yb - .6, .7, sx + .01, (top + yb) / 2, zF - 1.0, tint2); // 운전석 창
  // 앞: 큰 앞유리 · 검은 테 · 행선판 · 그릴 · 헤드램프 4개 · 범퍼
  const fw = new T.BoxGeometry(W - .32, 1.55, .06); fw.rotateX(-.09); fw.translate(0, 2.25, zF - .12); add(fw, gl); B(W - .2, .06, .1, 0, 1.47, zF - .03, dark); B(.08, 1.6, .1, 0, 2.25, zF - .1, dark);
  B(W - .5, .3, .05, 0, top - .34, zF - .3, 0x0a0a0a); B(W - .3, .55, .06, 0, .95, zF + .045, white); B(W - .7, .3, .05, 0, .95, zF + .07, 0x22262b); for (let i = 0; i < 4; i++) B(W - .75, .02, .06, 0, .84 + i * .075, zF + .095, chrome);
  for (const s of [-1, 1]) { for (const k of [0, 1]) { B(.2, .14, .06, s * (W / 2 - .3 - k * .24), .75, zF + .06, 0x9ea3a8); B(.17, .11, .07, s * (W / 2 - .3 - k * .24), .75, zF + .07, 0xf6f8ff); } B(.12, .06, .07, s * (W / 2 - .2), .62, zF + .06, 0xf5a623); }
  B(W + .02, .28, .22, 0, yb + .1, zF + .05, 0x2a2d31); B(W - .1, .03, .23, 0, yb + .25, zF + .05, chrome); B(.52, .12, .02, 0, yb + .1, zF + .17, 0xf4f4f4);
  // 거울 (버스처럼 앞으로 뻗은 팔)
  for (const s of [-1, 1]) { const arm = new T.BoxGeometry(.05, .05, .55); arm.rotateY(s * .5); arm.translate(s * (W / 2 + .1), 2.75, zF - .05); add(arm, dark); B(.08, .42, .2, s * (W / 2 + .22), 2.5, zF + .2, dark); B(.02, .36, .16, s * (W / 2 + .22), 2.5, zF + .26, 0x6a7a85); }
  // 뒤: 철창 작은 창 · 세로 미등 · 범퍼 · 엔진 그릴
  B(W - .7, .7, .04, 0, 2.45, zR - .01, tint2); for (let x = -W / 2 + .45; x < W / 2 - .4; x += .14) B(.015, .7, .02, x, 2.45, zR - .035, 0x9aa1a8);
  for (const s of [-1, 1]) { B(.14, .9, .06, s * (W / 2 - .15), 1.3, zR - .02, 0xb3141a); B(.12, .18, .065, s * (W / 2 - .15), .95, zR - .025, 0xf5a623); }
  for (let i = 0; i < 6; i++) B(W - .8, .03, .04, 0, 1.25 + i * .08, zR - .02, 0x2a2d31); B(W + .02, .28, .22, 0, yb + .1, zR - .05, 0x2a2d31); B(.52, .12, .02, 0, yb + .25, zR - .17, 0xf4f4f4);
  // 실내 (앞유리로 보여요): 바닥 · 좌석 · 철창 칸막이
  B(W - .4, .05, L - 1, 0, yb + .55, 0, 0x2b2b2e); for (let z = zF - 2.6; z > zR + 1; z -= .95) for (const s of [-1, 1]) { B(.95, .45, .45, s * .62, yb + .8, z, 0x2a3550); B(.95, .7, .1, s * .62, yb + 1.25, z - .22, 0x2a3550); }
  B(.5, .45, .5, .6, yb + .8, zF - 1.15, 0x222222); B(.5, .75, .1, .6, yb + 1.3, zF - 1.4, 0x222222); B(W - .4, .25, .4, 0, 1.25, zF - .45, 0x1a1a1a);
  if (!lite) for (let x = -W / 2 + .3; x < W / 2 - .2; x += .12) B(.015, 1.9, .015, x, yb + 1.55, zF - 1.75, 0x8a9096); B(W - .4, .04, .04, 0, yb + .62, zF - 1.75, 0x8a9096); B(W - .4, .04, .04, 0, yb + 2.5, zF - 1.75, 0x8a9096);
  // 지붕: 에어컨 · 비상 해치 · 경광등
  B(1.5, .22, 2.2, 0, top + .1, -1.5, 0xd8dadd); B(1.3, .05, 2, 0, top + .23, -1.5, 0xc0c4c8); B(.7, .08, .7, 0, top + .04, 1.8, 0xc9ccd0); B(.7, .08, .7, 0, top + .04, -3.8, 0xc9ccd0);
  for (const s of [-1, 1]) B(.22, .12, .14, s * .45, top + .06, zF - .8, s > 0 ? 0xd61f2b : 0x2e6bd6);
  // 바퀴 (큰 버스 휠 + 크롬 캡)
  for (const z of [zwf, zwr]) for (const s of [-1, 1]) { const x = s * (W / 2 - .2); const t = new T.CylinderGeometry(R, R, .34, lite ? 10 : 18); t.rotateZ(Math.PI / 2); t.translate(x, R, z); add(t, dark);
    const rim = new T.CylinderGeometry(R * .62, R * .62, .35, lite ? 8 : 16); rim.rotateZ(Math.PI / 2); rim.translate(x + s * .005, R, z); add(rim, 0xc9ced3);
    if (!lite) { const hub = new T.CylinderGeometry(R * .28, R * .34, .1, 12); hub.rotateZ(-s * Math.PI / 2); hub.translate(x + s * .2, R, z); add(hub, 0xe6eaee); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const n = new T.CylinderGeometry(.025, .025, .06, 6); n.rotateZ(Math.PI / 2); n.translate(x + s * .19, R + Math.sin(a) * R * .45, z + Math.cos(a) * R * .45); add(n, 0x555a60); } } }
  return { geo: mergeGeos(parts.map(g => g.index ? g.toNonIndexed() : g)), glass: gparts.length ? mergeGeos(gparts.map(g => g.index ? g.toNonIndexed() : g)) : null, inside: null, S, door: null }; }
function carGeo(type, color, rnd0, lite) {
  if (type === 'pbus') return coachGeo(color, lite);
  const r = rnd0 || Math.random; const S0 = CAR_SHAPE[type]; const k = .94 + r() * .1, kh = .96 + r() * .08; const S = Object.assign({}, S0, { L: S0.L * k, roof: S0.roof * kh, hl: S0.hl * (.9 + r() * .2) });
  const L = S.L, W = S.W, R = S.R, parts = [], gparts = [], iparts = []; const add = (g, c) => (c === 0x1d2a33 && !lite ? gparts : parts).push(tint(g, c));
  const B = (w, h, d, x, y, z, c) => add(new T.BoxGeometry(w, h, d).translate(x, y, z), c);
  const dark = 0x141414, chrome = 0xc9ced3, glass = 0x1d2a33, body = color;
  // 옆모습을 앞뒤로(폭 방향) 밀어내서 둥근 모서리 차체
  const ext = (shape, depth, bev, c, x) => { const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev * .35, bevelSegments: lite ? 1 : 2, curveSegments: lite ? 3 : 8 }); g.rotateY(-Math.PI / 2); g.translate((x || 0) + depth / 2, 0, 0); add(g, c); };
  const zF = L / 2, zR = -L / 2; const wb = S.style === 'bus' ? L * .58 : L * (S.style === 'van' ? .6 : .6); const zwf = S.style === 'bus' ? zF - 2.4 : zF - L * .2, zwr = zwf - wb; const yb = S.bh, Ra = R + .07;
  const lower = new T.Shape(); lower.moveTo(zR + .12, yb);
  lower.lineTo(zwr - Ra, yb); lower.absarc(zwr, yb - .02, Ra, Math.PI, 0, true); lower.lineTo(zwf - Ra, yb); lower.absarc(zwf, yb - .02, Ra, Math.PI, 0, true);
  lower.lineTo(zF - .12, yb); lower.quadraticCurveTo(zF + .02, yb + .02, zF, yb + .22);
  if (S.style === 'van' || S.style === 'bus' || S.style === 'truck') { lower.lineTo(zF, S.belt); lower.lineTo(zR, S.belt); }
  else { lower.lineTo(zF + .01, S.hood - .12); lower.quadraticCurveTo(zF, S.hood, zF - .25, S.hood + .02); const zws = zF - S.hl; lower.quadraticCurveTo(zws, S.hood + .08, zws, S.belt);
    const zrw = S.style === 'hatch' ? zR + S.tl : zR + S.tl; lower.lineTo(zrw, S.belt); if (S.style === 'sedan') { lower.lineTo(zR + .25, S.deck); lower.quadraticCurveTo(zR - .02, S.deck - .02, zR, S.deck - .2); } else lower.lineTo(zR + .02, S.belt); }
  lower.lineTo(zR, yb + .25); lower.quadraticCurveTo(zR - .01, yb, zR + .12, yb);
  ext(lower, W - .16, .08, body);
  // 유리 집 (캐빈) + 지붕
  if (S.style === 'sedan' || S.style === 'hatch') { const zws = zF - S.hl, zrw = zR + S.tl; const c = new T.Shape(); c.moveTo(zws + .02, S.belt - .01); c.lineTo(zws - S.ws, S.roof - .04); c.lineTo(zrw + S.rw, S.roof - .04); c.lineTo(zrw - (S.style === 'hatch' ? .02 : 0), S.belt - .01); c.closePath(); ext(c, W * .8, .06, glass);
    const rf = new T.Shape(); rf.moveTo(zws - S.ws - .02, S.roof - .08); rf.lineTo(zrw + S.rw + .02, S.roof - .08); rf.lineTo(zrw + S.rw + .1, S.roof - .01); rf.lineTo(zws - S.ws - .1, S.roof - .01); rf.closePath(); ext(rf, W * .8 + .04, .05, body);
    // A · B · C 필러
    for (const s of [-1, 1]) { const x = s * (W * .4 + .07); const mid = (zws - S.ws * .5 + zrw + S.rw * .5) / 2; B(.05, S.roof - S.belt - .05, .14, x, (S.roof + S.belt) / 2 - .02, mid - .1, body);
      const a = new T.BoxGeometry(.06, .07, Math.hypot(S.ws, S.roof - S.belt) + .05); a.rotateX(Math.atan2(S.roof - S.belt, S.ws)); a.translate(x, (S.roof + S.belt) / 2 - .02, zws - S.ws / 2); add(a, body); }
    if (S.wing) { B(W * .86, .05, .3, 0, S.deck + .25, zR + .25, body); for (const s of [-1, 1]) B(.05, .22, .12, s * W * .32, S.deck + .12, zR + .25, dark); } }
  else if (S.style === 'van') { const c = new T.Shape(); c.moveTo(zF - .05, S.belt); c.lineTo(zF - .05 - S.ws, S.roof - .05); c.lineTo(zR + .05, S.roof - .05); c.lineTo(zR + .05, S.belt); c.closePath(); ext(c, W - .2, .07, body);
    for (const s of [-1, 1]) { B(.02, .55, L * .62, s * (W / 2 + .03), S.belt + .38, -L * .08, glass); } B(W - .35, .62, .03, 0, S.belt + .4, zF - .05 - S.ws / 2 + .05, glass); }
  else if (S.style === 'truck') { // 포터: 앞 캡 + 짐칸
    const c = new T.Shape(); c.moveTo(zF, S.belt); c.lineTo(zF - .2, S.roof); c.lineTo(zF - 1.55, S.roof); c.lineTo(zF - 1.55, S.belt); c.closePath(); ext(c, W - .1, .07, body);
    B(W - .4, .6, .03, 0, S.belt + .38, zF - .08, glass); for (const s of [-1, 1]) B(.02, .5, .8, s * (W / 2 + .02), S.belt + .38, zF - .7, glass);
    const bz0 = zR, bz1 = zF - 1.65; B(W, .1, bz1 - bz0, 0, S.belt - .05, (bz0 + bz1) / 2, 0x8a8a8a); for (const s of [-1, 1]) B(.06, .42, bz1 - bz0, s * W / 2, S.belt + .2, (bz0 + bz1) / 2, 0xb0b0b0); B(W, .42, .06, 0, S.belt + .2, bz0, 0xb0b0b0);
    if (r() < .6) for (let i = 0; i < 3; i++) B(.5 + r() * .3, .35 + r() * .3, .5, (r() - .5) * .8, S.belt + .25, bz0 + .5 + i * .9, pick([0xc9a36a, 0x7a5a3a, 0x3a6a9a])); }
  else if (S.style === 'bus') { B(W - .04, S.roof - S.belt, L - .2, 0, (S.roof + S.belt) / 2, 0, body); for (const s of [-1, 1]) { B(.03, .95, L - 2.6, s * (W / 2 + .01), S.belt + .7, -.6, glass); for (let z = -L / 2 + .9; z < L / 2 - 2; z += 1.4) B(.05, 1, .08, s * (W / 2 + .02), S.belt + .7, z, 0xdddddd); }
    B(W - .2, 1.5, .03, 0, S.belt + .95, L / 2 - .05, glass); B(.04, 1.9, .9, -W / 2 - .01, S.bh + 1.15, L / 2 - 1.3, glass); B(.04, 1.9, .9, -W / 2 - .01, S.bh + 1.15, -.5, glass); B(W - .1, .18, L - .4, 0, S.roof + .05, 0, 0xdedede); B(W * .5, .25, 1.6, 0, S.roof + .25, -L * .25, 0xcfcfcf); }
  // 범퍼 · 그릴 · 등 · 번호판
  const yl = S.style === 'van' || S.style === 'truck' || S.style === 'bus' ? S.bh + .55 : S.hood - .16, ytl = S.style === 'sedan' ? S.deck - .14 : S.belt - .1;
  B(W - .02, .2, .14, 0, yb + .12, zF + .02, body); B(W - .02, .045, .15, 0, yb + .05, zF + .025, 0x1a1a1a); B(W - .04, .018, .16, 0, yb + .17, zF + .03, chrome); B(W - .02, .2, .14, 0, yb + .14, zR - .02, body); B(W - .02, .045, .15, 0, yb + .06, zR - .025, 0x1a1a1a); B(W - .04, .018, .16, 0, yb + .2, zR - .03, chrome);
  B(W * .42, .16, .05, 0, yl - .06, zF + .04, dark); for (let i = 0; i < 3; i++) B(W * .4, .015, .02, 0, yl - .12 + i * .05, zF + .07, chrome);
  for (const s of [-1, 1]) { B(W * .27, .15, .07, s * W * .33, yl, zF + .03, 0x9a9ea3); B(W * .245, .125, .08, s * W * .33, yl, zF + .04, 0xf6f8ff); B(W * .08, .07, .085, s * W * .27, yl, zF + .045, 0xffffff); B(W * .07, .045, .08, s * W * .44, yl - .02, zF + .03, 0xf5a623);
    B(W * .22, .12, .06, s * W * .33, ytl, zR - .02, 0xb3141a); B(W * .08, .06, .065, s * W * .27, ytl - .02, zR - .03, 0xf0f0f0); }
  if (S.style === 'sedan' || S.style === 'hatch') B(W * .5, .04, .06, 0, ytl + .02, zR - .02, 0x8a0f14);
  B(.52, .12, .02, 0, yb + .26, zF + .1, type === 'taxi' || type === 'bus' ? 0xf2d000 : 0xf4f4f4); B(.52, .12, .02, 0, yb + .32, zR - .1, type === 'taxi' || type === 'bus' ? 0xf2d000 : 0xf4f4f4);
  B(.08, .06, .25, -W * .3, yb + .05, zR - .1, 0x555555); // 배기구
  // 거울 · 손잡이 · 문틈
  const ym = S.belt + .08, zm = S.style === 'truck' || S.style === 'bus' || S.style === 'van' ? zF - .35 : zF - S.hl + .1; for (const s of [-1, 1]) { B(.18, .1, .1, s * (W / 2 + .1), ym, zm, body); B(.03, .08, .08, s * (W / 2 + .19), ym, zm, chrome);
    if (S.style !== 'bus' && !lite) { const dz = [zm - .3, zm - 1.35]; for (const z of dz) B(.015, S.belt - yb - .1, .02, s * (W / 2 - .005), (S.belt + yb) / 2 + .02, z, 0x222222); for (const z of [zm - .55, zm - 1.55]) if (z > zR + .5) B(.03, .03, .16, s * (W / 2 + .01), S.belt - .12, z, chrome); } }
  // 바퀴: 타이어 + 휠(스포크) + 허브
  const rimC = pick([0xbfc4c9, 0x9aa0a6, 0x2a2a2a, 0xd8d8d8]), spokes = type === 'sports' ? 10 : pick([5, 5, 6, 10]);
  // 바퀴는 따로 (굴러가고 앞바퀴는 꺾이게): 가운데(0,0,0) 기준으로 만들고 자리만 기록
  const wheelGeo = {}, wheelSpots = [];
  for (const s of [-1, 1]) { const wp = []; const W2 = (g, c) => wp.push(tint(g, c));
    const t = new T.CylinderGeometry(R, R, .25, lite ? 9 : 18); t.rotateZ(Math.PI / 2); W2(t, dark);
    if (lite) { const rm = new T.CylinderGeometry(R * .6, R * .6, .26, 7); rm.rotateZ(Math.PI / 2); W2(rm, rimC); }
    else { const rim = new T.CylinderGeometry(R * .66, R * .66, .26, 14); rim.rotateZ(Math.PI / 2); rim.translate(s * .005, 0, 0); W2(rim, 0x2f2f2f);
      const wire = spokes === 10 && type !== 'sports'; const ns = wire ? 18 : spokes; for (let i = 0; i < ns; i++) { const a = i / ns * Math.PI * 2; const sp = new T.BoxGeometry(.015, R * .6, wire ? .014 : .05); sp.translate(0, R * .3, 0); if (wire) sp.rotateZ(i % 2 ? .25 : -.25); sp.rotateX(a); sp.translate(s * .135, 0, 0); W2(sp, rimC); }
      const ring = new T.TorusGeometry(R * .64, .018, 5, 18); ring.rotateY(Math.PI / 2); ring.translate(s * .13, 0, 0); W2(ring, rimC); const side = new T.TorusGeometry(R * .84, R * .1, 4, 18); side.rotateY(Math.PI / 2); side.translate(s * .1, 0, 0); W2(side, 0x262626);
      const tread = new T.TorusGeometry(R * .99, .012, 3, 24); tread.rotateY(Math.PI / 2); W2(tread, 0x3a3a3a); // 타이어 홈 (굴러가는 게 보이게)
      for (let i = 0; i < 6; i++) { const b = new T.BoxGeometry(.255, .03, .045); b.translate(0, R - .012, 0); b.rotateX(i / 6 * Math.PI * 2); W2(b, 0x2c2c2c); }
      const hub = new T.CylinderGeometry(R * .16, R * .16, .27, 8); hub.rotateZ(Math.PI / 2); hub.translate(s * .005, 0, 0); W2(hub, rimC); }
    wheelGeo[s] = mergeGeos(wp.map(g => g.index ? g.toNonIndexed() : g)); }
  for (const z of [zwf, zwr]) for (const s of [-1, 1]) { const x = s * (W / 2 - .13); wheelSpots.push([x, R, z, s, z === zwf]);
    const liner = new T.CylinderGeometry(R + .08, R + .08, .3, 12, 1, true, -Math.PI / 2, Math.PI); liner.rotateZ(Math.PI / 2); liner.translate(x - s * .06, R + .02, z); add(liner, 0x0a0a0a); // 바퀴 아치 안쪽 (차체에 붙어 있음)
    if (lite) { const g = wheelGeo[s].clone(); g.translate(x, R, z); parts.push(g); } }
  if (S.style === 'bus') for (const s of [-1, 1]) { const t = new T.CylinderGeometry(R, R, .25, 16); t.rotateZ(Math.PI / 2); t.translate(s * (W / 2 - .13), R, zwr - 1.2); add(t, dark); }
  // 옆 크롬 띠 · 헤드라이트 렌즈
  if (S.style !== 'bus') for (const sd of [-1, 1]) { B(.02, .035, L * .86, sd * (W / 2 + .012), yb + (S.belt - yb) * .45, -.05, 0x2a2a2a); B(.022, .012, L * .86, sd * (W / 2 + .015), yb + (S.belt - yb) * .45 + .02, -.05, chrome); B(.02, .02, L * .7, sd * (W / 2 + .01), S.belt - .02, -.1, 0x1c1c1c); }
  // 실내 (유리로 비쳐 보여요): 대시보드 · 핸들 · 앞좌석 2 + 머리받침 · 뒷좌석
  if (!lite && (S.style === 'sedan' || S.style === 'hatch' || S.style === 'van' || S.style === 'truck')) { const ic = pick([0x2a2a2a, 0x3a3530, 0xb8a88a, 0x4a4a52]); const IB = (w, h, d, x, y, z, c, rx) => { const g = new T.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); iparts.push(tint(g, c)); };
    const zws = S.style === 'van' || S.style === 'truck' ? zF - .4 : zF - S.hl, zd = zws - .15, zs = zd - (S.style === 'van' || S.style === 'truck' ? .7 : S.ws + .5); const ys = yb + .25;
    IB(W * .84, .22, .35, 0, S.belt - .02, zd, 0x1a1a1a); const wh = new T.TorusGeometry(.17, .022, 5, 14); wh.rotateX(-.35); wh.translate(W * .22, S.belt + .08, zd - .25); iparts.push(tint(wh, 0x111111));
    const hr = Math.min(ys + .78, S.roof - .3), zc = zR + (S.tl || .6) + .2; for (const sd of [-1, 1]) { IB(.48, .14, .5, sd * W * .22, ys, zs, ic); IB(.48, Math.min(.62, hr - ys - .1), .12, sd * W * .22, ys + Math.min(.38, (hr - ys) / 2), zs - .27, ic, -.15); IB(.26, .14, .1, sd * W * .22, hr, zs - .32, ic); }
    if (S.style !== 'truck' && L > 4 && zs - 1.3 > zc) { IB(W * .8, .14, .5, 0, ys, zs - .95, ic); IB(W * .8, Math.min(.58, hr - ys - .05), .12, 0, ys + Math.min(.36, (hr - ys) / 2), zs - 1.2, ic, -.12); } IB(.2, .25, .6, 0, ys - .02, zs + .05, 0x1a1a1a); }
  // 문 자리: 앞문 (앞바퀴 뒤 ~ B필러)
  const zH = S.style === 'van' || S.style === 'truck' ? zF - .45 : zF - S.hl + .05, dl = S.style === 'sports' ? 1.25 : S.style === 'truck' ? 1.15 : S.style === 'van' ? 1 : S.style === 'hatch' && type === 'compact' ? .95 : 1.1;
  const door = (S.style === 'bus') ? null : { zH, dl, y0: yb + .06, belt: S.belt, top: S.style === 'truck' ? S.roof - .12 : S.style === 'van' ? S.belt + .75 : S.roof - .1, ws: S.style === 'van' || S.style === 'truck' ? .1 : S.ws, gx: S.style === 'van' || S.style === 'truck' ? W / 2 - .02 : W * .4 + .05 };
  return { geo: mergeGeos(parts), glass: gparts.length ? mergeGeos(gparts.map(g => g.index ? g.toNonIndexed() : g)) : null, inside: iparts.length ? mergeGeos(iparts.map(g => g.index ? g.toNonIndexed() : g)) : null, S, door, wheels: lite ? null : { geo: wheelGeo, spots: wheelSpots } };
}
const CARGLASS = new T.MeshPhongMaterial({ color: 0x223038, transparent: true, opacity: .48, shininess: 140, specular: 0xcccccc, depthWrite: false, side: T.DoubleSide });
// 앞문 한 짝: 경첩(앞쪽)을 축으로 열려요. side +1 = 운전석(왼쪽, +x)
function doorMesh(D, W, color, side) { const piv = new T.Group(); piv.position.set(side * (W / 2 - .01), 0, D.zH); const P = [];
  const panel = new T.BoxGeometry(.03, D.belt - D.y0, D.dl - .02); panel.translate(side * .008, (D.belt + D.y0) / 2, -D.dl / 2); P.push(tint(panel, color));
  const gl = D.top - D.belt; const fr = new T.Shape(); fr.moveTo(0, 0); fr.lineTo(-D.dl + .08, 0); fr.lineTo(-D.dl + .12, gl); fr.lineTo(-D.ws * .8 - .02, gl); fr.lineTo(-.02, .04); fr.closePath(); const fg = new T.ShapeGeometry(fr); fg.rotateY(-Math.PI / 2); const glass = tint(fg, 0x1d2a33); glass.translate(side * (D.gx - (W / 2 - .01)), D.belt, 0); P.push(glass);
  const g2 = null;
  const topb = new T.BoxGeometry(.04, .04, D.dl - D.ws * .8); topb.translate(side * (D.gx - (W / 2 - .01)) - side * .02, D.top - .01, -(D.dl + D.ws * .8) / 2 + .04); P.push(tint(topb, color));
  const h = new T.BoxGeometry(.025, .028, .15); h.translate(side * .03, D.belt - .12, -D.dl + .25); P.push(tint(h, 0xc9ced3)); // 손잡이
  const inner = new T.BoxGeometry(.02, D.belt - D.y0 - .1, D.dl - .1); inner.translate(-side * .01, (D.belt + D.y0) / 2, -D.dl / 2); P.push(tint(inner, 0x2a2a2a)); // 문 안쪽
  const G2 = [glass]; const op = P.filter(g => !G2.includes(g)); const m = new T.Mesh(mergeGeos(op.map(g => g.index ? g.toNonIndexed() : g)), new T.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x444444, side: T.DoubleSide })); m.castShadow = true; piv.add(m); piv.add(new T.Mesh(mergeGeos([glass.index ? glass.toNonIndexed() : glass]), CARGLASS)); return piv; }
function carModel(type, color) {
  const CTS = CT[type], parts = [];
  let m, grp = new T.Group(); const W = CTS.wid;
  if (CTS.sport) { const P2 = []; const E = (rx, ry, rz, x, y, z, c, rot) => { const g = new T.SphereGeometry(1, 14, 10); g.scale(rx, ry, rz); if (rot) g.rotateX(rot); g.translate(x, y, z); P2.push(tint(g, c)); }; const Bx = (w, h, d, x, y, z, c, rot) => { const g = new T.BoxGeometry(w, h, d); if (rot) g.rotateX(rot); g.translate(x, y, z); P2.push(tint(g, c)); };
      const Cy = (r1, r2, h, x, y, z, c, rz, rx) => { const g = new T.CylinderGeometry(r1, r2, h, 14); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); P2.push(tint(g, c)); }; const dk = 0x141414, sil = 0xb8bec4;
      E(.2, .2, .62, 0, .78, .55, color, -.35); E(.26, .2, .42, 0, .62, .3, color); Bx(.05, .32, .5, .21, .62, .32, color); Bx(.05, .32, .5, -.21, .62, .32, color); // 앞 카울 · 옆 카울
      E(.2, .14, .34, 0, .95, .08, color); E(.15, .06, .4, 0, .92, -.35, 0x1a1a1a); E(.13, .1, .3, 0, .95, -.62, color, .3); // 탱크 · 안장 · 꼬리
      const ws = new T.SphereGeometry(.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); ws.scale(.9, 1, .5); ws.rotateX(-1); ws.translate(0, 1.02, .66); P2.push(tint(ws, 0x2a3a44)); // 바람막이
      Bx(.24, .22, .4, 0, .48, .1, 0x5a5f66); Cy(.08, .08, .26, 0, .4, .2, sil, Math.PI / 2); for (const i of [-1, 0, 1]) Bx(.26, .02, .3, 0, .5 + i * .05, .1, 0x777777); // 엔진
      Cy(.05, .06, .55, .16, .5, -.52, sil, 0, Math.PI / 2 + .35); Cy(.065, .065, .14, .16, .58, -.78, 0x333333, 0, Math.PI / 2 + .35); // 배기구
      for (const sd of [-1, 1]) { Cy(.022, .022, .62, sd * .09, .52, .78, sil, 0, -.45); } Bx(.5, .03, .03, 0, .98, .5, dk); for (const sd of [-1, 1]) Cy(.018, .018, .1, sd * .25, .98, .5, 0x333333, Math.PI / 2); // 포크 · 핸들
      Bx(.18, .09, .04, 0, .84, .86, 0xfff6d8); Bx(.14, .05, .04, 0, .88, -.8, 0xb3141a); Bx(.14, .09, .02, 0, .7, -.82, 0xf2f2f2); Cy(.03, .03, .55, 0, .42, -.42, dk, 0, Math.PI / 2 - .3); // 등 · 번호판 · 스윙암
      for (const z of [-.68, .72]) { const t = new T.TorusGeometry(.26, .065, 8, 18); t.rotateY(Math.PI / 2); t.translate(0, .32, z); P2.push(tint(t, dk)); const r = new T.CylinderGeometry(.21, .21, .06, 16); r.rotateZ(Math.PI / 2); r.translate(0, .32, z); P2.push(tint(r, 0x2a2a2a)); for (let i = 0; i < 6; i++) { const sp = new T.BoxGeometry(.02, .19, .035); sp.translate(0, .1, 0); sp.rotateX(i / 6 * Math.PI * 2); sp.translate(.035, .32, z); P2.push(tint(sp, sil)); } const dsk = new T.CylinderGeometry(.15, .15, .01, 16); dsk.rotateZ(Math.PI / 2); dsk.translate(.06, .32, z); P2.push(tint(dsk, 0x9a9a9a)); }
      m = new T.Mesh(mergeGeos(P2.map(g => g.index ? g.toNonIndexed() : g)), new T.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x555555 })); }
  else if (CTS.bike) { const B = (w, h, d, x, y, z, c) => parts.push(boxGeo(w, h, d, x, y, z, c)); const dark = 0x151515;
    const sh = new T.SphereGeometry(.32, 10, 8); sh.scale(.75, .7, 1.6); sh.translate(0, .62, -.05); parts.push(tint(sh, color)); B(.3, .1, .62, 0, .9, -.18, dark); const fr = new T.SphereGeometry(.2, 8, 6); fr.scale(1, 1.6, .8); fr.translate(0, .78, .55); parts.push(tint(fr, color));
    B(.06, .55, .06, 0, 1.05, .62, 0x888888); B(.62, .04, .04, 0, 1.32, .62, dark); B(.18, .1, .06, 0, 1.12, .72, 0xfff6d8); B(.5, .45, .45, 0, 1.1, -.62, 0xd61f2b); B(.52, .06, .47, 0, 1.34, -.62, 0xaa1820);
    for (const z of [-.68, .66]) { const w = new T.CylinderGeometry(.27, .27, .12, 14); w.rotateZ(Math.PI / 2); w.translate(0, .27, z); parts.push(tint(w, dark)); const h = new T.CylinderGeometry(.13, .13, .13, 8); h.rotateZ(Math.PI / 2); h.translate(0, .27, z); parts.push(tint(h, 0xaaaaaa)); }
    m = new T.Mesh(mergeGeos(parts), new T.MeshPhongMaterial({ vertexColors: true, shininess: 60 })); }
  else { const { geo, S, door, glass, inside, wheels } = carGeo(type, color); if (wheels) { const wm = new T.MeshPhongMaterial({ vertexColors: true, shininess: 30, specular: 0x222222 }); grp.wheels = []; for (const [x, y, z, sd, front] of wheels.spots) { const piv = new T.Group(); piv.position.set(x, y, z); const w = new T.Mesh(wheels.geo[sd], wm); w.castShadow = true; piv.add(w); grp.add(piv); grp.wheels.push({ piv, w, front, r: y }); } } if (glass) grp.add(new T.Mesh(glass, CARGLASS)); if (inside) grp.add(new T.Mesh(inside, new T.MeshLambertMaterial({ vertexColors: true }))); m = new T.Mesh(geo, new T.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x444444 }));
    if (door) { grp.doors = {}; for (const sd of [1, -1]) { const dp = doorMesh(door, W, color, sd); grp.add(dp); grp.doors[sd] = dp; }
      // 문 열면 보이는 실내: 어두운 문틀 · 시트 · 핸들
      const ins = []; for (const sd of [1, -1]) { const o = new T.BoxGeometry(.02, door.belt - door.y0 - .06, door.dl - .06); o.translate(sd * (W / 2 - .025), (door.belt + door.y0) / 2, door.zH - door.dl / 2); ins.push(tint(o, 0x161616)); }
      const im = new T.Mesh(mergeGeos(ins.map(g => g.index ? g.toNonIndexed() : g)), new T.MeshLambertMaterial({ vertexColors: true })); grp.add(im); grp.doorInfo = door; }
    if (CTS.police) { const lb = new T.Mesh(mergeGeos([boxGeo(W * .62, .1, .28, 0, 0, 0, 0x222222), boxGeo(W * .28, .14, .26, -W * .15, .1, 0, 0xff2020), boxGeo(W * .28, .14, .26, W * .15, .1, 0, 0x2050ff)]), new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x220000 })); lb.position.set(0, S.roof + .04, -.2); grp.add(lb);
      const st = mergeGeos([-1, 1].flatMap(s => [boxGeo(.02, .16, S.L * .85, s * (W / 2 + .005), S.belt - .22, 0, 0xc6f01e), boxGeo(.02, .06, S.L * .85, s * (W / 2 + .006), S.belt - .38, 0, 0xffffff)])); grp.add(new T.Mesh(st, new T.MeshLambertMaterial({ vertexColors: true })));
      for (const s of [-1, 1]) { const t = textPlane('pol', '경찰 POLICE', '#1b2a4a', '#ffffff', 1.7, .32); t.rotation.y = s * Math.PI / 2; t.position.set(s * (W / 2 + .03), S.belt - .02, -.3); grp.add(t); } }
    if (CTS.taxi) { const sg = new T.Mesh(new T.BoxGeometry(.62, .2, .26), new T.MeshLambertMaterial({ color: 0xf7f2d0, emissive: 0x443300 })); sg.position.set(0, S.roof + .1, -.1); grp.add(sg); const t = textPlane('taxi', '서울 TAXI', '#f7f2d0', '#111111', .6, .17); t.position.set(0, S.roof + .1, .035); grp.add(t); const t2 = t.clone(); t2.rotation.y = Math.PI; t2.position.z = -.235; grp.add(t2);
      for (const s of [-1, 1]) { const t3 = textPlane('taxi2', '개인택시', color === 0xf08a24 ? '#f08a24' : '#e8e8e4', '#1a3f8f', 1.2, .26); t3.rotation.y = s * Math.PI / 2; t3.position.set(s * (W / 2 + .03), S.belt - .2, -.2); grp.add(t3); } }
    if (CTS.prison) { for (const s of [-1, 1]) { // 글씨 대신 둥근 휘장 (모양으로)
        const E = new T.Group(); const disc = new T.Mesh(new T.CylinderGeometry(.34, .34, .03, 28), new T.MeshPhongMaterial({ color: 0xf2f2f2, shininess: 60 })); disc.rotation.z = Math.PI / 2; E.add(disc); const ring = new T.Mesh(new T.TorusGeometry(.3, .03, 6, 28), new T.MeshPhongMaterial({ color: 0x1b2b55 })); ring.rotation.y = Math.PI / 2; ring.position.x = s * .02; E.add(ring);
        const st = new T.Mesh(new T.CylinderGeometry(.16, .16, .04, 5), new T.MeshPhongMaterial({ color: 0x2f6fd0 })); st.rotation.z = Math.PI / 2; st.position.x = s * .01; E.add(st); E.position.set(s * (W / 2 + .02), .92, -.9); grp.add(E); } }
    if (CTS.bus && !CTS.prison) { const t = textPlane('bus' + color, color === 0x3fa34d ? '3216 잠실' : '362 잠실역', '#111', '#ffcc33', 1.8, .34); t.position.set(0, S.roof - .25, S.L / 2 + .02); grp.add(t); for (const s of [-1, 1]) { const t2 = textPlane('bus2' + color, color === 0x3fa34d ? '3216 송파 ↔ 잠실' : '362 잠실역 ↔ 가락시장', '#111', '#ffcc33', 2.6, .3); t2.rotation.y = s * Math.PI / 2; t2.position.set(s * (W / 2 + .03), S.roof - .25, 1); grp.add(t2); } } }
  m.castShadow = true; grp.add(m);
  if (CTS.bike && !CTS.sport) { const t = textPlane('baedal', '배달', '#d61f2b', '#fff', .46, .2); t.position.set(0, 1.1, -.86); t.rotation.y = Math.PI; grp.add(t); }
  scene.add(grp); return { g: grp, body: m };
}
function spawnCar(type, x, z, yaw, opt) {
  const S = CT[type]; const color = (opt && opt.color) || pick(S.cols); const M = carModel(type, color);
  const c = Object.assign({ type, S, g: M.g, body: M.body, color, x, z, y: 0, yaw, v: 0, vs: 0, steer: 0, hp: S.hp, drv: null, pas: [], ai: null, r: S.wid / 2 + .05, half: S.len / 2 - S.wid / 2 * .8, thr: 0, wreck: false, fire: 0, smokeT: 0, roll: 0, pitch: 0, stuckT: 0 }, opt || {});
  CARS.push(c); placeCar(c); return c;
}
function removeCar(c) { scene.remove(c.g); c.body.geometry.dispose(); c.gone = true; if (c.eng) c.eng.stop(); if (c.sir) c.sir.stop(); if (c.drv && !c.drv.isPlayer && !c.drv.mission) removeChar(c.drv); for (const p of c.pas) if (!p.isPlayer && !p.mission) removeChar(p); const i = CARS.indexOf(c); if (i >= 0) CARS.splice(i, 1); }
function placeCar(c) { const lift = c.S.bike ? 0 : Math.abs(c.pitch || 0) * c.S.len * .36 + Math.abs(c.roll || 0) * c.S.wid * .5; c.g.position.set(c.x, c.y + lift, c.z); c.g.rotation.set(c.pitch, c.yaw, c.roll, 'YXZ'); // 기울어도 바퀴가 땅 밑으로 안 들어가게
  const WH = c.g.wheels; if (WH) { const now = performance.now(), dt = Math.min(.1, (now - (c._wt || now)) / 1000); c._wt = now; for (const h of WH) { h.w.rotation.x += (c.v || 0) * dt / h.r; if (h.front) h.piv.rotation.y = (c.steer || 0) * .55; } }
  const D = c.g.doors; if (D) { c.dOpen = c.dOpen || { 1: 0, '-1': 0 }; for (const sd of [1, -1]) { if (c.doorT && c.doorT[sd] > 0) { c.doorT[sd] -= 1 / 60; c.dOpen[sd] = Math.min(1, c.dOpen[sd] + .12); } else if (!c.holdDoor || !c.holdDoor[sd]) c.dOpen[sd] = Math.max(0, c.dOpen[sd] - .07); D[sd].rotation.y = -sd * 1.1 * Math.sin(c.dOpen[sd] * Math.PI / 2); } } }
function pulseDoor(c, sd, t) { if (!c.g.doors) return; (c.doorT || (c.doorT = {}))[sd] = t || .8; sfx('door', c.x, c.z, .6); }
// 차의 충돌 원 2개 (앞 · 뒤)
function carCircles(c) { const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), h = Math.max(0, c.half); return [[c.x + fx * h, c.z + fz * h], [c.x - fx * h, c.z - fz * h]]; }

/* ---------- 운전 물리 (아케이드) ---------- */
function driveCar(c, dt, inp) {
  const S = c.S; if (c.wreck) { inp = { thr: 0, brk: 1, steer: 0, hb: 1 }; }
  if (c.sink > 0) { c.sink += dt; c.y = Math.max(-3.4, -c.sink * 1.2); c.v *= .9; c.vs *= .9; c.x += Math.sin(c.yaw) * c.v * dt; c.z += Math.cos(c.yaw) * c.v * dt; placeCar(c); return; }
  const canRev = c.drv === PLAYER || inp.rev; const fwd = inp.thr - (c.v > .5 ? 0 : canRev ? inp.brk : 0); if (!canRev && inp.brk && !inp.thr && Math.abs(c.v) < .6) c.v = 0; /* AI는 브레이크로 후진하지 않음 */ const max = S.max * (c.hp < S.hp * .3 ? .7 : 1);
  if (inp.brk && c.v > .5) c.v -= 26 * dt; else if (fwd > 0) c.v += S.acc * fwd * (1 - Math.max(0, c.v) / max) * dt * 1.6; else if (fwd < 0) c.v = Math.max(-11, c.v + S.acc * fwd * dt); else c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), (2 + Math.abs(c.v) * .05) * dt);
  if (inp.hb) c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 9 * dt);
  // 조향: 빠를수록 덜 꺾이고, 핸드브레이크면 미끄러져요
  const tgt = inp.steer * (S.bike ? .6 : .55) / (1 + Math.abs(c.v) / 22); c.steer += (tgt - c.steer) * Math.min(1, dt * 7);
  const wb = Math.max(1.4, S.len * .62); const yr = c.v / wb * Math.tan(c.steer) * (S.bus ? .75 : 1); const grip = inp.hb ? 1.5 : S.grip;
  c.vs += -yr * c.v * dt * (inp.hb ? .35 : .12); c.vs -= c.vs * Math.min(1, grip * dt); c.yaw -= yr * dt;
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), rx = -fz, rz = fx;
  const ox = c.x, oz = c.z; c.x += (fx * c.v + rx * c.vs) * dt; c.z += (fz * c.v + rz * c.vs) * dt;
  // 미끄러질 때 끽 소리 · 연기
  if ((Math.abs(c.vs) > 4 || (inp.hb && Math.abs(c.v) > 12)) && c === PLAYER.car) { c.skidT = (c.skidT || 0) - dt; if (c.skidT <= 0) { sfx('screech', c.x, c.z, .5); c.skidT = .45; } if (Math.random() < .5) FX.smoke(c.x - fx * c.half, .3, c.z - fz * c.half, .6); }
  // 벽 · 건물 충돌
  let hitN = null; for (const k of [1, -1]) { const p = { x: c.x + fx * c.half * k, z: c.z + fz * c.half * k }; const h = pushOut(p, c.r, 0); if (h) { c.x += p.x - (c.x + fx * c.half * k); c.z += p.z - (c.z + fz * c.half * k); hitN = h; } }
  if (hitN) { const vx = fx * c.v + rx * c.vs, vz = fz * c.v + rz * c.vs; const imp = -(vx * hitN.nx + vz * hitN.nz); if (imp > 0) { const nvx = vx + hitN.nx * imp * 1.35, nvz = vz + hitN.nz * imp * 1.35; c.v = (nvx * fx + nvz * fz) * .85; c.vs = (nvx * rx + nvz * rz) * .6; if (imp > 5) carDamage(c, imp * 1.6, 'wall'); } }
  // 물에 빠지면 가라앉아요
  if (isWater(c.x, c.z) && !c.sink) { c.sink = .01; sfx('splash', c.x, c.z, 1); FX.splash(c.x, c.z); }
  c.roll += (-c.vs * .025 - c.roll) * Math.min(1, dt * 6); c.pitch += (((c.v - (c.pv || 0)) / Math.max(dt, .001)) * -.004 - c.pitch) * Math.min(1, dt * 5); c.pitch = clamp(c.pitch, -.06, .06); c.pv = c.v;
  c.spd = Math.hypot(c.x - ox, c.z - oz) / Math.max(dt, 1e-3);
  placeCar(c);
}
function carDamage(c, dmg, why) {
  if (c.wreck) return; c.hp -= dmg; if (why !== 'bullet' && dmg > 6) { sfx(dmg > 25 ? 'crash' : 'hit', c.x, c.z, Math.min(1.2, dmg / 30)); if (dmg > 20) sfx('glass', c.x, c.z, .5); }
  if (c.ai === 'traffic' && why !== 'bullet') { c.ai = 'stopped'; c.stopT = 3; c.honkT = .1; }
  if (c.hp <= 0 && !c.fire) { c.fire = 4; }
}
function explodeCar(c) {
  c.wreck = true; c.fire = 0; c.body.material.color.setHex(0x2a2a2a); sfx('explode', c.x, c.z, 1.6); FX.explosion(c.x, 1, c.z); c.v = 0; c.vs = 0; c.y = 0; c.pitch = .05; c.roll = .08; placeCar(c);
  explosionDamage(c.x, c.z, 9, c);
}
/* ---------- 신호등 (큰 교차로) ---------- */
const LIGHTS = []; let lightHeads = null;
function setupLights() {
  for (const n of MAP.nodes) { const big = n.e.filter(e => e.r.w >= 20).length; if (n.e.length >= 3 && big >= 2) { n.light = true; LIGHTS.push(n); } }
  const geo = new T.BoxGeometry(.5, 1.2, .5); lightHeads = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ color: 0xffffff }), LIGHTS.length * 4); const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(1, 1, 1);
  const pole = new T.InstancedMesh(new T.CylinderGeometry(.12, .12, 6, 5), mat(0x4a4f55), LIGHTS.length * 4); let i = 0;
  for (const n of LIGHTS) { const wh = Math.max(...n.e.filter(e => e.r.h).map(e => e.r.w), 10) / 2 + 1.5, wv = Math.max(...n.e.filter(e => !e.r.h).map(e => e.r.w), 10) / 2 + 1.5;
    for (const [dx, dz, hz] of [[wv, wh, 1], [-wv, -wh, 1], [wv, -wh, 0], [-wv, wh, 0]]) { m.compose(new T.Vector3(n.x + dx, 3, n.z + dz), q, s); pole.setMatrixAt(i, m); m.compose(new T.Vector3(n.x + dx, 5.4, n.z + dz), q, s); lightHeads.setMatrixAt(i, m); lightHeads.setColorAt(i, new T.Color(0x00ff00)); i++; addCirc(n.x + dx, n.z + dz, .2, 6); } }
  scene.add(pole); scene.add(lightHeads);
}
// 가로(동서) 도로가 초록이면 true
const lightPhase = n => Math.floor((GAME.t + n.id * 7) / 16) % 2 === 0;
const lightAmber = n => (GAME.t + n.id * 7) % 16 > 13.5;
function updateLightColors() { if (!lightHeads) return; const c = new T.Color(); let i = 0; for (const n of LIGHTS) { const ph = lightPhase(n), am = lightAmber(n); for (const hz of [1, 1, 0, 0]) { const green = hz ? ph : !ph; lightHeads.setColorAt(i++, c.setHex(green ? (am ? 0xffb000 : 0x22ff44) : 0xff2222)); } } lightHeads.instanceColor.needsUpdate = true; }

/* ---------- 교통 (차선 따라 달리는 AI) ---------- */
const TRAFFIC_MAX = MOBILE ? 26 : 48;
const laneRight = (e, d) => [-(e.dz * d), e.dx * d];
function nodeMargin(n, e) { let m = 0; for (const o of n.e) if (o.r.h !== e.r.h) m = Math.max(m, o.r.w / 2); return m + 1.5; }
function lanePoint(e, d, s, lane) { const [rx, rz] = laneRight(e, d); const lo = LANES(e.r)[Math.min(lane, LANES(e.r).length - 1)]; const bx = d > 0 ? e.a.x + e.dx * s : e.b.x - e.dx * s, bz = d > 0 ? e.a.z + e.dz * s : e.b.z - e.dz * s; return [bx + rx * lo, bz + rz * lo]; }
function spawnTraffic(px, pz) {
  for (let t = 0; t < 10; t++) { const e = MAP.edges[Math.floor(Math.random() * MAP.edges.length)]; if (e.r.w < 10) continue; const d = Math.random() < .5 ? 1 : -1, lane = rint(0, LANES(e.r).length - 1); const m0 = nodeMargin(d > 0 ? e.a : e.b, e), m1 = nodeMargin(d > 0 ? e.b : e.a, e); if (e.L - m0 - m1 < 10) continue; const s = rnd(m0, e.L - m1);
    const [x, z] = lanePoint(e, d, s, lane); const dd = Math.hypot(x - px, z - pz); if (dd < 70 || dd > 230) continue; if (CARS.some(c => Math.hypot(c.x - x, c.z - z) < 12)) continue;
    const r = Math.random(); const type = e.r.name === '송파대로' && r < .12 ? 'bus' : r < .2 ? 'taxi' : r < .45 ? 'sedan' : r < .58 ? 'compact' : r < .7 ? 'suv' : r < .78 ? 'van' : r < .85 ? 'truck' : r < .9 ? 'sports' : e.r.w < 20 && r < .95 ? 'scooter' : r < .97 ? 'bike' : 'sedan';
    const yaw = Math.atan2(e.dx * d, e.dz * d); const c = spawnCar(type, x, z, yaw, { ai: 'traffic', e, d, s, lane, tv: (e.r.w >= 26 ? 15 : e.r.w >= 16 ? 12 : 8) * rnd(.85, 1.1) });
    const drv = makeChar(pedSpec()); drv.inCar = c; c.drv = drv; drv.an.mode = type === 'scooter' ? 'drive' : 'drive'; return c; }
}
function bez(p0, p1, p2, t) { const u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; }
// AI 차 멈추기: 브레이크를 계속 밟아도 후진하지 않게 (예전엔 멈춘 차가 혼자 뒤로 달렸어요)
function aiBrake(c, dt) { if (Math.abs(c.v) < .6) { c.v = 0; c.vs = (c.vs || 0) * .8; placeCar(c); return; } driveCar(c, dt, c.v > 0 ? { thr: 0, brk: 1, steer: 0, hb: 0 } : { thr: 1, brk: 0, steer: 0, hb: 0 }); if (Math.abs(c.v) < .6) c.v = 0; }
function trafficAI(c, dt, P) {
  // 앞차 · 사람 · 신호 확인해서 목표 속도 정하기
  let tv = c.tv; const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  for (const o of CARS) { if (o === c || o.gone) continue; const dx = o.x - c.x, dz = o.z - c.z; if (Math.abs(dx) > 26 || Math.abs(dz) > 26) continue; const ahead = dx * fx + dz * fz, lat = Math.abs(dx * fz - dz * fx); if (ahead > 0 && ahead < 24 && lat < 2.4) tv = Math.min(tv, Math.max(0, (ahead - 8) * .9)); }
  const tgtP = PLAYER.inCar ? null : PLAYER; if (tgtP && !tgtP.dead) { const dx = tgtP.x - c.x, dz = tgtP.z - c.z, ahead = dx * fx + dz * fz, lat = Math.abs(dx * fz - dz * fx); if (ahead > 0 && ahead < 14 && lat < 1.9) { tv = Math.min(tv, Math.max(0, ahead - 4)); if (ahead < 9) { c.honkT = c.honkT || 1.2; } } }
  for (const p of PEDS) { if (p.dead || p.inCar) continue; const dx = p.x - c.x, dz = p.z - c.z; if (Math.abs(dx) > 20 || Math.abs(dz) > 20) continue; const ahead = dx * fx + dz * fz, lat = Math.abs(dx * fz - dz * fx); if (ahead > -1 && ahead < 18 && lat < 2.4) tv = Math.min(tv, Math.max(0, (ahead - 4.5) * .8)); }
  if (c.seg === 'turn') { /* 교차로 안에서는 멈추지 않아요 */ }
  else { const end = c.d > 0 ? c.e.b : c.e.a; if (end.light) { const green = c.e.r.h ? lightPhase(end) : !lightPhase(end); const toEnd = c.e.L - nodeMargin(end, c.e) - c.s; if ((!green || lightAmber(end)) && toEnd > -1 && toEnd < 30) tv = Math.min(tv, Math.max(0, (toEnd - 1.5) * 1.2)); } }
  c.v += clamp(tv - c.v, -12 * dt, 5 * dt); if (c.v < 0) c.v = 0;
  if (c.honkT) { c.honkT -= dt; if (c.honkT <= 0) { c.honkT = 0; if (Math.random() < .5) { const h = Audio2.horn(); if (h) { h.set(.05 / (1 + dist2(c.x, c.z, P.x, P.z) / 400)); setTimeout(() => { h.set(0); setTimeout(() => h.stop(), 100); }, 350); } } } }
  // 차선 따라가기
  if (c.seg === 'turn') { c.bt += c.v * dt / c.blen; if (c.bt >= 1) { c.seg = null; c.e = c.ne; c.d = c.nd; c.s = nodeMargin(c.d > 0 ? c.e.a : c.e.b, c.e); } else { const [x, z] = bez(c.b0, c.b1, c.b2, c.bt), [x2, z2] = bez(c.b0, c.b1, c.b2, Math.min(1, c.bt + .02)); c.yaw = Math.atan2(x2 - x, z2 - z); c.x = x; c.z = z; } }
  if (!c.seg) { c.s += c.v * dt; const end = c.d > 0 ? c.e.b : c.e.a, mEnd = nodeMargin(end, c.e);
    if (c.s > c.e.L - mEnd) { // 다음 길 고르기 (직진 60%)
      const opts = end.e.filter(e => e !== c.e && e.r.w >= 10 && !(e.r.name === '올림픽대교' && Math.random() < .5)); let ne = c.e;
      if (opts.length) { const straight = opts.find(e => e.r === c.e.r); ne = straight && Math.random() < .6 ? straight : pick(opts); }
      if (ne === c.e) { c.d *= -1; c.s = nodeMargin(c.d > 0 ? c.e.a : c.e.b, c.e); c.yaw += Math.PI; }
      else { const nd = ne.a === end ? 1 : -1; const lane = Math.min(c.lane, LANES(ne.r).length - 1); const p0 = lanePoint(c.e, c.d, c.e.L - mEnd, c.lane), p2 = lanePoint(ne, nd, nodeMargin(end, ne), lane);
        const p1 = [ (Math.abs(ne.dx) > .5 ? p0[0] : p2[0]), (Math.abs(ne.dx) > .5 ? p2[1] : p0[1]) ]; const straightTurn = ne.r === c.e.r;
        c.seg = 'turn'; c.b0 = p0; c.b1 = straightTurn ? [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2] : (c.e.r.h ? [p2[0], p0[1]] : [p0[0], p2[1]]); c.b2 = p2; c.bt = 0; c.blen = Math.max(4, Math.hypot(p2[0] - p0[0], p2[1] - p0[1]) * 1.15); c.ne = ne; c.nd = nd; c.lane = lane; } }
    if (!c.seg) { const [x, z] = lanePoint(c.e, c.d, c.s, c.lane); c.x = x; c.z = z; c.yaw = Math.atan2(c.e.dx * c.d, c.e.dz * c.d); } }
  c.y = 0; c.roll *= .9; c.pitch *= .9; placeCar(c);
}

/* ---------- 길찾기 (경찰 · 미션 차량) ---------- */
function nearestNode(x, z) { let b = null, bd = 1e18; for (const n of MAP.nodes) { const d = dist2(n.x, n.z, x, z); if (d < bd) { bd = d; b = n; } } return b; }
function route(x0, z0, x1, z1) { const s = nearestNode(x0, z0), t = nearestNode(x1, z1); const dist = new Map([[s, 0]]), prev = new Map(), Q = [s];
  while (Q.length) { Q.sort((a, b) => dist.get(a) - dist.get(b)); const n = Q.shift(); if (n === t) break; for (const e of n.e) { const m = e.a === n ? e.b : e.a; const nd = dist.get(n) + e.L; if (!dist.has(m) || nd < dist.get(m)) { dist.set(m, nd); prev.set(m, n); Q.push(m); } } }
  const out = []; let n = t; while (n && n !== s) { out.unshift([n.x, n.z]); n = prev.get(n); } out.unshift([s.x, s.z]); out.push([x1, z1]); return out; }
// 목표 지점으로 운전 (길이 없으면 직진) — 경찰 · 적 · 미션 차량 공용
function steerTo(c, dt, tx, tz, opt) {
  opt = opt || {}; const now = GAME.t; if (!c.path || now - (c.pathT || 0) > 2.5 || c.pathTgt && dist2(c.pathTgt[0], c.pathTgt[1], tx, tz) > 400) { const d = Math.hypot(tx - c.x, tz - c.z); c.path = d > 60 ? route(c.x, c.z, tx, tz) : [[tx, tz]]; c.pi = 0; c.pathT = now; c.pathTgt = [tx, tz]; }
  while (c.pi < c.path.length - 1 && dist2(c.x, c.z, c.path[c.pi][0], c.path[c.pi][1]) < 18 * 18) c.pi++;
  let [wx, wz] = c.path[c.pi]; if (c.pi === 0 && c.path.length > 1 && dist2(c.x, c.z, wx, wz) > dist2(c.x, c.z, c.path[1][0], c.path[1][1])) { c.pi = 1; [wx, wz] = c.path[1]; }
  const want = Math.atan2(wx - c.x, wz - c.z); let da = wrapA(want - c.yaw); const d = Math.hypot(tx - c.x, tz - c.z);
  let thr = opt.speed != null ? clamp((opt.speed - c.v) * .3, -1, 1) : 1, brk = 0; if (Math.abs(da) > 1.2 && c.v > 12) { thr = 0; brk = 1; } if (opt.stopAt && d < opt.stopAt) { thr = 0; brk = c.v > 1 ? 1 : 0; }
  // 막히면 후진
  if (c.v < 1.2 && thr > 0) c.stuckT += dt; else c.stuckT = Math.max(0, c.stuckT - dt); if (c.revT > 0) { c.revT -= dt; driveCar(c, dt, { thr: -1, brk: 0, steer: -Math.sign(da), hb: 0 }); return; } if (c.stuckT > 1.4) { c.revT = 1.1; c.stuckT = 0; }
  driveCar(c, dt, { thr, brk, steer: clamp(-da * 2.2, -1, 1), hb: Math.abs(da) > 1.4 && c.v > 10 ? 1 : 0 });
}
function updateCars(dt, P) {
  updateLightColors();
  for (let i = CARS.length - 1; i >= 0; i--) { const c = CARS[i]; const d = Math.hypot(c.x - P.x, c.z - P.z);
    if (!c.mission && c !== P.car && (d > 280 || (c.wreck && d > 120))) { removeCar(c); continue; }
    if (c.dOpen && (c.dOpen[1] > 0 || c.dOpen[-1] > 0 || (c.doorT && (c.doorT[1] > 0 || c.doorT[-1] > 0)))) placeCar(c);
    c.g.visible = d < 420;
    if (c.fire > 0) { c.fire -= dt; if (Math.random() < .6) FX.fire(c.x + rnd(-.5, .5), 1.2, c.z + rnd(-.5, .5)); if (c.fire <= 0) explodeCar(c); }
    else if (!c.wreck && c.hp < c.S.hp * .35 && Math.random() < .3) FX.smoke(c.x + Math.sin(c.yaw) * c.S.len * .4, 1.1, c.z + Math.cos(c.yaw) * c.S.len * .4, .8);
    if (c === P.car) continue;
    if (c.kin) { c.kin(c, dt); placeCar(c); }
    else if (c.ai === 'traffic' && c.drv && !c.drv.dead) trafficAI(c, dt, P);
    else if (c.ai === 'stopped') { aiBrake(c, dt); c.stopT -= dt; if (c.stopT <= 0 && c.drv && !c.drv.dead && !c.wreck) { c.ai = 'flee'; } }
    else if (c.ai === 'flee' && c.drv && !c.drv.dead) { const ax = c.x - P.x, az = c.z - P.z; steerTo(c, dt, c.x + ax * 3, c.z + az * 3, { speed: 22 }); }
    else if (c.ai === 'police' || c.ai === 'chase' || c.ai === 'goto') { if (c.drv && !c.drv.dead && c.aiFn) c.aiFn(c, dt, P); else aiBrake(c, dt); }
    else if (Math.abs(c.v) > .1 || Math.abs(c.vs) > .1 || c.sink) driveCar(c, dt, { thr: 0, brk: 0, steer: 0, hb: 1 });
    // 운전자 · 승객 자리
    for (const ch of [c.drv, ...c.pas]) if (ch && !ch.isPlayer && !ch.dead) seatChar(c, ch); }
  // 차끼리 부딪힘
  for (let i = 0; i < CARS.length; i++) for (let j = i + 1; j < CARS.length; j++) { const a = CARS[i], b = CARS[j]; if (Math.abs(a.x - b.x) > 14 || Math.abs(a.z - b.z) > 14) continue; collideCars(a, b); }
  // 차가 사람을 치어요
  for (const c of CARS) { const sp = Math.abs(c.v); if (sp < 3 || c.kin) continue; for (const ch of [...PEDS, ...ENEMIES, PLAYER]) { if (ch.dead || ch.inCar || ch === c.drv) continue; for (const [x, z] of carCircles(c)) { if (dist2(x, z, ch.x, ch.z) < (c.r + .4) ** 2) { hitByCar(ch, c); break; } } } }
  const want = GAME.cut ? 0 : TRAFFIC_MAX; { const nt = CARS.filter(c => c.ai === 'traffic').length; if (nt < want) for (let i = 0; i < (nt < want * .5 ? 3 : 1); i++) spawnTraffic(P.x, P.z); }
}
function collideCars(a, b) {
  for (const [ax, az] of carCircles(a)) for (const [bx, bz] of carCircles(b)) { const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz), m = a.r + b.r; if (d >= m || d < 1e-4) continue; const nx = dx / d, nz = dz / d, pen = m - d;
    const am = a.kin ? 1e4 : a.ai === 'traffic' || a.ai === 'parked' && !a.v ? 1.4 : 1, bm = b.kin ? 1e4 : b.ai === 'traffic' || b.ai === 'parked' && !b.v ? 1.4 : 1, tot = am + bm;
    a.x -= nx * pen * bm / tot; a.z -= nz * pen * bm / tot; b.x += nx * pen * am / tot; b.z += nz * pen * am / tot;
    const avx = Math.sin(a.yaw) * a.v, avz = Math.cos(a.yaw) * a.v, bvx = Math.sin(b.yaw) * b.v, bvz = Math.cos(b.yaw) * b.v; const rel = (avx - bvx) * nx + (avz - bvz) * nz;
    if (rel > 0) { const imp = rel; for (const c of [a, b]) if (c.ai === 'traffic') { c.ai = 'stopped'; c.stopT = 3; c.honkT = .4; } a.v -= imp * .6 * Math.sign(a.v || 1) * (bm / tot); b.v += imp * .5 * (am / tot);
      const pc = PLAYER.inCar, mine = a === pc || b === pc || a.mission || b.mission || a.S.police || b.S.police; if (imp > 4 && !a.kin && !b.kin) { if (mine) { carDamage(a, imp * 1.3, 'car'); carDamage(b, imp * 1.3, 'car'); } else { for (const q of [a, b]) { sfx('hit', q.x, q.z, Math.min(.8, imp / 30)); if (q.ai === 'traffic') { q.ai = 'stopped'; q.stopT = 2.5; q.honkT = .2; } } } if (a === pc || b === pc) { shake(Math.min(1, imp / 20)); const o = a === pc ? b : a; if (o.S.police) crime('hitcop', o.x, o.z); } } }
    placeCar(a); placeCar(b); return; }
}
function seatChar(c, ch) { const S = c.S, i = c.pas.indexOf(ch), sx = S.bike ? 0 : ch === c.drv ? S.wid * .22 : -S.wid * .22, sz = S.bike ? -.1 : i > 0 ? -1 : (S.bus ? S.len / 2 - 1.2 : .15); const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
  ch.x = c.x + cs * sx + sn * sz; ch.z = c.z - sn * sx + cs * sz; ch.y = c.y + (S.bike ? .45 : S.bus ? .55 : c.type === 'sports' ? -.1 : c.type === 'suv' || c.type === 'van' || c.type === 'truck' ? .2 : .1); { const SH = CAR_SHAPE[c.type]; if (SH && !S.bike && !S.bus) { const sc = ch.sc || 1, hw = Math.min(SH.bh + .28, SH.roof - .04 - .9 * sc); ch.y = c.y + hw - .5 * sc; } } ch.yaw = c.yaw; ch.an.mode = ch === c.drv ? (S.bike ? 'ride' : 'drive') : 'passenger'; ch.an.steer = c.steer; animChar(ch, 1 / 60); placeChar(ch); ch.g.rotation.x = c.pitch; ch.g.rotation.z = c.roll; ch.g.visible = c.g.visible; }
