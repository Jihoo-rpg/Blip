// 자세 · 기술 라이브러리: 뼈 각도 키프레임 → 부드럽게 이어서 사람 몸에 적용
// 기준: 오서독스(왼발 · 왼손 앞). 사우스포는 좌우를 뒤집어서 씀.
// 각도 규칙 (사람 몸): ua.x 음수 = 팔을 앞으로 · fa.x 음수 = 팔꿈치 굽힘 · th.x 음수 = 다리 앞으로 · sh.x 양수 = 무릎 굽힘
//  L 팔·다리(+x 쪽) z 양수 = 바깥으로 벌림, R 은 z 음수 = 바깥 · hips/chest y 음수 = 오른쪽으로 몸 돌림
(function () {
const BN = ['hips', 'spine', 'chest', 'neck', 'head', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR'];
const EXTRA = ['hy', 'rf', 'rs', 'ry', 'rx', 'rz', 'ly']; // 엉덩이 높이 · 몸 전체 앞/옆 이동 · 몸 전체 회전(요 · 피치 · 롤) · 몸 전체 높이
const Z = () => { const p = {}; for (const b of BN) p[b] = [0, 0, 0]; for (const e of EXTRA) p[e] = 0; return p; };
function P(base, over) { const p = clone(base || Z()); for (const k in over) { if (Array.isArray(over[k])) p[k] = over[k].slice(); else p[k] = over[k]; } return p; }
function clone(p) { const o = {}; for (const k in p) o[k] = Array.isArray(p[k]) ? p[k].slice() : p[k]; return o; }
// 더하기 (기존 자세에 조금 보탬)
function add(base, d) { const p = clone(base); for (const k in d) { if (Array.isArray(d[k])) p[k] = [p[k][0] + d[k][0], p[k][1] + d[k][1], p[k][2] + d[k][2]]; else p[k] = (p[k] || 0) + d[k]; } return p; }
function lerp(a, b, k, out) { out = out || Z(); for (const n of BN) { const x = a[n], y = b[n], o = out[n]; o[0] = x[0] + (y[0] - x[0]) * k; o[1] = x[1] + (y[1] - x[1]) * k; o[2] = x[2] + (y[2] - x[2]) * k; } for (const e of EXTRA) out[e] = (a[e] || 0) + ((b[e] || 0) - (a[e] || 0)) * k; return out; }
// 좌우 뒤집기 (사우스포 · 반대쪽 기술)
function mirror(p) { const o = Z(); for (const n of BN) { const m = n.endsWith('L') ? n.slice(0, -1) + 'R' : n.endsWith('R') ? n.slice(0, -1) + 'L' : n; const v = p[n]; o[m] = [v[0], -v[1], -v[2]]; } for (const e of EXTRA) o[e] = p[e] || 0; o.rs = -(p.rs || 0); o.ry = -(p.ry || 0); o.rz = -(p.rz || 0); return o; }
const sm = (t) => t * t * (3 - 2 * t);
// 팔을 '방향'으로 지정: u = 위팔 방향, v = 아래팔 방향 (몸통 기준, x = 왼쪽, y = 위, z = 앞)
// → 위팔 · 아래팔 뼈 각도 계산 (팔꿈치는 굽는 방향으로만)
const D = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
const _m = new THREE.Matrix4(), _e = new THREE.Euler(), _X = new THREE.Vector3(), _Y = new THREE.Vector3(), _Zv = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3();
function ARM(side, u, v, wrist = 0) {
  _u.set(u[0], u[1], u[2]).normalize(); _w.set(v[0], v[1], v[2]).normalize();
  _X.crossVectors(_w, _u); if (_X.lengthSq() < 1e-6) { _X.set(1, 0, 0).cross(_u); if (_X.lengthSq() < 1e-6) _X.set(0, 0, 1).cross(_u); _X.cross(_u).negate(); }
  _X.normalize(); _Y.copy(_u).negate(); _Zv.crossVectors(_X, _Y).normalize(); _X.crossVectors(_Y, _Zv).normalize();
  _m.makeBasis(_X, _Y, _Zv); _e.setFromRotationMatrix(_m, 'XYZ');
  const bend = Math.acos(Math.max(-1, Math.min(1, _u.dot(_w))));
  return { ['ua' + side]: [_e.x, _e.y, _e.z], ['fa' + side]: [-bend, 0, 0], ['ha' + side]: [wrist, 0, 0] };
}
const AR = (...a) => Object.assign({}, ...a);

// ---- 기본 자세 ----
const STANCE = P(null, {
  hy: -.07, hips: [0, -.38, 0], spine: [.1, .08, 0], chest: [.06, .12, 0], neck: [.02, .08, 0], head: [-.06, .1, 0],
  thL: [-.32, 0, .2], shL: [.36, 0, 0], ftL: [-.04, .3, -.1],
  thR: [.26, 0, -.24], shR: [.4, 0, 0], ftR: [-.5, .4, .1],
});
Object.assign(STANCE, ARM('L', D(-.22, -.72, .66), D(-.2, .82, .5), .1), ARM('R', D(.3, -.86, .4), D(.12, .9, .35), .1)); // 앞손은 턱 앞, 뒷손은 턱 옆
const GUARD_HIGH = P(STANCE, AR(ARM('L', D(-.25, -.45, .86), D(-.3, .95, .1), .2), ARM('R', D(.25, -.45, .86), D(.3, .95, .1), .2), { head: [.12, .05, 0], chest: [.1, .12, 0], spine: [.14, .08, 0] })); // 양 글러브로 얼굴 감싸기
const POSES = { STANCE, GUARD_HIGH };

// 키프레임 도우미: [시간(초), 자세]
const KF = (...ks) => ks;
// ---- 기술 목록 (오서독스 기준) ----
// active: 맞히는 구간(초), limb: 때리는 부위 뼈 + 끝 위치, dmg: 위력, st: 스태미나, zone: 노리는 곳, reach: 거리
const M = {};
const def = (name, o) => { M[name] = Object.assign({ name, kind: 'punch', zone: 'head', dmg: 6, st: 3, reach: 1.05 }, o); };
const lead = (o) => add(STANCE, o);

// 잽: 앞손을 곧게 쭉
def('jab', { label: '잽', dur: .34, active: [.09, .17], limb: ['haL', [0, -.1, 0]], dmg: 4, st: 2, reach: 1.0,
  keys: KF([0, STANCE], [.11, P(STANCE, AR(ARM('L', D(-.1, .2, 1), D(-.08, .2, 1)), { chest: [.1, -.08, 0], hips: [0, -.48, 0], neck: [0, .2, 0], head: [-.05, .18, 0], rf: .1 }))], [.34, STANCE]) });
// 스트레이트 (크로스): 뒷손 + 허리 회전 + 뒤꿈치
def('cross', { label: '스트레이트', dur: .44, active: [.13, .22], limb: ['haR', [0, -.1, 0]], dmg: 8, st: 3.5, reach: 1.08,
  keys: KF([0, STANCE], [.15, P(STANCE, AR(ARM('R', D(.16, .2, 1), D(.12, .2, 1)), ARM('L', D(-.3, -.7, .6), D(-.15, .9, .3)), { hips: [0, .05, 0], spine: [.15, .22, 0], chest: [.12, .35, 0], neck: [0, -.15, 0], head: [-.05, -.25, 0], ftR: [-.6, .9, 0], thR: [.2, .2, -.2], rf: .14 }))], [.44, STANCE]) });
// 앞손 훅
def('lhook', { label: '훅', dur: .5, active: [.17, .27], limb: ['haL', [0, -.1, 0]], dmg: 9, st: 4, reach: .82,
  keys: KF([0, STANCE], [.1, P(STANCE, AR(ARM('L', D(.75, -.1, .65), D(-.6, .15, .8)), { hips: [0, -.2, 0], chest: [.05, .3, 0] }))], [.22, P(STANCE, AR(ARM('L', D(.55, .05, .85), D(-.92, .08, .35)), { hips: [0, -.95, 0], spine: [.1, -.3, 0], chest: [.1, -.35, 0], head: [-.05, .65, 0], neck: [0, .4, 0], ftL: [.05, -.2, 0], rf: .06 }))], [.5, STANCE]) });
// 뒷손 훅
def('rhook', { label: '뒷손 훅', dur: .55, active: [.2, .3], limb: ['haR', [0, -.1, 0]], dmg: 11, st: 5, reach: .85,
  keys: KF([0, STANCE], [.12, P(STANCE, AR(ARM('R', D(-.75, -.1, .65), D(.6, .15, .8)), { hips: [0, -.65, 0], chest: [.05, .02, 0] }))], [.25, P(STANCE, AR(ARM('R', D(-.55, .05, .85), D(.92, .08, .35)), { hips: [0, .15, 0], spine: [.1, .3, 0], chest: [.1, .5, 0], head: [-.05, -.4, 0], neck: [0, -.2, 0], ftR: [-.6, .9, 0], rf: .08 }))], [.55, STANCE]) });
// 어퍼컷 (앞손 · 뒷손)
def('lupper', { label: '어퍼컷', dur: .48, active: [.16, .25], limb: ['haL', [0, -.1, 0]], dmg: 9, st: 4, reach: .72, zone: 'chin',
  keys: KF([0, STANCE], [.1, P(STANCE, AR(ARM('L', D(.05, -.95, .25), D(-.05, .35, .94)), { hy: -.17, spine: [.2, 0, .1], chest: [.1, 0, .1] }))], [.22, P(STANCE, AR(ARM('L', D(-.08, -.25, .96), D(-.1, .97, .2)), { hy: -.03, hips: [0, -.8, 0], chest: [-.05, -.2, 0], head: [-.1, .45, 0], rf: .05 }))], [.48, STANCE]) });
def('rupper', { label: '뒷손 어퍼', dur: .52, active: [.18, .27], limb: ['haR', [0, -.1, 0]], dmg: 12, st: 5, reach: .75, zone: 'chin',
  keys: KF([0, STANCE], [.12, P(STANCE, AR(ARM('R', D(-.05, -.95, .25), D(.05, .35, .94)), { hy: -.18, spine: [.22, 0, -.1], chest: [.1, .1, -.1] }))], [.25, P(STANCE, AR(ARM('R', D(.1, -.25, .96), D(.1, .97, .2)), { hy: -.03, hips: [0, -.05, 0], chest: [-.05, .45, 0], head: [-.1, -.3, 0], ftR: [-.6, .8, 0], rf: .08 }))], [.52, STANCE]) });
// 바디 (몸통) 공격: 숙이면서
def('lbody', { label: '바디 잽', dur: .42, active: [.13, .22], limb: ['haL', [0, -.1, 0]], dmg: 6, st: 3, reach: .95, zone: 'body',
  keys: KF([0, STANCE], [.15, P(STANCE, AR(ARM('L', D(-.1, -.35, .93), D(-.08, -.3, .95)), { hy: -.2, spine: [.35, 0, 0], chest: [.15, -.05, 0], head: [-.35, .2, 0], rf: .14 }))], [.42, STANCE]) });
def('rbody', { label: '바디 스트레이트', dur: .5, active: [.16, .26], limb: ['haR', [0, -.1, 0]], dmg: 9, st: 4, reach: 1.0, zone: 'body',
  keys: KF([0, STANCE], [.18, P(STANCE, AR(ARM('R', D(.12, -.35, .93), D(.1, -.3, .95)), { hy: -.22, spine: [.38, .22, 0], chest: [.15, .35, 0], head: [-.35, -.25, 0], ftR: [-.6, .8, 0], rf: .16 }))], [.5, STANCE]) });
// 오버핸드
def('overhand', { label: '오버핸드', dur: .62, active: [.24, .33], limb: ['haR', [0, -.1, 0]], dmg: 14, st: 6, reach: 1.0,
  keys: KF([0, STANCE], [.14, P(STANCE, AR(ARM('R', D(-.4, .55, -.7), D(.3, .8, .5)), { chest: [.05, -.1, 0], hy: -.05 }))], [.3, P(STANCE, AR(ARM('R', D(.2, .3, .93), D(.15, -.35, .92)), { spine: [.35, .3, -.15], chest: [.2, .45, -.1], hy: -.13, ftR: [-.6, .9, 0], rf: .2, head: [-.3, -.3, 0] }))], [.62, STANCE]) });
// 수퍼맨 펀치 (뛰어들며)
def('superman', { label: '수퍼맨 펀치', dur: .75, active: [.36, .46], limb: ['haR', [0, -.1, 0]], dmg: 13, st: 7, reach: 1.35,
  keys: KF([0, STANCE], [.16, P(STANCE, { thR: [-.6, .2, -.1], shR: [1.6, 0, 0], hy: .02 })], [.4, P(STANCE, AR(ARM('R', D(.15, .2, 1), D(.12, .2, 1)), { ly: .18, thR: [.5, .1, -.1], shR: [.5, 0, 0], thL: [-.2, .2, .05], chest: [.15, .4, 0], rf: .45 }))], [.75, STANCE]) });

// ---- 발차기 ----
const LEG = (o) => add(STANCE, o);
def('lowkick', { label: '로우킥', kind: 'kick', dur: .66, active: [.28, .4], limb: ['shR', [0, -.3, 0]], dmg: 8, st: 6, reach: 1.1, zone: 'leg',
  keys: KF([0, STANCE], [.14, LEG({ hips: [0, -.9, 0], thR: [-.5, .3, -.5], shR: [1.4, 0, 0], ftL: [.05, -.3, 0], uaR: [-.3, -.2, -.3], faR: [-.6, 0, 0] })], [.34, LEG({ hips: [0, .25, 0], spine: [0, .2, -.15], chest: [0, .2, -.1], thR: [-.75, .2, -.75], shR: [.2, 0, 0], ftR: [.4, 0, 0], ftL: [.05, -1.1, 0], uaR: [.3, -.2, -.5], faR: [-.3, 0, 0], rf: .05 })], [.66, STANCE]) });
def('bodykick', { label: '미들킥', kind: 'kick', dur: .78, active: [.34, .46], limb: ['shR', [0, -.3, 0]], dmg: 11, st: 8, reach: 1.15, zone: 'body',
  keys: KF([0, STANCE], [.16, LEG({ hips: [0, -1.0, 0], thR: [-.9, .4, -.7], shR: [1.7, 0, 0], uaR: [-.2, -.2, -.4], ftL: [.05, -.4, 0] })], [.4, LEG({ hy: -.03, hips: [0, .5, -.3], spine: [0, .2, -.35], chest: [0, .2, -.15], thR: [-.95, .2, -1.35], shR: [.15, 0, 0], ftR: [.5, 0, 0], ftL: [.05, -1.3, 0], uaR: [.4, -.2, -.6], faR: [-.3, 0, 0], uaL: [-1.0, .1, -.3], rf: .05 })], [.78, STANCE]) });
def('headkick', { label: '하이킥', kind: 'kick', dur: .9, active: [.4, .52], limb: ['shR', [0, -.3, 0]], dmg: 20, st: 10, reach: 1.15, zone: 'head',
  keys: KF([0, STANCE], [.18, LEG({ hips: [0, -1.0, 0], thR: [-1.2, .4, -.9], shR: [1.9, 0, 0], uaR: [-.2, -.2, -.4], ftL: [.05, -.4, 0] })], [.46, LEG({ hy: -.04, hips: [0, .55, -.5], spine: [0, .25, -.55], chest: [0, .2, -.3], thR: [-1.0, .2, -1.95], shR: [.1, 0, 0], ftR: [.5, 0, 0], ftL: [.05, -1.4, 0], uaR: [.5, -.2, -.7], faR: [-.2, 0, 0], uaL: [-1.0, .1, -.4], rf: .05 })], [.9, STANCE]) });
// 앞차기 (밀어차기 · 티프)
def('teep', { label: '앞차기', kind: 'kick', dur: .62, active: [.26, .36], limb: ['ftL', [0, -.02, .12]], dmg: 6, st: 5, reach: 1.3, zone: 'body', push: 1.1,
  keys: KF([0, STANCE], [.16, LEG({ thL: [-1.5, .25, .05], shL: [2.0, 0, 0], ftL: [.3, .3, 0], spine: [-.1, .1, 0], hy: -.02 })], [.32, LEG({ thL: [-1.55, .25, .05], shL: [.05, 0, 0], ftL: [-.5, .3, 0], spine: [-.25, .1, 0], chest: [-.05, .2, 0], rf: .12 })], [.62, STANCE]) });
// 옆차기 (태권도)
def('sidekick', { label: '옆차기', kind: 'kick', dur: .75, active: [.32, .44], limb: ['ftL', [0, -.02, 0]], dmg: 10, st: 7, reach: 1.35, zone: 'body', push: 1.4,
  keys: KF([0, STANCE], [.18, LEG({ hips: [0, -1.5, 0], thL: [-1.2, .5, .6], shL: [2.0, 0, 0], chest: [0, .6, 0], head: [0, .7, 0] })], [.38, LEG({ hips: [0, -1.55, .3], spine: [0, 0, .5], thL: [-.2, 0, 1.6], shL: [.05, 0, 0], ftL: [0, 0, .4], chest: [0, .6, .3], head: [0, .8, -.4], rf: .1 })], [.75, STANCE]) });
// 뒤돌려차기 (스피닝 백킥)
def('spinkick', { label: '뒤돌려차기', kind: 'kick', dur: .95, active: [.48, .6], limb: ['ftR', [0, -.02, -.05]], dmg: 17, st: 10, reach: 1.35, zone: 'body', spin: true, push: 1.3,
  keys: KF([0, STANCE], [.3, LEG({ ry: -2.4, hips: [0, -.5, 0], head: [0, -1.0, 0], neck: [0, -.6, 0], thR: [-1.1, 0, 0], shR: [1.9, 0, 0] })], [.52, LEG({ ry: -3.1, hips: [0, -.3, 0], spine: [.35, 0, 0], head: [-.4, -1.2, 0], thR: [1.0, 0, 0], shR: [.1, 0, 0], ftR: [-.6, 0, 0], thL: [-.3, 0, 0], rf: .1 })], [.95, P(STANCE, { ry: -6.283 })]) });
// 내려찍기 (액스킥)
def('axekick', { label: '내려찍기', kind: 'kick', dur: .9, active: [.48, .62], limb: ['ftR', [0, -.02, .08]], dmg: 15, st: 9, reach: 1.15, zone: 'head',
  keys: KF([0, STANCE], [.34, LEG({ thR: [-2.4, .1, -.2], shR: [.1, 0, 0], spine: [-.25, .1, 0], hips: [0, -.3, 0] })], [.56, LEG({ thR: [-.9, .1, -.1], shR: [.1, 0, 0], spine: [.15, .1, 0], rf: .12 })], [.9, STANCE]) });
// 무릎 · 팔꿈치
def('knee', { label: '니킥', kind: 'kick', dur: .58, active: [.22, .33], limb: ['shR', [0, .05, .08]], dmg: 12, st: 6, reach: .7, zone: 'body',
  keys: KF([0, STANCE], [.26, LEG({ thR: [-1.7, .2, 0], shR: [2.3, 0, 0], ftR: [.6, 0, 0], hips: [0, -.1, 0], spine: [-.15, .1, 0], uaL: [-1.4, 0, -.3], faL: [-1.2, 0, 0], uaR: [-1.4, 0, .3], faR: [-1.2, 0, 0], rf: .12 })], [.58, STANCE]) });
def('elbow', { label: '팔꿈치', dur: .48, active: [.17, .27], limb: ['faR', [0, -.02, 0]], dmg: 13, st: 5, reach: .6,
  keys: KF([0, STANCE], [.1, P(STANCE, AR(ARM('R', D(-.95, .15, -.1), D(.55, .1, .85)), { hips: [0, -.7, 0] }))], [.24, P(STANCE, AR(ARM('R', D(-.7, .2, .7), D(.95, .05, -.2)), { hips: [0, .15, 0], chest: [.1, .5, 0], head: [0, -.4, 0], ftR: [-.6, .8, 0], rf: .06 }))], [.48, STANCE]) });

// ---- 방어 · 움직임 ----
const SLIP_L = add(STANCE, { hy: -.08, spine: [.18, .1, .3], chest: [.05, .1, .2], neck: [0, 0, .1], head: [0, 0, -.25] });
const SLIP_R = add(STANCE, { hy: -.08, spine: [.18, .3, -.32], chest: [.05, .3, -.2], neck: [0, 0, -.1], head: [0, 0, .25] });
const DUCK = add(STANCE, { hy: -.3, spine: [.45, 0, 0], chest: [.2, 0, 0], head: [-.5, 0, 0], thL: [-.35, 0, 0], thR: [-.35, 0, 0], shL: [.6, 0, 0], shR: [.6, 0, 0] });
POSES.SLIP_L = SLIP_L; POSES.SLIP_R = SLIP_R; POSES.DUCK = DUCK;
// 맞았을 때 (더하는 동작)
POSES.HIT_HEAD = { head: [-.5, .3, 0], neck: [-.35, .15, 0], chest: [-.15, 0, 0], spine: [-.1, 0, 0] };
POSES.HIT_BODY = { spine: [.5, 0, 0], chest: [.25, 0, 0], head: [.2, 0, 0], hy: -.08, uaL: [.3, 0, 0], uaR: [.3, 0, 0] };
POSES.HIT_LEG = { thL: [.2, 0, 0], shL: [.5, 0, 0], hy: -.06, spine: [.1, 0, .15] };
// 비틀거림 (그로기)
POSES.STUN = add(STANCE, { uaL: [-.4, 0, -.05], faL: [-1.2, 0, 0], uaR: [-.3, 0, .05], faR: [-1.1, 0, 0], head: [.25, .1, .1], spine: [.15, 0, .1], hy: -.05 });
// 쓰러짐 (뒤로) · 엎드림
POSES.DOWN = P(null, { ly: .02, rx: -1.5, hy: -.75, spine: [-.05, 0, 0], head: [.3, .4, 0], uaL: [-.4, 0, .9], faL: [-.5, 0, 0], uaR: [-.3, 0, -1.1], faR: [-.4, 0, 0], thL: [-.4, 0, .15], shL: [.7, 0, 0], thR: [-.1, 0, -.1], shR: [.2, 0, 0] });
POSES.KO = P(null, { ly: 0, rx: -1.55, hy: -.8, head: [.15, .8, 0], uaL: [-.2, 0, 1.4], faL: [-.1, 0, 0], uaR: [-.1, 0, -1.3], faR: [-.2, 0, 0], thL: [-.1, 0, .2], shL: [.15, 0, 0], thR: [.05, 0, -.2], shR: [.1, 0, 0] });
POSES.SITUP = P(null, { ly: 0, rx: -.4, hy: -.62, spine: [.3, 0, 0], head: [.1, 0, 0], uaL: [.6, 0, .3], faL: [-.3, 0, 0], uaR: [.6, 0, -.3], faR: [-.3, 0, 0], thL: [-1.3, 0, .2], shL: [2.0, 0, 0], thR: [-1.4, 0, -.2], shR: [1.6, 0, 0] });
// 승리 포즈
POSES.WIN = add(STANCE, { hips: [0, 0, 0], chest: [-.15, 0, 0], uaL: [-2.9, 0, .3], faL: [-.3, 0, 0], uaR: [-2.9, 0, -.3], faR: [-.3, 0, 0], head: [-.35, 0, 0], thL: [0, 0, .1], thR: [0, 0, -.1], shL: [0, 0, 0], shR: [0, 0, 0], ftL: [0, 0, 0], ftR: [0, 0, 0], hy: 0 });

// 시간 t에서 기술 자세 (키프레임 사이 부드럽게)
const _tmp = Z();
function sample(keys, t, out) {
  out = out || Z();
  if (t <= keys[0][0]) return lerp(keys[0][1], keys[0][1], 0, out);
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, a] = keys[i - 1], [t1, b] = keys[i]; return lerp(a, b, sm((t - t0) / Math.max(1e-4, t1 - t0)), out); }
  return lerp(keys[keys.length - 1][1], keys[keys.length - 1][1], 0, out);
}
// 맞히는 순간 자세 보정: 상대 얼굴 · 몸통 · 다리에 정확히 닿도록 (자동 계산한 값)
const AIM = {
  jab: {"reach":0.99,"k":1,"uaL":[-0.371,1.663,-1.625],"faL":[-0.072,0,0],"rf":0.171},
  cross: {"reach":1.04,"k":1,"uaR":[-0.447,-1.682,1.683],"faR":[-0.176,0,0],"rf":0.184},
  lhook: {"reach":0.84,"k":2,"uaL":[-1.05,0.464,2.054],"faL":[-1.26,0,0],"rf":0.033},
  rhook: {"reach":0.86,"k":2,"uaR":[-0.53,0.346,-1.701],"faR":[-1.259,0,0],"rf":0.085},
  lupper: {"reach":0.74,"k":2,"uaL":[-1.242,0.433,0.345],"faL":[-1.545,0,0],"rf":0.055},
  rupper: {"reach":0.76,"k":2,"uaR":[-1.263,-0.006,0.027],"faR":[-1.153,0,0],"rf":0.105},
  lbody: {"reach":0.92,"k":1,"uaL":[-1.42,0.413,-0.043],"faL":[-0.582,0,0],"rf":0.087},
  rbody: {"reach":0.96,"k":1,"uaR":[-1.447,-0.426,0.414],"faR":[-0.177,0,0],"rf":0.18},
  overhand: {"reach":0.99,"k":2,"uaR":[0.527,0.005,3.095],"faR":[-0.399,0,0],"rf":0.155},
  superman: {"reach":1.29,"k":2,"uaR":[-0.243,-1.286,1.571],"faR":[-0.005,0,0],"rf":0.4},
  lowkick: {"reach":1.04,"k":2,"thR":[-0.971,0.772,-0.468],"shR":[0.027,0,0],"rf":0.218,"hips":[0,0.272,0.115],"spine":[0.1,0.28,-0.15]},
  bodykick: {"reach":1.12,"k":2,"thR":[-0.878,0.806,-1.029],"shR":[0.038,0,0],"rf":0.259,"hips":[0,0.689,-0.32],"spine":[0.1,0.28,-0.35]},
  headkick: {"reach":1.09,"k":2,"thR":[-0.311,0.728,-1.867],"shR":[0.008,0,0],"rf":0.377,"hips":[0,0.83,-0.424],"spine":[0.1,0.33,-0.55]},
  teep: {"reach":1.16,"k":2,"thL":[-2.183,0.269,0.46],"shL":[0.261,0,0],"rf":0.267,"hips":[0,-0.615,0.109],"spine":[-0.15,0.18,0]},
  sidekick: {"reach":1.24,"k":2,"thL":[-0.606,0.156,1.786],"shL":[0.077,0,0],"rf":0.247,"hips":[0,-1.848,0.311],"spine":[0.1,0.08,0.5]},
  spinkick: {"reach":1.19,"k":2,"thR":[1.846,-0.159,-0.621],"shR":[0.034,0,0],"rf":0.216,"hips":[0,-0.762,-0.102],"spine":[0.44999999999999996,0.08,0]},
  axekick: {"reach":1.04,"k":2,"thR":[-1.869,1.089,-0.538],"shR":[0.154,0,0],"rf":0.318,"hips":[0,0.227,-0.212],"spine":[0.25,0.18,0]},
  knee: {"reach":0.7,"k":1,"thR":[-2.098,0.04,0.352],"shR":[2.308,0,0],"rf":0.184,"hips":[0,-0.239,-0.059],"spine":[-0.04999999999999999,0.18,0]},
  elbow: {"reach":0.62,"k":2,"uaR":[-0.719,1.566,-1.56],"faR":[-2.284,0,0],"rf":0.139},
};
for (const n in AIM) { const f = AIM[n], m = M[n]; m.reach = f.reach; const p = m.keys[f.k][1] = clone(m.keys[f.k][1]); for (const b in f) if (b !== 'k' && b !== 'reach') p[b] = Array.isArray(f[b]) ? f[b].slice() : f[b]; }

window.MOVES = { BN, Z, P, add, lerp, mirror, clone, sample, POSES, M, STANCE, sm, ARM, D, AR };
})();
