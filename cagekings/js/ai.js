// 상대 AI: 스타일별 거리 · 기술 선택 · 방어 · 그래플링 시도
(function () {
const PLAN = {
  boxer:     { range: .95, combos: [['jab', 'cross'], ['jab', 'jab', 'cross'], ['jab', 'cross', 'lhook'], ['lbody', 'lhook'], ['cross', 'lhook', 'cross'], ['jab', 'rupper'], ['overhand'], ['lhook', 'rhook']], block: .55, slip: .45, td: 0 },
  kick:      { range: 1.25, combos: [['jab', 'cross', 'lowkick'], ['bodykick'], ['lowkick'], ['jab', 'headkick'], ['teep'], ['knee'], ['cross', 'lhook', 'lowkick'], ['spinkick']], block: .55, slip: .2, td: .03 },
  taekwondo: { range: 1.45, combos: [['sidekick'], ['headkick'], ['spinkick'], ['axekick'], ['teep', 'headkick'], ['bodykick', 'headkick'], ['jab', 'sidekick']], block: .35, slip: .25, td: 0 },
  wrestler:  { range: 1.0, combos: [['jab', 'cross'], ['overhand'], ['jab', 'TD'], ['TD'], ['cross', 'TD'], ['lowkick']], block: .6, slip: .15, td: .25 },
  judo:      { range: .95, combos: [['jab', 'cross'], ['CLINCH'], ['jab', 'CLINCH'], ['lowkick'], ['overhand']], block: .55, slip: .15, td: .2 },
  bjj:       { range: 1.05, combos: [['jab', 'cross'], ['TD'], ['teep'], ['jab', 'TD'], ['lowkick']], block: .55, slip: .15, td: .18 },
  mma:       { range: 1.1, combos: [['jab', 'cross'], ['jab', 'cross', 'lowkick'], ['bodykick'], ['TD'], ['jab', 'cross', 'lhook'], ['superman'], ['knee'], ['headkick'], ['lbody', 'lhook']], block: .5, slip: .3, td: .08 },
};
class AI {
  constructor(f, level = .5) { this.f = f; this.lv = level; this.plan = PLAN[f.info.style] || PLAN.mma; this.t = 0; this.combo = null; this.wait = 1; this.circ = Math.random() < .5 ? 1 : -1; this.defT = 0; this.def = null; this.react = .25 + (1 - level) * .35; this.seen = null; this.feint = 0; }
  // 매 프레임: 사람처럼 조종 값을 돌려줌
  control(dt, opp, ring) {
    const f = this.f, P = this.plan, ctl = { mx: 0, mz: 0, def: null };
    this.t += dt; this.wait -= dt; this.defT -= dt;
    const dx = opp.x - f.x, dz = opp.z - f.z, dist = Math.hypot(dx, dz);
    // 상대가 공격 중이면 (반응 시간 뒤) 막거나 피함
    if (opp.move && opp.move !== this.seen) { this.seen = opp.move; this.seenT = 0; this.seenDef = Math.random(); }
    if (opp.move && this.seen === opp.move) {
      this.seenT += dt;
      if (this.seenT > this.react * (1 - this.lv * .5) && opp.move.t < opp.move.def.active[1] && dist < 1.7) {
        const d = opp.move.def, r = this.seenDef, skill = .35 + this.lv * .55;
        if (r < skill * P.slip && d.kind === 'punch' && d.zone !== 'body') this.def = Math.random() < .5 ? 'slipL' : 'slipR', this.defT = .32;
        else if (r < skill && d.name !== 'lowkick') this.def = 'block', this.defT = .35;
        else if (r < skill + .1 && (d.kind === 'kick')) { ctl.mz = -1; }
      }
    }
    if (this.defT > 0) ctl.def = this.def; else this.def = null;
    if (f.stam < 25 && !this.combo) { ctl.def = ctl.def || (dist < 1.4 ? 'block' : null); }
    // 거리 조절 + 돌기
    const want = P.range * (f.stam < 30 ? 1.2 : 1);
    if (!this.combo) {
      ctl.mz = dist > want + .25 ? 1 : dist < want - .25 ? -.8 : (Math.sin(this.t * .9) * .3);
      ctl.mx = this.circ * (.45 + Math.sin(this.t * .6) * .3);
      if (Math.random() < dt * .25) this.circ *= -1;
      // 케이지에 몰리면 옆으로 빠져나감
      const r = Math.hypot(f.x, f.z); if (r > ring - 1.1) { ctl.mx = this.circ; ctl.mz = Math.max(ctl.mz, 0); if (Math.random() < dt * 3) ctl.dash = true; }
      if (Math.random() < dt * .4) ctl.dash = dist > want + .5;
    } else ctl.mz = dist > want ? .8 : 0;
    // 공격 시작
    if (!this.combo && this.wait <= 0 && f.canAct() && dist < want + .5) {
      const aggr = .35 + this.lv * .5 + (opp.hp.head < 40 ? .3 : 0) + (opp.state === 'stun' ? .6 : 0);
      if (Math.random() < aggr) {
        let c = P.combos[Math.floor(Math.random() * P.combos.length)].slice();
        if (opp.state === 'stun') c = ['cross', 'lhook', 'cross', 'rhook'];
        this.combo = c;
      }
      this.wait = (1.6 - this.lv * .9) * (.5 + Math.random()) * (f.stam < 40 ? 1.6 : 1);
    }
    // 콤보 진행
    if (this.combo) {
      const nx = this.combo[0];
      if (!nx) this.combo = null;
      else if (nx === 'TD' || nx === 'CLINCH') { if (dist < 1.25) { ctl.grab = nx; this.combo.shift(); } else ctl.mz = 1; if (this.combo && !this.combo.length) this.combo = null; }
      else if (!f.move || f.move.t > f.move.def.dur * .55) { if (dist < M_REACH(nx) + .45) { if (f.attack(nx) || f.queue) this.combo.shift(); } else ctl.mz = 1; if (!this.combo.length) this.combo = null; }
      if (this.t % 4 < dt) this.combo = null; // 오래 걸리면 포기
    }
    return ctl;
  }
  // 쓰러진 상대 덮칠지 (그래플러일수록 잘 덮침)
  wantPounce(dt) { this.pt = (this.pt || 0) + dt; if (this.pt < .6) return false; this.pt = 0; return Math.random() < .25 + this.plan.td * 1.5 + this.lv * .2; }
  // 그래플링 중 행동 고르기
  grapple(G, role, dt) {
    if (G.kind !== 'clinch' && (G.kind !== 'ground' || !GRAP.POS[G.pos])) return null;
    const f = this.f, st = f.info.style, P = this.plan, gr = st === 'bjj' || st === 'wrestler' || st === 'judo';
    this.gt = (this.gt || 0) + dt; if (this.gt < (.55 - this.lv * .3) * (.6 + Math.random())) return null; this.gt = 0;
    const r = Math.random();
    if (G.kind === 'clinch') {
      if (st === 'judo' && r < .3) return 'throw:' + ['seoi', 'osoto', 'harai'][Math.random() * 3 | 0];
      if (st === 'wrestler' && r < .25) return 'throw:trip';
      if (!gr && r < .25) return 'break';
      if (gr && r < .08) return 'break';
      return Math.random() < .5 ? 'knee' : 'strike';
    }
    const subs = (GRAP.SUBS[role][G.pos] || []);
    if (role === 'top') {
      if (subs.length && f.st.bjj > 60 && r < (st === 'bjj' ? .3 : .1)) return 'sub:' + subs[Math.random() * subs.length | 0][0];
      if (GRAP.POS[G.pos].next && r < (gr ? .35 : .15)) return 'pass';
      if (!gr && r < .2) return 'stand';
      return 'gnp';
    }
    if (subs.length && f.st.bjj > 60 && r < (st === 'bjj' ? .35 : .08)) return 'sub:' + subs[Math.random() * subs.length | 0][0];
    if (GRAP.POS[G.pos].hasGuard && r < (st === 'bjj' ? .45 : .25)) return 'sweep';
    if (r < (gr ? .3 : .55)) return 'escape';
    return 'strike';
  }
}
const M_REACH = (n) => (MOVES.M[n] && MOVES.M[n].reach) || 1;
window.AI = { AI, PLAN };
})();
