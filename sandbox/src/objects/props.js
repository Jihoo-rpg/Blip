// 물체: 종류별 모양 · 크기 · 재질 · 질량, 생성 · 삭제 · 고정 · 보간 그리기
import { CANNON, G, MATS, material, clamp } from '../physics/physics.js';
import { TEX } from '../world/textures.js';
const T = window.THREE;
const V = (x, y, z) => new CANNON.Vec3(x, y, z);

const matCache = {};
function vmat(kind, o = {}) {
  const k = kind + JSON.stringify(o); if (matCache[k]) return matCache[k];
  const P = MATS[kind] || MATS.wood; const S = (x) => new T.MeshStandardMaterial(Object.assign({ color: P.color, roughness: P.rough, metalness: P.metal }, x));
  let m;
  if (o.tex === 'crate') m = S({ map: TEX.crate(), color: 0xffffff });
  else if (o.tex === 'wood') m = S({ map: TEX.wood([1, 1]), color: 0xffffff });
  else if (o.tex === 'metal') m = S({ map: TEX.metal([1, 1]), color: 0xffffff });
  else if (o.tex === 'barrel') m = S({ map: TEX.barrel(), color: 0xffffff });
  else if (o.tex === 'brick') m = S({ map: TEX.brick([1, 1]), color: 0xffffff });
  else if (o.tex === 'concrete') m = S({ map: TEX.concrete([1, 1]), color: 0xffffff });
  else if (o.tex === 'ice') m = S({ map: TEX.ice([1, 1]), color: 0xffffff, transparent: true, opacity: .88 });
  else m = S(o.color != null ? { color: o.color } : {});
  return matCache[k] = m;
}
// 둥근 모서리 상자 (모서리 깎기)
function roundBox(w, h, d, r = .03, seg = 3) {
  const g = new T.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2), p = g.attributes.position, hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r, v = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(clamp(v.x, -hw, hw), clamp(v.y, -hh, hh), clamp(v.z, -hd, hd)); const n = v.clone().sub(c); if (n.lengthSq() > 1e-9) { n.setLength(r); v.copy(c).add(n); p.setXYZ(i, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
}
// 모양 조립 도우미: parts = [{shape:'box'|'cyl'|'sphere', size, pos, rot, mat}]
function compound(parts, off) {
  const g = new T.Group(), shapes = [];
  const [ox, oy, oz] = off || [0, 0, 0];
  for (const p of parts) {
    let [x, y, z] = p.pos || [0, 0, 0]; x -= ox; y -= oy; z -= oz; const rot = p.rot || [0, 0, 0]; let mesh, shape;
    if (p.shape === 'box') { const [w, h, d] = p.size; mesh = new T.Mesh(roundBox(w, h, d, Math.min(.03, w / 5, h / 5, d / 5)), p.mat); shape = new CANNON.Box(V(w / 2, h / 2, d / 2)); }
    else if (p.shape === 'cyl') { const [rt, rb, h] = p.size; mesh = new T.Mesh(new T.CylinderGeometry(rt, rb, h, 24), p.mat); shape = new CANNON.Cylinder(rt, rb, h, 12); }
    else if (p.shape === 'sphere') { mesh = new T.Mesh(new T.SphereGeometry(p.size[0], 28, 18), p.mat); shape = new CANNON.Sphere(p.size[0]); }
    else if (p.shape === 'mesh') { mesh = new T.Mesh(p.geo, p.mat); }
    mesh.position.set(x, y, z); mesh.rotation.set(...rot); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
    if (shape && !p.noBody) shapes.push({ shape, pos: V(x, y, z), quat: new CANNON.Quaternion().setFromEuler(...rot, 'XYZ'), vol: p.vol ?? vol(p) });
  }
  return { g, shapes };
}
function vol(p) { if (p.shape === 'box') return p.size[0] * p.size[1] * p.size[2]; if (p.shape === 'cyl') return Math.PI * ((p.size[0] + p.size[1]) / 2) ** 2 * p.size[2]; if (p.shape === 'sphere') return 4 / 3 * Math.PI * p.size[0] ** 3; return 0; }

// ---- 물체 목록 (카테고리 · 이름 · 재질 · 만들기) ----
export const CATALOG = {
  crateS: { cat: '기본', name: '작은 상자', mat: 'wood', parts: () => [{ shape: 'box', size: [.5, .5, .5], mat: vmat('wood', { tex: 'crate' }) }], density: 0.15 },
  crateL: { cat: '기본', name: '큰 상자', mat: 'wood', parts: () => [{ shape: 'box', size: [1, 1, 1], mat: vmat('wood', { tex: 'crate' }) }], density: 0.15 },
  plankWood: { cat: '기본', name: '나무 판자', mat: 'wood', parts: () => [{ shape: 'box', size: [2.2, .07, .32], mat: vmat('wood', { tex: 'wood' }) }], density: 0.5 },
  plankMetal: { cat: '기본', name: '금속 판자', mat: 'metal', parts: () => [{ shape: 'box', size: [2.2, .04, .4], mat: vmat('metal', { tex: 'metal' }) }] },
  ball: { cat: '기본', name: '고무공', mat: 'rubber', parts: () => [{ shape: 'sphere', size: [.28], mat: vmat('rubber') }], density: .2 },
  beachBall: { cat: '기본', name: '비치볼', mat: 'plastic', parts: () => [{ shape: 'sphere', size: [.45], mat: vmat('plastic', { color: 0xf5f5f0 }) }, { shape: 'mesh', geo: new T.TorusGeometry(.452, .02, 8, 40), mat: vmat('plastic', { color: 0xe23b3b }) }, { shape: 'mesh', geo: new T.TorusGeometry(.452, .02, 8, 40), rot: [Math.PI / 2, 0, 0], mat: vmat('plastic', { color: 0x2d7fd6 }) }], density: .02 },
  cylinder: { cat: '기본', name: '원통', mat: 'plastic', parts: () => [{ shape: 'cyl', size: [.25, .25, .6], mat: vmat('plastic', { color: 0x3bb6a6 }) }] },
  barrel: { cat: '기본', name: '드럼통', mat: 'metal', parts: () => [{ shape: 'cyl', size: [.3, .3, .88], mat: vmat('metal', { tex: 'barrel' }) }, { shape: 'mesh', geo: new T.TorusGeometry(.3, .018, 8, 28), rot: [Math.PI / 2, 0, 0], pos: [0, .43, 0], mat: vmat('metal', { color: 0x24507f }) }], density: 0.025 },
  brick: { cat: '기본', name: '벽돌', mat: 'concrete', parts: () => [{ shape: 'box', size: [.25, .1, .12], mat: vmat('concrete', { color: 0xb2583b }) }], density: .8 },
  wheel: { cat: '기본', name: '바퀴', mat: 'rubber', parts: () => [{ shape: 'cyl', size: [.4, .4, .18], rot: [0, 0, Math.PI / 2], mat: vmat('rubber', { color: 0x1d1d20 }) }, { shape: 'cyl', size: [.22, .22, .2], rot: [0, 0, Math.PI / 2], mat: vmat('metal'), noBody: true }], density: .5 },
  block: { cat: '기본', name: '콘크리트 블록', mat: 'concrete', parts: () => [{ shape: 'box', size: [1, .5, .5], mat: vmat('concrete', { tex: 'concrete' }) }], density: 0.5 },
  iceBlock: { cat: '기본', name: '얼음 덩어리', mat: 'ice', parts: () => [{ shape: 'box', size: [.6, .6, .6], mat: vmat('ice', { tex: 'ice' }) }] },
  cone: { cat: '기본', name: '라바콘', mat: 'plastic', parts: () => [{ shape: 'cyl', size: [.04, .2, .55], pos: [0, .03, 0], mat: vmat('plastic', { color: 0xf06a1f }) }, { shape: 'box', size: [.42, .05, .42], pos: [0, -.25, 0], mat: vmat('plastic', { color: 0x2a2a2a }) }, { shape: 'mesh', geo: new T.CylinderGeometry(.1, .135, .1, 20, 1, true), pos: [0, .08, 0], mat: vmat('plastic', { color: 0xf3f3f3 }) }], density: .3 },
  // 가구
  chair: { cat: '가구', name: '의자', mat: 'wood', parts: () => { const w = vmat('wood', { tex: 'wood' }); return [{ shape: 'box', size: [.45, .05, .45], pos: [0, .45, 0], mat: w }, { shape: 'box', size: [.45, .5, .05], pos: [0, .72, -.2], mat: w }, ...[[-.19, -.19], [.19, -.19], [-.19, .19], [.19, .19]].map(([x, z]) => ({ shape: 'box', size: [.05, .45, .05], pos: [x, .22, z], mat: w }))]; }, center: [0, .45, 0], density: 0.6 },
  table: { cat: '가구', name: '책상', mat: 'wood', parts: () => { const w = vmat('wood', { tex: 'wood' }); return [{ shape: 'box', size: [1.4, .06, .8], pos: [0, .75, 0], mat: w }, ...[[-.62, -.33], [.62, -.33], [-.62, .33], [.62, .33]].map(([x, z]) => ({ shape: 'box', size: [.07, .72, .07], pos: [x, .36, z], mat: w }))]; }, center: [0, .5, 0], density: 0.4 },
  sofa: { cat: '가구', name: '소파', mat: 'plastic', parts: () => { const f = vmat('plastic', { color: 0x4f6c8f }); return [{ shape: 'box', size: [1.8, .4, .8], pos: [0, .3, 0], mat: f }, { shape: 'box', size: [1.8, .55, .2], pos: [0, .7, -.3], mat: f }, { shape: 'box', size: [.2, .3, .8], pos: [-.8, .6, 0], mat: f }, { shape: 'box', size: [.2, .3, .8], pos: [.8, .6, 0], mat: f }]; }, center: [0, .45, 0], density: .15 },
  bed: { cat: '가구', name: '침대', mat: 'wood', parts: () => [{ shape: 'box', size: [1.1, .3, 2], pos: [0, .25, 0], mat: vmat('wood', { tex: 'wood' }) }, { shape: 'box', size: [1, .18, 1.9], pos: [0, .48, 0], mat: vmat('plastic', { color: 0xf1ede4 }) }, { shape: 'box', size: [1.1, .7, .08], pos: [0, .5, -1], mat: vmat('wood', { tex: 'wood' }) }, { shape: 'box', size: [.6, .12, .35], pos: [0, .62, -.7], mat: vmat('plastic', { color: 0xffffff }) }], center: [0, .4, 0], density: .25 },
  shelf: { cat: '가구', name: '선반', mat: 'wood', parts: () => { const w = vmat('wood', { tex: 'wood' }); const P = [{ shape: 'box', size: [.05, 1.6, .4], pos: [-.5, .8, 0], mat: w }, { shape: 'box', size: [.05, 1.6, .4], pos: [.5, .8, 0], mat: w }]; for (const y of [.05, .55, 1.05, 1.58]) P.push({ shape: 'box', size: [1, .04, .4], pos: [0, y, 0], mat: w }); return P; }, center: [0, .8, 0], density: 0.4 },
  trashcan: { cat: '가구', name: '쓰레기통', mat: 'metal', parts: () => [{ shape: 'cyl', size: [.27, .23, .75], mat: vmat('metal', { color: 0x4a5a52 }) }, { shape: 'mesh', geo: new T.TorusGeometry(.27, .02, 8, 24), rot: [Math.PI / 2, 0, 0], pos: [0, .37, 0], mat: vmat('metal') }], density: .08 },
  // 건축
  wall: { cat: '건축', name: '벽', mat: 'concrete', parts: () => [{ shape: 'box', size: [2, 2, .15], mat: vmat('concrete', { tex: 'brick' }) }], density: .5 },
  floor: { cat: '건축', name: '바닥판', mat: 'wood', parts: () => [{ shape: 'box', size: [2, .12, 2], mat: vmat('wood', { tex: 'wood' }) }] },
  pillar: { cat: '건축', name: '기둥', mat: 'concrete', parts: () => [{ shape: 'cyl', size: [.2, .2, 2.4], mat: vmat('concrete', { tex: 'concrete' }) }], density: .5 },
  ramp: { cat: '건축', name: '경사로', mat: 'wood', parts: () => [{ shape: 'box', size: [1.2, .08, 2.6], rot: [-.38, 0, 0], mat: vmat('wood', { tex: 'wood' }) }] },
  platform: { cat: '건축', name: '발판', mat: 'metal', parts: () => [{ shape: 'box', size: [2, .1, 2], mat: vmat('metal', { tex: 'metal' }) }], density: .3 },
  fence: { cat: '건축', name: '울타리', mat: 'wood', parts: () => { const w = vmat('wood', { tex: 'wood' }); const P = [{ shape: 'box', size: [2, .08, .05], pos: [0, .35, 0], mat: w }, { shape: 'box', size: [2, .08, .05], pos: [0, .75, 0], mat: w }]; for (const x of [-.95, -.5, 0, .5, .95]) P.push({ shape: 'box', size: [.1, 1, .05], pos: [x, .5, .04], mat: w }); return P; }, center: [0, .5, 0] },
  steps: { cat: '건축', name: '계단', mat: 'concrete', parts: () => { const c = vmat('concrete', { tex: 'concrete' }); const P = []; for (let i = 0; i < 4; i++) P.push({ shape: 'box', size: [1.2, .25 * (i + 1), .35], pos: [0, .125 * (i + 1), -.35 * i], mat: c }); return P; }, center: [0, .5, -.5], density: .4 },
};

let nextId = 1;
export class Props {
  constructor(scene, world, rag) { this.scene = scene; this.world = world; this.rag = rag; this.list = []; this.byId = new Map(); }
  // type, 위치, 회전(CANNON.Quaternion | null), 옵션 {frozen, id, color, spawned}
  spawn(type, x, y, z, quat, o = {}) {
    const def = CATALOG[type]; if (!def) return null;
    const { g, shapes } = compound(def.parts(), def.center); // 무게중심이 몸 중심에 오게
    const P = MATS[def.mat];
    let volume = 0; for (const s of shapes) volume += s.vol;
    const mass = clamp(volume * P.density * (def.density ?? 1), .3, 900);
    const body = new CANNON.Body({ mass, material: material(def.mat), collisionFilterGroup: G.PROP, collisionFilterMask: -1, linearDamping: .02, angularDamping: .06, sleepSpeedLimit: .12, sleepTimeLimit: .6 });
    for (const s of shapes) body.addShape(s.shape, s.pos, s.quat);
    body.position.set(x, y, z); if (quat) body.quaternion.copy(quat);
    // 작고 빠른 물체가 얇은 벽을 뚫지 않게 (속도 제한 + 감쇠)
    this.world.addBody(body); this.scene.add(g);
    const id = o.id || ('p' + (nextId++)); if (o.id) { const n = +String(o.id).slice(1); if (n >= nextId) nextId = n + 1; }
    const p = { id, type, body, mesh: g, def, frozen: false, spawned: o.spawned !== false };
    body.prop = p; body.soundKind = P.sound;
    this.list.push(p); this.byId.set(id, p);
    if (o.frozen) this.setFrozen(p, true);
    this.onSpawn && this.onSpawn(p);
    return p;
  }
  // 고정: 다른 물체와 부딪히지만 움직이지 않음 (파란 빛으로 표시)
  setFrozen(p, v) {
    const b = p.body; if (!b._mass0) b._mass0 = b.mass; p.frozen = v;
    if (v) { b.type = CANNON.Body.STATIC; b.mass = 0; b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); }
    else { b.type = CANNON.Body.DYNAMIC; b.mass = b._mass0; }
    b.updateMassProperties(); b.aabbNeedsUpdate = true; if (!v) b.wakeUp();
    p.mesh.traverse(o => { if (!o.isMesh) return; if (v) { if (!o.userData.m0) { o.userData.m0 = o.material; o.material = o.material.clone(); o.material.emissive = new T.Color(0x16407a); o.material.emissiveIntensity = .55; } } else if (o.userData.m0) { o.material.dispose(); o.material = o.userData.m0; o.userData.m0 = null; } });
  }
  remove(p) {
    // 이 물체에 걸린 관절 · 잡기 연결을 먼저 안전하게 정리
    this.rag && this.rag.forget(p.body);
    for (const c of [...this.world.constraints]) if (c.bodyA === p.body || c.bodyB === p.body) this.world.removeConstraint(c);
    this.world.removeBody(p.body); this.scene.remove(p.mesh);
    p.mesh.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.m0 && o.material) o.material.dispose(); });
    this.list.splice(this.list.indexOf(p), 1); this.byId.delete(p.id);
  }
  clear() { for (const p of [...this.list]) this.remove(p); }
  sync(alpha) {
    const q0 = new T.Quaternion(), q1 = new T.Quaternion();
    for (const p of this.list) {
      const b = p.body, pp = b.prevPos || b.position, pq = b.prevQuat || b.quaternion;
      if (b.sleepState === CANNON.Body.SLEEPING || b.type === CANNON.Body.STATIC) { p.mesh.position.copy(b.position); p.mesh.quaternion.copy(b.quaternion); continue; }
      p.mesh.position.set(pp.x + (b.position.x - pp.x) * alpha, pp.y + (b.position.y - pp.y) * alpha, pp.z + (b.position.z - pp.z) * alpha);
      q0.set(pq.x, pq.y, pq.z, pq.w); q1.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w); p.mesh.quaternion.copy(q0).slerp(q1, alpha);
      if (b.position.y < -30) { b.position.set(0, 4, 6); b.velocity.set(0, 0, 0); }
    }
  }
  serialize() { return this.list.filter(p => p.spawned).map(p => ({ id: p.id, type: p.type, p: [p.body.position.x, p.body.position.y, p.body.position.z], q: [p.body.quaternion.x, p.body.quaternion.y, p.body.quaternion.z, p.body.quaternion.w], f: p.frozen ? 1 : 0, m: p.body._mass0 || p.body.mass })); }
  static halfSize(type) { const { shapes } = compound(CATALOG[type].parts(), CATALOG[type].center); const b = new CANNON.Body({ mass: 1 }); for (const s of shapes) b.addShape(s.shape, s.pos, s.quat); b.updateAABB(); const a = b.aabb; return V((a.upperBound.x - a.lowerBound.x) / 2, (a.upperBound.y - a.lowerBound.y) / 2, (a.upperBound.z - a.lowerBound.z) / 2); }
}
export { compound as buildCompound };
