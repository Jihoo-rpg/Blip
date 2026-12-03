// 선수 모델: 사람 몸(뼈 17개) + 맨몸 상체 · 격투 반바지 · 맨발 · 4온스 MMA 글러브
(function () {
const T = THREE;
const gloveGeo = {};
function gloveGeometry(side) { // 손 뼈 기준 (손가락이 -y 쪽)
  if (gloveGeo[side]) return gloveGeo[side];
  const parts = [];
  const pad = new T.SphereGeometry(1, 18, 12); pad.scale(.058, .078, .056); pad.translate(0, -.075, .01); parts.push(pad);          // 주먹 패드
  const knuck = new T.SphereGeometry(1, 16, 10); knuck.scale(.054, .034, .05); knuck.translate(0, -.128, .012); parts.push(knuck);  // 주먹 끝
  const cuff = new T.CylinderGeometry(.045, .048, .07, 16); cuff.translate(0, -.01, 0); parts.push(cuff);                          // 손목 밴드
  const thumb = new T.SphereGeometry(1, 10, 8); thumb.scale(.026, .045, .026); thumb.translate(side * -.042, -.06, .035); parts.push(thumb);
  const g = THREE.BufferGeometryUtils ? THREE.BufferGeometryUtils.mergeBufferGeometries(parts) : mergeSimple(parts);
  return gloveGeo[side] = g; // 원래 법선 유지 (매끈하게)
}
function mergeSimple(list) {
  const gs = list.map(g => g.index ? g.toNonIndexed() : g); let n = 0; gs.forEach(g => n += g.attributes.position.count);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
  gs.forEach(g => { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; });
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(P, 3)); r.setAttribute('normal', new T.BufferAttribute(N, 3)); return r;
}

// look: { skin, hair, hairStyle, beard, shorts, trim, glove, muscle, fat, h, tattoo, face }
function makeFighter(scene, look, seed) {
  HUMAN.setScene({ add() {} });
  const R = Math.random; if (seed != null) { let a = seed >>> 0; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  let c;
  try {
    const face = look.face || HUMAN.randomFace(false, false);
    c = HUMAN.makeChar({ topStyle: 'bare', top: look.skin, skin: look.skin, hair: look.hair, hairStyle: look.hairStyle || 'buzz', beard: look.beard, pants: look.shorts, shorts: true, fightShorts: true, trimC: look.trim || '#ffffff',
      barefoot: true, muscle: look.muscle ?? .7, fat: look.fat || 0, h: look.h || 1, shW: (look.shW || 1.06), chest: 1.06, tattoo: look.tattoo, face, eye: '#2a1a10', lip: '#a8504f' });
  } finally { Math.random = R; }
  // 글러브 (주먹 쥔 손 위에)
  const gm = new T.MeshStandardMaterial({ color: look.glove || 0x111111, roughness: .45, metalness: .05 });
  for (const s of ['L', 'R']) { c.hands[s][0].visible = false; c.hands[s][1].visible = true; const g = new T.Mesh(gloveGeometry(s === 'L' ? 1 : -1), gm); g.castShadow = true; c.B['ha' + s].add(g); c['glove' + s] = g; }
  c.gloveMat = gm;
  scene.add(c.g);
  return c;
}
window.FMODEL = { makeFighter };
})();
