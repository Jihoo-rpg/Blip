// 캐릭터 겉모습: 물리 부위마다 부드러운 모델을 하나씩 붙인다 (물리 충돌체와 분리)
// 둥근 머리 · 말랑한 몸통 · 캡슐 팔다리 · 둥근 손발. 관절 자리에 둥근 이음새를 넣어 하나로 이어 보이게.
const T = window.THREE;

export const DEFAULT_LOOK = { skin: '#f2c9a5', top: '#e8743b', bottom: '#33507a', shoes: '#2b2b30', hat: 'none', hatColor: '#d93a3a', glasses: false, face: 'dot' };
export const HATS = ['none', 'cap', 'beanie', 'hardhat', 'crown'];
export const FACES = ['dot', 'happy', 'sleepy', 'wide'];

// 캡슐 (둥근 끝 원통) — 회전체로 만들어 매끈하게
function capsuleGeo(r, len, r2 = r, seg = 20) {
  const pts = [], half = len / 2 - Math.max(r, r2) * .0;
  const top = len / 2 - r, bot = -len / 2 + r2;
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; pts.push(new T.Vector2(Math.cos(a) * r2, bot + Math.sin(a) * r2)); }
  for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(new T.Vector2(Math.cos(a) * r, top + Math.sin(a) * r)); }
  pts[0].x = 0.0001; pts[pts.length - 1].x = 0.0001;
  const g = new T.LatheGeometry(pts, seg); g.computeVertexNormals(); return g;
}
// 몸통: 아래가 살짝 좁은 달걀 모양
function torsoGeo() {
  const pts = []; const N = 18;
  for (let i = 0; i <= N; i++) { const t = i / N, y = -.24 + t * .5; const r = .2 * Math.sin(Math.PI * Math.pow(t, .9)) * (1 + .12 * t) + .002; pts.push(new T.Vector2(r, y)); }
  const g = new T.LatheGeometry(pts, 28); g.scale(1.22, 1, .86); g.computeVertexNormals(); return g;
}
function footGeo() { // 둥근 신발
  const g = new T.SphereGeometry(1, 20, 12); g.scale(.075, .06, .14);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getY(i) < -.02) p.setY(i, -.02 - (p.getY(i) + .02) * .25); }
  g.computeVertexNormals(); g.translate(0, .005, 0); return g;
}

export class CharacterModel {
  constructor(scene, rag, look) {
    this.scene = scene; this.rag = rag; this.root = new T.Group(); scene.add(this.root);
    this.look = Object.assign({}, DEFAULT_LOOK, look || {});
    this.mats = {
      skin: new T.MeshStandardMaterial({ roughness: .62 }), top: new T.MeshStandardMaterial({ roughness: .8 }), bottom: new T.MeshStandardMaterial({ roughness: .85 }),
      shoes: new T.MeshStandardMaterial({ roughness: .55 }), eye: new T.MeshStandardMaterial({ color: 0x1b1b1f, roughness: .25 }), hat: new T.MeshStandardMaterial({ roughness: .6 }),
      glass: new T.MeshStandardMaterial({ color: 0x15171c, roughness: .2, metalness: .3 }),
    };
    this.parts = {};
    const m = this.mats;
    const add = (name, geo, mat, off) => { const g = this.parts[name] || (this.parts[name] = new T.Group()); const mesh = new T.Mesh(geo, mat); if (off) mesh.position.set(...off); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); this.root.add(g); return mesh; };
    add('pelvis', (() => { const g = new T.SphereGeometry(.2, 24, 16); g.scale(1.12, .8, .9); return g; })(), m.bottom);
    add('chest', torsoGeo(), m.top, [0, .02, 0]);
    add('neck', capsuleGeo(.07, .2), m.skin);
    add('head', new T.SphereGeometry(.215, 32, 24), m.skin);
    this.face = new T.Group(); this.parts.head.add(this.face);
    this.hat = new T.Group(); this.parts.head.add(this.hat);
    for (const S of ['L', 'R']) {
      add('ua' + S, capsuleGeo(.075, .34, .068), m.top);
      add('fa' + S, capsuleGeo(.066, .32, .058), m.skin);
      add('hand' + S, (() => { const g = new T.SphereGeometry(.078, 18, 12); g.scale(1, 1.08, .92); return g; })(), m.skin);
      add('th' + S, capsuleGeo(.095, .46, .085), m.bottom);
      add('sh' + S, capsuleGeo(.084, .42, .072), m.bottom);
      add('ft' + S, footGeo(), m.shoes, [0, -.01, .015]);
    }
    this.applyLook(this.look);
  }
  applyLook(look) {
    this.look = Object.assign({}, DEFAULT_LOOK, look || {}); const L = this.look, m = this.mats;
    m.skin.color.set(L.skin); m.top.color.set(L.top); m.bottom.color.set(L.bottom); m.shoes.color.set(L.shoes); m.hat.color.set(L.hatColor);
    // 얼굴
    this.face.clear();
    const eye = (x) => { let g; if (L.face === 'sleepy') { g = new T.TorusGeometry(.03, .009, 6, 12, Math.PI); } else { g = new T.SphereGeometry(L.face === 'wide' ? .036 : .026, 12, 8); g.scale(1, L.face === 'happy' ? .55 : 1.25, .5); }
      const e = new T.Mesh(g, m.eye); e.position.set(x, .03, .203); if (L.face === 'sleepy') e.rotation.z = Math.PI; this.face.add(e); };
    eye(.075); eye(-.075);
    if (L.face === 'happy') { const s = new T.Mesh(new T.TorusGeometry(.045, .01, 6, 14, Math.PI), m.eye); s.position.set(0, -.06, .2); s.rotation.z = Math.PI; this.face.add(s); }
    if (L.glasses) { for (const x of [.075, -.075]) { const r = new T.Mesh(new T.TorusGeometry(.045, .008, 8, 20), m.glass); r.position.set(x, .03, .21); this.face.add(r); } const br = new T.Mesh(new T.CylinderGeometry(.006, .006, .06, 6), m.glass); br.rotation.z = Math.PI / 2; br.position.set(0, .035, .215); this.face.add(br); }
    // 모자
    this.hat.clear();
    if (L.hat === 'cap') { const d = new T.Mesh(new T.SphereGeometry(.222, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2.1), m.hat); d.position.y = .03; this.hat.add(d); const b = new T.Mesh(new T.CylinderGeometry(.2, .2, .018, 24, 1, false, -Math.PI / 2.4, Math.PI / 1.2), m.hat); b.position.set(0, .05, .1); b.scale.set(1, 1, 1.25); this.hat.add(b); }
    if (L.hat === 'beanie') { const d = new T.Mesh(new T.SphereGeometry(.228, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), m.hat); d.position.y = .02; d.scale.y = 1.12; this.hat.add(d); const rim = new T.Mesh(new T.TorusGeometry(.222, .028, 10, 30), m.hat); rim.rotation.x = Math.PI / 2; rim.position.y = .045; this.hat.add(rim); const pom = new T.Mesh(new T.SphereGeometry(.06, 12, 10), m.hat); pom.position.y = .27; this.hat.add(pom); }
    if (L.hat === 'hardhat') { const d = new T.Mesh(new T.SphereGeometry(.235, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), m.hat); d.position.y = .04; this.hat.add(d); const rim = new T.Mesh(new T.CylinderGeometry(.27, .27, .02, 30), m.hat); rim.position.y = .045; rim.scale.z = 1.12; this.hat.add(rim); const ridge = new T.Mesh(new T.BoxGeometry(.04, .05, .44), m.hat); ridge.position.y = .25; this.hat.add(ridge); }
    if (L.hat === 'crown') { const c = new T.Mesh(new T.CylinderGeometry(.17, .15, .1, 8, 1, true), new T.MeshStandardMaterial({ color: 0xf2c03a, metalness: .9, roughness: .25, side: T.DoubleSide })); c.position.y = .22; this.hat.add(c); for (let i = 0; i < 8; i++) { const sp = new T.Mesh(new T.ConeGeometry(.03, .08, 6), c.material); const a = i / 8 * Math.PI * 2; sp.position.set(Math.cos(a) * .16, .3, Math.sin(a) * .16); this.hat.add(sp); } }
    for (const o of [...this.face.children, ...this.hat.children]) o.castShadow = true;
  }
  // 물리 몸의 이전 · 현재 상태를 보간해 그리기
  sync(alpha) {
    const q0 = new T.Quaternion(), q1 = new T.Quaternion();
    for (const [name, g] of Object.entries(this.parts)) {
      const b = this.rag.b[name]; if (!b) continue;
      const pp = b.prevPos || b.position, pq = b.prevQuat || b.quaternion;
      g.position.set(pp.x + (b.position.x - pp.x) * alpha, pp.y + (b.position.y - pp.y) * alpha, pp.z + (b.position.z - pp.z) * alpha);
      q0.set(pq.x, pq.y, pq.z, pq.w); q1.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w); g.quaternion.copy(q0).slerp(q1, alpha);
    }
  }
  setHeadVisible(v) { this.parts.head.visible = v; }
  dispose() { this.scene.remove(this.root); this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); Object.values(this.mats).forEach(m => m.dispose()); }
}
