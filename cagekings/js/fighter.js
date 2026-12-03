// 선수: 움직임 · 기술 · 방어 · 맞기 · 데미지 · 스태미나 · 다운 (사람 · AI 공통)
(function () {
const T = THREE, { M, POSES, STANCE, sample, lerp, add, mirror, clone, Z, sm } = MOVES;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const _v = new T.Vector3(), _w = new T.Vector3();
const MIR = {}; // 사우스포용 뒤집은 자세 캐시
const mirKeys = (m) => MIR[m.name] || (MIR[m.name] = m.keys.map(([t, p]) => [t, mirror(p)]));
const MSTANCE = mirror(STANCE);
const _s = new THREE.Vector3();
// 선분 a-b 와 점 p 거리
function segDist(a, b, p) { _s.subVectors(b, a); const l = _s.lengthSq(); let t = l > 1e-8 ? ((p.x - a.x) * _s.x + (p.y - a.y) * _s.y + (p.z - a.z) * _s.z) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const x = a.x + _s.x * t - p.x, y = a.y + _s.y * t - p.y, z = a.z + _s.z * t - p.z; return Math.sqrt(x * x + y * y + z * z); }
const mp = (p, south) => south ? (p.__m || (p.__m = mirror(p))) : p;

// 스타일별 기본 능력치 (0~100)
const STYLE = {
  boxer:     { name: '복서',       striking: 88, kicking: 45, power: 78, speed: 82, chin: 75, cardio: 78, wrestling: 45, tdd: 60, bjj: 35, judo: 35 },
  kick:      { name: '킥복서',     striking: 76, kicking: 88, power: 76, speed: 76, chin: 70, cardio: 74, wrestling: 42, tdd: 58, bjj: 35, judo: 35 },
  taekwondo: { name: '태권도',     striking: 62, kicking: 94, power: 70, speed: 88, chin: 62, cardio: 80, wrestling: 35, tdd: 48, bjj: 32, judo: 30 },
  wrestler:  { name: '레슬러',     striking: 56, kicking: 45, power: 80, speed: 68, chin: 80, cardio: 86, wrestling: 92, tdd: 88, bjj: 60, judo: 62 },
  judo:      { name: '유도가',     striking: 55, kicking: 45, power: 78, speed: 70, chin: 74, cardio: 78, wrestling: 72, tdd: 80, bjj: 66, judo: 94 },
  bjj:       { name: '주짓떼로',   striking: 52, kicking: 46, power: 66, speed: 70, chin: 70, cardio: 80, wrestling: 66, tdd: 62, bjj: 95, judo: 60 },
  mma:       { name: '올라운더',   striking: 74, kicking: 72, power: 74, speed: 74, chin: 74, cardio: 78, wrestling: 72, tdd: 72, bjj: 70, judo: 62 },
};

class Fighter {
  constructor(scene, info, opts = {}) {
    this.info = info; this.st = Object.assign({}, info.stats);
    this.c = FMODEL.makeFighter(scene, info.look, info.seed);
    this.isPlayer = !!opts.player; this.name = info.name;
    this.x = 0; this.z = 0; this.yaw = 0; this.vx = 0; this.vz = 0;
    this.south = info.stance === 'south';
    this.state = 'stand'; this.stT = 0;
    this.move = null; this.queue = null;
    this.defW = { block: 0, slipL: 0, slipR: 0, duck: 0 }; this.defWant = null;
    this.react = { head: 0, body: 0, leg: 0, side: 1 };
    this.hp = { head: 100, body: 100, leg: 100 }; this.stam = 100; this.stamMax = 100;
    this.walkPh = 0; this.stepAmt = 0; this.dash = 0;
    this.pose = Z(); this._p2 = Z(); this._p3 = Z();
    this.stats = { landed: 0, thrown: 0, sig: 0, kd: 0, td: 0, tdA: 0, ctrl: 0, subA: 0, dmgDealt: 0, dmgTaken: 0 };
    this.downT = 0; this.downs = 0; this.ko = false; this.mouthRed = 0;
    this.ground = null; // 그라운드 상태 (ground.js)
    this.onEvent = null;
  }
  get stance() { return this.south ? MSTANCE : STANCE; }
  // 이 선수가 지금 기술을 쓸 수 있나
  canAct() { return this.state === 'stand' && !this.ground && !this.move && this.stam > 4; }
  // ---- 기술 시작 ----
  attack(name) {
    const m = M[name]; if (!m) return false;
    if (this.state !== 'stand' || this.ground) return false;
    if (this.move) { if (this.move.t > this.move.def.dur * .55 && !this.queue) this.queue = name; return false; } // 콤보 예약
    if (this.stam < m.st * .6) { this.onEvent && this.onEvent('tired', this); return false; }
    const spd = .75 + this.st.speed / 200 + (this.stam / 100) * .1; // 빠른 선수일수록
    this.move = { def: m, t: 0, hit: false, spd: spd * (m.kind === 'kick' ? (.7 + this.st.kicking / 300) : 1), keys: this.south ? mirKeys(m) : m.keys };
    this.stam -= m.st * (1.15 - this.st.cardio / 400);
    this.stats.thrown++;
    for (const k in this.defW) this.defW[k] *= .3;
    this.onEvent && this.onEvent('swing', this, m);
    return true;
  }
  // ---- 매 프레임 ----
  update(dt, opp, ctl, arena) {
    this.stT += dt;
    const S = this.state;
    // 스태미나 회복
    const regen = (this.move ? 0 : this.defWant === 'block' ? 4 : 9) * (.5 + this.st.cardio / 200) * (.55 + this.hp.body / 220);
    this.stam = clamp(this.stam + regen * dt, 0, this.stamMax);
    // 맞은 반응 줄어들기
    for (const k of ['head', 'body', 'leg']) this.react[k] = Math.max(0, this.react[k] - dt * 4.5);
    this.mouthRed = Math.max(0, this.mouthRed - dt);
    if (this.ground) { /* 그래플링: ground.js 가 위치 · 자세를 정함 */ }
    else if (S === 'stand') this.standUpdate(dt, opp, ctl, arena);
    else if (S === 'stun') { this.stT < 1.4 ? this.standUpdate(dt, opp, { mx: (Math.sin(this.stT * 5) * .4), mz: -.3 }, arena, true) : (this.state = 'stand'); }
    else if (S === 'down') this.downUpdate(dt, opp, arena);
    else if (S === 'ko' || S === 'win' || S === 'idle') { /* 자세 고정 */ }
    this.compose(dt, opp);
    this.place(arena);
  }
  standUpdate(dt, opp, ctl, arena, stunned) {
    // 상대를 바라봄 (락온)
    if (opp) { const want = Math.atan2(opp.x - this.x, opp.z - this.z); let d = want - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * (this.move ? 3 : 9)); }
    // 이동 (앞 · 뒤 · 옆) — 상대 기준
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rx = -fz, rz = fx; // rx: 오른쪽
    let mx = ctl.mx || 0, mz = ctl.mz || 0; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
    const legF = .55 + this.hp.leg / 220;
    let sp = (1.35 + this.st.speed / 140) * legF * (stunned ? .45 : 1) * (this.move ? .35 : 1) * (this.defWant === 'block' ? .7 : 1);
    if (ctl.dash && !this.move && this.stam > 8 && this.dash <= 0) { this.dash = .22; this.stam -= 4; }
    if (this.dash > 0) { this.dash -= dt; sp *= 2.6; }
    const tvx = (fx * mz + rx * mx) * sp, tvz = (fz * mz + rz * mx) * sp;
    const k = Math.min(1, dt * 12); this.vx += (tvx - this.vx) * k; this.vz += (tvz - this.vz) * k;
    this.x += this.vx * dt; this.z += this.vz * dt;
    this.stepAmt += ((Math.hypot(this.vx, this.vz) > .2 ? 1 : 0) - this.stepAmt) * Math.min(1, dt * 8);
    this.walkPh += dt * (5 + Math.hypot(this.vx, this.vz) * 4);
    // 방어 자세
    const want = stunned ? null : (this.move ? null : ctl.def || null);
    this.defWant = want;
    for (const kk in this.defW) this.defW[kk] += ((want === kk ? 1 : 0) - this.defW[kk]) * Math.min(1, dt * (kk === 'block' ? 16 : 11));
    if (want && want !== 'block') this.stam -= dt * 2.5;
    // 스탠스 바꾸기
    if (ctl.switchStance && !this.move) this.south = !this.south;
    // 기술 진행
    if (this.move) {
      const m = this.move; m.t += dt * m.spd;
      if (!m.hit && m.t >= m.def.active[0] && m.t <= m.def.active[1] + .02 && opp) this.tryHit(opp);
      if (m.def.rf && m.t < m.def.active[1]) { }
      if (m.t >= m.def.dur) { this.move = null; if (this.queue) { const q = this.queue; this.queue = null; this.attack(q); } }
    }
  }
  // ---- 맞히기 판정: 때리는 부위 끝이 상대 몸 부위 구 안에 들어가는지 ----
  tryHit(opp) {
    const m = this.move, d = m.def;
    if (opp.state === 'down' || opp.state === 'ko' || opp.ground) return;
    let limb = d.limb[0]; if (this.south) limb = limb.endsWith('L') ? limb.slice(0, -1) + 'R' : limb.endsWith('R') ? limb.slice(0, -1) + 'L' : limb;
    const bone = this.c.B[limb]; _v.set(d.limb[1][0], d.limb[1][1], d.limb[1][2]); bone.localToWorld(_v);
    bone.getWorldPosition(_w); // 때리는 부위의 관절 (손목 · 발목 · 무릎 · 팔꿈치)
    // 지난 프레임 끝점 → 지금 끝점 (빠른 주먹이 뚫고 지나가지 않게) + 관절 → 끝 (훅처럼 팔뚝으로 맞는 것)
    const prev = m.prev || _v; const zones = opp.hurtZones();
    const want = d.zone === 'chin' ? 'head' : d.zone, late = m.t > (d.active[0] + d.active[1]) / 2; let best = null;
    for (const z of zones) {
      const d1 = segDist(prev, _v, z.p), d2 = segDist(_w, _v, z.p), dt = _v.distanceTo(z.p);
      // 노린 곳은 휘두른 궤적 전체로, 다른 곳은 끝이 직접 닿을 때만
      const dist = z.k === want ? Math.min(d1, d2 + .03) : dt + .04;
      const sc = dist - z.r - (z.k === want ? .1 : 0);
      const tol = z.k === want ? (d.kind === 'kick' ? .17 : .07) : .02; // 노린 곳은 조금 너그럽게 (다리는 길어서 더)
      if ((z.k === want || late) && dist < z.r + tol && (!best || sc < best.sc)) best = { z, dist, sc };
    }
    m.prev = (m.prev || new T.Vector3()).copy(_v);
    if (!best) return;
    m.hit = true;
    opp.takeHit(this, d, best.z.k, _v.clone());
  }
  hurtZones() {
    const B = this.c.B, out = this._zones || (this._zones = [{ k: 'head', p: new T.Vector3(), r: .14 }, { k: 'body', p: new T.Vector3(), r: .2 }, { k: 'body', p: new T.Vector3(), r: .19 }, { k: 'leg', p: new T.Vector3(), r: .11 }, { k: 'leg', p: new T.Vector3(), r: .11 }, { k: 'leg', p: new T.Vector3(), r: .1 }, { k: 'leg', p: new T.Vector3(), r: .1 }]);
    out[0].p.set(0, .1, .02); B.head.localToWorld(out[0].p);
    out[1].p.set(0, .08, .04); B.chest.localToWorld(out[1].p);
    out[2].p.set(0, .02, .05); B.spine.localToWorld(out[2].p);
    out[3].p.set(0, -.2, 0); B.thL.localToWorld(out[3].p); out[4].p.set(0, -.2, 0); B.thR.localToWorld(out[4].p);
    out[5].p.set(0, -.15, 0); B.shL.localToWorld(out[5].p); out[6].p.set(0, -.15, 0); B.shR.localToWorld(out[6].p);
    return out;
  }
  // ---- 맞음 ----
  takeHit(att, d, zone, at) {
    const blockW = this.defW.block;
    // 정면에서 온 머리 · 몸통 공격은 가드로 막힘 (다리 · 뒤돌려차기는 못 막음)
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), toA = Math.atan2(att.x - this.x, att.z - this.z), front = Math.cos(toA - this.yaw) > .3;
    const blocked = blockW > .55 && front && (zone === 'head' || (zone === 'body' && d.kind !== 'kick' && Math.random() < .6)) && !(d.name === 'lupper' || d.name === 'rupper') ;
    const counter = this.move && this.move.t < this.move.def.active[1] ? 1.35 : 1; // 공격하다 맞으면 더 아픔
    const power = (.55 + att.st.power / 140) * (.5 + att.stam / 200) * (d.kind === 'kick' ? (.6 + att.st.kicking / 200) : (.6 + att.st.striking / 200));
    let dmg = .5 * d.dmg * power * counter * (.85 + Math.random() * .3) * (zone === 'head' && d.zone === 'chin' ? 1.25 : 1);
    if (blocked) { dmg *= .12; this.stam -= d.dmg * .5; att.onEvent && att.onEvent('blocked', att, d, this, at); this.react.head = Math.max(this.react.head, .25); this.push(att, .15 + (d.push || 0) * .5); return; }
    att.stats.landed++; if (dmg > 2.5) att.stats.sig++; this.lastHit = d.label;
    att.stats.dmgDealt += dmg; this.stats.dmgTaken += dmg;
    const R = this.react; R.side = Math.random() < .5 ? -1 : 1;
    if (zone === 'head') { this.hp.head -= dmg * (1.3 - this.st.chin / 250); R.head = Math.min(1.2, .4 + dmg / 14); this.mouthRed = 1; }
    else if (zone === 'body') { this.hp.body = Math.max(-20, this.hp.body - dmg); R.body = Math.min(1.2, .35 + dmg / 14); this.stam -= dmg * .6; }
    else { this.hp.leg = Math.max(-20, this.hp.leg - dmg * 1.1); R.leg = Math.min(1.2, .4 + dmg / 12); }
    if (this.move && Math.random() < .6) this.move = null; // 맞으면 공격이 끊김
    this.push(att, .1 + dmg * .012 + (d.push || 0));
    // 다운 · KO 판정
    const chin = this.st.chin;
    let kd = false, ko = false;
    if (zone === 'head') {
      const h = this.hp.head, glass = 1.35 - chin / 140;
      if (h <= 0) { ko = Math.random() < .5 + (-h) / 30; kd = !ko; }
      else {
        let ch = 0;
        if (h < 45 && dmg > 4) ch = (dmg / 14) * (1 - h / 45) * glass;          // 데미지가 쌓였을 때
        if (counter > 1 && dmg > 8) ch += .12 * glass;                         // 깔끔한 카운터 (한 방)
        if (d.dmg >= 15 && dmg > 9) ch += .1 * glass;                          // 하이킥 · 뒤돌려차기 같은 큰 기술
        kd = Math.random() < ch;
      }
      if (kd && (this.downs >= 2 || h < 8) && Math.random() < .55) ko = true;
    } else if (zone === 'body' && this.hp.body < 30 && dmg > 5 && Math.random() < .3) kd = true; // 간 맞고 주저앉음
    else if (zone === 'leg' && this.hp.leg < 25 && dmg > 4 && Math.random() < .35) kd = true;    // 다리 풀려서 넘어짐
    att.onEvent && att.onEvent('hit', att, d, this, at, dmg, zone, counter > 1);
    if (ko) return this.knockOut(att);
    if (kd) return this.knockDown(att, zone);
    if (zone === 'head' && dmg > 5 && this.hp.head < 55 && Math.random() < .35) { this.state = 'stun'; this.stT = 0; this.onEvent && this.onEvent('stun', this); }
  }
  // 그래플링 중 직접 맞음 (파운딩 · 클린치)
  takeHitRaw(att, d, zone) {
    if (this.state === 'ko') return;
    const power = (.55 + att.st.power / 140) * (.5 + att.stam / 200) * (.6 + att.st.striking / 200);
    const dmg = .5 * d.dmg * power * (.85 + Math.random() * .3);
    att.stats.landed++; if (dmg > 2.5) att.stats.sig++; att.stats.dmgDealt += dmg; this.stats.dmgTaken += dmg; this.lastHit = d.label;
    if (zone === 'head') { this.hp.head -= dmg * (1.3 - this.st.chin / 250); this.react.head = Math.min(1, .4 + dmg / 14); this.mouthRed = 1; }
    else if (zone === 'body') { this.hp.body = Math.max(-20, this.hp.body - dmg); this.react.body = Math.min(1, .35 + dmg / 14); this.stam -= dmg * .6; }
    const at = new T.Vector3(0, .1, .05); this.c.B.head.localToWorld(at);
    att.onEvent && att.onEvent('hit', att, d, this, at, dmg, zone, false);
    if (this.hp.head <= 0) this.knockOutTKO(att);
  }
  knockOutTKO(att) { if (this.state === 'ko' || this.stopped) return; this.stopped = true; att.stats.kd++; this.onEvent && this.onEvent('tko', this, att); }
  tapped(att, name) { if (this.stopped) return; this.stopped = true; this.onEvent && this.onEvent('sub', this, att, name); }
  push(att, amt) { const dx = this.x - att.x, dz = this.z - att.z, d = Math.hypot(dx, dz) || 1; this.vx += dx / d * amt * 6; this.vz += dz / d * amt * 6; }
  knockDown(att, zone) {
    this._kf = clone(this.pose); this.state = 'down'; this.stT = 0; this.move = null; this.downs++; att.stats.kd++;
    this.downT = 2.4 + Math.random() * 1.6 + (100 - Math.max(0, this.hp.head)) / 60;
    this.downZone = zone; this.onEvent && this.onEvent('down', this, att);
  }
  knockOut(att) { this._kf = clone(this.pose); this.state = 'ko'; this.stT = 0; this.move = null; this.ko = true; att.stats.kd++; this.onEvent && this.onEvent('ko', this, att); }
  downUpdate(dt, opp) {
    this.vx *= .9; this.vz *= .9; this.x += this.vx * dt; this.z += this.vz * dt;
    if (this.stT > this.downT) { this.state = 'stand'; this.stT = 0; this.hp.head = Math.max(this.hp.head, 18); this.onEvent && this.onEvent('up', this); }
  }
  // ---- 자세 만들기 ----
  compose(dt, opp) {
    const S = this.state, base = this.stance;
    let p = this.pose;
    if (S === 'ko' || S === 'down') {
      const kf = this._kf || base;
      if (S === 'ko') lerp(kf, POSES.KO, sm(Math.min(1, this.stT / .6)), p);
      else if (this.stT < this.downT - .8) lerp(kf, POSES.DOWN, sm(Math.min(1, this.stT / .5)), p);
      else lerp(POSES.DOWN, POSES.SITUP, sm(Math.min(1, (this.stT - (this.downT - .8)) / .6)), p);
      this._from = clone(p);
      return;
    }
    if (S === 'win') { lerp(this._from || base, mp(POSES.WIN, this.south), Math.min(1, this.stT / .6), p); return; }
    if (this.ground) { p = this.pose = this.ground.pose(this) || p; return; }
    // 일어날 때 부드럽게
    if (this._from && this.stT < .45 && S === 'stand') { lerp(this._from, base, this.stT / .45, p); return; }
    this._from = null;
    // 기본 자세 + 발 움직임
    lerp(base, base, 0, p);
    if (this.stepAmt > .02) { const s = Math.sin(this.walkPh), a = this.stepAmt * .13; p.thL[0] += s * a; p.thR[0] -= s * a; p.shL[0] += Math.max(0, -s) * a * 2; p.shR[0] += Math.max(0, s) * a * 2; p.hy += -Math.abs(Math.cos(this.walkPh)) * .02 * this.stepAmt; }
    else { const b = Math.sin(this.stT * 3.2); p.hy += b * .012; p.chest[0] += b * .02; } // 제자리 바운스
    if (S === 'stun') { lerp(p, mp(POSES.STUN, this.south), .8, p); p.spine[2] += Math.sin(this.stT * 4) * .12; p.head[2] += Math.sin(this.stT * 3 + 1) * .2; }
    // 방어
    const W = this.defW;
    if (W.block > .01) lerp(p, mp(POSES.GUARD_HIGH, this.south), W.block, p);
    if (W.slipL > .01) lerp(p, mp(POSES.SLIP_L, false), W.slipL, p);
    if (W.slipR > .01) lerp(p, mp(POSES.SLIP_R, false), W.slipR, p);
    if (W.duck > .01) lerp(p, mp(POSES.DUCK, this.south), W.duck, p);
    // 기술
    if (this.move) { sample(this.move.keys, this.move.t, this._p2); const w = Math.min(1, this.move.t / .04); lerp(p, this._p2, w, p); }
    // 맞은 반응 (더하기)
    const R = this.react;
    if (R.head > .01) { const h = POSES.HIT_HEAD, k = R.head * Math.sin(Math.min(1, R.head) * Math.PI * .5); for (const b of ['head', 'neck', 'chest', 'spine']) { p[b][0] += h[b][0] * k; p[b][1] += h[b][1] * k * R.side; } }
    if (R.body > .01) { const h = POSES.HIT_BODY, k = R.body; for (const b of ['spine', 'chest', 'head', 'uaL', 'uaR']) p[b][0] += h[b][0] * k; p.hy += h.hy * k; }
    if (R.leg > .01) { const k = R.leg; const L = this.south ? 'R' : 'L'; p['th' + L][0] += .2 * k; p['sh' + L][0] += .5 * k; p.hy -= .06 * k; p.spine[2] += .15 * k; }
  }
  // 모델 위치 · 방향 (+ 기술의 몸 이동)
  place(arena) {
    const p = this.pose, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const ox = fx * (p.rf || 0) + fz * (p.rs || 0), oz = fz * (p.rf || 0) - fx * (p.rs || 0);
    const g = this.c.g; g.position.set(this.x + ox, (arena ? arena.STAGE : 0) + (p.ly || 0), this.z + oz);
    g.rotation.set(p.rx || 0, this.yaw + (p.ry || 0), p.rz || 0, 'YXZ');
    POSE.applyPose(this.c, p, !this.ground);
  }
  // 케이지 · 상대와 겹치지 않게
  static separate(a, b, AP) {
    for (const f of [a, b]) { const r = Math.hypot(f.x, f.z), lim = AP - .42; if (r > lim) { f.x *= lim / r; f.z *= lim / r; } }
    if (a.ground || b.ground) return;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = .78;
    if (d < m && d > 1e-4) { const push = (m - d) / 2; a.x -= dx / d * push; a.z -= dz / d * push; b.x += dx / d * push; b.z += dz / d * push; }
  }
  // 눈 위치 (1인칭 카메라)
  eye(out) { const B = this.c.B; out.set(0, .11, .13); B.head.localToWorld(out); return out; }
  hideHead(h) { this.c.B.head.scale.setScalar(h ? .001 : 1); }
}
window.FIGHT = { Fighter, STYLE };
})();
