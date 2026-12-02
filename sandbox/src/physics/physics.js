// 물리 엔진 관리: cannon-es 월드, 재질, 충돌 그룹, 고정 타임스텝, 안전 장치
import * as CANNON from '../../lib/cannon-es.js';
export { CANNON };

export const FIXED_DT = 1 / 120;     // 물리 한 걸음 (초)
export const MAX_STEPS = 10;         // 한 프레임에 최대 물리 걸음 (프레임이 떨어져도 물리 속도는 그대로, 너무 밀리면 버림)

// 충돌 그룹 (비트)
export const G = { ENV: 1, PROP: 2, PLAYER: 4, SENSOR: 8 };

export function createWorld() {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.81, 0) });
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.allowSleep = true;
  world.solver.iterations = 18;
  world.solver.tolerance = 1e-4;
  world.defaultContactMaterial.friction = .5;
  world.defaultContactMaterial.restitution = .05;
  world.defaultContactMaterial.contactEquationStiffness = 5e7;
  world.defaultContactMaterial.contactEquationRelaxation = 3;
  return world;
}

// 재질: 마찰 · 반발 · 밀도(kg/m³) · 소리 종류
export const MATS = {
  wood:     { friction: .55, restitution: .18, density: 600,  sound: 'wood',    color: 0xb07a46, rough: .78, metal: 0 },
  metal:    { friction: .38, restitution: .12, density: 3200, sound: 'metal',   color: 0x8d969e, rough: .32, metal: .9 },
  rubber:   { friction: .95, restitution: .82, density: 900,  sound: 'rubber',  color: 0xd9452b, rough: .9,  metal: 0 },
  ice:      { friction: .015, restitution: .04, density: 900, sound: 'glass',   color: 0xcfeeff, rough: .08, metal: 0 },
  plastic:  { friction: .42, restitution: .35, density: 450,  sound: 'plastic', color: 0x3c8fe0, rough: .45, metal: 0 },
  concrete: { friction: .75, restitution: .03, density: 2300, sound: 'stone',   color: 0xa7a39b, rough: .95, metal: 0 },
  ground:   { friction: .8,  restitution: .02, density: 0,    sound: 'stone' },
  character:{ friction: .9,  restitution: 0,   density: 0,    sound: 'body' },   // 발 · 손 (잘 붙음)
  skin:     { friction: .12, restitution: 0,   density: 0,    sound: 'body' },   // 몸통 · 팔다리 (벽에 걸려 멈추지 않게 미끄럽게)
};

const cmats = {};
export function material(name) {
  if (!cmats[name]) cmats[name] = new CANNON.Material(name);
  return cmats[name];
}
// 재질끼리 접촉 규칙: 두 값의 조합 (얼음은 누구와 닿아도 미끄럽게)
export function setupContacts(world) {
  const names = Object.keys(MATS);
  for (let i = 0; i < names.length; i++) for (let j = i; j < names.length; j++) {
    const a = MATS[names[i]], b = MATS[names[j]];
    const ice = names[i] === 'ice' || names[j] === 'ice';
    const cm = new CANNON.ContactMaterial(material(names[i]), material(names[j]), {
      friction: ice ? .015 : (names[i] === 'skin' || names[j] === 'skin') ? Math.min(a.friction, b.friction) : Math.sqrt(a.friction * b.friction),
      restitution: Math.max(a.restitution, b.restitution) * (/character|skin/.test(names[i] + names[j]) ? .2 : 1),
      contactEquationStiffness: 5e7, contactEquationRelaxation: 3, frictionEquationStiffness: 5e7, frictionEquationRelaxation: 3,
    });
    world.addContactMaterial(cm);
  }
}

// 고정 타임스텝 + 보간용 이전 상태 저장
export class Stepper {
  constructor(world) { this.world = world; this.acc = 0; this.before = []; this.after = []; this.t = 0; this.speed = 1; }
  // update(dt): 쌓인 시간만큼 고정 걸음. 보간 비율 alpha 반환
  update(dt) {
    this.acc += Math.min(dt, .25) * this.speed;
    let n = 0;
    while (this.acc >= FIXED_DT && n < MAX_STEPS) {
      for (const b of this.world.bodies) if (b.type !== CANNON.Body.STATIC) { b.prevPos ??= new CANNON.Vec3(); b.prevQuat ??= new CANNON.Quaternion(); b.prevPos.copy(b.position); b.prevQuat.copy(b.quaternion); }
      for (const f of this.before) f(FIXED_DT);
      this.world.step(FIXED_DT);
      sanitize(this.world);
      for (const f of this.after) f(FIXED_DT);
      this.acc -= FIXED_DT; this.t += FIXED_DT; n++;
    }
    if (n >= MAX_STEPS) this.acc = 0; // 너무 밀리면 버림 (느린 기기에서 '죽음의 나선' 방지)
    return this.acc / FIXED_DT;
  }
}

// NaN · 무한 속도 · 월드 밖 낙하 검사 → 복구
const MAXV = 60, MAXW = 50;
export function sanitize(world) {
  for (const b of world.bodies) {
    if (b.type === CANNON.Body.STATIC) continue;
    const p = b.position, v = b.velocity, w = b.angularVelocity;
    if (!isFinite(p.x + p.y + p.z + v.x + v.y + v.z + w.x + w.y + w.z + b.quaternion.w)) {
      if (b.safePos) p.copy(b.safePos); else p.set(0, 3, 0);
      v.set(0, 0, 0); w.set(0, 0, 0); b.quaternion.set(0, 0, 0, 1); b.onReset && b.onReset();
      continue;
    }
    const vl = v.length(); if (vl > MAXV) v.scale(MAXV / vl, v);
    const wl = w.length(); if (wl > MAXW) w.scale(MAXW / wl, w);
    if (p.y < -40 && b.onFellOut) b.onFellOut();
  }
}

// ---- 수학 도우미 ----
const _qa = new CANNON.Quaternion(), _qb = new CANNON.Quaternion();
// 현재 회전 q를 목표 qt로 돌리는 회전축 × 각도 (월드 기준), out에 저장
export function quatError(qt, q, out) {
  q.conjugate(_qa); qt.mult(_qa, _qb);
  if (_qb.w < 0) { _qb.x = -_qb.x; _qb.y = -_qb.y; _qb.z = -_qb.z; _qb.w = -_qb.w; }
  const s = Math.sqrt(1 - Math.min(1, _qb.w * _qb.w));
  const ang = 2 * Math.acos(Math.min(1, _qb.w));
  if (s < 1e-6) { out.set(0, 0, 0); return 0; }
  out.set(_qb.x / s * ang, _qb.y / s * ang, _qb.z / s * ang);
  return ang;
}
export function yawQuat(yaw, out) { return (out || new CANNON.Quaternion()).setFromAxisAngle(new CANNON.Vec3(0, 1, 0), yaw); }
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export function clampVec(v, max) { const l = v.length(); if (l > max) v.scale(max / l, v); return v; }
