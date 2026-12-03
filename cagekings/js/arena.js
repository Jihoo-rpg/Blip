// 옥타곤 경기장: 팔각 케이지 · 캔버스 매트 · 기둥 패드 · 무대 · 조명 트러스 · 전광판 · 관중 · 레이저 · 연기
(function () {
const T = THREE;
const R_OCT = 4.6;               // 중심~꼭짓점 (실제 30피트급)
const AP = R_OCT * Math.cos(Math.PI / 8); // 중심~면 (선수가 갈 수 있는 한계)
const STAGE = 1.15;              // 무대 높이 (매트 = 이 높이)
const cvTex = (w, h, draw, rep) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); draw(c, w, h); const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.cv = cv; return t; };
const speck = (c, w, h, n, a, sz) => { for (let i = 0; i < n; i++) { c.fillStyle = Math.random() < .5 ? `rgba(255,255,255,${a * Math.random()})` : `rgba(0,0,0,${a * Math.random()})`; const s = (sz || 2) * (.5 + Math.random()); c.fillRect(Math.random() * w, Math.random() * h, s, s); } };

// 리그 로고 (왕관 + CK) — 도형으로 그림
function drawLogo(c, cx, cy, s, col, col2) {
  c.save(); c.translate(cx, cy);
  c.fillStyle = col; c.beginPath(); // 왕관
  c.moveTo(-s, s * .35); c.lineTo(-s, -s * .45); c.lineTo(-s * .5, 0); c.lineTo(0, -s * .7); c.lineTo(s * .5, 0); c.lineTo(s, -s * .45); c.lineTo(s, s * .35); c.closePath(); c.fill();
  c.fillStyle = col2; for (const x of [-s, 0, s]) { c.beginPath(); c.arc(x, x ? -s * .52 : -s * .78, s * .11, 0, 7); c.fill(); }
  c.fillRect(-s, s * .42, s * 2, s * .16);
  c.restore();
}
function matTexture() {
  return cvTex(2048, 2048, (c, W) => {
    const S = W / (R_OCT * 2 + .6), C = W / 2;
    c.fillStyle = '#e9e6df'; c.fillRect(0, 0, W, W);
    // 캔버스 천 결
    for (let i = 0; i < 90000; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * .035})`; c.fillRect(Math.random() * W, Math.random() * W, 2 + Math.random() * 6, 1); }
    // 바깥 팔각 테두리 띠 (검정)
    const oct = (r) => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; const x = C + Math.cos(a) * r * S, y = C + Math.sin(a) * r * S; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
    oct(R_OCT + .3); c.fillStyle = '#121214'; c.fill(); oct(R_OCT - .55); c.fillStyle = '#e9e6df'; c.fill();
    // 다시 천 결 (안쪽)
    c.save(); oct(R_OCT - .55); c.clip(); for (let i = 0; i < 40000; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * .03})`; c.fillRect(Math.random() * W, Math.random() * W, 3 + Math.random() * 5, 1); } c.restore();
    // 테두리 글자 (리그 이름 반복)
    c.font = `900 ${S * .26}px "Black Han Sans","Arial Black",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8 + Math.PI / 8; c.save(); c.translate(C + Math.cos(a) * (R_OCT - .12) * S, C + Math.sin(a) * (R_OCT - .12) * S); c.rotate(a + Math.PI / 2); c.fillStyle = i % 2 ? '#d4a531' : '#f2f2f2'; c.fillText(i % 2 ? '★ CAGE KINGS ★' : 'CAGE KINGS', 0, 0); c.restore(); }
    // 가운데 로고: 붉은 원 + 왕관
    c.globalAlpha = .9; c.fillStyle = '#b3181f'; c.beginPath(); c.arc(C, C, S * 1.25, 0, 7); c.fill();
    c.strokeStyle = '#121214'; c.lineWidth = S * .06; c.beginPath(); c.arc(C, C, S * 1.32, 0, 7); c.stroke();
    drawLogo(c, C, C - S * .18, S * .62, '#f4f1ea', '#d4a531');
    c.fillStyle = '#f4f1ea'; c.font = `900 ${S * .3}px "Black Han Sans","Arial Black",sans-serif`; c.fillText('CAGE KINGS', C, C + S * .62);
    c.globalAlpha = 1;
    // 양쪽 코너 표시 (빨강 · 파랑)
    for (const [ang, col] of [[Math.PI, '#c8202a'], [0, '#1f5fd1']]) { c.fillStyle = col; c.save(); c.translate(C + Math.cos(ang) * (R_OCT - .9) * S, C); c.beginPath(); c.arc(0, 0, S * .22, 0, 7); c.fill(); c.restore(); }
    // 사용감 (땀 · 얼룩)
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(80,60,40,${Math.random() * .05})`; c.beginPath(); c.ellipse(C + (Math.random() - .5) * S * 7, C + (Math.random() - .5) * S * 7, S * (.1 + Math.random() * .4), S * (.05 + Math.random() * .2), Math.random() * 3, 0, 7); c.fill(); }
  });
}
function fenceTexture() { // 검은 비닐 코팅 철망 (마름모)
  return cvTex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(18,18,20,1)'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w / 2, 0); c.lineTo(w, h / 2); c.lineTo(w / 2, h); c.closePath(); c.stroke(); c.strokeStyle = 'rgba(90,90,96,.9)'; c.lineWidth = 1.5; c.stroke(); });
}

function buildArena(scene, opt = {}) {
  const A = { R: R_OCT, AP, STAGE, lights: [], update: null, screens: [] };
  const add = (m) => { scene.add(m); return m; };
  const std = (o) => new T.MeshStandardMaterial(o);
  scene.background = new T.Color(0x05060a);
  scene.fog = new T.FogExp2(0x07080d, .018);
  // ---- 바닥 (어두운 경기장 바닥) ----
  const floor = add(new T.Mesh(new T.CircleGeometry(60, 64), std({ color: 0x0b0c10, roughness: .9 }))); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  // ---- 무대 (팔각 단) ----
  const octShape = (r) => { const s = new T.Shape(); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); } s.closePath(); return s; };
  const stageGeo = new T.ExtrudeGeometry(octShape(R_OCT + 1.1), { depth: STAGE, bevelEnabled: false }); stageGeo.rotateX(-Math.PI / 2);
  const skirt = add(new T.Mesh(stageGeo, std({ color: 0x111114, roughness: .55, metalness: .3 }))); skirt.receiveShadow = true;
  // 무대 옆면 LED 띠
  const led = add(new T.Mesh(new T.CylinderGeometry(R_OCT + 1.13, R_OCT + 1.13, .12, 8, 1, true), new T.MeshBasicMaterial({ color: 0xd4202a, side: T.DoubleSide }))); led.rotation.y = Math.PI / 8; led.position.y = STAGE * .55;
  A.led = led;
  // 매트
  const mat = add(new T.Mesh(new T.ShapeGeometry(octShape(R_OCT + 1.05)), std({ map: matTexture(), roughness: .82 })));
  mat.rotation.x = -Math.PI / 2; mat.position.y = STAGE + .005; mat.receiveShadow = true; A.mat = mat;
  // 매트 UV를 위에서 본 텍스처에 맞춤
  { const p = mat.geometry.attributes.position, uv = mat.geometry.attributes.uv, k = R_OCT * 2 + .6; for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / k, .5 + p.getY(i) / k); uv.needsUpdate = true; }
  // ---- 케이지: 기둥 8개 (검은 패드) · 철망 · 위 난간 패드 · 아래 패드 ----
  const padM = std({ color: 0x141416, roughness: .6 }), metal = std({ color: 0x2a2c31, roughness: .35, metalness: .85 });
  const fenceTex = fenceTexture(); const fenceH = 1.8;
  for (let i = 0; i < 8; i++) {
    const a = (i + .5) / 8 * Math.PI * 2, x = Math.cos(a) * R_OCT, z = Math.sin(a) * R_OCT;
    const post = add(new T.Mesh(new T.CylinderGeometry(.11, .11, fenceH + .3, 18), padM)); post.position.set(x, STAGE + (fenceH + .3) / 2, z); post.castShadow = true;
    const cap = add(new T.Mesh(new T.SphereGeometry(.12, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), padM)); cap.position.set(x, STAGE + fenceH + .3, z);
    // 패드에 붙은 리그 문양 (빨간 띠)
    const band = add(new T.Mesh(new T.CylinderGeometry(.112, .112, .5, 18, 1, true), std({ color: 0xb3181f, roughness: .5 }))); band.position.set(x, STAGE + 1.1, z);
    // 면 (다음 기둥까지)
    const a2 = (i + 1.5) / 8 * Math.PI * 2, x2 = Math.cos(a2) * R_OCT, z2 = Math.sin(a2) * R_OCT, L = Math.hypot(x2 - x, z2 - z), mx = (x + x2) / 2, mz = (z + z2) / 2, ry = -Math.atan2(z2 - z, x2 - x);
    const ft = fenceTex.clone(); ft.needsUpdate = true; ft.wrapS = ft.wrapT = T.RepeatWrapping; ft.repeat.set(L / .07, fenceH / .07);
    const fence = add(new T.Mesh(new T.PlaneGeometry(L - .2, fenceH), std({ map: ft, transparent: true, alphaTest: .35, side: T.DoubleSide, roughness: .5, metalness: .6 }))); fence.position.set(mx, STAGE + .2 + fenceH / 2, mz); fence.rotation.y = ry;
    const top = add(new T.Mesh(new T.CylinderGeometry(.09, .09, L, 14), padM)); top.position.set(mx, STAGE + fenceH + .2, mz); top.rotation.set(0, ry, Math.PI / 2); top.castShadow = true;
    const bot = add(new T.Mesh(new T.BoxGeometry(L, .2, .14), padM)); bot.position.set(mx, STAGE + .1, mz); bot.rotation.y = ry;
    // 가로 철봉 (중간)
    const rail = add(new T.Mesh(new T.CylinderGeometry(.02, .02, L, 8), metal)); rail.position.set(mx, STAGE + 1.05, mz); rail.rotation.set(0, ry, Math.PI / 2);
  }
  // ---- 무대 계단 · 출입문 쪽 ----
  for (let k = 0; k < 4; k++) { const st = add(new T.Mesh(new T.BoxGeometry(1.4, STAGE * (k + 1) / 4, .4), std({ color: 0x17181c, roughness: .7 }))); st.position.set(R_OCT + 1.1 + (3 - k) * .4 + .2, STAGE * (k + 1) / 8, 0); st.castShadow = st.receiveShadow = true; }
  // ---- 위: 팔각 전광판 + 조명 트러스 ----
  const jb = new T.Group(); jb.position.y = STAGE + 8.5; add(jb);
  const jbCanvas = document.createElement('canvas'); jbCanvas.width = 1024; jbCanvas.height = 256; const jbTex = new T.CanvasTexture(jbCanvas); jbTex.encoding = T.sRGBEncoding;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const s = add(new T.Mesh(new T.PlaneGeometry(2.4, 1.2), new T.MeshBasicMaterial({ map: jbTex }))); s.position.set(Math.sin(a) * 1.7, 0, Math.cos(a) * 1.7); s.rotation.y = a; jb.add(s); }
  const jbBody = new T.Mesh(new T.CylinderGeometry(1.75, 1.75, 1.3, 8), std({ color: 0x0c0c0f, metalness: .6, roughness: .4 })); jbBody.rotation.y = Math.PI / 8; jb.add(jbBody);
  A.jb = { canvas: jbCanvas, tex: jbTex };
  const truss = std({ color: 0x1c1d22, metalness: .8, roughness: .35 });
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; const r = R_OCT + .4; const a2 = (i + 1.5) / 8 * Math.PI * 2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, x2 = Math.cos(a2) * r, z2 = Math.sin(a2) * r, L = Math.hypot(x2 - x, z2 - z);
    const b = add(new T.Mesh(new T.BoxGeometry(L, .25, .25), truss)); b.position.set((x + x2) / 2, STAGE + 7.2, (z + z2) / 2); b.rotation.y = -Math.atan2(z2 - z, x2 - x);
    // 조명 기구 (원통 + 빛 원뿔)
    const fix = add(new T.Mesh(new T.CylinderGeometry(.13, .17, .3, 12), std({ color: 0x0e0e10, metalness: .6, roughness: .4 }))); fix.position.set(x, STAGE + 6.95, z);
    const lens = add(new T.Mesh(new T.CircleGeometry(.12, 12), new T.MeshBasicMaterial({ color: 0xfff6e0 }))); lens.position.set(x, STAGE + 6.79, z); lens.rotation.x = Math.PI / 2;
  }
  // 빛 기둥 (공기 중 빛줄기, 은은하게)
  const beamMat = new T.MeshBasicMaterial({ color: 0xfff1d6, transparent: true, opacity: .018, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2, r = R_OCT + .4; const cone = add(new T.Mesh(new T.ConeGeometry(2.6, 6.8, 24, 1, true), beamMat)); cone.position.set(Math.cos(a) * r * .55, STAGE + 3.5, Math.sin(a) * r * .55); cone.lookAt(0, STAGE, 0); cone.rotateX(Math.PI / 2); }
  // ---- 조명 ----
  scene.add(new T.HemisphereLight(0x8a96b8, 0x120c08, .22));
  const key = new T.SpotLight(0xfff4e2, 1.7, 30, .62, .45, 1.2); key.position.set(0, STAGE + 9, 0); key.target.position.set(0, STAGE, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.camera.near = 3; key.shadow.camera.far = 20; scene.add(key, key.target);
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; const s = new T.SpotLight(0xfff0dc, .75, 26, .42, .6, 1.4); s.position.set(Math.cos(a) * 6, STAGE + 7, Math.sin(a) * 6); s.target.position.set(0, STAGE + 1, 0); scene.add(s, s.target); }
  // 색 무대 조명 (입장 · 다운 때 연출)
  const colorA = new T.PointLight(0xd4202a, 0, 18), colorB = new T.PointLight(0x2a5fd4, 0, 18); colorA.position.set(-5, STAGE + 4, 0); colorB.position.set(5, STAGE + 4, 0); scene.add(colorA, colorB); A.colorA = colorA; A.colorB = colorB;
  // 무빙 레이저 (객석 위)
  const laserMat = new T.MeshBasicMaterial({ color: 0xff2a3a, transparent: true, opacity: .0, blending: T.AdditiveBlending, depthWrite: false });
  const lasers = []; for (let i = 0; i < 10; i++) { const l = add(new T.Mesh(new T.CylinderGeometry(.015, .015, 40, 6, 1, true), laserMat)); l.position.set(0, STAGE + 9, 0); l.userData.k = i; lasers.push(l); } A.laserMat = laserMat;
  // ---- 관중석 (계단식 · 앉은 사람 인스턴스) ----
  crowd(scene, A);
  // ---- 업데이트: 레이저 · 카메라 플래시 · 전광판 ----
  A.flashT = 0;
  A.update = (t, hype) => {
    led.material.color.setHSL((t * .05) % 1 * 0 + .99, .85, .35 + .1 * Math.sin(t * 3));
    for (const l of lasers) { const k = l.userData.k, a = t * .6 + k * .63; l.rotation.set(Math.sin(a) * .9 + Math.PI / 2 * .2, a, Math.cos(a * 1.3) * .8); }
    laserMat.opacity += ((hype > .5 ? .22 : 0) - laserMat.opacity) * .05;
    if (A.flashes) { for (const f of A.flashes) { f.life -= .016; f.m.material.opacity = Math.max(0, f.life * 3); if (f.life <= 0 && Math.random() < (.004 + hype * .03)) { f.life = .25; f.m.position.copy(A.seatPos[(Math.random() * A.seatPos.length) | 0]); f.m.position.y += 1.1; } } }
  };
  return A;
}

function crowd(scene, A) {
  const mg = (list) => { const gs = list.map(g => g.index ? g.toNonIndexed() : g); let n = 0; gs.forEach(g => n += g.attributes.position.count); const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0; gs.forEach(g => { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }); const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(P, 3)); r.setAttribute('normal', new T.BufferAttribute(N, 3)); return r; };
  const ell = (rx, ry, rz, x, y, z) => { const g = new T.SphereGeometry(1, 9, 7); g.scale(rx, ry, rz); g.translate(x, y, z); return g; };
  const cyl = (r1, r2, h, x, y, z, rx = 0) => { const g = new T.CylinderGeometry(r2, r1, h, 7); g.rotateX(rx); g.translate(x, y, z); return g; };
  const gTop = mg([cyl(.16, .19, .5, 0, .3, 0), ell(.21, .09, .13, 0, .52, 0), cyl(.05, .055, .42, .2, .3, .08, -.5), cyl(.05, .055, .42, -.2, .3, .08, -.5)]);
  const gLeg = mg([ell(.18, .09, .14, 0, .05, 0), cyl(.075, .07, .42, .09, .05, .21, Math.PI / 2), cyl(.075, .07, .42, -.09, .05, .21, Math.PI / 2), cyl(.06, .05, .44, .1, -.18, .42), cyl(.06, .05, .44, -.1, -.18, .42)]);
  const gSkin = mg([ell(.1, .12, .105, 0, .72, .01), cyl(.045, .045, .12, 0, .6, 0)]);
  const gHair = mg([ell(.108, .085, .11, 0, .78, -.012)]);
  const N = 2400; const parts = [[gTop, .85], [gLeg, .85], [gSkin, .7], [gHair, .95]].map(([g, r]) => new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: r, color: 0x777777 }), N)); // 관중석은 어둡게 (케이지에 시선)
  const pal = ['#2b2f36', '#3d5a80', '#8d2f2f', '#1d1d1d', '#dedede', '#6b5a3a', '#4a6e8a', '#b84a62', '#2f6b4f', '#c8c2b4', '#111111', '#7a1f1c'], pants = ['#1f1f22', '#2b3a55', '#4a4a4f', '#334466'], skins = ['#e8c3a0', '#d9ab84', '#c99872', '#b07a55', '#f1d2b6', '#8d5a3b'], hairs = ['#1a1512', '#2b211c', '#3a2a20', '#5a4030', '#8a6a4a', '#9a9a9a'];
  const PK = a => a[(Math.random() * a.length) | 0]; const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), col = new T.Color();
  const tierMat = new T.MeshStandardMaterial({ color: 0x15161b, roughness: .9 }); A.seatPos = [];
  let i = 0;
  for (let r = 0; r < 14 && i < N; r++) {
    const rad = 9.5 + r * 1.05, h = .2 + r * .55;
    const tier = new T.Mesh(new T.CylinderGeometry(rad + .5, rad + .5, .55, 48, 1, true), tierMat); tier.position.y = h - .27; scene.add(tier);
    const ring = new T.Mesh(new T.RingGeometry(rad - .55, rad + .5, 48), tierMat); ring.rotation.x = -Math.PI / 2; ring.position.y = h; scene.add(ring);
    const n = Math.floor(rad * Math.PI * 2 / .62);
    for (let k = 0; k < n && i < N; k++) {
      if (Math.random() < .08) continue; const a = k / n * Math.PI * 2 + r * .1; const sc = 1.05 + Math.random() * .15;
      p.set(Math.cos(a) * rad, h, Math.sin(a) * rad); q.setFromAxisAngle(new T.Vector3(0, 1, 0), -a - Math.PI / 2 + (Math.random() - .5) * .3); s.set(sc, sc, sc); m.compose(p, q, s);
      parts.forEach(im => im.setMatrixAt(i, m)); parts[0].setColorAt(i, col.set(PK(pal))); parts[1].setColorAt(i, col.set(PK(pants))); parts[2].setColorAt(i, col.set(PK(skins))); parts[3].setColorAt(i, col.set(PK(hairs)));
      A.seatPos.push(p.clone()); i++;
    }
  }
  parts.forEach(im => { im.count = i; im.instanceMatrix.needsUpdate = true; im.instanceColor && (im.instanceColor.needsUpdate = true); scene.add(im); });
  A.crowd = parts;
  // 관중석을 비추는 약한 조명 (사람 윤곽이 보이게)
  const rim = new T.PointLight(0x6a7aa8, .35, 40); rim.position.set(0, 14, 0); scene.add(rim);
  // 카메라 플래시
  A.flashes = []; const fm = new T.SpriteMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
  for (let k = 0; k < 24; k++) { const sp = new T.Sprite(fm.clone()); sp.scale.set(.5, .5, 1); scene.add(sp); A.flashes.push({ m: sp, life: 0 }); }
}

// 전광판 그리기 (이름 · 라운드 · 시간)
function drawBoard(A, info) {
  const c = A.jb.canvas.getContext('2d'), W = 1024, H = 256;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#16171c'); g.addColorStop(1, '#050507'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = '#b3181f'; c.fillRect(0, 0, W, 10); c.fillRect(0, H - 10, W, 10);
  c.textBaseline = 'middle'; c.font = '900 54px "Black Han Sans","Arial Black",sans-serif';
  c.textAlign = 'left'; c.fillStyle = '#ff5a5f'; c.fillText(info.a || '', 30, 80); c.textAlign = 'right'; c.fillStyle = '#6aa0ff'; c.fillText(info.b || '', W - 30, 80);
  c.textAlign = 'center'; c.fillStyle = '#f2f2f2'; c.font = '900 72px "Arial Black",sans-serif'; c.fillText(info.time || '', W / 2, 168);
  c.font = '700 34px "Arial Black",sans-serif'; c.fillStyle = '#d4a531'; c.fillText(info.round || '', W / 2, 74);
  A.jb.tex.needsUpdate = true;
}
window.ARENA = { buildArena, drawBoard, drawLogo, R_OCT, AP, STAGE };
})();
