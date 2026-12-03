// 피 · 땀 · 멍: 튀는 피 방울 · 바닥 핏자국 · 얼굴에 생기는 상처와 흘러내리는 피 · 몸통 멍
(function () {
const T = THREE;
const drops = [], POOL = [];
let scene = null, matCv = null, matTex = null, matDirty = 0, R_K = 1;
const dropGeo = new T.SphereGeometry(1, 6, 4);
const bloodMat = new T.MeshBasicMaterial({ color: 0x6e0008 });
const sweatMat = new T.MeshBasicMaterial({ color: 0xdfe8ee, transparent: true, opacity: .75 });
// 바닥에 떨어진 피는 옥타곤 매트 그림에 직접 그림
function setup(sc, A) {
  scene = sc; const m = A.mat; if (!m || !m.material.map) return;
  matTex = m.material.map; matCv = matTex.image; R_K = A.R * 2 + .6;
}
function stainMat(x, z, r, a) {
  if (!matCv) return; const g = matCv.getContext('2d'), W = matCv.width;
  const cx = (.5 + x / R_K) * W, cy = (.5 + z / R_K) * W, rr = r / R_K * W;
  g.fillStyle = `rgba(${90 + Math.random() * 30 | 0},0,${6 + Math.random() * 6 | 0},${a})`;
  g.beginPath(); g.ellipse(cx, cy, rr * (.7 + Math.random() * .6), rr * (.7 + Math.random() * .6), Math.random() * 3, 0, 7); g.fill();
  for (let i = 0; i < 3; i++) { const an = Math.random() * 7, d = rr * (1 + Math.random() * 1.5); g.beginPath(); g.arc(cx + Math.cos(an) * d, cy + Math.sin(an) * d, rr * (.15 + Math.random() * .25), 0, 7); g.fill(); }
  matDirty = Math.max(matDirty, .01);
}
// 방울 하나 (피 or 땀)
function spawn(p, v, blood, size) {
  let m = POOL.pop(); if (!m) { m = new T.Mesh(dropGeo, bloodMat); }
  m.material = blood ? bloodMat : sweatMat; m.position.copy(p); const s = size || (blood ? .005 + Math.random() * .009 : .004 + Math.random() * .006); m.scale.set(s, s, s * 1.8);
  scene.add(m); drops.push({ m, v: v.clone(), blood, life: 1.6 });
}
const _v = new T.Vector3(), _d = new T.Vector3(), _red = new T.Color(0x5a0006), _dk = new T.Color(0x2e0a1c).convertSRGBToLinear();
// 맞았을 때: dir = 때린 방향 (맞은 사람 쪽으로)
function hit(f, zone, dmg, at, dir, stage, att, side) {
  if (!scene || !at) return;
  const head = zone === 'head';
  if (head) swell(f, side || (Math.random() < .5 ? 'L' : 'R'), dmg);
  // 피 묻은 얼굴을 때리면 글러브에 피가 묻음
  if (head && att && att.c.gloveMat && (f.cut > 0 || f.bleed > .3)) { const m = att.c.gloveMat; att._gb = Math.min(1, (att._gb || 0) + .08); m.color.setHex(att.c._gloveBase ?? (att.c._gloveBase = m.color.getHex())).lerp(_red, att._gb * .75); }
  // 땀 (늘)
  const ns = 6 + Math.min(14, dmg * 1.5 | 0);
  for (let i = 0; i < ns; i++) { _v.copy(dir).multiplyScalar(1.2 + Math.random() * 2.2); _v.x += (Math.random() - .5) * 2; _v.y += Math.random() * 1.6; _v.z += (Math.random() - .5) * 2; spawn(at, _v, false); }
  // 피: 얼굴을 세게 맞거나, 이미 찢어진 곳을 또 맞으면
  if (head) {
    const cutCh = (dmg - 3) / 16 + (100 - f.hp.head) / 300;
    if (Math.random() < cutCh) { f.cut = Math.min(4, f.cut + 1); face(f, 'cut'); }
    if (dmg > 6 && Math.random() < .45) face(f, 'nose');
    face(f, 'bruise', dmg);
    if (f.cut > 0 || dmg > 6 || (f.hp.head < 75 && dmg > 3.5)) {
      const nb = 4 + Math.min(26, (dmg * 1.6 + f.cut * 5) | 0);
      for (let i = 0; i < nb; i++) { _v.copy(dir).multiplyScalar(.8 + Math.random() * 2.6); _v.x += (Math.random() - .5) * 1.6; _v.y += .3 + Math.random() * 1.8; _v.z += (Math.random() - .5) * 1.6; spawn(at, _v, true); }
      f.bleed = Math.min(1, f.bleed + .2 + f.cut * .08);
    }
  } else if (zone === 'body') body(f, dmg);
}
// 피를 흘림: 찢어진 얼굴에서 뚝뚝 · 몸에 흘러내림
function update(dt, fighters, stage) {
  for (const f of fighters) {
    if (!f || !scene) continue;
    if (f.cut > 0 || f.bleed > .05) {
      f.bleed = Math.max(f.cut * .12, f.bleed - dt * .05);
      f._dripT = (f._dripT || 0) - dt;
      if (f._dripT <= 0) {
        f._dripT = .35 + Math.random() * .9 / (1 + f.cut);
        _d.set((Math.random() - .5) * .05, .02, .08); f.c.B.head.localToWorld(_d);
        spawn(_d, _v.set((Math.random() - .5) * .2, -.2, (Math.random() - .5) * .2), true, .006 + Math.random() * .006);
        if (Math.random() < .25 + f.cut * .1) face(f, 'drip');
      }
    }
    if (f._dirty > 0) { f._dirty -= dt; if (f._dirty <= 0 && f._tex) f._tex.needsUpdate = true; }
  }
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i]; d.life -= dt; d.v.y -= 9.8 * dt; d.m.position.addScaledVector(d.v, dt);
    d.m.lookAt(_v.copy(d.m.position).add(d.v));
    if (d.m.position.y <= stage + .01 || d.life <= 0) {
      if (d.blood && d.m.position.y <= stage + .02 && Math.random() < .7) stainMat(d.m.position.x, d.m.position.z, .012 + Math.random() * .03, .55 + Math.random() * .35);
      scene.remove(d.m); POOL.push(d.m); drops.splice(i, 1);
    }
  }
  mgUpdate(dt);
  if (matDirty > 0) { matDirty -= dt; if (matDirty <= 0 && matTex) matTex.needsUpdate = true; }
}
// ---- 몸 그림 (선수마다 따로 복사해서 그 위에 그림) ----
function own(f) {
  if (f._tex) return f._cv.getContext('2d');
  const mesh = f.c.mesh, src = mesh.material.map.image;
  const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0);
  const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4; tex.flipY = mesh.material.map.flipY;
  mesh.material = mesh.material.clone(); mesh.material.map = tex;
  f._cv = cv; f._tex = tex; f._k = cv.width / 512;
  return cv.getContext('2d');
}
const yH = (v) => 512 - v * 256; // 얼굴 영역 (위아래)
const yB = (v) => 256 - v * 256; // 몸통 영역
function dirty(f) { if (!(f._dirty > 0)) f._dirty = .12; }
function streak(g, x, y0, y1, w, a) { // 흘러내리는 피 줄기
  g.strokeStyle = `rgba(110,0,8,${a})`; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y0);
  let x1 = x; for (let y = y0; y < y1; y += 6) { x1 += (Math.random() - .5) * 2.2; g.lineTo(x1, y); } g.stroke();
  g.fillStyle = `rgba(110,0,8,${a})`; g.beginPath(); g.arc(x1, y1, w * .9, 0, 7); g.fill();
}
function face(f, kind, dmg) {
  const g = own(f); g.save(); g.scale(f._k, f._k); const cx = 128;
  if (!f._cuts) f._cuts = [];
  if (kind === 'cut') { // 눈썹 · 광대가 찢어짐
    const sx = (Math.random() < .5 ? -1 : 1) * (10 + Math.random() * 14), sy = yH(.63 + Math.random() * .06);
    g.strokeStyle = 'rgba(95,0,8,.9)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx + sx - 6, sy - 2); g.lineTo(cx + sx + 6, sy + 1.5); g.stroke();
    streak(g, cx + sx, sy, sy + 30 + Math.random() * 30, 2.6, .85);
    f._cuts.push([cx + sx, sy]);
  }
  if (kind === 'drip' && f._cuts.length) { const c = f._cuts[Math.random() * f._cuts.length | 0]; streak(g, c[0] + (Math.random() - .5) * 4, c[1], Math.min(505, c[1] + 40 + Math.random() * 70), 1.8 + Math.random() * 1.6, .7); if (Math.random() < .3) chestDrip(g); }
  if (kind === 'nose') { f._nose = true; for (const s of [-1, 1]) streak(g, cx + s * 4, yH(.38), yH(.12 + Math.random() * .1), 2.4, .85); g.fillStyle = 'rgba(120,0,10,.5)'; g.beginPath(); g.ellipse(cx, yH(.27), 9, 4, 0, 0, 7); g.fill(); if (Math.random() < .5) chestDrip(g); }
  if (kind === 'bruise') { // 맞은 만큼 눈 밑 · 광대가 붉게 → 보랏빛
    const s = Math.random() < .5 ? -1 : 1, a = Math.min(.35, .05 + dmg / 60), late = f.hp.head < 50;
    const gr = g.createRadialGradient(cx + s * 17, yH(.5), 1, cx + s * 17, yH(.5), 15); gr.addColorStop(0, late ? `rgba(70,15,45,${a * 1.3})` : `rgba(120,25,35,${a})`); gr.addColorStop(1, 'rgba(120,20,30,0)');
    g.fillStyle = gr; g.fillRect(cx + s * 17 - 16, yH(.5) - 16, 32, 32);
  }
  g.restore(); dirty(f);
}
function chestDrip(g) { g.restore(); g.save(); const x = 128 + (Math.random() - .5) * 30; streak(g, x, yB(1), yB(.55 + Math.random() * .25), 2.2, .55); }
function body(f, dmg) { // 갈비 · 배에 붉은 자국
  const g = own(f); g.save(); g.scale(f._k, f._k);
  const x = 128 + (Math.random() < .5 ? -1 : 1) * (25 + Math.random() * 30), y = yB(.4 + Math.random() * .25), a = Math.min(.4, .08 + dmg / 45);
  const gr = g.createRadialGradient(x, y, 1, x, y, 16 + dmg); gr.addColorStop(0, `rgba(185,35,35,${a})`); gr.addColorStop(1, 'rgba(185,35,35,0)'); g.fillStyle = gr; g.fillRect(x - 40, y - 40, 80, 80);
  g.restore(); dirty(f);
}
// 눈두덩이 · 광대가 부어오름 (맞은 쪽)
function swell(f, side, dmg) {
  f._sw = f._sw || { L: 0, R: 0 }; f._sw[side] = Math.min(1, f._sw[side] + dmg / 70);
  if (!f._swM) {
    const col = new T.Color(f.info.look.skin).lerp(new T.Color(0x3a0d22), .6).convertSRGBToLinear();
    const mat = new T.MeshLambertMaterial({ color: col });
    f._swM = {};
    for (const sd of ['L', 'R']) { const m = new T.Mesh(dropGeo, mat); m.visible = false; f.c.B.head.add(m); f._swM[sd] = m; }
  }
  for (const sd of ['L', 'R']) { const k = f._sw[sd], m = f._swM[sd]; m.visible = k > .25; const g = (k - .25) / .75, sg = sd === 'L' ? 1 : -1; m.position.set(sg * .034, .118, .072); m.scale.set(.013 + g * .008, .008 + g * .006, .007 + g * .006); m.material.color.lerp(_dk, .05); }
}
// 마우스피스가 튀어나감
const mgs = [];
function mouthguard(f, dir, stage, col) {
  const g = new T.SphereGeometry(1, 10, 6); g.scale(.028, .012, .02);
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: col || 0xf2f2f2, roughness: .35 })); m.castShadow = true;
  _d.set(0, .06, .1); f.c.B.head.localToWorld(_d); m.position.copy(_d); scene.add(m);
  mgs.push({ m, v: new T.Vector3(dir.x * (2.2 + Math.random()), 2 + Math.random() * 1.5, dir.z * (2.2 + Math.random())), w: new T.Vector3(Math.random() * 20, Math.random() * 20, Math.random() * 20), stage, rest: false });
}
// 큰 한 방: 피가 확 뿜어짐
function burst(f, at, dir, n) { for (let i = 0; i < n; i++) { _v.copy(dir).multiplyScalar(1 + Math.random() * 3.2); _v.x += (Math.random() - .5) * 2; _v.y += .2 + Math.random() * 2.4; _v.z += (Math.random() - .5) * 2; spawn(at, _v, true); } f.bleed = 1; }
function mgUpdate(dt) {
  for (const o of mgs) { if (o.rest) continue; o.v.y -= 9.8 * dt; o.m.position.addScaledVector(o.v, dt); o.m.rotation.x += o.w.x * dt; o.m.rotation.y += o.w.y * dt; o.m.rotation.z += o.w.z * dt;
    const r = Math.hypot(o.m.position.x, o.m.position.z); if (r > ARENA.AP - .1) { o.v.x *= -.4; o.v.z *= -.4; o.m.position.x *= (ARENA.AP - .1) / r; o.m.position.z *= (ARENA.AP - .1) / r; }
    if (o.m.position.y < o.stage + .012) { o.m.position.y = o.stage + .012; if (Math.abs(o.v.y) < .6) { o.rest = true; o.m.rotation.x = 0; o.m.rotation.z = 0; } else { o.v.y *= -.35; o.v.x *= .6; o.v.z *= .6; o.w.multiplyScalar(.5); } } }
}
function reset() { for (const o of mgs) scene && scene.remove(o.m); mgs.length = 0; for (const d of drops) { scene && scene.remove(d.m); POOL.push(d.m); } drops.length = 0; }
// 새 경기: 매트 핏자국 지우기 (원래 그림으로)
let matOrig = null;
function cleanMat() { if (!matCv) return; const g = matCv.getContext('2d'); if (!matOrig) { matOrig = document.createElement('canvas'); matOrig.width = matCv.width; matOrig.height = matCv.height; matOrig.getContext('2d').drawImage(matCv, 0, 0); } else { g.drawImage(matOrig, 0, 0); matTex.needsUpdate = true; } }
// 저장된 상처 다시 그리기 (경기 이어하기)
function restore(f, d) { for (let i = 0; i < (d.cut || 0); i++) face(f, 'cut'); if (d.nose) face(f, 'nose'); if (d.sw) { for (const sd of ['L', 'R']) if (d.sw[sd] > 0) swell(f, sd, d.sw[sd] * 70); } }
window.GORE = { restore, setup, hit, update, reset, cleanMat, spawn, mouthguard, burst };
})();
