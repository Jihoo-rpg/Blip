// 액티브 래그돌: 16개 신체 부위가 실제 강체 + 관절로 연결되고,
// 관절 토크(PD 제어)와 균형 힘으로 서고 · 걷고 · 뛰고 · 넘어지고 · 일어난다.
import { CANNON, G, material, quatError, yawQuat, clamp, clampVec, FIXED_DT } from '../physics/physics.js';

const V = (x, y, z) => new CANNON.Vec3(x, y, z);
const sph = (r, o) => ({ r, o: o || [0, 0, 0] });
const cap = (len, r) => [sph(r, [0, len / 2 - r, 0]), sph(r * 1.02, [0, 0, 0]), sph(r, [0, -len / 2 + r, 0])];

// 기본 자세(차렷)에서의 각 부위 중심 위치와 질량. 캐릭터는 +z를 본다. 왼쪽 = +x
export const PARTS = {
  pelvis: { p: [0, .92, 0], m: 10, s: [sph(.14, [-.07, 0, 0]), sph(.14, [.07, 0, 0])] },
  chest:  { p: [0, 1.24, 0], m: 14, s: [sph(.16, [-.08, .05, 0]), sph(.16, [.08, .05, 0]), sph(.15, [0, -.08, 0])] },
  neck:   { p: [0, 1.46, 0], m: 1, s: [sph(.065)] },
  head:   { p: [0, 1.66, 0], m: 4.5, s: [sph(.2)] },
  uaL: { p: [.27, 1.24, 0], m: 2.2, s: cap(.28, .068) }, faL: { p: [.27, .97, 0], m: 1.4, s: cap(.26, .06) }, handL: { p: [.27, .78, 0], m: .5, s: [sph(.07)] },
  uaR: { p: [-.27, 1.24, 0], m: 2.2, s: cap(.28, .068) }, faR: { p: [-.27, .97, 0], m: 1.4, s: cap(.26, .06) }, handR: { p: [-.27, .78, 0], m: .5, s: [sph(.07)] },
  thL: { p: [.1, .66, 0], m: 6, s: cap(.38, .085) }, shL: { p: [.1, .29, 0], m: 3.5, s: cap(.36, .07) }, ftL: { p: [.1, .055, .04], m: 1.2, box: [.065, .05, .12] },
  thR: { p: [-.1, .66, 0], m: 6, s: cap(.38, .085) }, shR: { p: [-.1, .29, 0], m: 3.5, s: cap(.36, .07) }, ftR: { p: [-.1, .055, .04], m: 1.2, box: [.065, .05, .12] },
};
// 관절: [부모, 자식, 관절 위치, 종류, 범위]
// cone = 원뿔 관절(어깨·엉덩이·목·허리·손목·발목), hinge = 경첩(팔꿈치·무릎, 한 방향으로만 굽힘)
const JOINTS = [
  ['pelvis', 'chest', [0, 1.06, 0], 'cone', { axis: [0, 1, 0], angle: .6, twist: .5 }],
  ['chest', 'neck', [0, 1.42, 0], 'cone', { axis: [0, 1, 0], angle: .45, twist: .5 }],
  ['neck', 'head', [0, 1.5, 0], 'cone', { axis: [0, 1, 0], angle: .45, twist: .6 }],
  ['chest', 'uaL', [.26, 1.38, 0], 'cone', { axis: [0, -1, 0], angle: 2.7, twist: .9 }],
  ['uaL', 'faL', [.27, 1.1, 0], 'hinge', { axis: [1, 0, 0], min: -2.5, max: 0 }],
  ['faL', 'handL', [.27, .84, 0], 'cone', { axis: [0, -1, 0], angle: .8, twist: .5 }],
  ['chest', 'uaR', [-.26, 1.38, 0], 'cone', { axis: [0, -1, 0], angle: 2.7, twist: .9 }],
  ['uaR', 'faR', [-.27, 1.1, 0], 'hinge', { axis: [1, 0, 0], min: -2.5, max: 0 }],
  ['faR', 'handR', [-.27, .84, 0], 'cone', { axis: [0, -1, 0], angle: .8, twist: .5 }],
  ['pelvis', 'thL', [.1, .86, 0], 'cone', { axis: [0, -1, 0], angle: 1.75, twist: .4 }],
  ['thL', 'shL', [.1, .475, 0], 'hinge', { axis: [1, 0, 0], min: 0, max: 2.4 }],
  ['shL', 'ftL', [.1, .11, 0], 'cone', { axis: [0, -1, 0], angle: .6, twist: .3 }],
  ['pelvis', 'thR', [-.1, .86, 0], 'cone', { axis: [0, -1, 0], angle: 1.75, twist: .4 }],
  ['thR', 'shR', [-.1, .475, 0], 'hinge', { axis: [1, 0, 0], min: 0, max: 2.4 }],
  ['shR', 'ftR', [-.1, .11, 0], 'cone', { axis: [0, -1, 0], angle: .6, twist: .3 }],
];
// 관절별 근력 (kp: 목표 자세로 당기는 힘, kd: 흔들림 줄이는 힘, max: 최대 토크 N·m)
export const GAIN = {
  chest: [420, 26, 260], neck: [60, 4, 40], head: [50, 3, 30],
  uaL: [70, 5, 70], uaR: [70, 5, 70], faL: [28, 2, 40], faR: [28, 2, 40], handL: [5, .3, 6], handR: [5, .3, 6],
  thL: [330, 22, 300], thR: [330, 22, 300], shL: [220, 14, 220], shR: [220, 14, 220], ftL: [60, 3, 70], ftR: [60, 3, 70],
};

const _e = new CANNON.Vec3(), _w = new CANNON.Vec3(), _t = new CANNON.Vec3(), _q = new CANNON.Quaternion(), _q2 = new CANNON.Quaternion(), _v = new CANNON.Vec3(), _v2 = new CANNON.Vec3();
const _ray = new CANNON.RaycastResult();
const MANTLE_PARTS = ['chest', 'pelvis', 'thL', 'thR', 'shL', 'shR', 'ftL', 'ftR', 'uaL', 'uaR', 'faL', 'faR', 'handL', 'handR'];
const eulerQ = (x, y, z, out) => (out || new CANNON.Quaternion()).setFromEuler(x, y, z, 'XYZ');

export class Ragdoll {
  constructor(world, x, y, z, yaw = 0) {
    this.world = world; this.b = {}; this.joints = []; this.cons = [];
    this.mass = 0; this.state = 'normal'; this.str = 1; this.stateT = 0;
    this.yaw = yaw; this.phase = 0; this.grounded = false; this.groundT = 0; this.airT = 0; this.groundY = 0; this.groundBody = null;
    this.input = { x: 0, z: 0, sprint: false, crouch: false, jump: false, reachL: false, reachR: false, camYaw: 0, camPitch: 0 };
    this.jumpBuf = 0; this.jumpCd = 0; this.grab = { L: null, R: null }; this.tiltT = 0; this.prevVy = 0;
    this.safe = V(x, y, z);
    const mat = material('character'), skin = material('skin');
    const rot = yawQuat(yaw);
    for (const [name, P] of Object.entries(PARTS)) {
      const b = new CANNON.Body({ mass: P.m, material: /^(ft|hand)/.test(name) ? mat : skin, collisionFilterGroup: G.PLAYER, collisionFilterMask: G.ENV | G.PROP, linearDamping: .04, angularDamping: .35, allowSleep: false });
      if (P.box) b.addShape(new CANNON.Box(V(...P.box)));
      else for (const s of P.s) b.addShape(new CANNON.Sphere(s.r), V(...s.o));
      // 팔다리는 회전 관성을 키워서 관절 제어가 떨리지 않게 (무게감도 생김)
      const is = name === 'pelvis' || name === 'chest' ? 1.6 : name === 'head' ? 2 : 3.2;
      b.inertia.scale(is, b.inertia); b.invInertia.set(1 / b.inertia.x, 1 / b.inertia.y, 1 / b.inertia.z); b.updateInertiaWorld(true);
      rot.vmult(V(...P.p), _v); b.position.set(x + _v.x, y + _v.y, z + _v.z); b.quaternion.copy(rot);
      b.isPlayer = true; b.part = name; b.rag = this; b.ccdSpeedThreshold = 0;
      world.addBody(b); this.b[name] = b; this.mass += P.m;
    }
    for (const [pa, ch, at, kind, o] of JOINTS) {
      const A = this.b[pa], B = this.b[ch], pA = PARTS[pa].p, pB = PARTS[ch].p;
      const pivotA = V(at[0] - pA[0], at[1] - pA[1], at[2] - pA[2]), pivotB = V(at[0] - pB[0], at[1] - pB[1], at[2] - pB[2]);
      let c;
      if (kind === 'cone') c = new CANNON.ConeTwistConstraint(A, B, { pivotA, pivotB, axisA: V(...o.axis), axisB: V(...o.axis), angle: o.angle, twistAngle: o.twist, maxForce: 1e5 });
      else c = new CANNON.HingeConstraint(A, B, { pivotA, pivotB, axisA: V(...o.axis), axisB: V(...o.axis), maxForce: 1e5 });
      c.collideConnected = false; world.addConstraint(c);
      const ia = (A.inertia.x + A.inertia.y + A.inertia.z) / 3, ib = (B.inertia.x + B.inertia.y + B.inertia.z) / 3, ie = ia * ib / (ia + ib);
      this.joints.push({ pa, ch, kind, o, c, A, B, target: new CANNON.Quaternion(), kpMax: .22 * ie / (FIXED_DT * FIXED_DT), kdMax: .45 * ie / FIXED_DT });
    }
    this.J = {}; for (const j of this.joints) this.J[j.ch] = j;
    // 큰 충격 → 넘어짐
    this._onCollide = (e) => this.onHit(e);
    for (const b of Object.values(this.b)) b.addEventListener('collide', this._onCollide);
  }
  get bodies() { return Object.values(this.b); }
  get pos() { return this.b.chest.position; }

  // ---- 충격 감지 ----
  onHit(e) {
    const other = e.body; if (!other || other.isPlayer) return;
    const iv = Math.abs(e.contact.getImpactVelocityAlongNormal());
    if (other.mass > 4 && iv > 6.5 && this.state === 'normal') this.knockDown(1.2 + Math.min(1.5, (iv - 6.5) * .2));
    this.lastHit = iv;
  }
  knockDown(t = 1.4) { if (this.state === 'ragdoll') return; this.state = 'fallen'; this.stateT = t; this.releaseAll(); }
  toggleRagdoll() { if (this.state === 'ragdoll') { this.state = 'getup'; this.stateT = 0; } else { this.state = 'ragdoll'; this.releaseAll(); } }

  // ---- 지면 판정: 골반에서 아래로 광선 ----
  probeGround() {
    const p = this.b.pelvis.position;
    let best = null;
    for (const dx of [0, .09, -.09]) {
      _v.set(p.x + dx, p.y, p.z); _v2.set(p.x + dx, p.y - 1.35, p.z); _ray.reset();
      this.world.raycastClosest(_v, _v2, { collisionFilterMask: G.ENV | G.PROP, skipBackfaces: true }, _ray);
      if (_ray.hasHit && (!best || _ray.hitPointWorld.y > best.y)) best = { y: _ray.hitPointWorld.y, n: _ray.hitNormalWorld.clone(), body: _ray.body };
    }
    return best;
  }

  // ---- 관절 하나를 목표 상대 회전으로 (PD 토크, 부모에는 반대 토크) ----
  drive(j, k, kp, kd, max) {
    const A = j.A, B = j.B;
    A.quaternion.mult(j.target, _q);
    quatError(_q, B.quaternion, _e);
    B.angularVelocity.vsub(A.angularVelocity, _w);
    _t.set(_e.x * kp - _w.x * kd, _e.y * kp - _w.y * kd, _e.z * kp - _w.z * kd);
    clampVec(_t, max); _t.scale(k, _t);
    B.torque.vadd(_t, B.torque); A.torque.vsub(_t, A.torque);
  }
  // 월드 기준 자세로 (몸통 · 골반 균형)
  driveWorld(b, qt, kp, kd, max, k) {
    quatError(qt, b.quaternion, _e);
    _t.set(_e.x * kp - b.angularVelocity.x * kd, _e.y * kp - b.angularVelocity.y * kd, _e.z * kp - b.angularVelocity.z * kd);
    clampVec(_t, max); _t.scale(k, _t); b.torque.vadd(_t, b.torque);
  }
  // 경첩 각도 (부모 기준 x축 회전)
  hingeAngle(j) { j.A.quaternion.conjugate(_q); _q.mult(j.B.quaternion, _q2); return 2 * Math.atan2(_q2.x, _q2.w); }

  setTarget(name, x, y, z) { eulerQ(x, y, z, this.J[name].target); }

  // ---- 매 물리 걸음 ----
  step(dt) {
    const I = this.input, b = this.b, M = this.mass;
    this.stateT -= dt; this.jumpCd -= dt; this.regrabT = (this.regrabT || 0) - dt; this.jumpBuf = I.jump ? .15 : this.jumpBuf - dt; I.jump = false;
    // 상태별 근력
    let goal = 1;
    if (this.state === 'fallen') { goal = .06; if (this.stateT <= 0) { this.state = 'getup'; this.stateT = 0; } }
    else if (this.state === 'ragdoll') goal = .02;
    else if (this.state === 'getup') { goal = 1; if (this.str > .97) this.state = 'normal'; }
    const rate = this.state === 'getup' ? .9 : 6;
    this.str += clamp(goal - this.str, -rate * dt * 4, rate * dt);
    const s = this.str;

    // 지면
    const gr = this.probeGround();
    const p = b.pelvis.position;
    const hGround = gr ? p.y - gr.y : 9;
    const wasGround = this.grounded;
    const hanging = this.isHanging();
    const bendDown = (I.reachL || I.reachR) ? clamp(-(I.camPitch + .45) * .5, 0, .28) : 0;
    const legH = (I.crouch ? .64 : .92) - bendDown;
    this.grounded = !!gr && hGround < legH + .22 && !hanging;
    if (this.grounded) { this.groundT = .15; this.groundY = gr.y; this.groundBody = gr.body; this.airT = 0; } else { this.groundT -= dt; this.airT += dt; }
    // 높은 데서 떨어져 세게 착지 → 균형 잃음
    const vy = b.pelvis.velocity.y;
    if (!wasGround && this.grounded && this.prevVy < -9.5 && this.state === 'normal') this.knockDown(1.1);
    this.prevVy = vy;
    // 기울어짐이 오래가면 넘어짐
    b.chest.quaternion.vmult(V(0, 1, 0), _v);
    if (this.state === 'normal') { if (_v.y < .35) this.tiltT += dt; else this.tiltT = 0; if (this.tiltT > .45) this.knockDown(1.2); }
    if (p.y > -20 && this.grounded && this.state === 'normal') this.safe.copy(p);

    // 이동 의도
    const camYaw = I.camYaw;
    const ix = I.x, iz = I.z, il = Math.min(1, Math.hypot(ix, iz));
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw), rx = -fz, rz = fx; // 카메라 앞 · 오른쪽 (수평)
    let mx = fx * iz + rx * ix, mz = fz * iz + rz * ix; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const reaching = I.reachL || I.reachR;
    const maxV = I.crouch ? 1.5 : I.sprint ? 5.3 : 3.2;
    const vdx = mx * maxV * il, vdz = mz * maxV * il;
    // 바라보는 방향: 손 뻗을 땐 카메라, 아니면 이동 방향
    let wantYaw = this.yaw;
    if (reaching) wantYaw = camYaw; else if (il > .1) wantYaw = Math.atan2(mx, mz);
    let dy = wantYaw - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += dy * Math.min(1, dt * (this.grounded ? 9 : 4));
    const v = b.pelvis.velocity, sp = Math.hypot(v.x, v.z);

    // 균형: 골반 · 몸통을 똑바로 (조금씩 흔들리며)
    const t = performance.now() / 1000;
    const sway = .025 * Math.sin(t * 1.7) + .015 * Math.sin(t * 2.9 + 1);
    const lean = clamp(sp * .05, 0, .22) + (I.crouch ? .25 : 0) + (this.climbing ? .35 : 0) + (reaching && this.grounded ? clamp(-(I.camPitch + .25) * 1.15, 0, 1.15) : 0); // 아래를 보며 손 뻗으면 허리를 숙임
    if (s > .05) {
      const up = this.mantle ? .35 : this.grounded || hanging ? 1 : .55;
      yawQuat(this.yaw, _q); eulerQ(lean * .5 + sway * .5, 0, sway * .6, _q2); _q.mult(_q2, _q2);
      this.driveWorld(b.pelvis, _q2, 900, 90, 900, s * up);
      yawQuat(this.yaw, _q); eulerQ(lean + sway, 0, -sway * .5, _q2); _q.mult(_q2, _q2);
      this.driveWorld(b.chest, _q2, 1100, 95, 1000, s * up);
    }
    // 골반 높이: 땅에 있을 때 다리가 몸을 받치는 힘 (위로만)
    if (this.grounded && s > .05 && this.jumpCd < .15) {
      const hT = legH - (il > .1 ? .03 : 0) + .02 * Math.sin(this.phase * 2);
      const f = clamp(M * 9.81 * .82 + 5200 * (hT - hGround) - 520 * vy, 0, M * 9.81 * 2.6) * s;
      _v.set(0, f * .55, 0); b.pelvis.applyForce(_v); _v.set(0, f * .45, 0); b.chest.applyForce(_v);
    }
    // 수평 이동: 몸통에 힘 (가속 · 관성 · 감속 자연스럽게)
    if (s > .3 && !hanging && !this.mantle) {
      const acc = this.grounded ? (il > .1 ? 14 : 9) : 2.5;
      _v.set(clamp((vdx - v.x) * 7, -acc, acc) * M * s, 0, clamp((vdz - v.z) * 7, -acc, acc) * M * s);
      _v2.set(_v.x * .5, 0, _v.z * .5); b.pelvis.applyForce(_v2); b.chest.applyForce(_v2);
      // 경사가 가파르면 오르기 힘들게
      if (gr && gr.n.y < .8) { _v.set(gr.n.x, 0, gr.n.z); _v.scale(-M * 9.81 * (1 - gr.n.y) * .9, _v); b.pelvis.applyForce(_v); }
      // 움직이는 발판 위: 발판 속도를 따라감
      if (this.grounded && this.groundBody && this.groundBody.type === CANNON.Body.KINEMATIC) {
        const gv = this.groundBody.velocity; _v.set((gv.x - v.x + vdx) * M * 3 * s, 0, (gv.z - v.z + vdz) * M * 3 * s); _v.scale(.5, _v); b.pelvis.applyForce(_v); b.chest.applyForce(_v);
      }
    }
    // 점프 (땅 판정 여유 + 입력 버퍼)
    if (this.jumpBuf > 0 && this.groundT > 0 && this.jumpCd <= 0 && this.state === 'normal') {
      for (const bb of this.bodies) bb.velocity.y = Math.max(bb.velocity.y, 0) + 3.9;
      this.jumpCd = .4; this.jumpBuf = 0; this.groundT = 0; this.onJump && this.onJump();
    }
    // ---- 매달리기 · 난간 넘기 ----
    // 손이 구조물을 잡고 매달린 상태에서 당기면(아래를 보거나 W) 몸이 올라가고,
    // 손 바로 앞에 올라설 윗면이 있으면 몸을 위로 → 앞으로 힘으로 옮겨 올라섬 (순간이동 없음)
    const gy = this.grabTopY();
    if (gy !== null && !this.grounded && s > .4 && !this.mantle) {
      const c = b.chest;
      if (I.camPitch < .25 || I.z > .1) { const up = clamp((gy + .3 - c.position.y) * 1300 - c.velocity.y * 80, -150, 900) * s; _v.set(0, up, 0); c.applyForce(_v); }
      if (I.camPitch < -.15 || I.z > .1) { this.mantle = this.findLedge(); if (this.mantle) { this.releaseAll(); this.regrabT = 1; } } // 짚고 넘어가기 시작 (손은 몸과 함께 올라감)
    }
    if (this.mantle) this.mantleStep(dt);
    this.legCollide();

    // 걸음 주기 (다리 · 팔 흔들기)
    const moveAmt = this.grounded ? clamp(sp / 3.2, 0, 1.4) : 0;
    this.phase += dt * (sp * 2.1 + (moveAmt > .05 ? 1.2 : 0));
    const ph = this.phase, A = .62 * moveAmt;
    const climbing = !!this.mantle; this.climbing = climbing;
    if (climbing) { const up = this.mantle.phase === 1; for (const S of ['L', 'R']) { this.setTarget('th' + S, up ? -1.25 : -.5, 0, S === 'L' ? .1 : -.1); this.setTarget('sh' + S, up ? 1.9 : .9, 0, 0); this.setTarget('ft' + S, -.3, 0, 0); } }
    else if (this.grounded || hanging) {
      if (I.crouch) { for (const S of ['L', 'R']) { this.setTarget('th' + S, -1.05 + (S === 'L' ? -1 : 1) * A * .4 * Math.sin(ph), 0, 0); this.setTarget('sh' + S, 1.75, 0, 0); this.setTarget('ft' + S, -.65, 0, 0); } }
      else {
        const sw = (S) => (S === 'L' ? 1 : -1) * Math.sin(ph);
        for (const S of ['L', 'R']) {
          const k = sw(S), hip = -A * k - .05, knee = .12 + A * 1.35 * Math.max(0, -Math.cos(ph + (S === 'L' ? 0 : Math.PI))) + moveAmt * .15;
          this.setTarget('th' + S, hip, 0, (S === 'L' ? .03 : -.03)); this.setTarget('sh' + S, knee, 0, 0); this.setTarget('ft' + S, -(hip + knee) * .9 + .05, 0, 0);
        }
      }
    } else { // 공중: 무릎 살짝 접고 착지 준비
      for (const S of ['L', 'R']) { this.setTarget('th' + S, -.45, 0, S === 'L' ? .08 : -.08); this.setTarget('sh' + S, .85, 0, 0); this.setTarget('ft' + S, -.2, 0, 0); }
    }
    // 팔: 평소엔 흐느적 + 걸음에 맞춰 흔들기
    for (const S of ['L', 'R']) {
      const out = S === 'L' ? 1 : -1, k = (S === 'L' ? -1 : 1) * Math.sin(ph);
      if (!(S === 'L' ? I.reachL : I.reachR)) { this.setTarget('ua' + S, A * .8 * k + .05, 0, out * .13); this.setTarget('fa' + S, -.3 - A * .4, 0, 0); }
      else { this.setTarget('ua' + S, 0, 0, 0); this.setTarget('fa' + S, -.05, 0, 0); }
      this.setTarget('hand' + S, 0, 0, 0);
    }
    this.setTarget('chest', 0, 0, 0); this.setTarget('neck', -lean * .5, 0, 0); this.setTarget('head', 0, 0, 0);
    // 관절 토크 적용
    for (const j of this.joints) {
      if (j.ch === 'chest') continue; // 허리는 월드 균형으로 처리
      const g = GAIN[j.ch]; let k = s;
      const reach = (j.ch === 'uaL' || j.ch === 'faL') && I.reachL || (j.ch === 'uaR' || j.ch === 'faR') && I.reachR;
      if (reach) k *= .12;
      if (!this.grounded && !hanging && !climbing && (j.ch[0] === 't' || j.ch[0] === 's' || j.ch[0] === 'f')) k *= .55;
      this.drive(j, k, Math.min(g[0], j.kpMax), Math.min(g[1], j.kdMax), g[2]);
      if (j.kind === 'hinge') this.hingeLimit(j);
    }
    // 손 뻗기 · 잡기
    this.armStep('L', dt); this.armStep('R', dt);
    // 몸이 땅 밖으로 떨어지면 마지막 안전 위치로
    if (p.y < -25) this.respawn(this.safe.x, this.safe.y + 1.5, this.safe.z);
  }
  // 팔꿈치 · 무릎이 반대로 꺾이지 않게 (경첩 한계 밖이면 되돌리는 토크)
  hingeLimit(j) {
    const a = this.hingeAngle(j), lo = j.o.min, hi = j.o.max; let over = 0;
    if (a < lo) over = lo - a; else if (a > hi) over = hi - a; if (!over) return;
    j.A.quaternion.vmult(V(1, 0, 0), _v); B_rel(j, _w);
    const tq = over * 600 - _w.dot(_v) * 25; _v.scale(clamp(tq, -400, 400), _v);
    j.B.torque.vadd(_v, j.B.torque); j.A.torque.vsub(_v, j.A.torque);
  }

  // ---- 손: 카메라가 보는 쪽으로 뻗고, 닿은 물체를 잡는다 ----
  armStep(S, dt) {
    const I = this.input, hand = this.b['hand' + S], chest = this.b.chest, want = S === 'L' ? I.reachL : I.reachR;
    if (!want) { if (this.grab[S]) this.release(S); return; }
    if (this.str < .4) return;
    const cy = I.camYaw, cp = clamp(I.camPitch, -1.25, 1.45);
    const dir = V(Math.sin(cy) * Math.cos(cp), Math.sin(cp), Math.cos(cy) * Math.cos(cp));
    const side = S === 'L' ? 1 : -1;
    // 어깨 위치 (몸통 기준)
    chest.quaternion.vmult(V(side * .22, .14, 0), _v); _v.vadd(chest.position, _v);
    const tgt = V(_v.x + dir.x * .64 - Math.cos(cy) * side * .12, _v.y + dir.y * .64, _v.z + dir.z * .64 + Math.sin(cy) * side * .12); // 두 손이 몸 가운데 쪽으로
    const err = tgt.vsub(hand.position);
    const rel = hand.velocity.vsub(chest.velocity);
    const g = this.grab[S], k = g && g.heavy ? 1700 : 1300;
    if (this.mantle && g) return; // 넘어가는 동안 팔은 잡기만 (몸을 뒤로 끌지 않게)
    const F = V(err.x * k - rel.x * 70, err.y * k - rel.y * 70, err.z * k - rel.z * 70);
    clampVec(F, g && g.heavy ? 520 : 380); F.scale(this.str, F);
    hand.applyForce(F); chest.applyForce(F.negate());
    if (!g) { if (!(this.regrabT > 0)) this.tryGrab(S); } else if (g.c && g.c.pivotA && this.grabStretch(g) > .45) this.release(S);
  }
  // 손과 닿아 있는 물체 찾기 → 접촉 지점에 물리 연결 (점 관절)
  tryGrab(S) {
    const hand = this.b['hand' + S];
    for (const c of this.world.contacts) {
      let other = null, ri = null;
      if (c.bi === hand) { other = c.bj; ri = c.ri; } else if (c.bj === hand) { other = c.bi; ri = c.rj; }
      if (!other || other.isPlayer || other.noGrab) continue;
      const wp = hand.position.vadd(ri);
      const pivotA = V(0, 0, 0); hand.quaternion.conjugate(_q); _q.vmult(ri, pivotA); pivotA.scale(.6, pivotA);
      const local = wp.vsub(other.position); other.quaternion.conjugate(_q); const pivotB = _q.vmult(local);
      const heavy = other.type === CANNON.Body.STATIC || other.mass === 0 || other.mass > 40;
      const con = new CANNON.PointToPointConstraint(hand, pivotA, other, pivotB, heavy ? 2600 : 1400);
      con.collideConnected = false; this.world.addConstraint(con);
      this.grab[S] = { c: con, body: other, heavy }; other.wakeUp && other.wakeUp();
      other.grabbedBy = (other.grabbedBy || 0) + 1; this.onGrab && this.onGrab(S, other);
      return;
    }
  }
  grabStretch(g) { const c = g.c; c.bodyA.quaternion.vmult(c.pivotA, _v); _v.vadd(c.bodyA.position, _v); c.bodyB.quaternion.vmult(c.pivotB, _v2); _v2.vadd(c.bodyB.position, _v2); return _v.distanceTo(_v2); }
  release(S) { const g = this.grab[S]; if (!g) return; this.world.removeConstraint(g.c); g.body.grabbedBy = Math.max(0, (g.body.grabbedBy || 1) - 1); this.grab[S] = null; this.onRelease && this.onRelease(S, g.body); }
  releaseAll() { this.release('L'); this.release('R'); }
  // 물체가 지워지면 연결도 함께 정리
  forget(body) { for (const S of ['L', 'R']) if (this.grab[S] && this.grab[S].body === body) this.release(S); }
  // 잡은 손 바로 앞 · 위에 올라설 수 있는 윗면 찾기
  findLedge() {
    const hs = ['L', 'R'].filter(S => this.grab[S] && this.grab[S].heavy).map(S => this.b['hand' + S].position);
    if (!hs.length) return null;
    const H = V(0, 0, 0); for (const h of hs) H.vadd(h, H); H.scale(1 / hs.length, H);
    const c = this.b.chest.position; let dx = H.x - c.x, dz = H.z - c.z, l = Math.hypot(dx, dz);
    if (l < .05) { dx = Math.sin(this.yaw); dz = Math.cos(this.yaw); l = 1; } dx /= l; dz /= l;
    for (const fwd of [.25, .4, .12]) {
      _v.set(H.x + dx * fwd, H.y + .7, H.z + dz * fwd); _v2.set(_v.x, H.y - .35, _v.z); _ray.reset();
      this.world.raycastClosest(_v, _v2, { collisionFilterMask: G.ENV | G.PROP, skipBackfaces: true }, _ray);
      if (_ray.hasHit && _ray.hitNormalWorld.y > .7 && _ray.hitPointWorld.y > H.y - .3 && _ray.hitPointWorld.y < H.y + .45 && !_ray.body.isPlayer) {
        // 머리 위 공간 확인 (올라섰을 때 낄 곳이 아닌지)
        const top = _ray.hitPointWorld.y; _v.set(H.x + dx * .45, top + .1, H.z + dz * .45); _v2.set(_v.x, top + 1.5, _v.z); _ray.reset();
        this.world.raycastClosest(_v, _v2, { collisionFilterMask: G.ENV, skipBackfaces: true }, _ray); if (_ray.hasHit) return null;
        return { topY: top, dx, dz, ax: H.x, az: H.z, t: 0, phase: 1 };
      }
    }
    return null;
  }
  mantleStep(dt) {
    const m = this.mantle, b = this.b, M = this.mass, s = this.str;
    m.t += dt;
    const held = this.input.reachL || this.input.reachR;
    if (this.state !== 'normal' || m.t > 3.5 || (!held && m.phase === 1)) { this.mantle = null; return; }
    this._mantleY = m.topY; this._legsOff = true;
    for (const k of MANTLE_PARTS) if (k !== 'chest' || b.chest.position.y > m.topY) b[k].collisionFilterMask = G.PROP; // 팔 · 다리가 난간 밑에 끼지 않게 // 몸통이 난간 위로 올라왔으면 모서리에 걸리지 않게
    const pv = b.pelvis, c = b.chest;
    const alongOf = (p) => (p.x - m.ax) * m.dx + (p.z - m.az) * m.dz;
    // 1단계: 손으로 짚고 상체를 난간 위로 내밀며 골반을 끌어올림 (팔 길이 안에서)
    // 2단계: 손을 놓고 골반 · 다리를 윗면 위로 옮겨 올라섬
    if (m.phase === 1 && alongOf(c.position) > .02 && pv.position.y > m.topY + .12) m.phase = 2;
    const T = m.phase === 1 ? [[pv, .5, -.02, .3], [c, .5, .16, .5]] : [[pv, .5, .45, .62], [c, .5, .55, .95]];
    for (const [bb, share, al, hy] of T) {
      const tx = m.ax + m.dx * al, tz = m.az + m.dz * al, ty = m.topY + hy, mm = M * share;
      _v.set(clamp((tx - bb.position.x) * 9 - bb.velocity.x * 3.5, -8, 8) * mm, (clamp((ty - bb.position.y) * 11 - bb.velocity.y * 4, -8, 13) + 9.81) * mm, clamp((tz - bb.position.z) * 9 - bb.velocity.z * 3.5, -8, 8) * mm);
      _v.scale(s, _v); bb.applyForce(_v);
    }
    if (m.phase === 2 && alongOf(pv.position) > .3 && pv.position.y > m.topY + .45) this.mantle = null; // 다 올라섬
  }
  // 넘는 동안 꺼 둔 다리 · 골반 충돌을, 윗면보다 올라온 부위부터 다시 켬 (벽 속에 낀 채 켜져서 튕기지 않게)
  legCollide() {
    if (!this._legsOff || this.mantle) return;
    const b = this.b, top = this._mantleY ?? -9; let off = 0;
    for (const k of MANTLE_PARTS) { const bb = b[k]; if (bb.collisionFilterMask & G.ENV) continue;
      if (bb.position.y > top + .1 || b.pelvis.position.y < top - .4 || this.state !== 'normal') bb.collisionFilterMask = G.ENV | G.PROP; else off++; }
    if (!off) this._legsOff = false;
  }
  grabTopY() { let y = null; for (const S of ['L', 'R']) { const g = this.grab[S]; if (g && g.heavy) { const hy = this.b['hand' + S].position.y; y = y === null ? hy : Math.max(y, hy); } } return y; }
  isHanging() { const h = (S) => this.grab[S] && this.grab[S].heavy && this.grab[S].c.bodyB.position && (this.b.chest.position.y < this.handY(S) + .3); return (h('L') || h('R')) && !this.grabGround(); }
  handY(S) { return this.b['hand' + S].position.y; }
  grabGround() { return false; }

  respawn(x, y, z, yaw = this.yaw) {
    this.releaseAll(); const rot = yawQuat(yaw);
    for (const [name, P] of Object.entries(PARTS)) { const bb = this.b[name]; rot.vmult(V(...P.p), _v); bb.position.set(x + _v.x, y + _v.y - .9, z + _v.z); bb.quaternion.copy(rot); bb.velocity.set(0, 0, 0); bb.angularVelocity.set(0, 0, 0); bb.prevPos && bb.prevPos.copy(bb.position); bb.prevQuat && bb.prevQuat.copy(bb.quaternion); }
    this.yaw = yaw; this.state = 'normal'; this.str = 1; this.tiltT = 0;
  }
  remove() { this.releaseAll(); for (const c of this.joints) this.world.removeConstraint(c.c); for (const bb of this.bodies) { bb.removeEventListener('collide', this._onCollide); this.world.removeBody(bb); } }
}
function B_rel(j, out) { j.B.angularVelocity.vsub(j.A.angularVelocity, out); return out; }
