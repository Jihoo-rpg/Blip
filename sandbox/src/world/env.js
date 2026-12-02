// 정적 구조물 도우미: 보이는 모델과 물리 충돌체를 같은 자리에 함께 만든다
import { CANNON, G, material } from '../physics/physics.js';
import { TEX } from './textures.js';
const T = window.THREE;

export const M = {}; // 공용 재질 (재사용)
export function initMaterials() {
  const S = (o) => new T.MeshStandardMaterial(o);
  Object.assign(M, {
    paving: S({ map: TEX.paving([40, 40]), roughness: .88 }),
    grass: S({ map: TEX.grass([80, 80]), roughness: 1 }),
    stone: S({ map: TEX.concrete([2, 2], '#c9c1b3'), roughness: .9 }),
    stoneDark: S({ map: TEX.concrete([2, 2], '#8f8a82'), roughness: .9 }),
    concrete: S({ map: TEX.concrete([1, 1], '#b5b0a6'), roughness: .95 }),
    brick: S({ map: TEX.brick([2, 2]), roughness: .9 }),
    wood: S({ map: TEX.wood([1, 1]), roughness: .75 }),
    iron: S({ color: 0x2e3338, metalness: .65, roughness: .42 }),
    steel: S({ color: 0x9aa3ab, metalness: .85, roughness: .3 }),
    paintRed: S({ color: 0xc8412e, metalness: .3, roughness: .45 }),
    paintYellow: S({ color: 0xf0b92a, metalness: .2, roughness: .5 }),
    water: S({ map: TEX.water(), color: 0xbfe8ff, transparent: true, opacity: .78, roughness: .05, metalness: .1 }),
    ice: S({ map: TEX.ice([3, 3]), color: 0xeaf8ff, roughness: .06, metalness: .05 }),
    bark: S({ map: TEX.bark(), roughness: .95 }),
    leaf: [0xffffff, 0xe3eed3, 0xd2e2c2].map(c => S({ color: c, map: TEX.leaves(), roughness: .9 })),
    hazard: S({ map: TEX.hazard([4, 1]), roughness: .6 }),
    glow: new T.MeshBasicMaterial({ color: 0xfff1cc }),
  });
}

export class Env {
  constructor(scene, world) { this.scene = scene; this.world = world; this.extra = []; }
  mesh(geo, mat, x, y, z, o = {}) {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz;
    m.castShadow = o.shadow !== false; m.receiveShadow = true; (o.parent || this.scene).add(m); return m;
  }
  // 상자 (보이기 + 충돌). 구조물마다 따로 정적 몸 (넓은 범위 판정이 빠르게)
  box(x, y, z, w, h, d, mat, o = {}) {
    const m = o.noMesh ? null : this.mesh(new T.BoxGeometry(w, h, d), mat, x, y, z, o);
    if (!o.noBody) this.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)), x, y, z, o);
    return m;
  }
  cyl(x, y, z, rt, rb, h, mat, o = {}) {
    const m = o.noMesh ? null : this.mesh(new T.CylinderGeometry(rt, rb, h, o.seg || 24, 1, !!o.open), mat, x, y, z, o);
    if (!o.noBody) this.addShape(new CANNON.Cylinder(rt, rb, h, Math.min(16, o.seg || 16)), x, y, z, o);
    return m;
  }
  addShape(shape, x, y, z, o = {}) {
    const b = new CANNON.Body({ mass: 0, type: CANNON.Body.STATIC, material: material(o.phys || 'ground'), collisionFilterGroup: G.ENV, collisionFilterMask: -1 });
    b.addShape(shape); b.position.set(x, y, z); b.quaternion.setFromEuler(o.rx || 0, o.ry || 0, o.rz || 0, 'XYZ'); b.isEnv = true; if (o.noGrab) b.noGrab = true;
    this.world.addBody(b); this.extra.push(b); return b;
  }
  finish() { for (const b of this.extra) { b.updateBoundingRadius(); b.aabbNeedsUpdate = true; } }
}
