// 화면 표시: 중계 그래픽 (이름판 · 스태미나 · 시간) · 알림 · 타격 효과 · 라운드 사이 · 결과
(function () {
const T = THREE, $ = (s) => document.querySelector(s);
const H = window.HUD = {};
let sparks = [], sparkTex = null;
function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
function bar(cls) { return `<div class="bar ${cls}"><i></i><b></b></div>`; }
function rec(info) { const r = info.record || { w: 0, l: 0, d: 0 }; return `${r.w}-${r.l}${r.d ? '-' + r.d : ''}`; }
H.fightStart = function (F) {
  const hud = $('#hud'); hud.innerHTML = ''; H.V = null;
  hud.appendChild(el(`<div id="top">
    <div class="plate p"><div class="nm"><span class="flag red"></span><b>${esc(F.p.name)}</b><em>${rec(F.p.info)}</em></div>${bar('st')}<div class="dm" id="dmP"></div></div>
    <div class="clock"><div class="rd" id="rd">ROUND 1</div><div class="tm" id="tm">5:00</div><div class="ev">${esc(F.opts.event || 'CK')}</div></div>
    <div class="plate o"><div class="nm"><em>${rec(F.o.info)}</em><b>${esc(F.o.name)}</b><span class="flag blue"></span></div>${bar('st')}<div class="dm" id="dmO"></div></div>
  </div>`));
  hud.appendChild(el(`<div id="pop"></div>`));
  hud.appendChild(el(`<div id="vig"><i class="dk"></i><i class="rd"></i></div>`));
  hud.appendChild(el(`<div id="count"></div>`));
  hud.appendChild(el(`<div id="intro"><div class="ev">${esc(F.opts.event || 'CK')} · ${F.opts.title ? '타이틀전' : '메인 이벤트'}</div>
    <div class="vs"><div class="a"><small>레드 코너</small><b>${esc(F.p.name)}</b><span>${esc(F.p.info.nick ? '“' + F.p.info.nick + '”' : '')}</span><em>${rec(F.p.info)} · ${(FIGHT.STYLE[F.p.info.style] || FIGHT.STYLE.kick).name}</em></div>
    <div class="x">VS</div>
    <div class="b"><small>블루 코너</small><b>${esc(F.o.name)}</b><span>${esc(F.o.info.nick ? '“' + F.o.info.nick + '”' : '')}</span><em>${rec(F.o.info)} · ${(FIGHT.STYLE[F.o.info.style] || FIGHT.STYLE.kick).name}</em></div></div>
    <div class="wc">${F.rules === 'boxing' ? '복싱' : '킥복싱'}${F.opts.weight ? ' · ' + esc(F.opts.weight) : ''} · ${F.rounds}라운드</div></div>`));
  hud.appendChild(el(`<div id="brk"></div>`));
  hud.appendChild(el(`<div id="res"></div>`));
  H.P = { st: hud.querySelector('.plate.p .st i'), stB: hud.querySelector('.plate.p .st b'), dm: $('#dmP') };
  H.O = { st: hud.querySelector('.plate.o .st i'), stB: hud.querySelector('.plate.o .st b'), dm: $('#dmO') };
  H.dmgSil(H.P.dm); H.dmgSil(H.O.dm);
  if (!sparkTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,240,220,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); sparkTex = new T.CanvasTexture(c); }
};
// 몸 실루엣 (머리 · 몸통 · 다리 데미지 색)
H.dmgSil = function (box) {
  // 몸 기준 왼쪽 = 화면 오른쪽 (마주 보는 모습)
  box.innerHTML = `<svg viewBox="0 0 48 80"><circle class="hd" cx="24" cy="10" r="7.5"/><path class="bd" d="M14 20 Q24 16 34 20 L32 44 Q24 47 16 44 Z"/><path class="aR" d="M13 20 L9 21 L5 42 L9 43 Z"/><path class="aL" d="M35 20 L39 21 L43 42 L39 43 Z"/><path class="lR" d="M15 46 L23 47 L22 76 L16 76 Z"/><path class="lL" d="M25 47 L33 46 L32 76 L26 76 Z"/></svg>`;
};
function dmgColor(v) { const k = Math.max(0, Math.min(1, v / 100)); const r = 255, g = Math.round(60 + 190 * k), b = Math.round(50 + 190 * k); return `rgb(${k > .98 ? 235 : r},${g},${b})`; }
H.update = function (F, dt) {
  H.splatFade(dt); if (spC) spC.style.display = GAME.view === 'fp' && F.phase !== 'end' ? '' : 'none';
  if (!H.P) return;
  for (const [f, U] of [[F.p, H.P], [F.o, H.O]]) {
    U.st.style.transform = `scaleX(${Math.max(0, f.stam / 100)})`;
    U.stB.style.transform = `scaleX(${Math.max(0, f.stamMax / 100)})`;
    const s = U.dm.querySelector('svg'); s.querySelector('.hd').style.fill = dmgColor(f.hp.head); s.querySelector('.bd').style.fill = dmgColor(f.hp.body);
    for (const [c, k] of [['.aL', 'armL'], ['.aR', 'armR'], ['.lL', 'legL'], ['.lR', 'legR']]) { const e = s.querySelector(c); e.style.fill = f.broken[k] ? '#2a0306' : dmgColor(f.limb[k]); e.classList.toggle('brk', !!f.broken[k]); }
  }
  const s = Math.max(0, Math.ceil(F.time)); $('#tm').textContent = (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); $('#rd').textContent = 'ROUND ' + F.round;
  $('#top').classList.toggle('hide', F.phase === 'intro' || (F.phase === 'end' && F.phT > 2.4));
  $('#intro').classList.toggle('on', F.phase === 'intro' && F.phT > .4 && F.phT < 5);
  // 1인칭일 때 맞으면 빨갛게 · 머리 데미지가 쌓이면 시야 가장자리 어두움
  const p = F.p, hurt = Math.max(0, (60 - p.hp.head) / 60);
  const V = H.V || (H.V = { dk: $('#vig .dk'), rd: $('#vig .rd') });
  V.dk.style.opacity = (.35 + hurt * .65).toFixed(3);
  V.rd.style.opacity = Math.min(.85, GAME.flash + (p.state === 'stun' ? .35 : 0) + (p.state === 'down' ? .25 : 0)).toFixed(3);
  // 불꽃 (땀 · 충격)
  for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.t += dt; s.sp.position.addScaledVector(s.v, dt); s.v.y -= 6 * dt; if (s.grow) { const k = .05 + s.grow * s.t / s.life * .5; s.sp.scale.set(k, k, k); } s.sp.material.opacity = Math.max(0, 1 - s.t / s.life); if (s.t > s.life) { GAME.scene.remove(s.sp); sparks.splice(i, 1); } }
};
H.hitFx = function (att, tgt, at, dmg, zone, counter, d) {
  if (!at || !GAME.scene) return;
  const n = zone === 'block' ? 4 : 6 + Math.min(14, dmg | 0);
  for (let i = 0; i < n; i++) {
    const sp = new T.Sprite(new T.SpriteMaterial({ map: sparkTex, color: zone === 'block' ? 0xbfd2ff : 0xfff2e0, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    const s = zone === 'block' ? .05 : .03 + Math.random() * .05; sp.scale.set(s, s, s); sp.position.copy(at);
    GAME.scene.add(sp);
    sparks.push({ sp, t: 0, life: .25 + Math.random() * .3, v: new T.Vector3((Math.random() - .5) * 2.5, Math.random() * 2, (Math.random() - .5) * 2.5) });
  }
  if (zone !== 'block' && dmg > 5) { // 충격파 고리
    const sp = new T.Sprite(new T.SpriteMaterial({ map: ringTex(), color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .8 }));
    sp.position.copy(at); sp.scale.set(.05, .05, .05); GAME.scene.add(sp);
    sparks.push({ sp, t: 0, life: .22, v: new T.Vector3(), grow: .9 + dmg * .06 });
  }
  if (att.isPlayer && zone !== 'block') { const h = $('#hitm'); if (h) { h.classList.remove('on'); void h.offsetWidth; h.classList.add('on'); h.classList.toggle('big', dmg > 12); } }
};
// 다운 카운트 숫자
H.count = function (n, mine) { const c = document.getElementById('count'); if (!c) return; if (!n) { c.className = ''; c.textContent = ''; return; } c.className = ''; void c.offsetWidth; c.textContent = n; c.className = 'on' + (mine ? ' mine' : ''); };
let popT = 0;
H.pop = function (txt, cls = '', sec = .9) {
  const p = $('#pop'); if (!p) return; p.className = ''; void p.offsetWidth; p.textContent = txt; p.className = 'on ' + cls; clearTimeout(popT); popT = setTimeout(() => p.className = '', sec * 1000);
};
function statRows(F, from) {
  const a = F.p.stats, b = F.o.stats, B = from || { p: {}, o: {} }, g = (s, o, k) => (s[k] || 0) - (o[k] || 0);
  const rows = [['유효타', 'sig'], ['총 타격', 'landed'], ['던진 타격', 'thrown'], ['다운', 'kd']];
  let h = rows.map(([n, k]) => { const x = g(a, B.p, k), y = g(b, B.o, k), t = x + y || 1; return `<div class="row"><b>${x}</b><span>${n}</span><b>${y}</b><div class="cmp"><i style="width:${x / t * 100}%"></i></div></div>`; }).join('');
  return h;
}
H.showBreak = function (F) {
  const b = $('#brk');
  b.innerHTML = `<div class="card"><div class="h">라운드 ${F.round} 종료</div><div class="who"><b class="red">${esc(F.p.name)}</b><b class="blue">${esc(F.o.name)}</b></div>${statRows(F, F.base)}<div class="tip">${tipFor(F)}</div><div class="cnt">코너에서 회복 중…</div></div>`;
  b.classList.add('on');
};
H.hideBreak = () => $('#brk').classList.remove('on');
function tipFor(F) {
  const p = F.p, o = F.o;
  if (p.hp.leg < 55) return '코치: “다리가 많이 맞았어! 로우킥 들어오면 거리 벌려!”';
  if (p.stam < 40) return '코치: “숨 골라! 쓸데없이 휘두르지 말고 잽으로 거리 잡아!”';
  if (o.hp.head < 55) return '코치: “상대 흔들리고 있어! 원투 넣고 훅으로 마무리해!”';
  if (p.broken.armL || p.broken.armR) return '코치: “팔 하나는 버려! 남은 손이랑 발로 버텨, 다친 쪽은 몸을 돌려 숨겨!”';
  if (o.broken.armL || o.broken.armR) return '코치: “저쪽 팔 못 써! 가드 없는 쪽으로 계속 훅 넣어!”';
  if (o.limb.armL < 50 || o.limb.armR < 50) return '코치: “상대 팔이 버티질 못해! 같은 쪽에 미들킥 계속!”';
  if (o.info.style === 'kick') return '코치: “발차기가 길어! 안으로 파고들어서 붙어 싸워!”';
  return '코치: “좋아, 그대로 가! 가드 올리고 끝까지!”';
}
// 몸 상태 (경기 뒤)
function condRows(f) {
  const pc = (v) => Math.max(0, Math.round(v)), L = f.limb, out = [];
  const bar = (n, v, brk) => `<div class="cr2 ${brk ? 'brk' : ''}"><span>${n}</span><div class="cb"><i style="width:${brk ? 100 : pc(v)}%;background:${brk ? '#8a0010' : dmgColor(v)}"></i></div><b>${brk ? '골절' : pc(v) + '%'}</b></div>`;
  out.push(bar('머리', f.hp.head), bar('몸통', f.hp.body), bar('왼팔', L.armL, f.broken.armL), bar('오른팔', L.armR, f.broken.armR), bar('왼다리', L.legL, f.broken.legL), bar('오른다리', L.legR, f.broken.legR));
  const tags = [];
  if (f.cut) tags.push(`찢어진 상처 ${f.cut}곳`); if (f._nose) tags.push('코피'); if (f._sw && (f._sw.L > .3 || f._sw.R > .3)) tags.push('눈두덩이 부음');
  if (f.downs) tags.push(`다운 ${f.downs}번`); if (f.hp.head < 30) tags.push('뇌진탕 의심');
  for (const k in f.broken) tags.push({ armL: '왼팔', armR: '오른팔', legL: '왼다리', legR: '오른다리' }[k] + ' 골절');
  if (!tags.length) tags.push('큰 부상 없음');
  return out.join('') + `<div class="ctags">${tags.map(t => `<span>${t}</span>`).join('')}</div>`;
}
H.result = function (F) {
  const R = F.result, r = $('#res'), win = R.winner === 'p', draw = R.winner === 'draw';
  const t = Math.round(R.time), when = `${R.round}라운드 ${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`;
  const meth = R.method === 'KO' ? 'KO' : R.method === 'TKO' ? 'TKO' : R.detail;
  const det = R.method === 'DEC' ? '' : `<div class="det">${esc(R.detail || '')} · ${when}</div>`;
  const cards = R.cards ? `<div class="cards">${R.cards.map((c, i) => `<div><small>심판 ${i + 1}</small><b>${c.p} – ${c.o}</b></div>`).join('')}</div>` : '';
  r.innerHTML = `<div class="card ${draw ? '' : win ? 'win' : 'lose'}">
    <div class="h">${draw ? '무승부' : win ? '승리' : '패배'}</div>
    <div class="m">${meth}</div>${det}${cards}
    <div class="tabs"><button class="on" data-tab="st">경기 기록</button><button data-tab="me">내 몸 상태</button><button data-tab="op">상대 몸 상태</button></div>
    <div class="tab st"><div class="who"><b class="red">${esc(F.p.name)}</b><b class="blue">${esc(F.o.name)}</b></div>${statRows(F)}</div>
    <div class="tab me" hidden>${condRows(F.p)}</div>
    <div class="tab op" hidden>${condRows(F.o)}</div>
    <div class="rbtn"><button data-act="face">내 얼굴 보기</button><button data-act="oface">상대 얼굴 보기</button>${F.koT != null && R.method === 'KO' ? '<button data-act="replay">KO 다시 보기</button>' : ''}</div>
    <button id="resOk">${F.opts.onEnd ? (F.opts.career ? '커리어로 돌아가기' : '메인 메뉴로') : '다시 하기'}</button></div>`;
  r.classList.add('on');
  r.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { r.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b)); r.querySelectorAll('.tab').forEach(x => x.hidden = !x.classList.contains(b.dataset.tab)); });
  r.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
    const a = b.dataset.act; r.classList.remove('on');
    if (a === 'replay') { GAME.replayKO(); return; }
    GAME.inspect(a === 'face' ? 'p' : 'o');
    const back = document.createElement('div'); back.id = 'insp';
    const f = a === 'face' ? F.p : F.o;
    back.innerHTML = `<div class="ip"><b>${esc(f.name)}</b>${condRows(f)}<button>돌아가기</button></div>`;
    document.body.appendChild(back); $('#top') && $('#top').classList.add('hide');
    back.querySelector('button').onclick = () => { back.remove(); GAME.inspectEnd(); GAME.restoreFov(); r.classList.add('on'); };
  });
  $('#resOk').onclick = () => { r.classList.remove('on'); F.opts.onEnd ? F.opts.onEnd(R) : GAME.startFight(F.p.info, F.o.info, F.opts); };
};
// 다시 보기 표시 (위아래 검은 띠)
H.replay = function (on) { let e = $('#rpl'); if (!e) { e = document.createElement('div'); e.id = 'rpl'; e.innerHTML = '<i></i><i></i><span>KO 다시 보기</span><em>아무 키나 누르면 건너뛰기</em>'; document.body.appendChild(e); } e.classList.toggle('on', on); $('#top') && $('#top').classList.toggle('hide', on); };
// 1인칭: 화면에 튄 피 (몇 초에 걸쳐 흐려짐)
let spC = null, spG = null, spA = 0;
H.splat = function (k) {
  if (!spC) { spC = document.createElement('canvas'); spC.id = 'splat'; document.body.appendChild(spC); spG = spC.getContext('2d'); }
  if (!spC._init) { spC.width = 640; spC.height = 360; spC._init = 1; }
  const n = 3 + k * 10 | 0;
  for (let i = 0; i < n; i++) {
    const ed = Math.random() < .5, x = ed ? (Math.random() < .5 ? Math.random() * 160 : 640 - Math.random() * 160) : Math.random() * 640, y = Math.random() * 360, r = 3 + Math.random() * 12 * (.5 + k);
    spG.fillStyle = `rgba(${110 + Math.random() * 40 | 0},0,8,${.55 + Math.random() * .35})`; spG.beginPath(); spG.ellipse(x, y, r, r * (.7 + Math.random() * .6), Math.random() * 3, 0, 7); spG.fill();
    for (let j = 0; j < 4; j++) { spG.beginPath(); spG.arc(x + (Math.random() - .5) * r * 4, y + (Math.random() - .5) * r * 4, Math.random() * r * .35, 0, 7); spG.fill(); }
    if (Math.random() < .5) { spG.fillRect(x - r * .2, y, r * .4, r * (2 + Math.random() * 4)); }
  }
  spA = Math.min(1, spA + .6 + k * .3); spC.style.opacity = spA;
};
H.splatFade = function (dt) { if (!spC || spA <= 0) return; spA = Math.max(0, spA - dt * .22); spC.style.opacity = spA.toFixed(3); if (spA <= 0) spG.clearRect(0, 0, spC.width, spC.height); };
let _ring = null;
function ringTex() { if (_ring) return _ring; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 30, 64, 64, 62); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(.7, 'rgba(255,250,235,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return _ring = new T.CanvasTexture(c); }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
H.esc = esc;
})();
