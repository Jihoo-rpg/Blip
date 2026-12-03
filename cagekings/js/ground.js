// 그래플링: 클린치 · 태클 · 유도 메치기 · 스프롤 · 그라운드 포지션 · 파운딩 · 서브미션 · 탈출
(function () {
const { P, add, lerp, clone, sm, Z, STANCE, ARM, D, AR, mirror } = MOVES;
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------------- 자세 ----------------
// 누운 몸 (등을 바닥에): 몸 전체를 뒤로 눕힘 → 머리는 뒤(-앞), 다리는 앞
const LIE = { rx: -1.5, hy: -.8, ly: .13 };
const lieArms = AR(ARM('L', D(-.25, .3, .9), D(-.3, .9, .3), .2), ARM('R', D(.25, .3, .9), D(.3, .9, .3), .2)); // 누워서 얼굴 가드
// 무릎 꿇기 (위에서)
const KNEEL = P(null, { hy: -.44, spine: [.4, 0, 0], chest: [.15, 0, 0], neck: [-.2, 0, 0], head: [-.25, 0, 0], thL: [-.05, 0, .28], shL: [1.6, 0, 0], ftL: [.6, 0, 0], thR: [-.05, 0, -.28], shR: [1.6, 0, 0], ftR: [.6, 0, 0] });

const PZ = {};
// 클로즈드 가드 (아래: 다리로 허리 감음) / (위: 다리 사이 무릎 꿇음)
PZ.guardBot = P(null, AR(LIE, lieArms, { spine: [.15, 0, 0], head: [.45, 0, 0], thL: [-1.1, 0, .6], shL: [.8, 0, -.5], ftL: [.4, 0, 0], thR: [-1.1, 0, -.6], shR: [.8, 0, .5], ftR: [.4, 0, 0] }));
PZ.guardTop = P(KNEEL, AR(ARM('L', D(-.15, -.6, .78), D(-.05, -.6, .8), .2), ARM('R', D(.15, -.6, .78), D(.05, -.6, .8), .2), { spine: [.65, 0, 0], chest: [.2, 0, 0] }));
// 하프 가드: 아래는 한 다리만 감고 옆으로 살짝 / 위는 가슴을 낮춤
PZ.halfBot = P(PZ.guardBot, { thL: [-.55, 0, .3], shL: [1.4, 0, 0], thR: [-.4, 0, -.15], shR: [1.1, 0, 0], spine: [.2, .25, 0], ry: .3 });
PZ.halfTop = P(PZ.guardTop, { hy: -.5, spine: [.95, .1, 0], chest: [.25, 0, 0], head: [-.6, 0, 0], thL: [.35, 0, .3], shL: [1.9, 0, 0], thR: [-.3, 0, -.35], shR: [1.5, 0, 0] });
// 사이드 컨트롤: 위는 가로질러 가슴으로 누름 / 아래는 납작
PZ.sideBot = P(null, AR(LIE, { head: [.2, -.4, 0], uaL: [-1.6, 0, .4], faL: [-1.4, 0, 0], uaR: [-1.4, 0, -.2], faR: [-1.6, 0, 0], thL: [-.7, 0, .2], shL: [1.4, 0, 0], thR: [-.2, 0, -.1], shR: [.5, 0, 0] }));
PZ.sideTop = P(null, { hy: -.5, rx: 0, spine: [1.15, 0, 0], chest: [.35, 0, 0], neck: [-.3, 0, 0], head: [-.4, 0, 0], uaL: [-1.2, 0, .5], faL: [-.9, 0, 0], uaR: [-1.3, 0, -.6], faR: [-1.0, 0, 0], thL: [.25, 0, .55], shL: [1.7, 0, 0], ftL: [.6, 0, 0], thR: [-.5, 0, -.45], shR: [1.9, 0, 0], ftR: [.6, 0, 0] });
// 마운트: 위는 배 위에 올라앉음 / 아래는 팔로 밀어냄
PZ.mountBot = P(null, AR(LIE, ARM('L', D(-.2, .1, 1), D(-.25, .3, .92), .1), ARM('R', D(.2, .1, 1), D(.25, .3, .92), .1), { head: [.35, 0, 0], thL: [-.45, 0, .15], shL: [1.2, 0, 0], ftL: [.2, 0, 0], thR: [-.45, 0, -.15], shR: [1.2, 0, 0], ftR: [.2, 0, 0] }));
PZ.mountTop = P(null, AR(ARM('L', D(-.1, -.55, .83), D(0, -.4, .9), .1), ARM('R', D(.1, -.55, .83), D(0, -.4, .9), .1), { hy: -.6, spine: [.2, 0, 0], chest: [.05, 0, 0], head: [-.15, 0, 0], thL: [-.55, 0, .95], shL: [2.3, 0, 0], ftL: [.5, 0, 0], thR: [-.55, 0, -.95], shR: [2.3, 0, 0], ftR: [.5, 0, 0] }));
// 백 컨트롤: 둘 다 앉음, 위(뒤)는 다리를 걸고 목에 팔
PZ.backBot = P(null, AR(ARM('L', D(-.25, -.3, .92), D(-.7, .6, .3), .3), ARM('R', D(.25, -.3, .92), D(.7, .6, .3), .3), { hy: -.73, spine: [.15, 0, 0], head: [.2, 0, 0], thL: [-1.4, 0, .25], shL: [.5, 0, 0], thR: [-1.4, 0, -.25], shR: [.5, 0, 0] }));
PZ.backTop = P(null, AR(ARM('L', D(-.25, -.1, .97), D(-.98, .15, .1), .2), ARM('R', D(.25, -.1, .97), D(.98, .15, .1), .2), { hy: -.73, spine: [.25, 0, 0], chest: [.1, 0, 0], head: [-.1, 0, 0], thL: [-1.35, .2, .7], shL: [1.1, 0, 0], ftL: [.4, 0, 0], thR: [-1.35, -.2, -.7], shR: [1.1, 0, 0], ftR: [.4, 0, 0] }));
// 클린치 (서서 목 · 팔 싸움)
PZ.clinch = P(STANCE, AR(ARM('L', D(-.15, .05, 1), D(.35, .55, .75), .1), ARM('R', D(.15, .05, 1), D(-.35, .55, .75), .1), { hips: [0, -.1, 0], spine: [.35, 0, 0], chest: [.1, .05, 0], head: [-.2, 0, 0], thL: [-.2, 0, .18], thR: [.15, 0, -.18], ftR: [-.25, .2, 0] }));
// 태클 (자세 낮추고 파고듦) · 스프롤 (다리 뒤로 빼고 덮음)
PZ.shoot = P(null, AR(ARM('L', D(-.1, -.3, .95), D(.4, -.2, .9)), ARM('R', D(.1, -.3, .95), D(-.4, -.2, .9)), { hy: -.42, spine: [.9, 0, 0], chest: [.2, 0, 0], neck: [-.4, 0, 0], head: [-.45, 0, 0], thL: [-1.3, 0, .15], shL: [1.9, 0, 0], ftL: [.3, 0, 0], thR: [.35, 0, -.15], shR: [1.6, 0, 0], ftR: [.6, 0, 0], rf: .25 }));
PZ.sprawl = P(null, AR(ARM('L', D(-.2, -.75, .6), D(.2, -.5, .85)), ARM('R', D(.2, -.75, .6), D(-.2, -.5, .85)), { hy: -.42, spine: [1.0, 0, 0], chest: [.2, 0, 0], head: [-.6, 0, 0], thL: [.85, 0, .25], shL: [.2, 0, 0], ftL: [.6, 0, 0], thR: [.85, 0, -.25], shR: [.2, 0, 0], ftR: [.6, 0, 0], rf: -.25 }));
PZ.stuck = P(PZ.shoot, { rf: .05, spine: [1.1, 0, 0], hy: -.5 });

// 서브미션 자세
PZ.rncTop = P(PZ.backTop, AR(ARM('R', D(-.1, .1, .99), D(-.97, .1, -.1), .5), ARM('L', D(.05, .35, .93), D(-.55, .75, -.35), .3), { head: [.1, .3, 0] }));
PZ.rncBot = P(PZ.backBot, AR(ARM('L', D(-.1, -.3, .95), D(-.55, .8, -.2)), ARM('R', D(.1, -.3, .95), D(.55, .8, -.2)), { head: [-.35, 0, 0], spine: [-.05, 0, 0] }));
PZ.armbarTop = P(null, AR(LIE, ARM('L', D(-.1, .8, .55), D(-.1, .3, .95)), ARM('R', D(.1, .8, .55), D(.1, .3, .95)), { head: [.3, 0, 0], thL: [-1.35, 0, .45], shL: [.15, 0, 0], thR: [-1.25, 0, -.35], shR: [.25, 0, 0] }));
PZ.armbarBot = P(PZ.mountBot, AR(ARM('R', D(.05, -.1, 1), D(.05, -.05, 1), .2), { head: [.1, -.35, 0], spine: [0, -.3, 0] }));
PZ.triBot = P(PZ.guardBot, { spine: [.35, 0, 0], head: [.6, 0, 0], thL: [-1.7, .2, .5], shL: [1.3, 0, -.4], thR: [-1.9, -.2, -.4], shR: [1.5, 0, .5], uaL: [-1.9, 0, .2], faL: [-1.4, 0, 0], uaR: [-1.9, 0, -.2], faR: [-1.4, 0, 0] });
PZ.triTop = P(PZ.guardTop, { spine: [.95, 0, 0], head: [-.1, .25, 0], neck: [.2, 0, 0], uaL: [-.7, 0, .3], faL: [-.5, 0, 0], uaR: [-1.2, 0, -.4], faR: [-.4, 0, 0] });
PZ.guilBot = P(PZ.guardBot, AR(ARM('L', D(-.4, .7, .55), D(.85, .4, .3), .3), ARM('R', D(.4, .7, .55), D(-.85, .3, .3), .3), { spine: [.4, 0, 0], head: [.6, 0, 0] }));
PZ.guilTop = P(PZ.guardTop, { spine: [1.15, 0, 0], neck: [.3, 0, 0], head: [.4, 0, 0], uaL: [-.4, 0, .4], faL: [-.4, 0, 0], uaR: [-.4, 0, -.4], faR: [-.4, 0, 0] });
PZ.kimTop = P(PZ.sideTop, AR(ARM('L', D(-.3, -.6, .7), D(-.2, -.1, .97)), ARM('R', D(.3, -.5, .8), D(.2, .1, .97)), { spine: [.85, .25, 0] }));
PZ.kimBot = P(PZ.sideBot, { uaR: [-.6, 0, -1.2], faR: [-1.8, 0, 0], head: [.2, -.6, 0] });
// 파운딩 (위에서 내려치기) 더하는 동작
const GNP_UP = AR(ARM('R', D(.4, .85, -.3), D(.1, .2, .97), .1), { chest: [-.1, .25, 0], spine: [-.1, .1, 0] });
const GNP_HIT = AR(ARM('R', D(.05, -.55, .83), D(.05, -.75, .66), .1), { chest: [.25, -.25, 0], spine: [.2, -.1, 0] });
const mirP = (p) => { const o = {}; for (const n in p) { const m = n.endsWith('L') ? n.slice(0, -1) + 'R' : n.endsWith('R') ? n.slice(0, -1) + 'L' : n; o[m] = [p[n][0], -p[n][1], -p[n][2]]; } return o; };
const GNP_UP_L = mirP(GNP_UP), GNP_HIT_L = mirP(GNP_HIT);

// ---------------- 포지션 ----------------
// 바닥 기준점(가운데)에서 [앞, 옆, 방향, 자세]  (아래 선수 머리는 '뒤'쪽, 다리는 '앞'쪽)
const POS = {
  guard: { name: '클로즈드 가드', top: [.52, 0, PI, 'guardTop'], bot: [0, 0, 0, 'guardBot'], next: 'half', hasGuard: true },
  half:  { name: '하프 가드', top: [.36, -.08, PI, 'halfTop'], bot: [0, 0, 0, 'halfBot'], next: 'side', prev: 'guard', hasGuard: true },
  side:  { name: '사이드 컨트롤', top: [-.38, .52, PI / 2, 'sideTop'], bot: [0, 0, 0, 'sideBot'], next: 'mount', prev: 'half' },
  mount: { name: '마운트', top: [-.32, 0, PI, 'mountTop'], bot: [0, 0, 0, 'mountBot'], next: 'back', prev: 'half' },
  back:  { name: '백 컨트롤', top: [-.33, 0, 0, 'backTop'], bot: [0, 0, 0, 'backBot'], prev: 'mount' },
};
// 위치별로 쓸 수 있는 서브미션
const SUBS = {
  top: { mount: [['armbar', '암바']], side: [['kimura', '기무라']], back: [['rnc', '리어 네이키드 초크']], half: [['kimura', '기무라']] },
  bot: { guard: [['triangle', '트라이앵글 초크'], ['armbarG', '암바'], ['guillotine', '길로틴 초크']], half: [['kimuraB', '기무라']] },
};
// 서브미션: 자세 짝 + 위치 기준 + 누가 공격하는지
const SUBDEF = {
  rnc: { name: '리어 네이키드 초크', top: [-.33, 0, 0, 'rncTop'], bot: [0, 0, 0, 'rncBot'], by: 'top', power: 1.25, kind: '초크' },
  armbar: { name: '암바', top: [-.55, .1, PI / 2, 'armbarTop'], bot: [0, 0, 0, 'armbarBot'], by: 'top', power: 1.05, kind: '관절' },
  kimura: { name: '기무라', top: [-.38, .52, PI / 2, 'kimTop'], bot: [0, 0, 0, 'kimBot'], by: 'top', power: .95, kind: '관절' },
  triangle: { name: '트라이앵글 초크', top: [.5, 0, PI, 'triTop'], bot: [0, 0, 0, 'triBot'], by: 'bot', power: 1.1, kind: '초크' },
  armbarG: { name: '암바', top: [.52, 0, PI, 'guardTop'], bot: [0, 0, 0, 'triBot'], by: 'bot', power: .95, kind: '관절' },
  guillotine: { name: '길로틴 초크', top: [.46, 0, PI, 'guilTop'], bot: [0, 0, 0, 'guilBot'], by: 'bot', power: 1.0, kind: '초크' },
  kimuraB: { name: '기무라', top: [.36, -.08, PI, 'halfTop'], bot: [0, 0, 0, 'guilBot'], by: 'bot', power: .9, kind: '관절' },
};
const THROWS = {
  seoi: { name: '업어치기', land: 'side', dur: 1.05, arc: .75, flip: true },
  osoto: { name: '밭다리 후리기', land: 'side', dur: .8, arc: .25 },
  harai: { name: '허리 후리기', land: 'side', dur: .95, arc: .55, flip: true },
  double: { name: '더블렉 태클', land: 'guard', dur: .75, arc: .15 },
  single: { name: '싱글렉 태클', land: 'half', dur: .85, arc: .1 },
  trip: { name: '바디락 테이크다운', land: 'half', dur: .8, arc: .2 },
};

// ---------------- 상태 ----------------
// G: { kind: 'clinch'|'ground'|'shoot'|'throw'|'sub', top, bot, pos, cx, cz, yaw, t, ... }
function make(F, kind, top, bot) {
  const G = { F, kind, top, bot, t: 0, cd: 0, idle: 0, hits: 0, act: null, actT: 0, msg: '' };
  G.pose = (f) => poseFor(G, f);
  top.ground = G; bot.ground = G; top.move = bot.move = null; top.defW.block = bot.defW.block = 0;
  F.grap = G; return G;
}
function end(F, standBoth = true) {
  const G = F.grap; if (!G) return;
  for (const f of [G.top, G.bot]) { f.ground = null; f.state = 'stand'; f.stT = 0; f._from = clone(f.pose); f.vx = f.vz = 0; }
  // 서서 다시 떨어짐
  const dx = G.bot.x - G.top.x, dz = G.bot.z - G.top.z, d = Math.hypot(dx, dz) || 1;
  const mx = (G.top.x + G.bot.x) / 2, mz = (G.top.z + G.bot.z) / 2;
  G.top.x = mx - dx / d * .6; G.top.z = mz - dz / d * .6; G.bot.x = mx + dx / d * .6; G.bot.z = mz + dz / d * .6;
  G.top.yaw = Math.atan2(G.bot.x - G.top.x, G.bot.z - G.top.z); G.bot.yaw = G.top.yaw + PI;
  F.grap = null; GAME.look.yaw = 0; HUD_grap(F);
}
// 위치 계산 (바닥 기준 → 선수 위치)
function placeAt(G, slot) {
  const [fw, sd, yo] = slot, fx = Math.sin(G.yaw), fz = Math.cos(G.yaw);
  return { x: G.cx + fx * fw - fz * sd, z: G.cz + fz * fw + fx * sd, yaw: G.yaw + yo };
}
function setPos(G, pos, dur = .55) {
  const def = pos in POS ? POS[pos] : SUBDEF[pos];
  startTrans(G, def.top, def.bot, dur);
  G.pos = pos;
}
// 자세 · 위치 바꾸기 (부드럽게)
function startTrans(G, topSlot, botSlot, dur, arc) {
  G.tr = { t: 0, dur, arc: arc || null, from: [], to: [] };
  for (const [f, slot] of [[G.top, topSlot], [G.bot, botSlot]]) {
    const tgt = placeAt(G, slot);
    let dy = tgt.yaw - f.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    G.tr.from.push({ x: f.x, z: f.z, yaw: f.yaw, pose: clone(f.pose) });
    G.tr.to.push({ x: tgt.x, z: tgt.z, yaw: f.yaw + dy, pose: PZ[slot[3]] });
  }
}
function poseFor(G, f) {
  const i = f === G.top ? 0 : 1, out = f.pose;
  if (G.tr) {
    const k = sm(clamp(G.tr.t / G.tr.dur, 0, 1)), a = G.tr.from[i], b = G.tr.to[i];
    lerp(a.pose, b.pose, k, out);
    // 메치기: 던져지는 사람이 공중에서 원을 그리며 떨어짐
    if (G.tr.arc && i === 1) { const s = Math.sin(k * PI); out.ly = (out.ly || 0) + G.tr.arc * s; if (G.tr.flip) out.rx = (out.rx || 0) - s * .9; }
    if (G.tr.arc && i === 0 && G.tr.flip) { out.spine[0] += Math.sin(k * PI) * .6; out.hy -= Math.sin(k * PI) * .15; }
    f.x = a.x + (b.x - a.x) * k; f.z = a.z + (b.z - a.z) * k; f.yaw = a.yaw + (b.yaw - a.yaw) * k;
  } else if (G.base) lerp(G.base[i], G.base[i], 0, out);
  // 위 · 아래 힘겨루기 흔들림 · 파운딩
  const shake = G.struggle > 0 ? Math.sin(G.t * 26 + i * 2) * .06 * G.struggle : 0;
  out.spine[2] += shake; out.chest[1] += shake * .5;
  if (G.gnp && i === 0) {
    const k = G.gnp.t / G.gnp.dur, L = G.gnp.side === 'L';
    const up = L ? GNP_UP_L : GNP_UP, hit = L ? GNP_HIT_L : GNP_HIT;
    // 들어올림 → 내려침 → 돌아옴
    const w1 = k < .45 ? sm(k / .45) : k < .62 ? 1 - sm((k - .45) / .17) : 0, w2 = k < .45 ? 0 : k < .62 ? sm((k - .45) / .17) : 1 - sm((k - .62) / .38);
    for (const bn in up) { const o = out[bn], u = up[bn], h = hit[bn]; for (let j = 0; j < 3; j++) o[j] = o[j] * (1 - w1 - w2) + u[j] * w1 + h[j] * w2; }
  }
  if (f.cl) { // 클린치 니킥 · 숏 펀치
    const k = Math.sin(clamp(f.cl.t / .45, 0, 1) * PI), sd = f.cl.side;
    if (f.cl.knee) { out['th' + sd][0] -= 1.5 * k; out['sh' + sd][0] += 1.6 * k; out.spine[0] -= .2 * k; out.hy -= .03 * k; }
    else { out['ua' + sd][0] -= .6 * k; out['fa' + sd][0] -= .5 * k; out.chest[1] += (sd === 'R' ? .35 : -.35) * k; }
  }
  if (G.gnpHit && i === 1) { const k = G.gnpHit; out.head[1] += k * .6 * G.gnpSide; out.head[0] -= k * .3; }
  // 손 · 머리 등 매 틱 비슷하게
  return out;
}

// ---------------- 시작 동작 ----------------
// 태클 (멀리서 파고들기) — single: A/D 누르면 싱글렉
function tryShoot(F, att, def, single) {
  const d = Math.hypot(def.x - att.x, def.z - att.z);
  if (d > 1.7 || att.stam < 12) { if (att.isPlayer) GAME_pop(att.stam < 12 ? '힘이 없다…' : '너무 멀다', 'bad'); return; }
  att.stam -= 12; att.stats.tdA++;
  const G = make(F, 'shoot', att, def); G.single = single;
  G.cx = def.x; G.cz = def.z; G.yaw = Math.atan2(att.x - def.x, att.z - def.z); // 넘어지는 사람 다리 쪽이 공격자
  G.shootT = .42; G.sprawl = 0;
  G.base = null; G.tr = null;
  G.a0 = { x: att.x, z: att.z, yaw: att.yaw, pose: clone(att.pose) }; G.b0 = { x: def.x, z: def.z, yaw: def.yaw, pose: clone(def.pose) };
  G.msg = single ? '싱글렉 태클!' : '태클!';
  if (def.isPlayer) GAME_pop('태클! C 로 스프롤', 'bad', .7);
}
function tryClinch(F, att, def) {
  const d = Math.hypot(def.x - att.x, def.z - att.z);
  if (d > 1.15) { if (att.isPlayer) GAME_pop('더 붙어야 한다', 'bad', .6); return; }
  att.stam -= 4;
  const G = make(F, 'clinch', att, def);
  G.cx = (att.x + def.x) / 2; G.cz = (att.z + def.z) / 2; G.yaw = Math.atan2(def.x - att.x, def.z - att.z);
  startTrans(G, [-.34, 0, 0, 'clinch'], [.34, 0, PI, 'clinch'], .3);
  G.pos = 'clinch'; G.base = [PZ.clinch, PZ.clinch];
}
// 쓰러진 상대 덮치기
function pounce(F, att, def) {
  const d = Math.hypot(def.x - att.x, def.z - att.z);
  if (d > 2.2) return;
  def.state = 'stand';
  const G = make(F, 'ground', att, def);
  G.cx = def.x; G.cz = def.z; G.yaw = def.yaw; G.base = null;
  setPos(G, Math.random() < .5 ? 'mount' : 'side', .5);
  GAME_pop(att.isPlayer ? '덮쳤다! 파운딩!' : '덮쳐온다!', att.isPlayer ? 'good' : 'bad');
}
// 메치기 · 테이크다운 실행 (성공 시)
function takedown(G, type) {
  const th = THROWS[type], F = G.F; G.kind = 'trans'; G.throwT = th;
  const att = G.top, def = G.bot;
  // 넘어지는 사람이 공격자 앞쪽 바닥에 누움. 다리는 공격자 쪽
  G.cx = def.x; G.cz = def.z; G.yaw = Math.atan2(att.x - def.x, att.z - def.z);
  if (th.flip) { G.cx = att.x + Math.sin(att.yaw) * .55; G.cz = att.z + Math.cos(att.yaw) * .55; G.yaw = att.yaw + PI; }
  const land = POS[th.land];
  startTrans(G, land.top, land.bot, th.dur, th.arc); G.tr.flip = !!th.flip;
  G.pos = th.land; G.after = 'ground';
  att.stats.td++;
  GAME_pop(th.name + '!', att.isPlayer ? 'good' : 'bad', .9);
  G.slamAt = th.dur * .8;
}

// ---------------- 매 프레임 ----------------
function update(F, dt, pc, oc) {
  const p = F.p, o = F.o;
  // 서 있을 때: 잡기 시작
  const pReq = F.grabReq; F.grabReq = null;
  for (const f of [p, o]) if (f.cl) { f.cl.t += dt; if (f.cl.t > .45) f.cl = null; }
  if (!F.grap) {
    if (p.state === 'stand' && !p.move && pReq) {
      if (pReq === 'POUNCE' && o.state === 'down') pounce(F, p, o);
      else if (pReq === 'TD') tryShoot(F, p, o, !!(GAME.keys.KeyA || GAME.keys.KeyD));
      else if (pReq === 'CLINCH') tryClinch(F, p, o);
    }
    if (!F.grap && oc.grab && o.state === 'stand' && !o.move && p.state !== 'down' && p.state !== 'ko') {
      if (oc.grab === 'TD') tryShoot(F, o, p, Math.random() < .35); else tryClinch(F, o, p);
    }
    if (!F.grap && p.state === 'down' && o.state === 'stand' && F.ai.wantPounce && F.ai.wantPounce(dt)) pounce(F, o, p);
    if (!F.grap) { HUD_grap(F); return; }
  }
  const G = F.grap; G.t += dt; G.cd -= dt;
  if (G.tr) { G.tr.t += dt; if (G.tr.t >= G.tr.dur) { G.base = [G.tr.to[0].pose, G.tr.to[1].pose]; G.tr = null; if (G.after) { G.kind = G.after; G.after = null; SFX.slam(); GAME.shake = Math.max(GAME.shake, .5); } } }
  if (G.slamAt != null && G.tr && G.tr.t > G.slamAt) { G.slamAt = null; }
  G.struggle = Math.max(0, (G.struggle || 0) - dt * 2);
  if (G.gnp) { G.gnp.t += dt; if (!G.gnp.done && G.gnp.t > G.gnp.dur * .55) { G.gnp.done = true; gnpLand(G); } if (G.gnp.t >= G.gnp.dur) G.gnp = null; }
  G.gnpHit = Math.max(0, (G.gnpHit || 0) - dt * 4);
  // 사람 / AI 의 그래플링 입력
  HUD_grap(F);
  if (G.kind === 'shoot') return shootUpdate(G, dt, pc, oc);
  if (G.kind === 'trans') return;
  if (G.kind === 'sub') return subUpdate(G, dt);
  // AI 차례
  const ai = F.ai; const oRole = G.top === o ? 'top' : 'bot';
  if (G.cd <= 0 && !G.gnp) { const a = ai.grapple ? ai.grapple(G, oRole, dt) : null; if (a) act(G, o, a); }
  // 아무것도 안 하면 심판이 일으켜 세움
  G.idle += dt; if (G.idle > (G.kind === 'clinch' ? 7 : 16)) { GAME_pop('심판: 스탠드업!', '', .8); end(F); }
}
// 태클 중: 막을 시간 (스프롤)
function shootUpdate(G, dt, pc, oc) {
  const att = G.top, def = G.bot, k = clamp(G.t / G.shootT, 0, 1);
  // 공격자: 자세 낮추며 파고듦
  lerp(G.a0.pose, PZ.shoot, sm(k), att.pose);
  const fx = Math.sin(att.yaw), fz = Math.cos(att.yaw), dist = Math.hypot(def.x - G.a0.x, def.z - G.a0.z);
  att.x = G.a0.x + fx * (dist - .55) * sm(k); att.z = G.a0.z + fz * (dist - .55) * sm(k);
  const ctl = def.isPlayer ? pc : oc;
  if (ctl.def === 'duck' || ctl.sprawl) G.sprawl = Math.min(1, G.sprawl + dt * 6);
  if (G.sprawl > 0) lerp(G.b0.pose, PZ.sprawl, sm(G.sprawl), def.pose);
  if (G.t >= G.shootT) {
    // 성공 판정: 레슬링 vs 테이크다운 방어, 스태미나, 스프롤 타이밍
    const A = att.st.wrestling * (.6 + att.stam / 250), Dd = def.st.tdd * (.6 + def.stam / 250) * (1 + G.sprawl * 1.4) * (def.move ? .6 : 1);
    const ok = Math.random() < clamp(.25 + (A - Dd) / 120 + (G.sprawl ? 0 : .3), .08, .9);
    if (ok) { G.kind = 'trans'; takedown(G, G.single ? 'single' : 'double'); }
    else { att.stam -= 6; GAME_pop(def.isPlayer ? '스프롤 성공!' : '태클 실패', def.isPlayer ? 'good' : 'bad', .7); lerp(att.pose, PZ.stuck, 1, att.pose); end(G.F); }
  }
}
// 행동: 사람 키 · AI 공통
//  위: 'gnp' 'pass' 'stand' 'sub:이름'   아래: 'strike' 'sweep' 'escape' 'sub:이름'   클린치: 'knee' 'strike' 'throw:이름' 'break'
function act(G, f, a) {
  if (G.kind === 'trans' || G.kind === 'sub' || G.kind === 'shoot' || G.tr) return;
  const F = G.F, me = f, op = f === G.top ? G.bot : G.top, role = f === G.top ? 'top' : 'bot';
  G.idle = 0; G.cd = .35;
  if (G.kind === 'clinch') {
    if (a === 'knee' || a === 'strike') { // 클린치 니킥 · 더티복싱
      if (me.stam < 5) return; me.stam -= a === 'knee' ? 5 : 3; G.cd = a === 'knee' ? .55 : .35;
      const knee = a === 'knee', d = { name: knee ? 'cknee' : 'cpunch', label: knee ? '클린치 니킥' : '숏 어퍼', kind: knee ? 'kick' : 'punch', dmg: knee ? 10 : 6, zone: knee ? 'body' : 'head' };
      me.cl = { t: 0, knee, side: Math.random() < .5 ? 'L' : 'R' };
      setTimeout(() => { if (F.grap === G && G.kind === 'clinch') { const z = knee && Math.random() < .25 ? 'head' : d.zone; op.takeHitRaw(me, d, z); } }, 180);
      return;
    }
    if (a === 'break') { if (Math.random() < .4 + (me.st.wrestling - op.st.wrestling) / 200 + .25) end(F); else G.struggle = 1; me.stam -= 3; G.cd = .6; return; }
    if (a.startsWith('throw:')) {
      const t = a.slice(6), skill = t === 'trip' ? me.st.wrestling : me.st.judo, def = t === 'trip' ? op.st.tdd : (op.st.judo * .5 + op.st.tdd * .5);
      me.stam -= 10; me.stats.tdA++; G.cd = .9;
      if (Math.random() < clamp(.35 + (skill - def) / 90 + (me.stam - op.stam) / 300, .1, .85)) { if (me !== G.top) { G.bot = G.top; G.top = me; } takedown(G, t); }
      else { G.struggle = 1.2; GAME_pop(me.isPlayer ? '버텨냈다…' : '메치기 방어!', me.isPlayer ? 'bad' : 'good', .6); }
      return;
    }
    return;
  }
  // 그라운드
  const P0 = POS[G.pos];
  if (role === 'top') {
    if (a === 'gnp') { if (me.stam < 4 || G.gnp) return; me.stam -= 3.5; G.gnp = { t: 0, dur: .5, side: Math.random() < .5 ? 'L' : 'R' }; G.cd = .3; return; }
    if (a === 'pass') { const nx = P0.next; if (!nx) return; me.stam -= 6; G.cd = .9; if (Math.random() < chance(me.st.bjj * .6 + me.st.wrestling * .4, op.st.bjj, me, op, .45)) { setPos(G, nx); GAME_pop(POS[nx].name, me.isPlayer ? 'good' : 'bad', .6); } else { G.struggle = 1; } return; }
    if (a === 'stand') { if (Math.random() < .75) end(F); G.cd = .8; return; }
  } else {
    if (a === 'strike') { if (me.stam < 4) return; me.stam -= 3; G.cd = .45; op.takeHitRaw(me, { name: 'gp', label: '아래에서 펀치', kind: 'punch', dmg: P0.hasGuard ? 4 : 2, zone: 'head' }, 'head'); return; }
    if (a === 'sweep') { if (!P0.hasGuard) return; me.stam -= 8; G.cd = 1; if (Math.random() < chance(me.st.bjj, op.st.bjj * .5 + op.st.wrestling * .5, me, op, .28)) { const t = G.top; G.top = G.bot; G.bot = t; G.cx = (G.cx + op.x) / 2; G.cz = (G.cz + op.z) / 2; G.yaw += PI; setPos(G, 'mount', .7); GAME_pop('스윕!', me.isPlayer ? 'good' : 'bad', .7); } else G.struggle = 1; return; }
    if (a === 'escape') { me.stam -= 7; G.cd = 1; const base = { guard: .5, half: .35, side: .25, mount: .15, back: .12 }[G.pos] || .3; if (Math.random() < chance(me.st.wrestling * .5 + me.st.bjj * .5, op.st.bjj * .5 + op.st.wrestling * .5, me, op, base)) { GAME_pop(G.pos === 'mount' || G.pos === 'side' ? '빠져나왔다!' : '일어났다!', me.isPlayer ? 'good' : 'bad', .6); if (G.pos === 'mount' || G.pos === 'side' || G.pos === 'back') setPos(G, 'half'); else end(F); } else G.struggle = 1; return; }
  }
  if (a.startsWith('sub:')) {
    const s = a.slice(4), list = (SUBS[role][G.pos] || []).map(x => x[0]); if (!list.includes(s)) return;
    if (me.stam < 10) return; me.stam -= 10; me.stats.subA++;
    startSub(G, me, op, s);
  }
}
function chance(a, b, me, op, base) { return clamp(base + (a - b) / 130 + (me.stam - op.stam) / 260 + (op.hp.head < 40 ? .12 : 0), .05, .92); }
// 파운딩 맞음
function gnpLand(G) {
  const me = G.top, op = G.bot, d = { name: 'gnp', label: '파운딩', kind: 'punch', dmg: G.pos === 'mount' ? 9 : G.pos === 'back' ? 6 : G.pos === 'side' ? 8 : 6, zone: 'head' };
  const blk = op.isPlayer ? !!(GAME.keys.Space || (GAME.touchCtl && GAME.touchCtl.block)) : Math.random() < .3 + op.st.bjj / 300;
  if (blk && Math.random() < (POS[G.pos].hasGuard ? .7 : .45)) { SFX.block(); return; }
  op.takeHitRaw(me, d, 'head'); G.gnpHit = 1; G.gnpSide = G.gnp.side === 'R' ? 1 : -1; G.hits++;
  // 심판 스톱: 막지 못하고 계속 맞음
  if (op.hp.head < 12 || (op.hp.head < 30 && G.hits > 6 && Math.random() < .25)) { op.knockOutTKO(me); }
}
// ---------------- 서브미션 (힘겨루기) ----------------
function startSub(G, me, op, s) {
  const S = SUBDEF[s]; G.kind = 'sub';
  G.sub = { id: s, def: S, att: me, vic: op, lock: 22, esc: 0, t: 0, back: G.pos };
  if (S.by === 'top' && me !== G.top) { G.bot = G.top; G.top = me; }
  startTrans(G, S.top, S.bot, .5);
  GAME_pop(S.name + '!', me.isPlayer ? 'good' : 'bad', .9);
}
function subUpdate(G, dt) {
  const S = G.sub, att = S.att, vic = S.vic; S.t += dt;
  if (G.tr) return;
  // AI 연타 속도 (실력 · 스태미나)
  const aiRate = (f) => (3.2 + f.st.bjj / 30 + G.F.ai.lv * 3) * (.5 + f.stam / 200);
  const attP = att.isPlayer ? S.mashA || 0 : aiRate(att) * dt, vicP = vic.isPlayer ? S.mashV || 0 : aiRate(vic) * dt;
  S.mashA = S.mashV = 0;
  S.lock += attP * 4.6 * S.def.power * (.55 + att.st.bjj / 220) - dt * 3;
  S.esc += vicP * 4.6 * (.55 + vic.st.bjj / 260 + vic.st.wrestling / 500) * (.55 + vic.stam / 220) - dt * 1.5;
  vic.stam -= dt * (S.def.kind === '초크' ? 6 : 3); att.stam -= dt * 3;
  if (S.def.kind === '초크' && S.t > 2) vic.hp.head -= dt * 2;
  S.lock = clamp(S.lock, 0, 100); S.esc = clamp(S.esc, 0, 100);
  G.struggle = .6;
  if (S.lock >= 100) { SFX.tap(); vic.tapped(att, S.def.name); }
  else if (S.esc >= 100 || (S.t > 9 && S.lock < 60)) { GAME_pop(vic.isPlayer ? '탈출!' : '빠져나갔다', vic.isPlayer ? 'good' : 'bad', .7); G.kind = 'ground'; const back = POS[S.back] ? S.back : 'guard'; if (S.def.by === 'top' && vic === G.top) { } G.sub = null; setPos(G, back === 'back' ? 'mount' : back, .5); att.stam -= 8; }
}
// 사람 키 입력 (그래플링 중)
function playerKey(F, name) {
  const G = F.grap, p = F.p; if (!G) return;
  if (G.kind === 'clinch') return act(G, p, /kick|knee|teep/.test(name) || MOVES.M[name] && MOVES.M[name].kind === 'kick' ? 'knee' : 'strike');
  if (G.kind === 'ground') return act(G, p, G.top === p ? 'gnp' : 'strike');
}
function playerKeyAny(F, code) {
  const G = F.grap, p = F.p; if (!G) return;
  if (G.kind === 'sub') { const S = G.sub; if (code === 'Space' || code === 'KeyJ' || code === 'KeyK') { if (S.att === p) S.mashA = (S.mashA || 0) + 1; else if (S.vic === p) S.mashV = (S.mashV || 0) + 1; } return; }
  const role = G.top === p ? 'top' : 'bot';
  if (G.kind === 'clinch') {
    if (code === 'Digit1') act(G, p, 'throw:seoi'); if (code === 'Digit2') act(G, p, 'throw:osoto'); if (code === 'Digit3') act(G, p, 'throw:harai'); if (code === 'KeyT') act(G, p, 'throw:trip');
    if (code === 'KeyS' || code === 'KeyG') act(G, p, 'break');
    return;
  }
  if (G.kind !== 'ground') return;
  if (code === 'KeyW') act(G, p, role === 'top' ? 'pass' : 'sweep');
  if (code === 'KeyS') act(G, p, role === 'top' ? 'stand' : 'escape');
  const subs = SUBS[role][G.pos] || [], i = { Digit1: 0, Digit2: 1, Digit3: 2 }[code];
  if (i != null && subs[i]) act(G, p, 'sub:' + subs[i][0]);
}
// 라운드 끝 → 떼어놓기
function breakUp(F) { if (F.grap) end(F); }

// 화면 안내 (지금 할 수 있는 것)
function HUD_grap(F) {
  const el0 = document.getElementById('grapUI'); if (!el0) return;
  const el = { set innerHTML(h) { if (el0._h !== h) { el0._h = h; el0.innerHTML = h; } } };
  const G = F.grap, p = F.p;
  if (!G || G.kind === 'shoot' || G.kind === 'trans') {
    const o = F.o;
    el.innerHTML = !G && o.state === 'down' && p.state === 'stand' ? `<div class="gkeys"><span data-code="KeyB"><kbd>B</kbd>덮치기 (파운딩)</span></div>` : '';
    return;
  }
  if (G.kind === 'sub') {
    const S = G.sub, mine = S.att === p;
    el.innerHTML = `<div class="gsub" data-code="Space"><div class="gname">${S.def.name}</div><div class="gbars"><div class="gb lock"><i style="width:${S.lock | 0}%"></i><span>${mine ? '조이기' : '상대 조임'}</span></div><div class="gb esc"><i style="width:${S.esc | 0}%"></i><span>${mine ? '상대 탈출' : '탈출'}</span></div></div><div class="gtip">${mine ? '<kbd>Space</kbd> 연타 — 꽉 조여라!' : '<kbd>Space</kbd> 연타 — 빠져나와!'}</div></div>`;
    return;
  }
  const role = G.top === p ? 'top' : 'bot', P0 = POS[G.pos];
  let rows = [];
  const D = (i) => 'Digit' + (i + 1);
  if (G.kind === 'clinch') rows = [['J K', '숏 펀치', 'KeyJ'], ['X L', '니킥', 'KeyX'], ['1', '업어치기', 'Digit1'], ['2', '밭다리', 'Digit2'], ['3', '허리후리기', 'Digit3'], ['T', '바디락 태클', 'KeyT'], ['S', '떨어지기', 'KeyS']];
  else if (role === 'top') { rows = [['J K', '파운딩', 'KeyJ']]; if (P0.next) rows.push(['W', POS[P0.next].name + '로 패스', 'KeyW']); rows.push(['S', '일어나기', 'KeyS']); (SUBS.top[G.pos] || []).forEach((s, i) => rows.push([String(i + 1), s[1], D(i)])); }
  else { rows = [['J K', '아래서 펀치', 'KeyJ'], ['Space', '막기', 'Space']]; if (P0.hasGuard) rows.push(['W', '스윕', 'KeyW']); rows.push(['S', '탈출', 'KeyS']); (SUBS.bot[G.pos] || []).forEach((s, i) => rows.push([String(i + 1), s[1], D(i)])); }
  const title = G.kind === 'clinch' ? '클린치' : P0.name + (role === 'top' ? ' · 위' : ' · 아래');
  el.innerHTML = `<div class="gpos ${role}">${title}</div><div class="gkeys">${rows.map(r => `<span data-code="${r[2]}"><kbd>${r[0]}</kbd>${r[1]}</span>`).join('')}</div>`;
}
let GAME_pop = (...a) => HUD.pop(...a);
window.GRAP = { update, act, playerKey, playerKeyAny, breakUp, end, POS, SUBS, SUBDEF, PZ, tryShoot, tryClinch, pounce, setPos, make, startTrans, takedown, hud: HUD_grap };
})();
