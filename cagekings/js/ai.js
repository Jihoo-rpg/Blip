// 상대 AI: 스타일별 거리 · 콤보 · 방어 · 망가진 쪽 노리기
(function () {
const PLAN = {
  boxer: { range: .95, combos: [['jab', 'cross'], ['jab', 'jab', 'cross'], ['jab', 'cross', 'lhook'], ['lbody', 'lhook'], ['cross', 'lhook', 'cross'], ['jab', 'rupper'], ['overhand'], ['lhook', 'rhook'], ['rbody', 'lhook', 'cross'], ['jab', 'superman']], block: .55, slip: .45 },
  kick:  { range: 1.2, combos: [['jab', 'cross', 'lowkick'], ['bodykick'], ['lowkick'], ['jab', 'headkick'], ['teep'], ['knee'], ['cross', 'lhook', 'lowkick'], ['spinkick'], ['jab', 'cross', 'bodykick'], ['lowkick', 'lowkick'], ['sidekick'], ['axekick']], block: .55, slip: .25 },
};
class AI {
  constructor(f, level = .5) { this.f = f; this.lv = level; this.plan = f.rules === 'boxing' ? PLAN.boxer : PLAN[f.info.style] || PLAN.kick; this.t = 0; this.combo = null; this.wait = 1; this.circ = Math.random() < .5 ? 1 : -1; this.defT = 0; this.def = null; this.react = .25 + (1 - level) * .35; this.seen = null; this.feint = 0; }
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
        // 상대 팔이 망가져 가면 그쪽을 계속 노림
        if (f.rules !== 'boxing' && (opp.limb.armL < 60 || opp.limb.armR < 60) && Math.random() < .5) c = ['bodykick', 'jab', 'bodykick'];
        if (f.rules !== 'boxing' && (opp.limb.legL < 50 || opp.limb.legR < 50) && Math.random() < .4) c = ['lowkick', 'cross', 'lowkick'];
        this.combo = c;
      }
      this.wait = (1.6 - this.lv * .9) * (.5 + Math.random()) * (f.stam < 40 ? 1.6 : 1);
    }
    // 콤보 진행
    if (this.combo) {
      const nx = this.combo[0];
      if (!nx) this.combo = null;
      else if (!f.canUse(nx)) { this.combo.shift(); if (!this.combo.length) this.combo = null; }
      else if (!f.move || f.move.t > f.move.def.dur * .55) { if (dist < M_REACH(nx) + .45) { if (f.attack(nx) || f.queue) this.combo.shift(); } else ctl.mz = 1; if (!this.combo.length) this.combo = null; }
      if (this.t % 4 < dt) this.combo = null; // 오래 걸리면 포기
    }
    return ctl;
  }
}
const M_REACH = (n) => (MOVES.M[n] && MOVES.M[n].reach) || 1;
window.AI = { AI, PLAN };
})();
