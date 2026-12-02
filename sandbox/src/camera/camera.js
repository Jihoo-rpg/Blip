// 카메라: 3인칭(기본) · 1인칭 · 자유 · 관찰자. 벽을 뚫지 않고, 래그돌 회전에 흔들리지 않게 몸통 위치만 부드럽게 따라감
import { CANNON, G, clamp } from '../physics/physics.js';
const T = window.THREE;
export const CAM_MODES = ['third', 'first', 'free', 'orbit'];
export const CAM_NAMES = { third: '3인칭', first: '1인칭', free: '자유 카메라', orbit: '관찰자' };

export class CameraRig {
  constructor(camera, world) {
    this.cam = camera; this.world = world;
    this.yaw = Math.PI; this.pitch = -.18; this.dist = 4.2; this.distNow = 4.2; this.mode = 'third';
    this.target = new T.Vector3(0, 1.4, 0); this.free = new T.Vector3(0, 3, 10); this.shake = 0; this.sens = 1; this.invertY = false; this.shakeAmt = 1;
    this.ray = new CANNON.RaycastResult(); this.orbitT = 0;
  }
  look(dx, dy) { this.yaw -= dx * .0024 * this.sens; this.pitch = clamp(this.pitch - dy * .0022 * this.sens * (this.invertY ? -1 : 1), -1.35, 1.35); }
  zoom(d) { this.dist = clamp(this.dist * (1 + d * .001), 1.6, 12); }
  next() { this.mode = CAM_MODES[(CAM_MODES.indexOf(this.mode) + 1) % CAM_MODES.length]; if (this.mode === 'free') this.free.copy(this.cam.position); return this.mode; }
  // 카메라가 보는 방향 (수평 yaw, pitch) — 캐릭터 조작 기준
  get dirYaw() { return this.yaw + Math.PI; }
  update(dt, rag, model, input) {
    const c = rag.b.chest, h = rag.b.head;
    // 래그돌 상태에서 흔들림 줄이기: 위치만 천천히 따라감
    const k = rag.str < .5 ? 4 : 12;
    const want = new T.Vector3(c.position.x, c.position.y + .32, c.position.z);
    this.target.lerp(want, Math.min(1, dt * k));
    const fx = Math.sin(this.yaw) * Math.cos(this.pitch), fy = Math.sin(this.pitch), fz = Math.cos(this.yaw) * Math.cos(this.pitch);
    model.setHeadVisible(this.mode !== 'first');
    if (this.mode === 'first') {
      this.cam.position.set(h.position.x, h.position.y + .05, h.position.z);
      this.cam.position.x -= fx * .12; this.cam.position.z -= fz * .12;
      this.cam.lookAt(this.cam.position.x - fx, this.cam.position.y - fy, this.cam.position.z - fz);
    } else if (this.mode === 'free') {
      const sp = (input.sprint ? 14 : 6) * dt; const r = new T.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      this.free.addScaledVector(new T.Vector3(-fx, -fy, -fz), input.z * sp).addScaledVector(r, -input.x * sp); this.free.y += (input.up ? 1 : 0) * sp - (input.down ? 1 : 0) * sp;
      this.cam.position.copy(this.free); this.cam.lookAt(this.free.x - fx, this.free.y - fy, this.free.z - fz);
    } else {
      if (this.mode === 'orbit') { this.orbitT += dt; this.yaw += dt * .25; }
      // 벽 · 물체에 막히면 가까이, 없어지면 천천히 원래 거리로
      const from = new CANNON.Vec3(this.target.x, this.target.y, this.target.z);
      const d = this.mode === 'orbit' ? Math.max(this.dist, 7) : this.dist;
      const to = new CANNON.Vec3(this.target.x + fx * d, this.target.y + fy * d, this.target.z + fz * d);
      this.ray.reset(); this.world.raycastClosest(from, to, { collisionFilterMask: G.ENV, skipBackfaces: true }, this.ray);
      let allowed = d; if (this.ray.hasHit) allowed = Math.max(.5, this.ray.distance - .3);
      this.distNow = allowed < this.distNow ? allowed : this.distNow + (allowed - this.distNow) * Math.min(1, dt * 2.5);
      let D = this.distNow;
      if (fy < 0) D = Math.min(D, Math.max(.7, (this.target.y - .35) / -fy)); // 아래에서 올려볼 때 땅 밑으로 안 내려가게 거리 줄이기
      this.cam.position.set(this.target.x + fx * D, Math.max(.25, this.target.y + fy * D), this.target.z + fz * D);
      this.cam.lookAt(this.target);
    }
    // 카메라가 머리에 너무 가까우면 머리를 숨겨 몸을 뚫어 보이지 않게
    if (this.mode !== 'first') model.setHeadVisible(this.cam.position.distanceTo(new T.Vector3(h.position.x, h.position.y, h.position.z)) > .5);
    if (this.shake > 0) { this.shake -= dt; const a = this.shake * .08 * this.shakeAmt; this.cam.position.x += (Math.random() - .5) * a; this.cam.position.y += (Math.random() - .5) * a; }
  }
}
