// 구역 1: 중앙 광장 — 분수 · 벤치 · 나무 · 가로등 · 계단 테라스 · 등반 벽 · 탑 · 경사로 · 얼음판 · 시소 · 진자 · 버튼 · 레버
import { CANNON, G, material } from '../physics/physics.js';
import { M } from './env.js';
const T = window.THREE;
const V = (x, y, z) => new CANNON.Vec3(x, y, z);

export const SPAWN = { x: 0, y: 0, z: 9, yaw: Math.PI };

export function buildPlaza(env, props, opt = {}) {
  const { scene, world } = env;
  const dyn = []; // 움직이는 장치 (매 프레임 갱신)
  // ---- 바닥: 잔디 + 포장된 광장 원 ----
  const groundBody = new CANNON.Body({ mass: 0, material: material('ground'), collisionFilterGroup: G.ENV, collisionFilterMask: -1 });
  groundBody.addShape(new CANNON.Plane()); groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0); groundBody.isEnv = true; groundBody.noGrab = true; world.addBody(groundBody);
  const grass = new T.Mesh(new T.PlaneGeometry(400, 400), M.grass); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
  const plaza = new T.Mesh(new T.CircleGeometry(26, 96), M.paving); plaza.rotation.x = -Math.PI / 2; plaza.position.y = .005; plaza.receiveShadow = true; scene.add(plaza);
  const curb = new T.Mesh(new T.RingGeometry(26, 26.5, 96), M.stoneDark); curb.rotation.x = -Math.PI / 2; curb.position.y = .01; curb.receiveShadow = true; scene.add(curb);
  // 길 네 갈래
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const p = new T.Mesh(new T.PlaneGeometry(5, 34), M.paving); p.rotation.x = -Math.PI / 2; p.rotation.z = -a; p.position.set(Math.sin(a) * 42, .004, Math.cos(a) * 42); p.receiveShadow = true; scene.add(p); }

  // ---- 분수: 바깥 수조(테두리 돌 16조각) · 물 · 가운데 기둥 · 위 그릇 · 물줄기 ----
  const R0 = 4.6, segs = 20;
  for (let i = 0; i < segs; i++) { const a = (i + .5) / segs * Math.PI * 2; const w = 2 * Math.PI * R0 / segs + .02; env.box(Math.sin(a) * R0, .32, Math.cos(a) * R0, w, .64, .5, M.stone, { ry: a }); env.box(Math.sin(a) * (R0 + .06), .66, Math.cos(a) * (R0 + .06), w + .03, .08, .66, M.stoneDark, { ry: a }); }
  env.cyl(0, .06, 0, R0 - .2, R0 - .2, .12, M.stoneDark, { seg: 48 });
  const water = new T.Mesh(new T.CircleGeometry(R0 - .22, 64), M.water); water.rotation.x = -Math.PI / 2; water.position.y = .48; scene.add(water);
  env.cyl(0, .9, 0, .45, .6, 1.8, M.stone, { seg: 32 });
  env.cyl(0, 1.86, 0, 1.6, .55, .38, M.stone, { seg: 40 });
  env.mesh(new T.TorusGeometry(1.6, .07, 10, 48), M.stoneDark, 0, 2.05, 0, { rx: Math.PI / 2 });
  const water2 = new T.Mesh(new T.CircleGeometry(1.5, 48), M.water); water2.rotation.x = -Math.PI / 2; water2.position.y = 2.0; scene.add(water2);
  env.cyl(0, 2.45, 0, .14, .22, .8, M.stone, { seg: 20 });
  env.mesh(new T.SphereGeometry(.2, 20, 14), M.stoneDark, 0, 2.9, 0);
  // 물줄기: 위로 솟았다 떨어지는 반투명 관 여러 개 (흐르는 텍스처)
  const jetMat = new T.MeshStandardMaterial({ color: 0xd9f3ff, transparent: true, opacity: .55, roughness: .05, depthWrite: false });
  const jets = new T.Group(); scene.add(jets);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16; pts.push(new T.Vector3(Math.sin(a) * (.1 + t * 1.45), 3.0 + Math.sin(t * Math.PI) * .55 - t * .95, Math.cos(a) * (.1 + t * 1.45))); }
    const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, .035, 6, false), jetMat); jets.add(tube);
    const pts2 = []; for (let k = 0; k <= 16; k++) { const t = k / 16; pts2.push(new T.Vector3(Math.sin(a + .2) * (1.55 + t * 1.6), 2.05 + Math.sin(t * Math.PI) * .25 - t * 1.6, Math.cos(a + .2) * (1.55 + t * 1.6))); }
    jets.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts2), 24, .03, 6, false), jetMat));
  }
  dyn.push({ update(t) { M.water.map.offset.set(t * .02, t * .015); jets.visible = env.fountainOn !== false; } });

  // ---- 벤치 (나무 판자 + 주철 다리) 원형으로 ----
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; if (i === 1 || i === 6) continue; bench(env, Math.sin(a) * 9.2, Math.cos(a) * 9.2, a + Math.PI); }
  // ---- 가로등 ----
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; lamp(env, Math.sin(a) * 12.5, Math.cos(a) * 12.5, a); }
  // ---- 나무 ----
  const treeSpots = [[-20, 18], [-24, 6], [-22, -8], [18, 21], [24, 10], [-12, 24], [10, 25], [30, -4], [-31, -16], [-36, 8], [36, 22], [-30, 30], [4, 35], [-8, -34], [26, -30], [-40, -30], [42, -8], [-44, 20]];
  treeSpots.forEach(([x, z], i) => tree(env, x, z, .85 + (i % 4) * .12));

  // ---- 북쪽: 계단과 테라스 (난간을 잡을 수 있음) ----
  const tz = -15, tw = 12, th = 2.4;
  env.box(0, th / 2, tz - 4, tw, th, 6, M.brick);                       // 테라스 몸체
  env.box(0, th + .06, tz - 4, tw + .2, .12, 6.2, M.stone);              // 윗면 돌판
  for (let i = 0; i < 8; i++) env.box(0, (i + 1) * .3 / 2, tz - 1 + .2 + .4 * (7 - i), 4, (i + 1) * .3, .4, M.stone); // 계단 8칸 (높이 30cm씩)
  for (const s of [-1, 1]) { for (let x = 2.2; x <= tw / 2 - .1; x += 1.9) post(env, s * x, th + .12, tz - 1.05); }
  railing(env, -tw / 2 + .1, -2.2, th + .12, tz - 1.05); railing(env, 2.2, tw / 2 - .1, th + .12, tz - 1.05);
  for (const z of [tz - 6.95]) railing(env, -tw / 2 + .1, tw / 2 - .1, th + .12, z);
  // 테라스 위 화분 · 상자
  planter(env, -4.5, th + .12, tz - 6); planter(env, 4.5, th + .12, tz - 6);

  // ---- 동쪽: 등반 벽 3개 (1.2m · 1.8m · 2.6m) + 탑 ----
  const wx = 15;
  [[1.2, -4], [1.8, 0], [2.6, 4]].forEach(([h, z]) => { env.box(wx, h / 2, z, 1.2, h, 3, M.brick); env.box(wx, h + .05, z, 1.4, .1, 3.2, M.stone); });
  // 탑: 1.6m마다 튀어나온 턱 + 꼭대기 전망대
  const tx = 21, tzz = 0, H = 6.4;
  env.box(tx, H / 2, tzz, 2.4, H, 2.4, M.stone);
  for (let k = 1; k <= 3; k++) { const y = k * 1.6; const side = k % 2 ? -1 : 1; env.box(tx - 1.45, y, tzz + side * .5, .5, .14, 1.2, M.stoneDark); }
  env.box(tx, H + .08, tzz, 3.0, .16, 3.0, M.stoneDark);
  for (const [x, z, w, d] of [[tx, tzz - 1.45, 3, .08], [tx, tzz + 1.45, 3, .08], [tx + 1.45, tzz, .08, 3]]) env.box(x, H + .7, z, w, 1.1, d, M.iron);
  const flagPole = env.cyl(tx + 1.1, H + 1.8, tzz + 1.1, .03, .03, 3.2, M.steel, { noBody: true });
  const flag = env.mesh(new T.PlaneGeometry(1.1, .65, 10, 4), new T.MeshStandardMaterial({ color: 0xe8743b, side: T.DoubleSide, roughness: .8 }), tx + 1.65, H + 3.05, tzz + 1.1, { shadow: true });
  dyn.push({ update(t) { const p = flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + .55; p.setZ(i, Math.sin(t * 5 + x * 5) * .08 * x); } p.needsUpdate = true; flag.geometry.computeVertexNormals(); } });

  // ---- 서쪽: 완만한 경사로 · 가파른 경사로 ----
  slope(env, -16, -5, 8, 3, .3, M.concrete);  // 약 17°
  slope(env, -16, 3, 5, 3, .72, M.hazard);   // 약 41° — 오르기 어려움
  // ---- 남서쪽: 얼음판 ----
  env.box(-12, .04, 15, 8, .08, 6, M.ice, { phys: 'ice', noGrab: true });

  // ---- 남동쪽: 시소 (경첩) ----
  {
    env.box(10, .35, 14, .3, .7, .6, M.iron);
    const plank = new CANNON.Body({ mass: 30, material: material('wood'), collisionFilterGroup: G.PROP, collisionFilterMask: -1 });
    plank.addShape(new CANNON.Box(V(2.6, .06, .35))); plank.position.set(10, .78, 14); world.addBody(plank);
    const mesh = new T.Mesh(new T.BoxGeometry(5.2, .12, .7), M.wood); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
    for (const s of [-1, 1]) { const h = new T.Mesh(new T.TorusGeometry(.12, .025, 8, 16, Math.PI), M.iron); h.position.set(s * 2.2, .15, 0); mesh.add(h); }
    const fulcrum = env.addShape(new CANNON.Sphere(.01), 10, .78, 14, { noGrab: true }); fulcrum.collisionResponse = false;
    const hinge = new CANNON.HingeConstraint(fulcrum, plank, { pivotA: V(0, 0, 0), pivotB: V(0, 0, 0), axisA: V(0, 0, 1), axisB: V(0, 0, 1) });
    world.addConstraint(hinge);
    dyn.push({ body: plank, mesh });
  }
  // ---- 진자: 철골 틀에 밧줄로 매단 무거운 공 ----
  {
    const px = 4, pz = 19;
    for (const s of [-1, 1]) env.cyl(px + s * 1.6, 2.2, pz, .07, .07, 4.4, M.iron);
    env.cyl(px, 4.4, pz, .07, .07, 3.4, M.iron, { rz: Math.PI / 2 });
    const ball = new CANNON.Body({ mass: 40, material: material('metal'), collisionFilterGroup: G.PROP, collisionFilterMask: -1, linearDamping: .01 });
    ball.addShape(new CANNON.Sphere(.35)); ball.position.set(px + 1.2, 1.6, pz - 1.2); world.addBody(ball);
    const anchor = env.addShape(new CANNON.Sphere(.01), px, 4.4, pz, { noGrab: true }); anchor.collisionResponse = false;
    world.addConstraint(new CANNON.DistanceConstraint(anchor, ball, 3.0));
    const mesh = new T.Mesh(new T.SphereGeometry(.35, 28, 20), M.steel); mesh.castShadow = true; scene.add(mesh);
    const rope = new T.Mesh(new T.CylinderGeometry(.015, .015, 1, 6), new T.MeshStandardMaterial({ color: 0x8a7350, roughness: .9 })); scene.add(rope);
    dyn.push({ body: ball, mesh, update() { const a = new T.Vector3(px, 4.4, pz), b = mesh.position; rope.position.copy(a).add(b).multiplyScalar(.5); rope.scale.y = a.distanceTo(b); rope.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); } });
  }
  // ---- 버튼: 누르면 파이프에서 고무공이 나옴 (스프링 위 버튼 캡) ----
  {
    const bx = -5, bz = 15;
    env.box(bx, .45, bz, .8, .9, .8, M.stoneDark);
    const cap = new CANNON.Body({ mass: 2, material: material('plastic'), collisionFilterGroup: G.PROP, collisionFilterMask: -1, linearDamping: .6, angularDamping: 1 });
    cap.addShape(new CANNON.Cylinder(.25, .25, .12, 16)); cap.position.set(bx, 1.0, bz); cap.fixedRotation = true; cap.updateMassProperties(); world.addBody(cap);
    const base = env.addShape(new CANNON.Sphere(.01), bx, .9, bz, { noGrab: true }); base.collisionResponse = false;
    const spring = new CANNON.Spring(base, cap, { restLength: .12, stiffness: 900, damping: 30 });
    const mesh = new T.Mesh(new T.CylinderGeometry(.25, .25, .12, 28), M.paintRed); mesh.castShadow = true; scene.add(mesh);
    // 파이프
    env.cyl(bx + 2, 2.6, bz, .3, .3, .6, M.paintYellow, { noBody: true }); env.cyl(bx + 2, 1.6, bz, .06, .06, 2, M.iron);
    let armed = true;
    dyn.push({ body: cap, mesh, pre() { spring.applyForce(); cap.position.x = bx; cap.position.z = bz; cap.velocity.x = cap.velocity.z = 0; if (cap.position.y > 1.06) { cap.position.y = 1.06; cap.velocity.y = Math.min(0, cap.velocity.y); } if (cap.position.y < .93) { cap.position.y = .93; cap.velocity.y = Math.max(0, cap.velocity.y); } },
      update() { const pressed = cap.position.y < .97; if (pressed && armed) { armed = false; const n = props.list.filter(p => p.type === 'ball' && p.fromPipe).length; if (n < 12) { const p = props.spawn('ball', bx + 2, 2.4, bz, null); p.fromPipe = true; p.body.velocity.set(-.5 + Math.random(), -1, 1.5); } env.sfx && env.sfx('button', bx, 1, bz); } if (!pressed && cap.position.y > 1.0) armed = true; } });
  }
  // ---- 레버: 당기면 분수 물줄기 켜기 · 끄기 (경첩 + 한계) ----
  {
    const lx = 5, lz = 15.5;
    env.box(lx, .35, lz, .5, .7, .5, M.iron);
    const arm = new CANNON.Body({ mass: 3, material: material('metal'), collisionFilterGroup: G.PROP, collisionFilterMask: -1, angularDamping: .6 });
    arm.addShape(new CANNON.Box(V(.04, .45, .04)), V(0, .45, 0)); arm.addShape(new CANNON.Sphere(.09), V(0, .92, 0)); arm.position.set(lx, .72, lz); world.addBody(arm);
    const pivot = env.addShape(new CANNON.Sphere(.01), lx, .72, lz, { noGrab: true }); pivot.collisionResponse = false;
    const h = new CANNON.HingeConstraint(pivot, arm, { pivotA: V(0, 0, 0), pivotB: V(0, 0, 0), axisA: V(1, 0, 0), axisB: V(1, 0, 0) }); world.addConstraint(h);
    const g = new T.Group(); const rod = new T.Mesh(new T.CylinderGeometry(.035, .035, .9, 12), M.steel); rod.position.y = .45; const knob = new T.Mesh(new T.SphereGeometry(.09, 16, 12), M.paintRed); knob.position.y = .92; g.add(rod, knob); g.traverse(o => o.castShadow = true); scene.add(g);
    let state = 1;
    const q = new CANNON.Quaternion(), e = new CANNON.Vec3();
    dyn.push({ body: arm, mesh: g, pre() { // 각도 제한 ±60° (넘으면 되돌림)
        arm.quaternion.toEuler(e); const a = e.x; if (Math.abs(a) > 1.05) { arm.angularVelocity.x = -Math.sign(a) * Math.abs(arm.angularVelocity.x) * .3; arm.torque.x -= Math.sign(a) * (Math.abs(a) - 1.05) * 400; }
        arm.torque.x -= a * 6; },
      update() { arm.quaternion.toEuler(e); const s = e.x > .55 ? 0 : e.x < -.55 ? 1 : state; if (s !== state) { state = s; env.fountainOn = s === 1; env.sfx && env.sfx('lever', lx, 1, lz); } } });
  }
  if (!opt.skipProps) spawnDefaultProps(props);
  env.finish();
  return { dyn, groundBody };
}

// 처음 월드에 놓이는 물체들 (새 월드를 만들 때 다시 놓음)
export function spawnDefaultProps(props) {
  const P = (t, x, y, z, ry = 0) => props.spawn(t, x, y, z, new CANNON.Quaternion().setFromEuler(0, ry, 0));
  const tz = -15, th = 2.4;
  P('crateS', 7, .25, 6); P('crateS', 7.6, .25, 6.2, .3); P('crateS', 7.3, .75, 6.1, .1); P('crateL', 9, .5, 4, .4);
  P('barrel', -7, .45, 5); P('barrel', -7.7, .45, 5.4);
  P('ball', -3, .3, 6); P('beachBall', 3, .5, 5); P('cone', 2, .3, 11.5); P('cone', 3, .3, 11.5); P('cone', 4, .3, 11.5);
  P('plankWood', -4, .04, 11, .5); P('block', 12, .25, 8); P('block', 12, .75, 8, .1);
  P('chair', -9, .5, 2, 1.2); P('table', -10, .5, 3.4); P('iceBlock', -12, .4, 15);
  for (let i = 0; i < 6; i++) P('crateS', 1 + (i % 3) * .55, .25 + Math.floor(i / 3) * .5, tz - 4, 0).body.position.y += th + .12;
}

// ---- 소품 모델 ----
function bench(env, x, z, ry) {
  const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; env.scene.add(g);
  const mk = (geo, mat, px, py, pz, rx = 0) => { const m = new T.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.x = rx; m.castShadow = m.receiveShadow = true; g.add(m); };
  for (let i = 0; i < 4; i++) mk(new T.BoxGeometry(2.2, .045, .1), M.wood, 0, .48, -.18 + i * .12);
  for (let i = 0; i < 3; i++) mk(new T.BoxGeometry(2.2, .045, .1), M.wood, 0, .68 + i * .13, -.3 - i * .025, -.25);
  for (const sx of [-.95, .95]) { mk(new T.BoxGeometry(.05, .48, .06), M.iron, sx, .24, .15); mk(new T.BoxGeometry(.05, 1.0, .06), M.iron, sx, .5, -.32, .2); mk(new T.BoxGeometry(.05, .05, .55), M.iron, sx, .46, -.07); }
  const c = Math.cos(ry), s = Math.sin(ry);
  env.box(x, .25, z, 2.2, .5, .5, null, { ry, noMesh: true }); // 앉는 자리 충돌
  env.box(x - s * .33, .8, z - c * .33, 2.2, .6, .1, null, { ry, noMesh: true });
}
function lamp(env, x, z, ry) {
  env.cyl(x, .2, z, .16, .2, .4, M.iron, { seg: 16 });
  env.cyl(x, 2.6, z, .055, .075, 4.6, M.iron, { seg: 12 });
  const head = env.mesh(new T.CylinderGeometry(.12, .32, .35, 16), M.iron, x, 4.9, z);
  const bulb = env.mesh(new T.SphereGeometry(.16, 16, 10), M.glow, x, 4.72, z, { shadow: false });
  env.lamps = env.lamps || []; env.lamps.push({ x, z, bulb });
}
function tree(env, x, z, s) {
  const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = Math.random() * 6; env.scene.add(g);
  const trunk = new T.Mesh(new T.CylinderGeometry(.16 * s, .3 * s, 3.4 * s, 10), M.bark); trunk.position.y = 1.7 * s; trunk.castShadow = true; g.add(trunk);
  for (let i = 0; i < 4; i++) { const a = i * 1.7, h = (2.1 + i * .35) * s, br = new T.Mesh(new T.CylinderGeometry(.04 * s, .1 * s, 1.5 * s, 7), M.bark); br.position.set(Math.cos(a) * .5 * s, h + .45 * s, Math.sin(a) * .5 * s); br.rotation.set(Math.sin(a) * .8, 0, -Math.cos(a) * .8); br.castShadow = true; g.add(br); }
  for (let i = 0; i < 12; i++) { const a = Math.random() * Math.PI * 2, r = (i ? .6 + Math.random() * 1.2 : 0) * s, y = (4 + Math.random() * 1.8 + (i ? 0 : .6)) * s, k = (.8 + Math.random() * .5) * s;
    const geo = new T.IcosahedronGeometry(1, 3); const m = new T.Mesh(geo, M.leaf[i % 3]); m.position.set(Math.cos(a) * r, y, Math.sin(a) * r); m.scale.set(k, k * .85, k); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  env.cyl(x, 1.7 * s, z, .18 * s, .3 * s, 3.4 * s, null, { noMesh: true, seg: 10 });
}
function post(env, x, y, z) { env.cyl(x, y + .5, z, .05, .05, 1, M.iron, { seg: 10 }); }
function railing(env, x0, x1, y, z) { const L = x1 - x0; env.cyl((x0 + x1) / 2, y + 1.0, z, .045, .045, L, M.steel, { rz: Math.PI / 2, seg: 12 }); env.cyl((x0 + x1) / 2, y + .5, z, .03, .03, L, M.iron, { rz: Math.PI / 2, seg: 10, noBody: true }); for (let x = x0; x <= x1 + .01; x += Math.max(.5, L / Math.round(L / 1.4))) post(env, x, y, z); }
function planter(env, x, y, z) { env.box(x, y + .35, z, 1.4, .7, 1.4, M.stone); const soil = env.mesh(new T.BoxGeometry(1.25, .05, 1.25), new T.MeshStandardMaterial({ color: 0x4a3426, roughness: 1 }), x, y + .68, z); for (let i = 0; i < 5; i++) { const b = env.mesh(new T.IcosahedronGeometry(.32, 2), M.leaf[i % 3], x + (Math.random() - .5) * .7, y + .95 + Math.random() * .2, z + (Math.random() - .5) * .7); } }
function slope(env, x, z, len, w, ang, mat) {
  const h = Math.sin(ang) * len, dz = Math.cos(ang) * len;
  env.box(x, h / 2 - .02, z, len, .3, w, mat, { rz: ang, noBody: false });
  env.box(x + dz / 2 + .5, h / 2, z, 1, h, w, M.concrete);
}
