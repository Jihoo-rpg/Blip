/* =====================================================================
   game.js — 한 판 진행: 팀 짜기 → VS 화면 → 카운트다운 → 전투 루프 → 결과
   ===================================================================== */
(function () {
  'use strict';
  const D = DATA, T = D.TILE, $ = s => document.querySelector(s);
  const cv = $('#cv'), g = cv.getContext('2d');
  const GM = { w: null, me: null, running: false, paused: false, startT: 0, onEnd: null, noRender: false };
  window.GM = GM;
  let dpr = 1;
  function fit() { dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; CTRL.dpr = dpr; }
  addEventListener('resize', fit); fit();
  CTRL.attach(cv);
  CTRL.setupTouch($('#touch'));

  /* ---------- 팀 짜기 ---------- */
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function buildPlayers(mode, S) {
    const me = { name: S.name, hero: S.sel, lvl: S.lv[S.sel], skin: S.skinSel[S.sel], me: true, team: 'blue' };
    const tro = S.tro[S.sel] || 0;
    const diff = tro < 60 ? 0 : tro < 350 ? 1 : 2;
    const names = shuffle(D.BOT_NAMES.slice());
    const heroes = D.HEROES.map(h => h.id);
    const lvlNear = () => Math.max(1, Math.min(10, me.lvl + Math.floor(Math.random() * 3) - 1));
    const bot = (team) => { const h = heroes[Math.floor(Math.random() * heroes.length)]; const sk = D.HERO[h].skins; return { name: names.pop(), hero: h, lvl: lvlNear(), bot: true, team, diff: team === 'blue' ? Math.max(1, diff) : diff, skin: Math.random() < 0.3 ? sk[1 + Math.floor(Math.random() * 2)].id : 'base' }; };
    const P = [me];
    if (mode === 'solo') { me.team = 't0'; for (let i = 1; i < 8; i++) { const b = bot('t' + i); P.push(b); } }
    else if (mode === 'boss') { P.push(bot('blue'), bot('blue')); }
    else if (mode === 'train') { }
    else { P.push(bot('blue'), bot('blue'), bot('red'), bot('red'), bot('red')); }
    return P;
  }
  function pickMap(mode, S) {
    const maps = D.MAPS.filter(m => m.mode === mode);
    S.mapIdx[mode] = ((S.mapIdx[mode] || 0) + 1) % maps.length;
    return maps[S.mapIdx[mode]];
  }

  /* ---------- 시작 ---------- */
  GM.start = function (mode, opt) {
    opt = opt || {};
    const S = META.S;
    const map = opt.map ? D.MAP[opt.map] : pickMap(mode, S); META.save();
    const players = buildPlayers(mode, S);
    GM.w = ENG.create({ map: map.id, players, bossLv: opt.bossLv || S.bossLv });
    GM.me = GM.w.heroes.find(h => h.me);
    RND.R.cam.init = false; RND.R.fx.length = 0; RND.R.nums.length = 0;
    RND.buildFloor(GM.w);
    GM.mode = mode; GM.map = map;
    GM.feed = [];
    GM.lastSuper = 0; GM.over = false; GM.resultShown = false;
    if (opt.skipIntro) { begin(); return; }
    showVS(players, mode, map);
  };
  function showVS(players, mode, map) {
    const vs = $('#vs');
    const card = (p, i) => {
      const H = D.HERO[p.hero];
      return `<div class="vsc" style="animation-delay:${i * 0.08}s"><canvas data-h="${p.hero}" data-s="${p.skin || 'base'}" width="240" height="168"></canvas><div>${p.me ? '⭐ ' : p.bot ? '🤖 ' : ''}${p.name}</div><div style="opacity:.8">${H.name} · Lv${p.lvl}</div></div>`;
    };
    const M = D.MODES[mode];
    if (mode === 'solo') { $('#vsB').innerHTML = players.slice(0, 4).map(card).join(''); $('#vsR').innerHTML = players.slice(4).map(card).join(''); vs.style.background = 'linear-gradient(115deg,#2a8a3a,#1a1030)'; }
    else if (mode === 'boss') { $('#vsB').innerHTML = players.map(card).join(''); $('#vsR').innerHTML = `<div class="vsc" style="width:200px"><div style="font-size:60px">🤖</div><div>고철왕 MK-${META.S.bossLv}</div></div>`; vs.style.background = ''; }
    else { $('#vsB').innerHTML = players.filter(p => p.team === 'blue').map(card).join(''); $('#vsR').innerHTML = players.filter(p => p.team === 'red').map(card).join(''); vs.style.background = ''; }
    $('#vsMode').innerHTML = `${M.icon} ${M.name} · ${map.name}<br><small style="opacity:.8">${M.desc}</small>`;
    vs.querySelectorAll('canvas').forEach(c => portrait(c, c.dataset.h, c.dataset.s));
    vs.classList.remove('hide');
    SND.play('start');
    setTimeout(() => { vs.classList.add('hide'); begin(); }, 2600);
  }
  /** 작은 초상화 */
  function portrait(c, hid, skin, scale) {
    const q = c.getContext('2d'), H = D.HERO[hid];
    const sk = (H.skins.find(s => s.id === skin) || H.skins[0]).c;
    q.clearRect(0, 0, c.width, c.height);
    q.save(); const s = scale || c.height / 70; q.translate(c.width / 2, c.height * 0.8); q.scale(s, s);
    q.fillStyle = 'rgba(0,0,0,.25)'; q.beginPath(); q.ellipse(0, 8, 18, 6, 0, 0, 7); q.fill();
    RND.drawCharacter(q, H.animal, sk, 0, 0, 1, 0, -0.3, 0, performance.now() / 1000, { uid: 1 });
    q.restore();
  }
  GM.portrait = portrait;

  function begin() {
    cv.classList.remove('hide'); $('#lobby').classList.add('hide');
    $('#hud').classList.remove('hide');
    const touch = matchMedia('(pointer:coarse)').matches;
    $('#touch').classList.toggle('hide', !touch);
    $('#pcHelp').classList.toggle('hide', touch); $('#pcHud').classList.toggle('hide', touch);
    CTRL.touch = touch;
    $('#hBoss').classList.toggle('hide', GM.mode !== 'boss');
    $('#feed').innerHTML = '';
    $('#tut').classList.add('hide'); $('#emoPick').classList.add('hide');
    $('#emoBtn').classList.toggle('hide', GM.mode === 'train');
    CTRL.enabled = true;
    GM.running = true; GM.paused = false; GM.countdown = GM.mode === 'train' ? 0 : 3;
    SND.music(GM.mode === 'boss' ? 'boss' : 'battle');
    banner(GM.countdown ? '3' : '훈련 시작!', '#fff');
    last = performance.now(); acc = 0;
  }

  /* ---------- 배너/피드 ---------- */
  let banT = null;
  function banner(txt, col, ms) {
    const b = $('#banner'); b.textContent = txt; b.style.color = col || '#fff'; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
    clearTimeout(banT); banT = setTimeout(() => b.classList.remove('on'), ms || 900);
  }
  function feed(k) {
    const d = document.createElement('div');
    const c = t => t === 'blue' ? '#7ac0ff' : t === 'red' ? '#ff8a9a' : '#ffffff';
    const me = GM.me;
    const cc = t => (me && t === me.team) ? '#7ac0ff' : (GM.mode === 'solo' ? '#ffd0a0' : c(t));
    d.innerHTML = `<span style="color:${cc(k.byTeam)}">${k.by}</span> 💥 <span style="color:${cc(k.whoTeam)}">${k.who}</span>`;
    $('#feed').appendChild(d); setTimeout(() => d.remove(), 4000);
    while ($('#feed').children.length > 4) $('#feed').firstChild.remove();
  }

  /* ---------- 이모트 ---------- */
  const EMO = ['😂', '👍', '😡', '😭'];
  function emote(h, e) { if (!h || (h.emote && h.emote.t > 1.6)) return; h.emote = { e, t: 2.2 }; if (h.me) SND.play('click'); }
  GM.emote = i => { if (GM.me && GM.running) emote(GM.me, EMO[i]); };
  $('#emoBtn').addEventListener('click', e => { e.stopPropagation(); $('#emoPick').classList.toggle('hide'); });
  $('#emoPick').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (b) { GM.emote(+b.dataset.e); $('#emoPick').classList.add('hide'); } });
  addEventListener('keydown', e => { if (!GM.running || !CTRL.enabled) return; const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code); if (n >= 0) GM.emote(n); });

  /* ---------- 튜토리얼 (훈련장에서 처음 한 번) ---------- */
  const TUT = [
    { pc: 'WASD 키로 움직여 보세요', tc: '왼쪽 화면을 손가락으로 끌어서 움직여 보세요', ok: () => Math.hypot(GM.me.x - GM.tutX, GM.me.y - GM.tutY) > 2.5 * T },
    { pc: '허수아비를 마우스로 겨누고 클릭해서 공격! (Space = 자동 조준)', tc: '빨간 버튼을 톡 누르면 가까운 적을 자동으로 공격해요. 끌었다 떼면 원하는 방향으로!', ok: () => GM.me.dmgDealt > 2500 },
    { pc: '필살기가 꽉 찼어요! E 키 또는 오른쪽 클릭', tc: '노란 필살기 버튼이 반짝여요! 눌러 보세요', ok: () => GM.me.supers > 0, on: () => { GM.me.superC = 1; } },
    { pc: '풀숲에 들어가 보세요. 숲 속에선 적에게 안 보여요', tc: '풀숲에 들어가 보세요. 숲 속에선 적에게 안 보여요', ok: () => GM.me.inBush },
    { pc: '준비 끝! 탄창(주황 칸)은 저절로 차요. 이제 진짜 대전으로!', tc: '준비 끝! 탄창(주황 칸)은 저절로 차요. 이제 진짜 대전으로!', ok: () => false, last: true },
  ];
  function tutStep() {
    const st = TUT[GM.tut.i]; if (!st) return;
    if (!GM.tut.shown) {
      GM.tut.shown = true; if (st.on) st.on();
      const el = $('#tut'); el.classList.remove('hide');
      el.innerHTML = `<b>${GM.tut.i + 1}/${TUT.length}</b> ${CTRL.touch ? st.tc : st.pc}` + (st.last ? ' <button class="btn y" id="tutDone" style="margin-left:8px;padding:6px 14px;font-size:16px;pointer-events:auto">로비로 (+🪙50)</button>' : '');
      if (st.last) $('#tutDone').addEventListener('click', () => { META.S.tut = true; META.S.coins += 50; META.save(); $('#tut').classList.add('hide'); GM.tut = null; GM.quit(); GM.onEnd && GM.onEnd(null); });
      SND.play('select');
    }
    if (st.ok()) { GM.tut.i++; GM.tut.shown = false; GM.tutX = GM.me.x; GM.tutY = GM.me.y; banner('좋아요!', '#7aff8a', 600); }
  }
  GM.startTutorial = function () {
    GM.start('train', { map: 'train', skipIntro: true });
    GM.tut = { i: 0, shown: false }; GM.tutX = GM.me.x; GM.tutY = GM.me.y;
  };

  /* ---------- 루프 ---------- */
  let last = 0, acc = 0;
  function tick() {
    const w = GM.w, me = GM.me;
    CTRL.apply(w, me);
    AI.stepBots(w);
    ENG.step(w);
    // 사건 처리
    for (const e of w.ev) {
      RND.onEvent(e, w, me);
      sound(e, w, me);
    }
    w.ev.length = 0;
    while (w.kills.length) {
      const k = w.kills.shift(); feed(k);
      if (me && k.by === me.name) { SND.play('kill'); banner('처치!', '#ffd23a', 700); }
      // 봇 반응 이모트
      const killer = w.heroes.find(h => h.name === k.by && h.bot), victim = w.heroes.find(h => h.name === k.who && h.bot);
      if (killer && Math.random() < 0.3) emote(killer, ['😎', '👍', '😂'][Math.floor(Math.random() * 3)]);
      if (victim && Math.random() < 0.2) emote(victim, ['😭', '😡'][Math.floor(Math.random() * 2)]);
    }
    for (const h of w.heroes) if (h.emote && h.emote.t > 0) h.emote.t -= ENG.DT;
    if (GM.tut) tutStep();
    if (me && me.superC >= 1 && !GM.lastSuper) { GM.lastSuper = 1; SND.play('superReady'); }
    if (me && me.superC < 1) GM.lastSuper = 0;
  }
  function sound(e, w, me) {
    const near = (x, y) => !me || Math.hypot(x - me.x, y - me.y) < 14 * T;
    switch (e.e) {
      case 'atk': if (near(e.x, e.y)) SND.play('atk:' + e.hid); break;
      case 'dmg': if (me && e.uid === me.uid) SND.play('hurt'); else if (near(e.x, e.y)) SND.play('hit', e.crit); break;
      case 'boom': if (near(e.x, e.y)) SND.play('boom', e.big); break;
      case 'super': SND.play('super', e.me); break;
      case 'gadget': if (e.me) SND.play('gadget'); break;
      case 'die': if (me && e.uid === me.uid) SND.play('die'); break;
      case 'gem': if (me && e.uid === me.uid) SND.play('gem'); break;
      case 'energy': if (me && e.uid === me.uid) SND.play('energy'); break;
      case 'wallBreak': if (near(e.x, e.y)) SND.play('wall'); break;
      case 'countdown': banner(e.team === me.team ? '우리 팀 카운트다운!' : '상대 카운트다운!', e.team === me.team ? '#7ac0ff' : '#ff8a9a', 1400); SND.play('warn'); break;
      case 'bossWarn': if (e.p === 'charge' || e.p === 'summon') SND.play('warn'); break;
      case 'meOut': break;
    }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!GM.running) return;
    const real = Math.min(0.1, (now - last) / 1000); last = now;
    run(real);
  }
  function run(real) {
    const w = GM.w, me = GM.me;
    if (GM.paused) { draw(); return; }
    if (GM.countdown > 0) {
      const before = Math.ceil(GM.countdown);
      GM.countdown -= real;
      const n = Math.ceil(GM.countdown);
      if (n !== before) { if (n > 0) { banner(String(n), '#fff'); SND.play('countdown'); } else { banner('시작!', '#ffd23a', 800); SND.play('select'); } }
      // 카운트다운 동안은 움직이지 않아요
      w.ev.length = 0;
    } else {
      acc += real;
      let n = 0;
      while (acc >= ENG.DT && n < 6) { tick(); acc -= ENG.DT; n++; }
      if (n === 6) acc = 0;
    }
    draw();
    hud();
    // 끝
    const soloOut = w.mode === 'solo' && me && !me.alive && !w.over;
    if ((w.over && w.endT > 1.6) || (soloOut && (GM.outT = (GM.outT || 0) + real) > 2.2)) {
      if (!GM.resultShown) { GM.resultShown = true; end(); }
    }
  }
  function draw() {
    if (GM.noRender) return;
    const w = GM.w, me = GM.me;
    let focus = me;
    if (me && !me.alive) { focus = { x: me.x, y: me.y }; if (w.mode === 'solo') { const a = w.heroes.find(h => h.alive); if (a) focus = a; } }
    RND.setCam(w, cv, focus || { x: w.pw / 2, y: w.ph / 2 }, CTRL.aim ? { a: CTRL.aim.ang, d: CTRL.aim.dist } : null);
    RND.draw(g, cv, w, me, { aim: CTRL.aim });
  }
  GM.drawOnce = draw;
  GM.tickN = n => { for (let i = 0; i < n; i++) tick(); };
  const fmt = t => { t = Math.max(0, Math.ceil(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  let hudAcc = 0;
  function hud() {
    const w = GM.w, me = GM.me;
    const top = $('#hTop');
    let html = '';
    if (w.mode === 'gem') html = `<span class="sc b">${w.gem.blue}</span><span>💎</span><span id="hTimer">${fmt(w.timeLeft)}</span><span>💎</span><span class="sc r">${w.gem.red}</span>`;
    else if (w.mode === 'zone') html = `<div class="zbar"><i style="width:${w.zone.blue}%;background:var(--blue)"></i></div><span class="sc b">${w.zone.blue | 0}%</span><span id="hTimer">${fmt(w.timeLeft)}</span><span class="sc r">${w.zone.red | 0}%</span><div class="zbar"><i style="width:${w.zone.red}%;background:var(--red);left:auto;right:0"></i></div>`;
    else if (w.mode === 'solo') html = `☠️ 남은 사람 <b style="font-size:22px;margin-left:4px">${w.heroes.filter(h => h.alive).length}</b>${w.poison.inset > 0 ? ' · <span style="color:#7aff8a">독구름</span>' : w.t < 25 ? ` · 독구름까지 ${Math.ceil(25 - w.t)}초` : ''}`;
    else if (w.mode === 'boss') html = `🤖 보스 레이드 Lv.${w.bossLv}<span id="hTimer">${fmt(w.timeLeft)}</span>`;
    else html = '🎯 훈련장';
    if (top.innerHTML !== html) top.innerHTML = html;
    // 크리스탈 카운트다운
    const cd = $('#hCd');
    if (w.mode === 'gem' && w.gem.team && !w.over) { cd.textContent = `${w.gem.team === me.team ? '우리 팀' : '상대 팀'} 승리까지 ${Math.ceil(w.gem.cd)}`; cd.style.color = w.gem.team === me.team ? '#7ac0ff' : '#ff8a9a'; }
    else if (w.mode === 'zone' && w.zone.contest) { cd.textContent = '구역 다툼 중!'; cd.style.color = '#ffd23a'; }
    else cd.textContent = '';
    if (w.mode === 'boss' && w.boss) { $('#hBossN').textContent = w.boss.name + (w.boss.hp < w.boss.maxHp * 0.35 ? ' · 분노!' : ''); $('#hBossBar').style.width = (Math.max(0, w.boss.hp) / w.boss.maxHp * 100) + '%'; }
    // 죽었을 때
    const dead = $('#dead');
    if (me && !me.alive && !w.over) { dead.classList.remove('hide'); dead.textContent = w.mode === 'solo' ? `${me.rank}등으로 떨어졌어요` : `${Math.ceil(me.respawnT)}초 뒤 부활`; }
    else dead.classList.add('hide');
    // 버튼
    hudAcc++;
    if (hudAcc % 3 === 0 && me) {
      const off = 100.5 * (1 - Math.min(1, me.superC));
      $('#tSupArc').setAttribute('stroke-dashoffset', off); $('#pcSupArc').setAttribute('stroke-dashoffset', off);
      $('#tSup').classList.toggle('ready', me.superC >= 1); $('#pcSup').classList.toggle('ready', me.superC >= 1);
      $('#tGad').classList.toggle('off', me.gad <= 0 || me.gadCd > 0); $('#tGadN').textContent = me.gad;
      $('#pcGad').style.opacity = me.gad > 0 && me.gadCd <= 0 ? 1 : 0.35; $('#pcGad').innerHTML = `가젯 ${me.gad}<br>Q`;
      $('#tGad').classList.toggle('hide', me.lvl < D.GADGET_LV); $('#pcGad').classList.toggle('hide', me.lvl < D.GADGET_LV);
    }
  }
  function end() {
    const w = GM.w, me = GM.me;
    CTRL.enabled = false;
    if (w.mode === 'solo' && !w.over) { /* 내가 떨어졌으면 그 등수로 */ }
    const res = w.mode === 'train' ? null : META.matchEnd(w, me);
    if (res && window.NET) NET.push();
    if (res) {
      const r = res.result;
      banner(r === 'win' ? (w.mode === 'solo' ? '1등!' : '승리!') : r === 'lose' ? '패배' : w.mode === 'solo' ? `${res.rank}등` : '무승부', r === 'win' ? '#ffd23a' : r === 'lose' ? '#ff8a9a' : '#cfd8ff', 1500);
      SND.play(r === 'win' ? 'win' : r === 'lose' ? 'lose' : 'select');
    }
    setTimeout(() => { if (GM.onEnd) GM.onEnd(res, w, me); }, 900);
  }
  GM.quit = function () {
    GM.running = false; CTRL.enabled = false; $('#tut').classList.add('hide');
    cv.classList.add('hide'); $('#hud').classList.add('hide'); $('#touch').classList.add('hide');
  };
  GM.forfeit = function () {
    const w = GM.w; if (!w) return;
    if (w.mode === 'train') { GM.paused = false; GM.quit(); GM.onEnd && GM.onEnd(null, w, GM.me, true); return; }
    w.over = true; w.result = w.mode === 'solo' ? 'x' : 'red'; GM.me.alive = false; GM.me.rank = GM.me.rank || w.heroes.filter(h => h.alive).length + 1;
    GM.paused = false; if (!GM.resultShown) { GM.resultShown = true; end(); }
  };
  $('#menuBtn').addEventListener('click', () => { GM.paused = true; $('#pause').classList.remove('hide'); });
  $('#pResume').addEventListener('click', () => { GM.paused = false; $('#pause').classList.add('hide'); last = performance.now(); });
  $('#pQuit').addEventListener('click', () => { $('#pause').classList.add('hide'); GM.forfeit(); });
  addEventListener('keydown', e => { if (e.code === 'Escape' && GM.running) { if (GM.paused) $('#pResume').click(); else $('#menuBtn').click(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && GM.running && !GM.paused && GM.mode !== 'solo') { /* 잠깐 멈춤 */ GM.paused = true; $('#pause').classList.remove('hide'); } });
  GM.run = run;
  requestAnimationFrame(frame);
})();
