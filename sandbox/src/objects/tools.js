// 도구: 물체 생성(미리보기 초록/빨강) · 고정 · 삭제 · 실행 취소/다시 실행
import { CANNON, G } from '../physics/physics.js';
import { CATALOG, Props, buildCompound } from './props.js';
const T = window.THREE;
const V = (x, y, z) => new CANNON.Vec3(x, y, z);

export class Tools {
  constructor(game) {
    this.g = game; this.place = null; this.ghost = null; this.rot = 0; this.okNow = false; this.undoStack = []; this.redoStack = []; this.ray = new CANNON.RaycastResult();
    this.okMat = new T.MeshBasicMaterial({ color: 0x3ee07a, transparent: true, opacity: .42, depthWrite: false });
    this.badMat = new T.MeshBasicMaterial({ color: 0xff4d4d, transparent: true, opacity: .42, depthWrite: false });
    this.limit = 200;
  }
  // 화면 가운데에서 쏜 광선이 닿는 곳
  aim(max = 14, mask = G.ENV | G.PROP) {
    const cam = this.g.camera, dir = cam.getWorldDirection(new T.Vector3());
    const from = V(cam.position.x, cam.position.y, cam.position.z), to = V(from.x + dir.x * max, from.y + dir.y * max, from.z + dir.z * max);
    this.ray.reset(); this.g.world.raycastClosest(from, to, { collisionFilterMask: mask, skipBackfaces: true }, this.ray);
    return this.ray.hasHit ? { point: this.ray.hitPointWorld.clone(), normal: this.ray.hitNormalWorld.clone(), body: this.ray.body } : null;
  }
  aimedProp() { const h = this.aim(10, G.PROP | G.ENV); return h && h.body && h.body.prop ? h.body.prop : null; }
  startPlace(type) {
    this.cancelPlace(); this.place = type; this.rot = this.g.cam.dirYaw;
    const { g } = buildCompound(CATALOG[type].parts(), CATALOG[type].center); g.traverse(o => { if (o.isMesh) { o.material = this.okMat; o.castShadow = false; } });
    this.ghost = g; this.g.scene.add(g); this.half = Props.halfSize(type);
  }
  cancelPlace() { if (this.ghost) { this.g.scene.remove(this.ghost); this.ghost.traverse(o => o.geometry && o.geometry.dispose()); } this.ghost = null; this.place = null; }
  rotate(d) { this.rot += d > 0 ? Math.PI / 12 : -Math.PI / 12; }
  update() {
    if (!this.ghost) return;
    const h = this.aim(12);
    let p;
    if (h) { p = h.point; p.y += this.half.y + .01; p.x += h.normal.x * (Math.max(this.half.x, this.half.z) * .5); p.z += h.normal.z * (Math.max(this.half.x, this.half.z) * .5); }
    else { const cam = this.g.camera, d = cam.getWorldDirection(new T.Vector3()); p = V(cam.position.x + d.x * 6, Math.max(this.half.y, cam.position.y + d.y * 6), cam.position.z + d.z * 6); }
    this.ghost.position.set(p.x, p.y, p.z); this.ghost.rotation.set(0, this.rot, 0);
    this.okNow = this.free(p) && this.g.props.list.length < this.limit;
    const m = this.okNow ? this.okMat : this.badMat; this.ghost.traverse(o => { if (o.isMesh) o.material = m; });
  }
  // 그 자리에 다른 몸이 겹치면 생성 불가 (바닥 속 · 물체 속 금지)
  free(p) {
    const q = new CANNON.Quaternion().setFromEuler(0, this.rot, 0);
    const test = new CANNON.Body({ mass: 1 }); const { shapes } = buildCompound(CATALOG[this.place].parts(), CATALOG[this.place].center);
    for (const s of shapes) test.addShape(s.shape, s.pos, s.quat);
    test.position.copy(p); test.quaternion.copy(q); test.updateAABB(); const a = test.aabb; const shrink = .02;
    a.lowerBound.x += shrink; a.lowerBound.y += shrink; a.lowerBound.z += shrink; a.upperBound.x -= shrink; a.upperBound.y -= shrink; a.upperBound.z -= shrink;
    if (a.lowerBound.y < -.01) return false;
    for (const b of this.g.world.bodies) { if (b.collisionResponse === false || b.shapes.length === 0) continue; if (b.shapes[0] instanceof CANNON.Plane) continue; b.updateAABB(); if (b.aabb.overlaps(a)) { // 넓은 판정이 겹치면 실제 접촉 검사
        if (this.overlapExact(test, b)) return false; } }
    return true;
  }
  overlapExact(a, b) { const res = []; this.g.world.narrowphase.result = res; this.g.world.narrowphase.currentContactMaterial = this.g.world.defaultContactMaterial; try { this.g.world.narrowphase.getContacts([a], [b], this.g.world, res, [], [], []); } catch (e) { return true; } return res.some(c => { const d = c.ni.dot(c.bj.position.vadd(c.rj).vsub(c.bi.position.vadd(c.ri))); return d < -.02; }) || false; }
  confirmPlace() {
    if (!this.ghost || !this.okNow) { this.g.sfx.ui('hover'); return false; }
    const p = this.ghost.position, q = new CANNON.Quaternion().setFromEuler(0, this.rot, 0);
    const prop = this.g.props.spawn(this.place, p.x, p.y, p.z, q, { spawned: true });
    this.push({ kind: 'spawn', data: this.snap(prop) }); this.g.recent(this.place); this.g.sfx.impact('wood', p.x, p.y, p.z, .4);
    return true;
  }
  snap(p) { return { id: p.id, type: p.type, p: [p.body.position.x, p.body.position.y, p.body.position.z], q: [p.body.quaternion.x, p.body.quaternion.y, p.body.quaternion.z, p.body.quaternion.w], f: p.frozen }; }
  freezeAimed() { const p = this.aimedProp(); if (!p) return null; this.g.props.setFrozen(p, !p.frozen); this.push({ kind: 'freeze', id: p.id, v: p.frozen }); return p; }
  deleteAimed() { const p = this.aimedProp(); if (!p) return null; const d = this.snap(p); this.g.props.remove(p); this.push({ kind: 'delete', data: d }); return d; }
  push(op) { this.undoStack.push(op); if (this.undoStack.length > 100) this.undoStack.shift(); this.redoStack.length = 0; }
  respawnFrom(d) { const q = new CANNON.Quaternion(...d.q); return this.g.props.spawn(d.type, d.p[0], d.p[1], d.p[2], q, { id: d.id, frozen: d.f, spawned: true }); }
  undo() { const op = this.undoStack.pop(); if (!op) return false; this.apply(op, true); this.redoStack.push(op); return true; }
  redo() { const op = this.redoStack.pop(); if (!op) return false; this.apply(op, false); this.undoStack.push(op); return true; }
  apply(op, back) {
    const P = this.g.props;
    if (op.kind === 'spawn') { if (back) { const p = P.byId.get(op.data.id); if (p) { op.data = this.snap(p); P.remove(p); } } else this.respawnFrom(op.data); }
    if (op.kind === 'delete') { if (back) this.respawnFrom(op.data); else { const p = P.byId.get(op.data.id); if (p) P.remove(p); } }
    if (op.kind === 'freeze') { const p = P.byId.get(op.id); if (p) P.setFrozen(p, back ? !op.v : op.v); }
  }
}
