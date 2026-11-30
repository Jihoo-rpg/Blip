'use strict';
/* ===================== 사람 (산안드레아스 감성 캐릭터) =====================
   둥근 단면을 이어 만든 매끈한 저폴리 몸 + 손으로 그린 얼굴 · 옷 텍스처. 뼈대 17개, 사람 1명 = 그리기 1번.
   애니메이션은 코드로: 서기 · 걷기 · 뛰기 · 주먹 · 발차기 · 조준 · 운전 · 맞기 · 쓰러짐 · 수영 · 웅크리기 · 손들기 · 손짓 */
const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR'];
const BI = Object.fromEntries(BONES.map((n, i) => [n, i]));
const SKIN = [0xe8c3a0, 0xd9ab84, 0xc99872, 0xb07a55, 0xf1d2b6, 0x8d5a3b];
const HAIRC = [0x1a1512, 0x2b211c, 0x3a2a20, 0x5a4030, 0x8a6a4a, 0x222222, 0x9a9a9a, 0x6b3a2a];
const CLOTH = [0x2b2f36, 0x3d5a80, 0x8d2f2f, 0x2f6b4f, 0x6b5a3a, 0xdedede, 0x1d1d1d, 0x7a4f8f, 0xc9a227, 0x4a6e8a, 0x9b6b4b, 0xb84a62, 0x556b2f, 0xe07b39];
const PANTS = [0x2b3a55, 0x1f1f22, 0x4a4a4f, 0x6b5a45, 0x334466, 0x8a7b62, 0x2d2d2d];

/* 캐릭터 모양 · 텍스처는 body.js (makeChar) */
function removeChar(c) { if (!c) return; scene.remove(c.g); if (c.weapon) c.weapon = null; c.gone = true; }
function placeChar(c) { c.g.position.set(c.x, c.y, c.z); c.g.rotation.y = c.yaw; }

/* ---------- 애니메이션 (매 프레임 뼈 각도를 새로 계산) ---------- */
const _z = { x: 0, y: 0, z: 0 };
function resetPose(B) { for (const n of BONES) { B[n].rotation.set(0, 0, 0); } B.hips.position.y = .92; B.hips.position.z = 0; }
function animDone(c) { if (c.an.mode !== 'ride') groundFeet(c, c.an.mode, 0); }
// 주먹 쥘 때: 때리기 · 막기 · 총 · 방망이 · 운전 · 오토바이
const FIST_MODES = new Set(['fight', 'give', 'punch', 'guard', 'aim', 'shoot', 'melee', 'drive', 'ride', 'pull']);
function setFist(c) { if (!c.hands) return; const m = c.an.mode; const L = FIST_MODES.has(m) || (c.wep && c.wep !== 'fist' && m !== 'dead'), R = L || m === 'carry'; const want = (L ? 1 : 0) + (R ? 2 : 0); if (c._fist === want) return; c._fist = want; c.hands.L[0].visible = !L; c.hands.L[1].visible = L; c.hands.R[0].visible = !R; c.hands.R[1].visible = R; }
// 자세 다듬기: 관절 한계(팔꿈치·무릎은 한쪽으로만) · 팔이 몸통 안으로 들어가지 않게 · 이전 자세에서 부드럽게 이어지게
const _pq = new T.Quaternion();
const NOBLEND = { ragdoll: 1 };
const BLENDK = { hit: 9, dead: 7, getup: 8, idle: 10, punch: 18, fight: 12, grab: 14, shoot: 25, aim: 16 };
const RESET_T = { dead: 1, hit: 1, getup: 1, grab: 1, slump: 1, slumpup: 1 };
function animChar(c, dt) { const A = c.an, B = c.B; if (A.mode !== c._lm) { if (RESET_T[A.mode] && !A.keepT) A.t = 0; c._lm = A.mode; } A.keepT = false; animPose(c, dt); const m = A.mode;
  // 관절 한계
  B.faL.rotation.x = Math.min(B.faL.rotation.x, 0); B.faR.rotation.x = Math.min(B.faR.rotation.x, 0); B.shL.rotation.x = Math.max(B.shL.rotation.x, 0); B.shR.rotation.x = Math.max(B.shR.rotation.x, 0);
  // 팔이 몸통을 뚫지 않게: 아래로 내려온 팔은 살짝 바깥으로
  if (m !== 'sithit' && m !== 'sitdead' && m !== 'sitbound') { const bulk = .1 + (c.spec.muscle || 0) * .07 + (c.spec.fat || 0) * .09; for (const [u, s] of [[B.uaL, 1], [B.uaR, -1]]) { const down = Math.max(0, Math.cos(u.rotation.x)); const inward = s > 0 ? -u.rotation.z : u.rotation.z; if (down > .5 && inward < .6) u.rotation.z += s * bulk * down * (1 - Math.max(0, inward) / .6); } }
  // 부드럽게 이어 붙이기
  const P0 = c._pose; if (P0 && dt > 0 && !NOBLEND[m]) { const k = 1 - Math.exp(-dt * (A.blendK || BLENDK[m] || 13)); for (let i = 0; i < BONES.length; i++) { const b = B[BONES[i]]; _pq.copy(b.quaternion); b.quaternion.copy(P0[i]).slerp(_pq, k); } B.hips.position.y = c._hy + (B.hips.position.y - c._hy) * Math.min(1, k * 1.6); if (m !== 'ride' && !c.inCar) groundFeet(c, m, 0); }
  if (!c._pose) c._pose = BONES.map(() => new T.Quaternion()); for (let i = 0; i < BONES.length; i++) c._pose[i].copy(B[BONES[i]].quaternion); c._hy = B.hips.position.y; }
function animPose(c, dt) {
  { const A = c.an; if (A.mode === 'hold' || A.mode === 'held') { const mm = A.mode; A.mode = 'idle'; animPose(c, dt); A.mode = mm; const B = c.B;
    if (mm === 'hold') { B.uaL.rotation.set(-1.1, 0, -.28); B.uaR.rotation.set(-1.1, 0, .28); B.faL.rotation.set(-.5, 0, 0); B.faR.rotation.set(-.5, 0, 0); B.spine.rotation.x = .1; }
    else { const s = Math.sin(A.t * 9); B.uaL.rotation.set(-2.5, 0, -.35); B.uaR.rotation.set(-2.5, 0, .35); B.faL.rotation.set(-1.3 + s * .2, 0, 0); B.faR.rotation.set(-1.3 - s * .2, 0, 0); B.head.rotation.y = s * .3; B.spine.rotation.x = -.12; B.chest.rotation.z = s * .08; }
    return; } }
  const A = c.an, B = c.B; resetPose(B); c.g.rotation.x = 0; c.g.rotation.z = 0; A.t += dt; setFist(c);
  const sp = A.sp || 0; const m = A.mode;
  if (m === 'slump' || m === 'slumpup') { // 벽에 등 부딪히고 주르륵 미끄러져 주저앉기 → 다시 일어나기
    let e; if (m === 'slump') { const k = Math.min(1, Math.max(0, (A.t - .18) / .6)); e = k * k * (3 - 2 * k); } else { const k = Math.min(1, A.t / 1.25); e = 1 - k * k * (3 - 2 * k); }
    const hit = m === 'slump' ? Math.max(0, 1 - A.t / .3) : 0; B.hips.position.y = .92 - .76 * e; B.thL.rotation.x = -1.5 * e; B.thR.rotation.x = -1.3 * e; B.shL.rotation.x = .45 * e; B.shR.rotation.x = .85 * e; B.thL.rotation.z = .15 * e; B.thR.rotation.z = -.2 * e;
    B.ftL.rotation.x = -(B.thL.rotation.x + B.shL.rotation.x) * .6; B.ftR.rotation.x = -(B.thR.rotation.x + B.shR.rotation.x) * .6; B.spine.rotation.x = -.35 * hit + .15 * e; B.head.rotation.x = -.4 * hit + .45 * e * (m === 'slump' ? 1 : .5); B.head.rotation.z = .2 * e;
    B.uaL.rotation.set(.1 * e, 0, .35 + .2 * e); B.uaR.rotation.set(.1 * e, 0, -.35 - .2 * e); B.faL.rotation.x = -.3 * e; B.faR.rotation.x = -.3 * e; if (m === 'slumpup') { const push = Math.sin((1 - e) * Math.PI); B.uaL.rotation.x -= .8 * push; B.uaR.rotation.x -= .8 * push; B.spine.rotation.x += .5 * push; } return; }
  if (m === 'getup') { const k = Math.min(1, A.t / 1.25), e = (1 - k) * (1 - k); c.g.rotation.x = -Math.PI / 2 * e * (A.fall || 1); B.hips.position.y = .92 - .78 * e; c.g.position.y = c.y + .16 * e; const push = Math.sin(k * Math.PI);
    B.uaL.rotation.set(-1.2 * push, 0, .9 * e); B.uaR.rotation.set(-1.2 * push, 0, -.9 * e); B.faL.rotation.x = B.faR.rotation.x = -.6 * push; B.thL.rotation.x = -1.4 * push; B.shL.rotation.x = 1.6 * push; B.thR.rotation.x = -.6 * push; B.shR.rotation.x = .9 * push; B.spine.rotation.x = .6 * push; return; }
  if (m === 'grab') { fightStance(B, .7); B.uaL.rotation.set(-1.35, 0, -.12); B.faL.rotation.x = -.35; B.uaR.rotation.set(-.6, 0, .42); B.faR.rotation.x = -2.2; B.spine.rotation.x = .12; B.chest.rotation.y = -.15; animDone(c); return; }
  if (m === 'dead') { const k = Math.min(1, A.t / .55); const e = k * k; c.g.rotation.x = -Math.PI / 2 * e * (A.fall || 1); B.hips.position.y = .92 - .78 * e; B.uaL.rotation.z = 1.2 * e; B.uaR.rotation.z = -1.2 * e; B.thL.rotation.x = -.3 * e; B.shL.rotation.x = .5 * e; B.head.rotation.y = .5 * e; c.g.position.y = c.y + .16 * e; return; }
  if (m === 'drive' || m === 'passenger') { B.thL.rotation.x = B.thR.rotation.x = -1.8; B.shL.rotation.x = B.shR.rotation.x = 1.02; B.ftL.rotation.x = B.ftR.rotation.x = .55; B.thL.rotation.z = .08; B.thR.rotation.z = -.08; B.hips.position.y = .5; B.spine.rotation.x = -.3; B.neck.rotation.x = .12; B.head.rotation.x = .15; B.uaL.rotation.x = B.uaR.rotation.x = m === 'drive' ? -1.05 : -.3; B.faL.rotation.x = B.faR.rotation.x = m === 'drive' ? -.55 : -.9; B.uaL.rotation.z = -.15; B.uaR.rotation.z = .15; B.uaL.rotation.y = (A.steer || 0) * .3; B.uaR.rotation.y = (A.steer || 0) * .3; B.head.rotation.y = (A.look || 0); return; }
  if (m === 'ride') { B.hips.position.y = .5; B.thL.rotation.x = B.thR.rotation.x = -1.1; B.thL.rotation.z = .12; B.thR.rotation.z = -.12; B.shL.rotation.x = B.shR.rotation.x = 1.75; B.ftL.rotation.x = B.ftR.rotation.x = -.35; B.spine.rotation.x = .45; B.chest.rotation.x = .2; B.head.rotation.x = -.55;
    B.uaL.rotation.x = B.uaR.rotation.x = -1.05; B.uaL.rotation.z = -.28; B.uaR.rotation.z = .28; B.faL.rotation.x = B.faR.rotation.x = -.45; const st = (A.steer || 0) * .25; B.chest.rotation.y = -st; animDone(c); return; }
  if (m === 'smoke') { // 담배: 허리 높이에 들고 있다가 → 팔꿈치 접어 입으로 → 한 모금 → 내리고 내뿜기
    const t = A.t % 6, k = t < .7 ? t / .7 : t < 2.1 ? 1 : t < 2.8 ? 1 - (t - 2.1) / .7 : 0, e = k * k * (3 - 2 * k);
    B.uaR.rotation.set(-.18 - .67 * e, .9 * e, .12 + .18 * e); B.faR.rotation.set(-1.05 - 1.45 * e, 0, 0); B.haR.rotation.x = .2 - .3 * e;
    B.head.rotation.x = -.05 + .16 * e; B.uaL.rotation.x = .05; B.uaL.rotation.z = -.06; B.faL.rotation.x = -.15; B.spine.rotation.x = .02; B.hips.rotation.y = .12; B.chest.rotation.y = -.1;
    B.thR.rotation.x = .06; B.thL.rotation.x = -.04; B.thL.rotation.z = -.05; animDone(c); return; }
  if (m === 'sithit' || m === 'sitdead' || m === 'sitbound') { B.thL.rotation.x = B.thR.rotation.x = -1.5; B.shL.rotation.x = B.shR.rotation.x = 1.5; B.hips.position.y = .48; B.thL.rotation.z = .08; B.thR.rotation.z = -.08;
    B.uaL.rotation.x = B.uaR.rotation.x = .35; B.uaL.rotation.z = .25; B.uaR.rotation.z = -.25; B.faL.rotation.x = B.faR.rotation.x = -.3; // 손은 의자 뒤로 묶임
    if (m === 'sithit') { const e = Math.exp(-A.t * 5), s = (A.side ? 1 : -1); B.spine.rotation.x = -.35 * e; B.chest.rotation.y = .35 * e * s; B.head.rotation.y = .9 * e * s; B.head.rotation.x = -.35 * e + .12; B.head.rotation.z = .25 * e * s; }
    else if (m === 'sitdead') { const k = Math.min(1, A.t / .6), e = k * k; B.spine.rotation.x = .45 * e; B.chest.rotation.x = .2 * e; B.head.rotation.x = .95 * e; B.head.rotation.y = .3 * e; B.head.rotation.z = .25 * e; B.chest.rotation.z = .12 * e; }
    else { B.head.rotation.x = .15 + Math.sin(A.t * 7) * .04; B.spine.rotation.x = .1; }
    return; }
  if (m === 'glassesoff') { const t = A.t; const up = t < .55 ? Math.sin(t / .55 * Math.PI / 2) : t < 1.1 ? 1 - (t - .55) / .55 * .45 : t < 1.9 ? .55 : Math.max(0, .55 - (t - 1.9) * 1.2);
    B.uaR.rotation.x = -1.5 * up; B.uaR.rotation.z = .35 * up; B.faR.rotation.x = -2.2 * Math.min(1, up * 1.3); B.head.rotation.x = t < .6 ? -.08 * up : 0; B.head.rotation.y = t > .6 && t < 1.4 ? .12 : 0;
    const gm = c.glassesMesh; if (gm) { if (t > .5 && t < 1.85 && gm.parent !== B.haR) { B.haR.add(gm); gm.position.set(.01, -.1, .05); gm.rotation.set(-1.2, 0, 0); } if (t >= 1.85) gm.visible = false; } }
  else if (m === 'give') { const k = Math.min(1, A.t / .5); B.uaL.rotation.x = -.95 * k; B.faL.rotation.x = -.35 * k; B.spine.rotation.x = .08 * k; }
  else if (m === 'receive') { const k = Math.min(1, A.t / .5); B.uaR.rotation.x = -.85 * k; B.faR.rotation.x = -.4 * k; }
  if (m === 'glassesoff' || m === 'give' || m === 'receive') { if (m !== 'give') { B.uaL.rotation.z = .1; B.faL.rotation.x = -.15; } animDone(c); return; }
  if (m === 'reach') { B.uaR.rotation.x = -1.25; B.uaR.rotation.z = .15; B.faR.rotation.x = -.35; B.spine.rotation.x = .12; B.uaL.rotation.x = -.2; animDone(c); return; }
  if (m === 'pull') { const k = Math.min(1, A.t / .3), y = Math.sin(Math.min(1, A.t / .6) * Math.PI); B.hips.position.y = .92 - .16 * k; B.thL.rotation.z = .42 * k; B.thR.rotation.z = -.42 * k; B.thL.rotation.x = -.35 * k; B.thR.rotation.x = .25 * k; B.shL.rotation.x = .6 * k; B.shR.rotation.x = .35 * k;
    B.spine.rotation.x = -.3 * k * y + .15 * (1 - y); B.spine.rotation.y = -.25 * k; B.uaL.rotation.x = B.uaR.rotation.x = -1.35 + .7 * y; B.uaL.rotation.z = -.3; B.uaR.rotation.z = .3; B.faL.rotation.x = B.faR.rotation.x = -1.1 * y - .2; animDone(c); return; }
  if (m === 'getin') { B.hips.position.y = .78; B.spine.rotation.x = .45; B.thL.rotation.x = -.9; B.shL.rotation.x = 1.1; B.thR.rotation.x = -.3; B.shR.rotation.x = .5; B.head.rotation.x = .3; B.uaL.rotation.x = B.uaR.rotation.x = -.8; animDone(c); return; }
  if (m === 'swim') { A.ph += dt * 5; c.g.rotation.x = 1.35; B.hips.position.y = .3; const s = Math.sin(A.ph); B.uaL.rotation.x = -Math.PI + Math.sin(A.ph) * 1.2; B.uaR.rotation.x = -Math.PI - Math.sin(A.ph) * 1.2; B.thL.rotation.x = s * .4; B.thR.rotation.x = -s * .4; B.neck.rotation.x = -.9; return; }
  // 이동 사이클 (걷기 · 뛰기): 다리를 앞으로 보낼 때 무릎을 굽히고, 디딜 땐 펴요. 발은 땅과 평평하게, 팔은 반대로
  const run = sp > 3.2, sprint = sp > 6; const stride = run ? (sprint ? 3.3 : 2.7) : 1.45; A.ph += dt * (sp < .2 ? 0 : Math.PI * 2 * sp / stride);
  if (sp > .2) { const k = run ? (sprint ? 1 : .85) : clamp(sp / 1.5, .45, 1.1), A1 = (run ? .72 : .4) * k;
    for (const [S_, off] of [['L', 0], ['R', Math.PI]]) { const ph = A.ph + off, sn = Math.sin(ph), cs = Math.cos(ph);
      const th = -sn * A1 - (run ? .12 : .02), knee = (run ? 1.45 : .78) * k * Math.pow(Math.max(0, cs), 1.4) + (run ? .3 : .06) + (sn < 0 ? -sn * .08 : 0);
      B['th' + S_].rotation.x = th; B['sh' + S_].rotation.x = knee; B['ft' + S_].rotation.x = -(th + knee) * .85 + (sn > .6 && !run ? (sn - .6) * .5 : 0); }
    const s = Math.sin(A.ph), aw = (run ? .55 : .42) * k; B.uaL.rotation.x = s * aw; B.uaR.rotation.x = -s * aw; B.uaL.rotation.z = run ? .14 : .07; B.uaR.rotation.z = run ? -.14 : -.07;
    B.faL.rotation.x = run ? -1.35 : -.18 - Math.max(0, -B.uaL.rotation.x) * .5; B.faR.rotation.x = run ? -1.35 : -.18 - Math.max(0, -B.uaR.rotation.x) * .5;
    B.hips.rotation.y = s * (run ? .14 : .1); B.chest.rotation.y = -s * (run ? .2 : .14); B.hips.rotation.z = Math.cos(A.ph) * .035; B.head.rotation.y = s * .03; B.spine.rotation.x = sprint ? .3 : run ? .17 : .04; B.head.rotation.x = run ? -.12 : 0; }
  else { const t = A.t, br = Math.sin(t * 1.9) * .018; B.chest.rotation.x = br; B.spine.rotation.x = .02; B.hips.rotation.z = Math.sin(t * .45 + c.x) * .025; B.thL.rotation.x = -.04; B.shL.rotation.x = .1; B.ftL.rotation.x = -.06; B.thR.rotation.z = -.04; B.thL.rotation.z = .02;
    B.uaL.rotation.z = .1; B.uaR.rotation.z = -.1; B.uaL.rotation.x = .03 + br; B.uaR.rotation.x = .03 - br; B.faL.rotation.x = B.faR.rotation.x = -.18; if (c.fidget) B.head.rotation.y = Math.sin(t * .4 + c.x) * .5; }
  if (m === 'jump' || (c.vy && Math.abs(c.vy) > .5 && !c.onGround)) { B.thL.rotation.x = -.9; B.shL.rotation.x = 1.3; B.thR.rotation.x = -.3; B.shR.rotation.x = .6; B.uaL.rotation.z = .9; B.uaR.rotation.z = -.9; }
  // 윗몸 동작 (걷는 중에도 겹쳐요)
  if (m === 'punch') { const k = A.t / (A.dur || .32), e = k < .4 ? k / .4 : 1 - (k - .4) / .6; const side = A.side ? 'L' : 'R', o = A.side ? 'R' : 'L', sg = A.side ? -1 : 1;
    if (A.kick) { B.thR.rotation.x = -1.6 * e; B.shR.rotation.x = .3 * (1 - e); B.spine.rotation.x = -.25 * e; B.uaL.rotation.z = .6 * e; B.uaR.rotation.z = -.6 * e; }
    else { // 산안드레아스식 펀치: 자세 낮추고 → 살짝 당겼다가 → 허리 돌리며 뻗기 → 가드로 복귀
      const dur = A.dur || .36, q = Math.min(1, A.t / dur); const w = q < .22 ? Math.sin(q / .22 * Math.PI / 2) : Math.max(0, 1 - (q - .22) / .12); const s1 = q < .22 ? 0 : q < .45 ? (q - .22) / .23 : q < .6 ? 1 : Math.max(0, 1 - (q - .6) / .4), e2 = s1 * s1 * (3 - 2 * s1);
      fightStance(B, 1); const inP = sg, inO = -sg; // 오른손 안쪽 = +z
      B['ua' + side].rotation.x = -.55 - .95 * e2 + .15 * w; B['ua' + side].rotation.z = inP * (.38 - .1 * e2); B['fa' + side].rotation.x = -2.15 + 2.0 * e2;
      B['ua' + o].rotation.x = -.6; B['ua' + o].rotation.z = inO * .42; B['fa' + o].rotation.x = -2.25;
      B.chest.rotation.y = sg * (-.22 * w + .55 * e2); B.spine.rotation.x = .14 + .1 * e2; B.head.rotation.y = -B.chest.rotation.y * .7; B.head.rotation.x = -.1;
      B.thL.rotation.x -= .12 * e2; B.ftL.rotation.x = -(B.thL.rotation.x + B.shL.rotation.x); if (c.grab && side === 'R') { B.uaL.rotation.set(-1.35, 0, -.12); B.faL.rotation.x = -.35; } } }
  if (m === 'fight') { fightStance(B, 1); B.uaR.rotation.x = B.uaL.rotation.x = -.6; B.uaR.rotation.z = .42; B.uaL.rotation.z = -.42; B.faR.rotation.x = B.faL.rotation.x = -2.25; B.spine.rotation.x = .14; B.head.rotation.x = -.1; const b = Math.sin(A.t * 6) * .02; B.hips.position.y -= b; }
  if (m === 'guard') { B.uaL.rotation.x = B.uaR.rotation.x = -.9; B.faL.rotation.x = B.faR.rotation.x = -1.7; B.uaL.rotation.z = -.2; B.uaR.rotation.z = .2; B.spine.rotation.x = .1; }
  if (m === 'aim' || m === 'shoot') { const p = A.pitch || 0, two = A.two; B.uaR.rotation.x = -Math.PI / 2 - p; B.uaR.rotation.z = .1; B.faR.rotation.x = 0; B.chest.rotation.y = .12;
    if (two) { B.uaL.rotation.x = -Math.PI / 2 - p + .15; B.uaL.rotation.z = -.55; B.faL.rotation.x = -.35; B.faL.rotation.y = .4; } else { B.uaL.rotation.x = -.15; }
    if (m === 'shoot' && A.t < .08) { B.uaR.rotation.x += .18; if (two) B.uaL.rotation.x += .18; } B.head.rotation.x = p * .6; }
  if (m === 'melee') { const k = A.t / .45, e = k < .35 ? -k / .35 : Math.min(1, (k - .35) / .25); B.uaR.rotation.x = -1.2 - e * 1.4 * -1; B.uaR.rotation.z = .6 - e * .9; B.uaL.rotation.x = -1; B.uaL.rotation.z = -.5; B.chest.rotation.y = e * .7; }
  if (m === 'hit') { const k = Math.max(0, 1 - A.t / .35); B.spine.rotation.x = -.35 * k; B.head.rotation.x = -.4 * k; B.uaL.rotation.z = .7 * k; B.uaR.rotation.z = -.7 * k; }
  if (m === 'cower') { B.hips.position.y = .55; B.thL.rotation.x = B.thR.rotation.x = -1.7; B.shL.rotation.x = B.shR.rotation.x = 2; B.spine.rotation.x = .6; B.uaL.rotation.x = B.uaR.rotation.x = -2.4; B.faL.rotation.x = B.faR.rotation.x = -1.8; }
  if (m === 'hands') { B.uaL.rotation.x = B.uaR.rotation.x = -2.9; B.uaL.rotation.z = .35; B.uaR.rotation.z = -.35; B.faL.rotation.x = B.faR.rotation.x = -.4; }
  if (m === 'talk') { const t = A.t; B.uaL.rotation.x = -.5 + Math.sin(t * 3.1) * .25; B.faL.rotation.x = -1.1; B.uaR.rotation.x = -.3 + Math.sin(t * 2.3 + 1) * .3; B.faR.rotation.x = -.9 + Math.sin(t * 4) * .2; B.head.rotation.y = Math.sin(t * 1.3) * .2; B.head.rotation.x = Math.sin(t * 5) * .04; }
  if (m === 'phone') { B.uaR.rotation.x = -.5; B.uaR.rotation.z = .5; B.faR.rotation.x = -2.3; B.head.rotation.z = -.15; }
  if (m === 'carry') { B.uaL.rotation.x = B.uaR.rotation.x = -.6; B.faL.rotation.x = B.faR.rotation.x = -1.1; }
  if (m === 'hug') { B.uaL.rotation.x = B.uaR.rotation.x = -1.3; B.uaL.rotation.z = -.6; B.uaR.rotation.z = .6; B.faL.rotation.y = .9; B.faR.rotation.y = -.9; }
  if (m === 'sit') { B.thL.rotation.x = B.thR.rotation.x = -1.5; B.shL.rotation.x = B.shR.rotation.x = 1.5; B.hips.position.y = .48; B.uaL.rotation.x = B.uaR.rotation.x = -.4; B.faL.rotation.x = B.faR.rotation.x = -.8; }
  groundFeet(c, m, sp);
}
// 발 붙이기: 발목이 땅(발목 높이)보다 내려가지 않게, 걸을 땐 디딘 발이 땅에 딱 붙게
const _fv = new T.Vector3();
function fightStance(B, k) { B.hips.position.y -= .05 * k; B.thL.rotation.x = -.32 * k; B.shL.rotation.x = .36 * k; B.thR.rotation.x = .22 * k; B.shR.rotation.x = .3 * k; B.thL.rotation.z = .07 * k; B.thR.rotation.z = -.09 * k;
  B.ftL.rotation.x = -(B.thL.rotation.x + B.shL.rotation.x); B.ftR.rotation.x = -(B.thR.rotation.x + B.shR.rotation.x); B.hips.rotation.y = -.25 * k; B.chest.rotation.y = .1 * k; }
// 맞고 밀려나기 · 날아가 쓰러지기 · 일어나기 · 멱살 잡힘 (부드럽게, 벽 통과 없이)
function wallPush(c, r) { for (const o of colNear(c.x, c.z, r + 2)) { if (o.h <= (c.y || 0) + .45 || o.off) continue; if (o.circ) { const dx = c.x - o.cx, dz = c.z - o.cz, d = Math.hypot(dx, dz), m = r + o.r; if (d < m && d > 1e-6) { c.x += dx / d * (m - d); c.z += dz / d * (m - d); } continue; }
  const cx = clamp(c.x, o.x0, o.x1), cz = clamp(c.z, o.z0, o.z1), dx = c.x - cx, dz = c.z - cz, d = Math.hypot(dx, dz); if (d < r && d > 1e-6) { c.x = cx + dx / d * r; c.z = cz + dz / d * r; const nx = dx / d, nz = dz / d, vn = c.vx * nx + c.vz * nz; if (vn < 0) { c.vx -= nx * vn; c.vz -= nz * vn; } } } }
function ragStep(c, dt) { const A = c.an;
  if (c.grabbed) { A.mode = 'hit'; A.sp = 0; animChar(c, dt); placeChar(c); return; }
  if (c.ragT > 0 && c.knock) { // 넘어질 자리 확인: 몸 길이(1.85m)만큼 뒤가 비어 있어야 함 → 아니면 앞으로 쓰러지거나 벽에서 떨어지게
    const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw); const free = (sx, sz) => { const h = rayBlocked(c.x, c.z, c.x + sx * 1.9, c.z + sz * 1.9, .3); return h == null ? 1.9 : h * 1.9; };
    if (!A.fallSet) { A.fallSet = 1; const back = free(fx, fz); A.fall = 1; c.slump = back < 1.85; }
    const sd = 1, room = free(fx * sd, fz * sd); if (!c.slump && room < 1.85) { const need = Math.min(1.85 - room, 4 * dt); c.x -= fx * sd * need; c.z -= fz * sd * need; c.vx -= fx * sd * Math.max(0, c.vx * fx * sd + c.vz * fz * sd); c.vz -= fz * sd * Math.max(0, c.vx * fx * sd + c.vz * fz * sd); } }
  if (c.ragT > 0) { c.ragT -= dt; const f = Math.exp(-dt * (c.y > .05 ? .6 : 4.2)); c.x += c.vx * dt; c.z += c.vz * dt; c.vx *= f; c.vz *= f; wallPush(c, .3);
    if (c.vy || c.y > 0) { c.vy = (c.vy || 0) - 16 * dt; c.y += c.vy * dt; if (c.y <= 0) { c.y = 0; if (c.vy < -3) { sfx('punch', c.x, c.z, .5); FX.dust(c.x, c.z); } c.vy = 0; } }
    A.mode = c.knock ? (c.slump ? 'slump' : 'dead') : 'hit'; A.sp = 0; if (c.ragT <= 0 && c.knock) { c.knock = false; c.getupT = 1.25; A.fall = A.fall || 1; A.fallSet = 0; } animChar(c, dt); placeChar(c); return; }
  c.getupT -= dt; A.mode = c.slump ? 'slumpup' : 'getup'; if (c.getupT <= 0) c.slump = false; A.sp = 0; animChar(c, dt); placeChar(c); }
// 사람이 차를 뚫고 지나가지 않게
function carPush(c) { for (const car of CARS) { if (Math.abs(car.x - c.x) > 7 || Math.abs(car.z - c.z) > 7 || car === c.inCar) continue; for (const [x, z] of carCircles(car)) { const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz), m = car.r + (c.r || .3); if (d < m && d > 1e-4) { c.x += dx / d * (m - d); c.z += dz / d * (m - d); } } } }
function groundFeet(c, m, sp) { if (c.inCar || m === 'drive' || m === 'passenger' || m === 'ride' || m === 'getin' || m === 'sit' || m === 'sithit' || m === 'sitdead' || m === 'sitbound' || m === 'cower' || m === 'dead' || m === 'slump' || m === 'slumpup' || m === 'getup' || (c.vy && Math.abs(c.vy) > .5 && !c.onGround)) return; const B = c.B; c.mesh.updateMatrixWorld(true);
  const y0 = c.g.position.y; let lo = 9; for (const f of [B.ftL, B.ftR]) { f.getWorldPosition(_fv); lo = Math.min(lo, _fv.y - y0); } const want = .048 * c.sc; const d = want - lo; if (sp > 3.2 ? d > 0 : Math.abs(d) > .002) B.hips.position.y += d / c.sc; }

/* ---------- 머리 위 말풍선 (짧은 대사) ---------- */
const BUB = new Map();
function bubble(c, text, sec) { const k = text; let tex = BUB.get(k); if (!tex) { tex = canvasTex(512, 96, (g, w, h) => { g.font = "900 44px 'Noto Sans KR',sans-serif"; const tw = Math.min(w - 10, g.measureText(text).width + 40); g.fillStyle = 'rgba(255,255,255,.92)'; g.strokeStyle = '#000'; g.lineWidth = 4; const x0 = (w - tw) / 2; g.beginPath(); g.roundRect ? g.roundRect(x0, 8, tw, 70, 18) : g.rect(x0, 8, tw, 70); g.fill(); g.stroke(); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 44, w - 30); }); BUB.set(k, tex); }
  if (c.bub) c.g.remove(c.bub); const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); sp.scale.set(2.8, .52, 1); sp.position.y = 2.25 * c.sc; sp.renderOrder = 20; c.g.add(sp); c.bub = sp; c.bubT = sec || 2.4; }
function tickBubble(c, dt) { if (c.bub) { c.bubT -= dt; if (c.bubT <= 0) { c.g.remove(c.bub); c.bub = null; } } }

/* ===================== 행인 (인도를 걸어 다니는 사람들) ===================== */
const PEDS = []; let SPOTT = 0;
const PED_MAX = MOBILE ? 34 : 72, SPOT_MAX = MOBILE ? 30 : 90; let PFRAME = 0;
const PED_LINES = { bump: ['아 뭐야!', '조심 좀 해요!', '어딜 봐요?', '아이씨…', '죄송…'], fear: ['살려줘!!', '꺄아악!', '경찰! 경찰!', '저 사람 미쳤어!', '도망쳐!'], eat: ['건배~!', '사장님 여기 소주 한 병이요!', '와 이거 진짜 맛있다', '오늘 내가 쏜다!', '떡볶이 하나 더요~', '야 2차 가자', '내일 출근 어떡하냐…', '아 배불러'], wait: ['버스 언제 와…', '362번 아직이야?', '아 늦겠다', '여보세요? 응 지금 가는 중'], hello: ['안녕하세요~', '날씨 좋네', '배고프다…', '오늘 야구 하나?', '롯데월드 가자!', '집값 또 올랐대', '선거 누구 찍어?'], fight: ['한판 붙자 이거지?', '너 오늘 끝났어', '덤벼!'] };
// 얼굴 · 체형: 사람마다 다르게
function randomFace(F, old) { const r = (a, b) => rnd(a, b); return { w: r(.9, 1.1), d: r(.94, 1.06), jaw: F ? r(.82, 1.02) : r(.88, 1.22), crown: r(.92, 1.06), chin: r(.5, 1.5), nose: r(.6, 1.5), noseW: r(.8, 1.3), noseLen: r(.8, 1.25), noseY: r(-.02, .02), brow: F ? r(.3, .9) : r(.6, 1.6), cheek: r(0, 1.3), hollow: old ? r(.5, 1.2) : r(0, .4), ear: r(.75, 1.35),
  eyeGap: r(.88, 1.12), eyeS: r(.82, 1.15), eyeH: F ? r(.95, 1.35) : r(.7, 1.15), eyeY: r(-.025, .02), eyeTilt: r(-.12, .14), lid: r(.8, 1.5), dbl: Math.random() < (F ? .6 : .3), browT: F ? r(.7, 1.1) : r(.75, 1.4), browA: r(-.6, .9), browArch: r(.4, 1.5), browY: r(-.015, .02),
  lipW: r(.8, 1.25), lipT: r(.75, 1.35), mouthY: r(-.015, .015), smile: Math.random() < .3, mole: Math.random() < .15 ? (Math.random() < .5 ? -1 : 1) : 0, freckle: Math.random() < .08 }; }
function randomPedSpec() { const female = Math.random() < .5, old = Math.random() < .15, kid = !old && Math.random() < .06;
  const ts = kid ? 'school' : female ? pick(['tee', 'shirt', 'jacket', 'dress', 'hoodie', 'long']) : pick(['tee', 'tee', 'shirt', 'jacket', 'hoodie', 'suit', 'tank', 'long']);
  const top = ts === 'suit' ? pick([0x1d1d1d, 0x2b2f3a, 0x3a3a3a, 0x4a4f5a]) : pick(CLOTH);
  return { female, kid, old, topStyle: ts, top, check: ts === 'shirt' && Math.random() < .4, print: ts === 'tee' && Math.random() < .35 ? pick(['SEOUL', '잠실', 'BLIP', 'NY', '1988', 'LOVE', '★']) : null,
    inner: pick([0xeeeeee, 0x222222, 0x8a8a8a]), leather: ts === 'jacket' && Math.random() < .4, tie: pick([0x8a1c1c, 0x1d3557, 0x2f4f2f, 0x555555]), pants: ts === 'suit' ? top : pick(PANTS), slacks: ts === 'suit', shorts: !female && ts === 'tank' && Math.random() < .5,
    skin: pick(SKIN.slice(0, 5)), hair: old ? pick([0x9a9a9a, 0xcfcfcf, 0x6a6a6a]) : pick(HAIRC), hairStyle: female ? pick(['long', 'pony', 'short', 'long', 'side']) : pick(['short', 'buzz', 'side', 'short', 'bald']),
    hat: Math.random() < .14 ? pick(['cap', 'beanie', 'fedora']) : null, hatC: pick(CLOTH), glasses: Math.random() < .18 ? pick([true, 0x6b5a3a, 0x222222]) : null, beard: !female && Math.random() < .18 ? pick(['mustache', 'goatee', 'full']) : null,
    fat: Math.random() < .25 ? rnd(.3, 1.1) : Math.random() < .2 ? 0 : rnd(0, .2), muscle: !female && Math.random() < .2 ? rnd(.3, .9) : 0, h: female ? rnd(.92, 1.03) : rnd(.95, 1.09), shW: female ? rnd(.9, 1.04) : rnd(.92, 1.12), hipW: female ? rnd(.95, 1.12) : rnd(.9, 1.06), chest: rnd(.92, 1.08), bust: rnd(.6, 1.4),
    face: randomFace(female, old), lip: pick(['#b5484f', '#c2525a', '#9e3b4a', '#d06a6a', '#a8565c']), makeup: female && Math.random() < .4 ? pick(['#8a5a6a', '#6a5a8a', '#9a6a4a']) : null, eye: pick(['#2a1a10', '#3a2414', '#1d120a', '#4a3020']), shoes: pick([0x1c1c1c, 0xeeeeee, 0x5a3a22, 0x3a3a3a]), sneaker: Math.random() < .3, sneakerC: pick(['#c0392b', '#2e86de', '#27ae60']) }; }
// 인도 위치: 간선 e의 s(0~L) 지점, 쪽 side(±1)
function walkPos(e, s, side) { const r = e.r, off = r.w / 2 + 2.2; const nx = -e.dz, nz = e.dx; return [e.a.x + e.dx * s + nx * off * side, e.a.z + e.dz * s + nz * off * side]; }
function spawnPed(px, pz, near) {
  // 플레이어 근처(보이지 않을 만큼 떨어진) 인도 위에
  for (let tries = 0; tries < 12; tries++) { const e = MAP.edges[Math.floor(Math.random() * MAP.edges.length)]; if (e.r.name === '올림픽대교' || e.r.name === '송파대로' && e.a.z < -560) continue; const s = rnd(0, e.L), side = Math.random() < .5 ? 1 : -1; const [x, z] = walkPos(e, s, side);
    const d = Math.hypot(x - px, z - pz); if (d < (near ? 18 : 55) || d > (near ? 110 : 150)) continue; if (isWater(x, z) || roadAt(x, z)) continue;
    const c = makeChar(pedSpec()); Object.assign(c, { x, z, ped: true, e, s, side, dir: Math.random() < .5 ? 1 : -1, sp0: rnd(1.1, 1.6), st: 'walk', fear: 0, aggro: Math.random() < .25 && !c.spec.female && !c.spec.kid, fidget: true, money: rint(1, 40) * 1000 });
    c.yaw = 0; PEDS.push(c); return c; }
  return null;
}
function pedAI(c, dt, P) {
  const A = c.an; tickBubble(c, dt);
  if (c.dead) { A.mode = 'dead'; animChar(c, dt); c.deadT = (c.deadT || 0) + dt; return; }
  if (c.ragT > 0 || c.getupT > 0 || c.grabbed) { ragStep(c, dt); return; }
  let tx = null, tz = null, spd = c.sp0;
  if (c.st === 'walk') { c.s += c.dir * spd * dt; if (c.s < 0 || c.s > c.e.L) { // 교차로: 다음 길 고르기 (같은 쪽 인도 유지)
      const n = c.s < 0 ? c.e.a : c.e.b; const opts = n.e.filter(e => e !== c.e && e.r.name !== '올림픽대교'); const ne = opts.length ? pick(opts) : c.e;
      if (ne === c.e) { c.dir *= -1; c.s = clamp(c.s, 0, c.e.L); } else { c.e = ne; c.dir = ne.a === n ? 1 : -1; c.s = c.dir > 0 ? 0 : ne.L; } }
    [tx, tz] = walkPos(c.e, c.s + c.dir * 1.5, c.side); if (Math.random() < dt * .02) { c.st = 'idle'; c.idleT = rnd(2, 6); } }
  else if (c.st === 'idle') { c.idleT -= dt; spd = 0; A.mode = c.phoneIdle ? 'phone' : 'idle'; if (c.idleT <= 0) c.st = 'walk'; }
  else if (c.st === 'spot') { spd = 0; if (Math.random() < dt * .03 && !c.bub && Math.hypot(P.x - c.x, P.z - c.z) < 30) { bubble(c, pick(c.spotMode === 'sit' ? PED_LINES.eat : c.spotMode === 'phone' ? PED_LINES.wait : PED_LINES.hello)); sfx('babble', c.x, c.z, .3, c.spec.female ? 1.5 : 1); } if (c.spotMode === 'talk' && c.spot.yaw != null) c.yaw = c.spot.yaw; }
  else if (c.st === 'flee') { spd = 6.2; c.fear -= dt; const ax = c.x - c.threatX, az = c.z - c.threatZ, d = Math.hypot(ax, az) || 1; tx = c.x + ax / d * 5; tz = c.z + az / d * 5; if (c.fear <= 0) { if (c.e) c.st = 'walk'; else c.fear = 8; } }
  else if (c.st === 'cower') { spd = 0; A.mode = 'cower'; c.fear -= dt; if (c.fear <= 0) c.st = 'flee', c.fear = 6; }
  else if (c.st === 'fight') { const d = Math.hypot(P.x - c.x, P.z - c.z); if (P.dead || P.inCar || d > 25) { c.st = 'walk'; } else if (d > 1.3) { tx = P.x; tz = P.z; spd = 4.5; } else { spd = 0; c.yaw = Math.atan2(P.x - c.x, P.z - c.z); c.atkT = (c.atkT || 0) - dt; if (c.atkT <= 0) { c.atkT = rnd(.7, 1.2); A.mode = 'punch'; A.t = 0; A.side = (A.side + 1) % 2; A.kick = false; setTimeout(() => { if (!c.dead && Math.hypot(P.x - c.x, P.z - c.z) < 1.6) hurtPlayer(rint(4, 8), c, 'fist'); }, 120); } } }
  if (tx != null) { const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz); if (d > .05) { const ty = Math.atan2(dx, dz); c.yaw += wrapA(ty - c.yaw) * Math.min(1, dt * 8); c.x += Math.sin(c.yaw) * spd * dt; c.z += Math.cos(c.yaw) * spd * dt; } }
  A.sp = tx != null ? spd : 0; if (A.mode !== 'punch' || A.t > .35) A.mode = c.st === 'cower' ? 'cower' : c.st === 'spot' ? c.spotMode : (c.st === 'idle' && c.phoneIdle) ? 'phone' : 'idle';
  // 충돌 (건물 · 나무 · 플레이어)
  if (c.st !== 'spot') { pushOut(c, c.r, 0); carPush(c); } if (!P.inCar && !P.dead) { const dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz); if (d < .75 && d > 1e-4) { c.x += dx / d * (.75 - d) * .6; c.z += dz / d * (.75 - d) * .6; if (P.sp > 3 && !c.bumpT) { c.bumpT = 2; bubble(c, pick(PED_LINES.bump)); sfx('grunt', c.x, c.z, .5, c.spec.female ? 1.8 : 1); } } }
  if (c.bumpT) c.bumpT = Math.max(0, c.bumpT - dt);
  if (isWater(c.x, c.z)) { c.y = WATER_Y - .9; A.mode = 'swim'; } else c.y = 0;
  animChar(c, dt); placeChar(c);
}
// 겁주기: 총소리 · 폭발 · 사고 근처 행인들이 도망가요
function scare(x, z, r, cause) { for (const c of PEDS) { if (c.dead || c.mission) continue; const d = Math.hypot(c.x - x, c.z - z); if (d > r) continue; if (c.st === 'fight' && cause !== 'gun') continue; c.threatX = x; c.threatZ = z;
  if (c.st !== 'flee' && c.st !== 'cower') { if (Math.random() < .2 && d < 12) { c.st = 'cower'; c.fear = rnd(2, 4); } else { c.st = 'flee'; c.fear = rnd(6, 12); } if (Math.random() < .5) { bubble(c, pick(PED_LINES.fear)); sfx('scream', c.x, c.z, .6, c.spec.female ? 1.6 : 1); } } } }
function updatePeds(dt, P) { PFRAME++;
  for (let i = PEDS.length - 1; i >= 0; i--) { const c = PEDS[i]; const d = Math.hypot(c.x - P.x, c.z - P.z); if (c.gone || (!c.mission && (d > 190 || (c.dead && (c.deadT > 40 || d > 90))))) { removeChar(c); PEDS.splice(i, 1); continue; }
    if (d > 110 && !c.mission) { c.g.visible = false; continue; } c.g.visible = true; if (c.spot && c.st === 'spot' && d > 35 && (PFRAME + i) % 4) continue; if (c.mission && c.ai) c.ai(c, dt, P); else pedAI(c, dt, P); }
  const want = GAME.cut ? 0 : PED_MAX; let walkers = 0, spots = 0; for (const c of PEDS) { if (c.mission) continue; if (c.spot) spots++; else walkers++; }
  if (walkers < want) { const n = walkers < want * .5 ? 4 : 1; for (let i = 0; i < n; i++) spawnPed(P.x, P.z, walkers < want * .5); }
  // 자리에 머무는 사람들 (정류장 · 테이블 · 포장마차 · 가게 앞)
  SPOTT = (SPOTT || 0) - 1; if (SPOTT <= 0 && MAP.spots) { SPOTT = 10; for (const s of MAP.spots) { const d = Math.abs(s.x - P.x) + Math.abs(s.z - P.z); if (s.c && s.c !== 1 && s.c.gone) s.c = 1; if (d > 170) { s.c = null; continue; } if (s.c || d > 120 || GAME.cut || spots >= SPOT_MAX) continue; if (Math.random() > s.p) { s.c = 1; continue; } if (d < 40 && Math.abs(s.x - P.x) + Math.abs(s.z - P.z) < 25) continue;
    if (s.blocked == null) s.blocked = !s.inside && colNear(s.x, s.z, 1).some(o => !o.circ && !o.off && o.h > .25 && s.x > o.x0 - .25 && s.x < o.x1 + .25 && s.z > o.z0 - .25 && s.z < o.z1 + .25); if (s.blocked) continue;
    const c = makeChar(pedSpec()); Object.assign(c, { x: s.x, z: s.z, yaw: s.yaw, ped: true, st: 'spot', spot: s, spotMode: s.mode, fidget: s.mode !== 'sit', aggro: false, money: rint(1, 30) * 1000, sp0: 1.3 }); c.an.mode = s.mode; c.an.t = Math.random() * 5; placeChar(c); PEDS.push(c); s.c = c; spots++; } }
}
