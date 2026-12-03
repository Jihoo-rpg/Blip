// 자세를 사람 몸 뼈에 적용 + 발을 바닥에 맞춤
(function () {
const T = THREE, { BN } = MOVES;
const _v = new T.Vector3();
function applyPose(c, p, plant = true) {
  const B = c.B;
  for (const n of BN) { const r = p[n]; B[n].rotation.set(r[0], r[1], r[2]); }
  B.hips.position.set(0, .92 + (p.hy || 0), 0);
  if (plant && !p.rx && !(p.ly > .01)) plantFeet(c);
}
// 가장 낮은 발이 바닥에 닿게 엉덩이 높이 맞춤
function plantFeet(c) {
  const B = c.B; c.g.updateMatrixWorld(true); let lo = 9;
  for (const f of [B.ftL, B.ftR]) { f.getWorldPosition(_v); c.g.worldToLocal(_v); lo = Math.min(lo, _v.y); }
  B.hips.position.y += (.05 * c.sc - lo) / c.sc;
}
window.POSE = { applyPose, plantFeet };
})();
