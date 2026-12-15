/* =====================================================================
   ui.js — 로비와 메뉴 화면들
   로비 · 영웅 목록/상세(레벨업·스킨) · 모드 선택 · 퀘스트 · 시즌 패스 · 트로피 길 · 상점 · 설정 · 상자 열기 · 결과
   ===================================================================== */
(function () {
  'use strict';
  const D = DATA, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const S = () => META.S;
  const fmtN = n => Math.round(n).toLocaleString();
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 1800); }

  /* ---------- 화면 전환 ---------- */
  const SCR = ['sHeroes', 'sHero', 'sModes', 'sQuest', 'sPass', 'sRoad', 'sShop', 'sSet', 'sRank', 'result'];
  let stack = [];
  function open(id, fill) { SND.play('click'); if (fill) fill(); $('#' + id).classList.remove('hide'); $('#' + id).classList.add('fade'); stack.push(id); }
  function close() { const id = stack.pop(); if (id) $('#' + id).classList.add('hide'); refreshLobby(); }
  function closeAll() { SCR.forEach(id => $('#' + id).classList.add('hide')); stack = []; }
  $$('.scr .back').forEach(b => b.addEventListener('click', () => { SND.play('click'); close(); }));
  document.addEventListener('click', () => SND.init(), true);

  /* ---------- 로비 ---------- */
  const show = $('#showcase'), sg = show.getContext('2d');
  let showT = 0;
  function fitShow() { const r = show.getBoundingClientRect(); const d = Math.min(2, devicePixelRatio || 1); show.width = Math.max(10, r.width * d); show.height = Math.max(10, r.height * d); }
  addEventListener('resize', fitShow);
  function drawShow(t) {
    if ($('#lobby').classList.contains('hide')) return;
    const H = D.HERO[S().sel], sk = (H.skins.find(s => s.id === S().skinSel[H.id]) || H.skins[0]).c;
    const W = show.width, Hh = show.height;
    sg.clearRect(0, 0, W, Hh);
    // 발판
    const s = Hh / 130;
    sg.save(); sg.translate(W / 2, Hh * 0.78);
    sg.fillStyle = 'rgba(0,0,0,.3)'; sg.beginPath(); sg.ellipse(0, 6 * s, 44 * s, 12 * s, 0, 0, 7); sg.fill();
    sg.strokeStyle = 'rgba(255,210,60,.6)'; sg.lineWidth = 3 * s; sg.beginPath(); sg.ellipse(0, 6 * s, 40 * s + Math.sin(t * 2) * 2 * s, 10 * s, 0, 0, 7); sg.stroke();
    sg.scale(s * 1.9, s * 1.9);
    const bob = Math.sin(t * 2.2) * 1.5;
    RND.drawCharacter(sg, H.animal, sk, 0, bob, 1, t * 0.15, -0.35 + Math.sin(t * 0.8) * 0.3, Math.sin(t * 1.3) > 0.85 ? 0.2 : 0, t, { uid: 3 });
    sg.restore();
  }
  function loop(now) { showT = now / 1000; drawShow(showT); requestAnimationFrame(loop); }
  function refreshLobby() {
    const s = S(), H = D.HERO[s.sel], M = D.MODES[s.mode];
    $('#lName').textContent = s.name;
    const nextR = D.ROAD.find(r => r.t > Math.max(s.best, META.total()));
    $('#lTro').textContent = '🏆 ' + fmtN(META.total()) + (nextR ? `  → ${nextR.t}` : '');
    $('#lCoin').textContent = fmtN(s.coins); $('#lGem').textContent = fmtN(s.gems);
    $('#lHero').textContent = H.name; $('#lLv').textContent = 'Lv ' + s.lv[H.id]; $('#lRole').textContent = H.role; $('#lHTro').textContent = s.tro[H.id];
    $('#lMi').textContent = M.icon; $('#lMi').style.background = M.col; $('#lMt').textContent = M.name + (s.mode === 'boss' ? ` Lv.${s.bossLv}` : '');
    const maps = D.MAPS.filter(m => m.mode === s.mode);
    $('#lMs').textContent = maps.map(m => m.name).join(' · ');
    const k = Math.min(100, s.keys);
    $('#lKey').style.width = k + '%'; $('#lKeyT').textContent = `열쇠 ${s.keys}/100`;
    $('#bBox').classList.toggle('ready', s.keys >= 100);
    $('#dQuest').classList.toggle('hide', !META.quests().some(q => !q.done));
    $('#dQuest').textContent = META.quests().filter(q => !q.done).length;
    const roadN = META.roadReady().length; $('#dRoad').classList.toggle('hide', !roadN); $('#dRoad').textContent = roadN;
    const pt = META.passTier(); const passN = D.PASS.filter(p => p.tier <= pt && (!s.pass.f.includes(p.tier) || (s.pass.prem && !s.pass.p.includes(p.tier)))).length;
    $('#dPass').classList.toggle('hide', !passN); $('#dPass').textContent = passN;
    const sh = META.shop(); $('#dShop').classList.toggle('hide', sh.bought.includes('free'));
    const achN = META.achList().filter(a => a.ok && !a.got).length; $('#dSet').classList.toggle('hide', !achN); $('#dSet').textContent = achN;
  }
  function toLobby() {
    closeAll(); GM.quit();
    $('#lobby').classList.remove('hide');
    fitShow(); refreshLobby();
    SND.music('lobby');
  }

  /* ---------- 영웅 목록 ---------- */
  function heroCard(h) {
    const s = S(), own = META.owns(h.id), R = D.RARITY[h.rarity];
    const up = own && META.canUp(h.id);
    return `<button class="card ${own ? '' : 'locked'}" data-h="${h.id}"><div class="rar" style="background:${R.col}"></div>
      <canvas width="300" height="220" data-p="${h.id}" data-s="${s.skinSel[h.id]}"></canvas>
      <div class="nm">${h.name}</div><div class="sub">${h.role} · ${R.name}</div>
      <div class="sub">${own ? `Lv ${s.lv[h.id]} · <span class="tro">🏆 ${s.tro[h.id]}</span>` : `🔒 트로피 ${h.unlock}`}</div>
      ${up ? '<span class="dot" style="top:6px;right:6px">↑</span>' : ''}</button>`;
  }
  function fillHeroes() {
    const g = $('#heroGrid');
    const list = D.HEROES.slice().sort((a, b) => (META.owns(b.id) - META.owns(a.id)) || a.unlock - b.unlock);
    g.innerHTML = list.map(heroCard).join('');
    g.querySelectorAll('canvas').forEach(c => GM.portrait(c, c.dataset.p, c.dataset.s));
    g.querySelectorAll('.card').forEach(c => c.addEventListener('click', () => open('sHero', () => fillHero(c.dataset.h))));
  }
  $('#bHeroes').addEventListener('click', () => open('sHeroes', fillHeroes));
  $('#showcase').addEventListener('click', () => open('sHero', () => fillHero(S().sel)));

  /* ---------- 영웅 상세 ---------- */
  const ICON = { spread: '👊', shot: '🎯', burst: '🪶', lob: '💣', drop: '💧', melee: '🗡️', flame: '🔥', bounce: '🌰', charge: '💨', beam: '🏹', bigLob: '🧊', healZone: '☁️', leap: '🌙', ring: '🌋', turret: '🗼', tornado: '🌀', boomer: '🪃', tongue: '👅', roll: '🦔', swamp: '🐸' };
  function fillHero(id) {
    const s = S(), H = D.HERO[id], own = META.owns(id), lv = s.lv[id], m = D.lvMul(lv);
    $('#hdTitle').textContent = H.name;
    const c = META.upCost(id);
    const A = H.atk, SU = H.sup;
    const dmgTxt = A.type === 'spread' ? `${Math.round(A.dmg * m)} × ${A.n}` : A.type === 'burst' ? `${Math.round(A.dmg * m)} × ${A.n}` : A.type === 'melee' ? `${Math.round(A.dmg * m)} × ${A.hits}` : `${Math.round(A.dmg * m)}`;
    const range = A.range >= 8 ? '아주 김' : A.range >= 6 ? '김' : A.range >= 4 ? '보통' : '짧음';
    const R = D.RARITY[H.rarity];
    $('#hdBody').innerHTML = `
      <div class="hd">
        <div class="port"><div class="rar" style="background:${R.col};border-radius:15px 15px 0 0"></div><canvas id="hdCv" width="600" height="560"></canvas>
          <div style="position:absolute;left:12px;top:12px;font-size:14px;background:rgba(0,0,0,.35);border-radius:8px;padding:2px 8px;color:${R.col}">${R.name}</div>
          <div style="position:absolute;right:12px;top:12px;font-size:16px">🏆 ${s.tro[id]}</div></div>
        <div>
          <div style="font-size:15px;opacity:.9;line-height:1.5">${H.desc}</div>
          <div class="stat"><div>체력<b>${fmtN(H.hp * m * (lv >= D.PASSIVE_LV && H.passive.type === 'hp' ? 1 + H.passive.v : 1))}</b></div><div>공격 피해<b>${dmgTxt}</b></div><div>사거리<b>${range}</b></div><div>장전<b>${(A.reload).toFixed(2)}초</b></div><div>이동 속도<b>${H.speed >= 2.7 ? '아주 빠름' : H.speed >= 2.45 ? '빠름' : '보통'}</b></div><div>역할<b>${H.role}</b></div></div>
          <div class="abil"><div class="ai" style="background:#ff7a5a">${ICON[A.type]}</div><div><div class="at">공격 · ${A.name}</div><div class="ad">${atkDesc(H)}</div></div></div>
          <div class="abil"><div class="ai" style="background:#ffd23a">${ICON[SU.type]}</div><div><div class="at">필살기 · ${SU.name}</div><div class="ad">${SU.desc}</div></div></div>
          <div class="abil ${lv >= D.GADGET_LV ? '' : 'lock'}"><div class="ai" style="background:#5ad06a">⚡</div><div><div class="at">가젯 · ${H.gadget.name} ${lv >= D.GADGET_LV ? '' : `<small>(Lv ${D.GADGET_LV}에 열림)</small>`}</div><div class="ad">${H.gadget.desc} · 한 판에 3번</div></div></div>
          <div class="abil ${lv >= D.PASSIVE_LV ? '' : 'lock'}"><div class="ai" style="background:#c86aff">⭐</div><div><div class="at">특성 · ${H.passive.name} ${lv >= D.PASSIVE_LV ? '' : `<small>(Lv ${D.PASSIVE_LV}에 열림)</small>`}</div><div class="ad">${H.passive.desc}</div></div></div>
          ${own ? `<div class="panel" style="margin-top:8px">
            <div class="row" style="justify-content:space-between"><span style="font-size:20px">레벨 ${lv}${lv >= D.MAX_LV ? ' (최대)' : ''}</span>${c ? `<span style="font-size:13px;opacity:.85">다음 레벨: 체력·피해 +8%</span>` : ''}</div>
            ${c ? `<div class="ptbar" style="margin:8px 0"><i style="width:${Math.min(100, s.pts[id] / c.pt * 100)}%"></i><span>강화석 ${s.pts[id]} / ${c.pt}</span></div>
            <button class="btn y" id="hdUp" ${META.canUp(id) ? '' : 'disabled'}>레벨 업 · 🪙 ${c.coin}</button>` : ''}
          </div>
          <div style="margin:12px 0 6px;font-size:18px">스킨</div><div class="skins" id="hdSkins"></div>
          <div class="row" style="margin-top:12px"><button class="btn y" id="hdSel" style="font-size:20px;padding:12px 30px">${s.sel === id ? '✔ 선택됨' : '이 영웅 선택'}</button><button class="btn b" id="hdTry">훈련장에서 해보기</button></div>`
            : `<div class="panel" style="margin-top:10px;font-size:16px">🔒 트로피 길 ${H.unlock}에서 얻거나 상자에서 나와요.</div>`}
        </div>
      </div>`;
    const cvh = $('#hdCv');
    let alive = true;
    const anim = () => { if (!alive || $('#sHero').classList.contains('hide')) return; const q = cvh.getContext('2d'); q.clearRect(0, 0, 600, 560); q.save(); q.translate(300, 430); q.scale(5, 5); q.fillStyle = 'rgba(0,0,0,.3)'; q.beginPath(); q.ellipse(0, 8, 22, 7, 0, 0, 7); q.fill(); const t = performance.now() / 1000; const sk = (H.skins.find(x => x.id === s.skinSel[id]) || H.skins[0]).c; RND.drawCharacter(q, H.animal, sk, 0, Math.sin(t * 2) * 1.2, 1, 0, -0.3 + Math.sin(t) * 0.4, Math.sin(t * 1.7) > 0.8 ? 0.2 : 0, t, { uid: 5 }); q.restore(); requestAnimationFrame(anim); };
    requestAnimationFrame(anim);
    if (!own) return;
    const sks = $('#hdSkins');
    sks.innerHTML = H.skins.map(k => { const has = s.skins[id].includes(k.id); return `<button class="skin ${s.skinSel[id] === k.id ? 'sel' : ''}" data-k="${k.id}"><canvas width="200" height="140" data-p="${id}" data-s="${k.id}"></canvas><div>${k.name}</div><div style="opacity:.85">${has ? (s.skinSel[id] === k.id ? '장착 중' : '장착') : `💎 ${k.price}`}</div></button>`; }).join('');
    sks.querySelectorAll('canvas').forEach(cn => GM.portrait(cn, cn.dataset.p, cn.dataset.s));
    sks.querySelectorAll('.skin').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.k;
      if (s.skins[id].includes(k)) { s.skinSel[id] = k; META.save(); SND.play('select'); }
      else if (META.buySkin(id, k)) { SND.play('legend'); toast('새 스킨을 샀어요!'); }
      else { toast('젬이 부족해요'); return; }
      alive = false; fillHero(id);
    }));
    const up = $('#hdUp');
    if (up) up.addEventListener('click', () => { if (META.levelUp(id)) { SND.play('level'); toast(`${H.name} 레벨 ${s.lv[id]}!` + (s.lv[id] === D.GADGET_LV ? ' 가젯이 열렸어요' : s.lv[id] === D.PASSIVE_LV ? ' 특성이 열렸어요' : '')); alive = false; fillHero(id); } });
    $('#hdSel').addEventListener('click', () => { s.sel = id; META.save(); SND.play('select'); alive = false; fillHero(id); });
    $('#hdTry').addEventListener('click', () => { s.sel = id; META.save(); closeAll(); GM.start('train', { map: 'train', skipIntro: true }); });
  }
  function atkDesc(H) {
    const A = H.atk;
    return { spread: `주먹 ${A.n}개를 부채꼴로 날려요. 가까울수록 많이 맞아요.`, shot: '아주 멀리 날아가는 한 발. 멀리서 견제하기 좋아요.', burst: `깃털 ${A.n}발을 빠르게 연달아 쏴요.`, lob: '벽 너머로 포물선을 그리며 떨어져 터져요.', drop: `적은 뚫고 지나가며 피해를 주고, 지나가는 아군은 ${A.heal} 회복시켜요.`, melee: `가까운 앞쪽을 ${A.hits}번 베어요.`, flame: '짧은 거리에 불꽃을 뿜어 여러 적을 한 번에 태워요.', bounce: `벽에 ${A.bounces}번까지 튕기는 도토리 ${A.n}개를 던져요.`, boomer: '갔다가 돌아오는 부메랑. 갈 때와 올 때 두 번 맞힐 수 있어요.', tongue: '혀를 쭉 뻗어 처음 닿은 적에게 피해를 주고 내 쪽으로 끌어당겨요.' }[A.type];
  }

  /* ---------- 모드 ---------- */
  function fillModes() {
    const s = S(), L = $('#modeList');
    const order = ['gem', 'zone', 'solo', 'boss', 'train'];
    L.innerHTML = order.map(k => { const M = D.MODES[k]; const maps = D.MAPS.filter(m => m.mode === k).map(m => m.name).join(' · '); return `<button class="mcard ${s.mode === k ? 'sel' : ''}" data-m="${k}" style="background:linear-gradient(135deg,${M.col},#2a1f6a)"><span class="ic">${M.icon}</span><div class="t out">${M.name}</div><div class="d">${M.desc}</div><div class="d" style="opacity:.75">맵: ${maps}</div>${k === 'boss' ? `<div class="row" style="margin-top:8px" id="bossLv"></div>` : ''}</button>`; }).join('');
    const bl = $('#bossLv');
    for (let i = 1; i <= Math.min(10, s.bossMax); i++) { const b = document.createElement('span'); b.className = 'btn ' + (s.bossLv === i ? 'y' : 'gray'); b.style.padding = '4px 10px'; b.style.fontSize = '14px'; b.textContent = 'Lv' + i; b.addEventListener('click', e => { e.stopPropagation(); s.bossLv = i; s.mode = 'boss'; META.save(); fillModes(); }); bl.appendChild(b); }
    L.querySelectorAll('.mcard').forEach(c => c.addEventListener('click', () => { s.mode = c.dataset.m; META.save(); SND.play('select'); close(); }));
  }
  $('#bMode').addEventListener('click', () => open('sModes', fillModes));

  /* ---------- 플레이 ---------- */
  $('#bPlay').addEventListener('click', () => {
    SND.init(); SND.play('select');
    const s = S();
    if (!s.tut) { $('#lobby').classList.add('hide'); GM.startTutorial(); return; }
    if (!META.owns(s.sel)) s.sel = s.owned[0];
    $('#lobby').classList.add('hide');
    if (s.mode === 'train') GM.start('train', { map: 'train', skipIntro: true });
    else GM.start(s.mode);
  });
  GM.onEnd = (res, w, me, quit) => {
    if (!res) { toLobby(); return; }
    showResult(res, w, me);
  };

  /* ---------- 결과 ---------- */
  function showResult(res, w, me) {
    GM.quit();
    const s = S(), r = res.result;
    const title = w.mode === 'solo' ? (res.rank === 1 ? '1등! 최후의 생존자' : `${res.rank}등`) : w.mode === 'boss' ? (r === 'win' ? '보스 격파!' : '레이드 실패') : r === 'win' ? '승리!' : r === 'lose' ? '패배' : '무승부';
    const card = (h) => `<div class="pc" style="background:${h.team === me.team ? 'rgba(58,160,255,.35)' : 'rgba(255,74,90,.35)'}">${h === me && res.mvp ? '<span class="mvp">MVP</span>' : ''}<canvas width="236" height="160" data-p="${h.hid}" data-s="${h.skin}"></canvas><div>${h.me ? '⭐ ' : '🤖 '}${h.name}</div><div style="opacity:.85">처치 ${h.kills} · 피해 ${fmtN(h.dmgDealt)}${h.healDone > 500 ? ` · 회복 ${fmtN(h.healDone)}` : ''}${w.mode === 'gem' ? ` · 💎${h.gemsPicked}` : ''}</div></div>`;
    let teams = '';
    if (w.mode === 'solo') teams = `<div class="teamrow">${w.heroes.slice().sort((a, b) => (a.rank || 1) - (b.rank || 1)).slice(0, 4).map(card).join('')}</div>`;
    else { teams = `<div class="teamrow">${w.heroes.filter(h => h.team === me.team).map(card).join('')}</div>`; if (w.mode !== 'boss') teams += `<div class="teamrow">${w.heroes.filter(h => h.team !== me.team).map(card).join('')}</div>`; }
    const troTxt = w.mode === 'boss' ? '' : `<div style="font-size:22px;margin:4px 0">🏆 ${res.before} → <b style="color:${res.tro >= 0 ? '#7aff8a' : '#ff8a9a'}">${res.after}</b> (${res.tro >= 0 ? '+' : ''}${res.tro})</div>`;
    $('#resBody').innerHTML = `
      <div class="rbig out ${r}">${title}</div>${troTxt}${teams}
      <div class="rew">${res.firstWin ? '<div style="background:#ffd23a;color:#3a1a00">🎉 오늘 첫 승리 보너스!</div>' : ''}<div>🪙 +${res.coin}</div><div>🗝️ 열쇠 +${res.keys}</div><div>🎫 패스 +${res.xp} XP</div>${res.mvp ? '<div>⭐ MVP</div>' : ''}</div>
      ${res.quests.map(q => `<div style="color:#ffd23a;font-size:16px">📜 퀘스트 완료: ${META.questText(q)} (+${q.xp} XP, 🪙${q.coin})</div>`).join('')}
      <div class="row" style="justify-content:center;margin-top:12px"><button class="btn y" id="rAgain" style="font-size:20px;padding:12px 30px">다시 하기</button><button class="btn b" id="rLobby">로비로</button></div>`;
    $('#resBody').querySelectorAll('canvas').forEach(c => GM.portrait(c, c.dataset.p, c.dataset.s));
    $('#result').classList.remove('hide'); stack = ['result'];
    $('#rAgain').addEventListener('click', () => { closeAll(); $('#lobby').classList.add('hide'); GM.start(s.mode); });
    $('#rLobby').addEventListener('click', () => toLobby());
    // 새로 열린 트로피 길 보상 알림
    const rn = META.roadReady().length; if (rn) setTimeout(() => toast(`트로피 길 보상 ${rn}개를 받을 수 있어요!`), 600);
    SND.music('lobby');
  }

  /* ---------- 퀘스트 ---------- */
  function fillQuest() {
    const qs = META.quests();
    $('#questBody').innerHTML = `<div class="list">${qs.map(q => `<div class="qrow"><span style="font-size:28px">${q.done ? '✅' : '📜'}</span><div class="qt">${META.questText(q)}<div style="font-size:13px;opacity:.8">보상: 패스 ${q.xp} XP · 🪙 ${q.coin}</div></div><div class="ptbar"><i style="width:${q.p / q.goal * 100}%"></i><span>${fmtN(q.p)} / ${fmtN(q.goal)}</span></div></div>`).join('')}</div>
      <p style="opacity:.8;font-size:14px">퀘스트는 매일 새로 바뀌어요. 다 채우면 보상을 자동으로 받아요.</p>`;
  }
  $('#bQuest').addEventListener('click', () => open('sQuest', fillQuest));

  /* ---------- 시즌 패스 ---------- */
  const rewTxt = r => r.coin ? `🪙<br>${r.coin}` : r.gem ? `💎<br>${r.gem}` : r.box ? `${D.BOXES[r.box].name}` : r.skin ? `👕 스킨<br>${D.HERO[r.skin.split(':')[0]].skins.find(k => k.id === r.skin.split(':')[1]).name}` : r.hero ? `🐾 ${D.HERO[r.hero].name}` : '';
  function fillPass() {
    const s = S(), pt = META.passTier(), xp = s.pass.xp % D.PASS_XP;
    $('#passBody').innerHTML = `
      <div class="row" style="justify-content:space-between;margin-bottom:10px"><div style="font-size:20px">단계 ${pt} / ${D.PASS.length}<div class="ptbar" style="width:240px;margin-top:4px"><i style="width:${pt >= D.PASS.length ? 100 : xp / D.PASS_XP * 100}%"></i><span>${pt >= D.PASS.length ? '완료!' : `${xp} / ${D.PASS_XP} XP`}</span></div></div>
      ${s.pass.prem ? '<div class="btn y">✨ 프리미엄 패스 보유</div>' : `<button class="btn y" id="buyPass">✨ 프리미엄 패스 · 💎 ${D.PASS_PRICE}</button>`}</div>
      <div style="font-size:13px;opacity:.8;margin-bottom:8px">경기와 퀘스트로 XP를 모아요. 프리미엄 패스는 게임에서 모은 젬으로만 살 수 있어요 (진짜 돈 X).</div>
      <div class="pass">${D.PASS.map(p => {
        const fG = s.pass.f.includes(p.tier), pG = s.pass.p.includes(p.tier), ok = pt >= p.tier;
        return `<div class="tier"><div class="tn">${p.tier}</div><div class="tc prem ${pG ? 'got' : ok && s.pass.prem ? 'can' : ''} ${s.pass.prem ? '' : 'lock'}" data-t="${p.tier}" data-p="1">${rewTxt(p.prem)}${pG ? '<br>✔' : ''}</div><div class="tc free ${fG ? 'got' : ok ? 'can' : ''}" data-t="${p.tier}" data-p="0">${rewTxt(p.free)}${fG ? '<br>✔' : ''}</div></div>`;
      }).join('')}</div>`;
    const b = $('#buyPass'); if (b) b.addEventListener('click', () => { if (META.buyPass()) { SND.play('legend'); toast('프리미엄 패스를 열었어요!'); fillPass(); } else toast('젬이 부족해요'); });
    $$('#passBody .tc.can').forEach(c => c.addEventListener('click', () => { const out = META.claimPass(+c.dataset.t, c.dataset.p === '1'); if (out) { reward(out, () => { fillPass(); refreshLobby(); }); } }));
  }
  $('#bPass').addEventListener('click', () => open('sPass', fillPass));

  /* ---------- 트로피 길 ---------- */
  function fillRoad() {
    const s = S(), t = Math.max(s.best, META.total());
    $('#roadBody').innerHTML = `<div style="font-size:20px;margin-bottom:10px">내 최고 트로피 🏆 ${t}</div><div class="road">${D.ROAD.map(r => {
      const got = s.road.includes(r.t), ok = t >= r.t;
      return `<div class="rd" style="${ok ? '' : 'opacity:.55'}"><div class="rt">🏆 ${r.t}</div><div class="rr">${rewTxt(r.r).replace('<br>', ' ')}</div>${got ? '✔ 받음' : ok ? `<button class="btn y" data-t="${r.t}">받기</button>` : '🔒'}</div>`;
    }).join('')}</div>`;
    $$('#roadBody button[data-t]').forEach(b => b.addEventListener('click', () => { const out = META.claimRoad(+b.dataset.t); if (out) reward(out, () => { fillRoad(); refreshLobby(); }); }));
  }
  $('#bRoad').addEventListener('click', () => open('sRoad', fillRoad));

  /* ---------- 상점 ---------- */
  function fillShop() {
    const sh = META.shop(), s = S();
    const icon = o => o.k === 'free' ? '🎁' : o.k === 'pts' ? '🔷' : o.k === 'box' ? '📦' : '🪙';
    $('#shopBody').innerHTML = `<div style="font-size:18px;margin-bottom:8px">오늘의 상품 <small style="opacity:.75">(매일 바뀌어요)</small></div><div class="shop">${sh.offers.map(o => {
      const sold = sh.bought.includes(o.id);
      return `<div class="offer ${sold ? 'sold' : ''}"><div class="oi">${icon(o)}</div>${o.k === 'pts' ? `<canvas width="160" height="90" data-p="${o.hero}" data-s="${s.skinSel[o.hero]}" style="width:80px;height:45px"></canvas>` : ''}<div style="font-size:16px">${o.name}</div><button class="btn ${o.cur === 'gem' ? 'p' : 'y'}" data-o="${o.id}" ${sold ? 'disabled' : ''} style="margin-top:8px">${sold ? '구매 완료' : o.price ? (o.cur === 'gem' ? '💎 ' : '🪙 ') + o.price : '무료!'}</button></div>`;
    }).join('')}</div>
    <div style="font-size:18px;margin:16px 0 8px">스킨</div><div class="shop">${D.HEROES.filter(h => META.owns(h.id)).flatMap(h => h.skins.filter(k => k.price && !s.skins[h.id].includes(k.id)).map(k => `<div class="offer"><canvas width="200" height="140" data-p="${h.id}" data-s="${k.id}" style="width:100px;height:70px"></canvas><div style="font-size:15px">${k.name}</div><button class="btn p" data-sk="${h.id}:${k.id}" style="margin-top:6px">💎 ${k.price}</button></div>`)).join('') || '<div style="opacity:.7">살 수 있는 스킨이 없어요</div>'}</div>
    <p style="opacity:.75;font-size:13px">젬은 상자 · 트로피 길 · 시즌 패스에서 얻어요. 진짜 돈은 필요 없어요.</p>`;
    $$('#shopBody canvas').forEach(c => GM.portrait(c, c.dataset.p, c.dataset.s));
    $$('#shopBody button[data-o]').forEach(b => b.addEventListener('click', () => { const out = META.buy(b.dataset.o); if (!out) { toast('재화가 부족해요'); return; } SND.play('coin'); reward(out, () => { fillShop(); refreshLobby(); }); }));
    $$('#shopBody button[data-sk]').forEach(b => b.addEventListener('click', () => { const [h, k] = b.dataset.sk.split(':'); if (META.buySkin(h, k)) { SND.play('legend'); toast('스킨을 샀어요!'); fillShop(); refreshLobby(); } else toast('젬이 부족해요'); }));
  }
  $('#bShop').addEventListener('click', () => open('sShop', fillShop));

  /* ---------- 랭킹 ---------- */
  function fillRank() {
    const b = $('#rankBody');
    b.innerHTML = '<div style="opacity:.8">불러오는 중...</div>';
    NET.push();
    NET.board().then(list => {
      const meI = list.findIndex(x => x.me);
      const row = (x, i) => `<div class="rd" style="${x.me ? 'outline:3px solid #ffd23a' : ''}"><div class="rt">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</div><canvas width="90" height="70" data-p="${D.HERO[x.h] ? x.h : 'mungchi'}" data-s="base" style="width:45px;height:35px"></canvas><div class="rr">${(x.n || '?').replace(/</g, '')}${x.me ? ' (나)' : ''}<div style="font-size:12px;opacity:.75">${D.HERO[x.h] ? D.HERO[x.h].name : ''} · 승리 ${x.w || 0}</div></div><div style="font-size:18px">🏆 ${x.t}</div></div>`;
      b.innerHTML = `<div style="opacity:.8;font-size:14px;margin-bottom:8px">진짜 플레이어들의 트로피 순위예요 (경기가 끝날 때마다 내 기록이 올라가요).</div>
        ${meI >= 0 ? `<div style="font-size:18px;margin-bottom:8px">내 순위: ${meI + 1}위 / ${list.length}명</div>` : '<div style="margin-bottom:8px;opacity:.85">트로피를 얻으면 랭킹에 올라가요</div>'}
        <div class="road">${list.slice(0, 50).map(row).join('') || '<div style="opacity:.7">아직 아무도 없어요. 첫 번째가 되어 보세요!</div>'}</div>`;
      b.querySelectorAll('canvas').forEach(c => GM.portrait(c, c.dataset.p, c.dataset.s));
    }).catch(() => { b.innerHTML = '<div style="font-size:16px">랭킹 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.</div>'; });
  }
  $('#bRank').addEventListener('click', () => open('sRank', fillRank));

  /* ---------- 설정 ---------- */
  function fillSet() {
    const s = S(), st = s.stats;
    $('#setBody').innerHTML = `
      <div class="panel"><div style="font-size:18px;margin-bottom:6px">이름</div><div class="row"><input type="text" id="nmIn" maxlength="10" value="${s.name.replace(/"/g, '')}" style="max-width:240px"><button class="btn b" id="nmOk">바꾸기</button></div></div>
      <div class="panel" style="margin-top:10px"><div style="font-size:18px;margin-bottom:6px">기록</div>
        <div class="stat"><div>경기<b>${st.games}</b></div><div>승리<b>${st.wins}</b></div><div>승률<b>${st.games ? Math.round(st.wins / st.games * 100) : 0}%</b></div><div>처치<b>${st.kills}</b></div><div>생존전 1등<b>${st.solo1}</b></div><div>보스 격파<b>${st.bossWins}</b></div><div>MVP<b>${st.mvp}</b></div><div>총 피해<b>${fmtN(st.dmg)}</b></div><div>최고 트로피<b>${Math.max(s.best, META.total())}</b></div></div></div>
      <div class="panel" style="margin-top:10px"><div style="font-size:18px;margin-bottom:6px">업적</div><div class="road" id="achList"></div></div>
      <div class="panel" style="margin-top:10px"><div style="font-size:18px;margin-bottom:6px">소리</div>
        <div class="row">음악 <input type="range" id="vM" min="0" max="1" step="0.05" value="${s.set.music}"> 효과음 <input type="range" id="vS" min="0" max="1" step="0.05" value="${s.set.sfx}"></div></div>
      <div class="panel" style="margin-top:10px"><div style="font-size:18px;margin-bottom:6px">화면</div>
        <div class="row"><label><input type="checkbox" id="optShake" ${s.set.noShake ? '' : 'checked'}> 화면 흔들림</label><label style="margin-left:14px"><input type="checkbox" id="optLite" ${s.set.lite ? 'checked' : ''}> 효과 줄이기 (느린 폰)</label></div></div>
      <div class="panel" style="margin-top:10px"><div style="font-size:18px;margin-bottom:6px">조작법</div>
        <div style="font-size:14px;line-height:1.7">💻 PC: WASD 이동 · 마우스로 조준 · 왼쪽 클릭 공격(누르고 있으면 연사) · 오른쪽 클릭 또는 E 필살기 · Q 가젯 · Space 가장 가까운 적 자동 조준 · Esc 메뉴<br>📱 폰: 왼쪽 화면을 끌어서 이동 · 빨간 버튼 톡 = 자동 조준, 끌었다 떼면 그 방향으로 · 노란 버튼 = 필살기(꽉 차면) · 초록 버튼 = 가젯</div></div>
      <div class="panel" style="margin-top:10px"><div style="font-size:18px;margin-bottom:6px">저장 백업</div>
        <div style="font-size:13px;opacity:.8;margin-bottom:6px">진행은 이 기기에 자동 저장돼요. 다른 기기로 옮기려면 백업 코드를 복사해서 붙여 넣으세요.</div>
        <div class="row"><button class="btn b" id="bkOut">백업 코드 만들기</button><button class="btn" id="bkIn">코드로 불러오기</button><button class="btn gray" id="bkReset">처음부터</button></div>
        <textarea id="bkTxt" rows="3" style="margin-top:8px" placeholder="SQR1-..."></textarea></div>`;
    $('#achList').innerHTML = META.achList().map(a => `<div class="rd" style="${a.ok ? '' : 'opacity:.55'}"><div style="font-size:24px">${a.got ? '🏅' : a.ok ? '✨' : '🔒'}</div><div class="rr">${a.name}<div style="font-size:12px;opacity:.8">${a.d}</div></div><div>💎 ${a.r.gem}</div>${a.got ? '✔' : a.ok ? `<button class="btn y" data-a="${a.id}">받기</button>` : ''}</div>`).join('');
    $$('#achList button[data-a]').forEach(b => b.addEventListener('click', () => { const out = META.claimAch(b.dataset.a); if (out) { reward(out); fillSet(); refreshLobby(); } }));
    $('#optShake').addEventListener('change', e => { s.set.noShake = !e.target.checked; META.save(); });
    $('#optLite').addEventListener('change', e => { s.set.lite = e.target.checked; META.save(); });
    $('#nmOk').addEventListener('click', () => { const v = $('#nmIn').value.trim().slice(0, 10); if (v) { s.name = v; META.save(); toast('이름을 바꿨어요'); refreshLobby(); } });
    $('#vM').addEventListener('input', e => { s.set.music = +e.target.value; SND.setVol(s.set.music, s.set.sfx); META.save(); });
    $('#vS').addEventListener('input', e => { s.set.sfx = +e.target.value; SND.setVol(s.set.music, s.set.sfx); META.save(); SND.play('coin'); });
    $('#bkOut').addEventListener('click', () => { $('#bkTxt').value = META.exportCode(); $('#bkTxt').select(); try { navigator.clipboard.writeText($('#bkTxt').value); toast('복사했어요'); } catch (e) { } });
    $('#bkIn').addEventListener('click', () => { if (META.importCode($('#bkTxt').value.trim())) { toast('불러왔어요!'); fillSet(); refreshLobby(); } else toast('코드가 올바르지 않아요'); });
    $('#bkReset').addEventListener('click', () => { if (confirm('정말 처음부터 할까요? 모든 진행이 사라져요.')) { META.reset(); fillSet(); refreshLobby(); } });
  }
  $('#bSet').addEventListener('click', () => open('sSet', fillSet));
  $('#bProf').addEventListener('click', () => open('sSet', fillSet));

  /* ---------- 보상 보여주기 / 상자 열기 ---------- */
  function reward(out, done) {
    // 상자가 있으면 상자 열기, 아니면 알림
    const boxes = out.filter(o => o.k === 'box');
    const rest = out.filter(o => o.k !== 'box');
    if (rest.length) toast(rest.map(o => o.k === 'coin' ? `🪙 ${o.v}` : o.k === 'gem' ? `💎 ${o.v}` : o.k === 'hero' ? `새 영웅 ${D.HERO[o.id].name}!` : o.k === 'skin' ? '새 스킨!' : o.k === 'pts' ? `${D.HERO[o.hero].name} 강화석 ${o.v}` : '').join(' · '));
    if (rest.some(o => o.k === 'hero')) SND.play('legend'); else SND.play('coin');
    const next = () => { const b = boxes.shift(); if (b) openBoxAnim(b.box, next); else done && done(); };
    next();
  }
  $('#bBox').addEventListener('click', () => {
    const s = S();
    if (s.keys < 100) { toast(`열쇠가 ${100 - s.keys}개 더 필요해요 (경기를 하면 모여요)`); return; }
    s.keys -= 100; META.save();
    openBoxAnim('big', () => refreshLobby());
  });
  function openBoxAnim(type, done) {
    const B = D.BOXES[type];
    const items = META.openBox(type);
    const scr = $('#boxscr'), cvb = $('#boxcv'), q = cvb.getContext('2d');
    const d = Math.min(2, devicePixelRatio || 1); const r = cvb.getBoundingClientRect();
    scr.classList.remove('hide');
    cvb.width = (r.width || 400) * d; cvb.height = (r.height || 320) * d;
    let stage = 0, t0 = performance.now(), idx = -1, alive = true, taps = 0;
    $('#boxtxt').textContent = B.name; $('#boxsub').textContent = `아이템 ${items.length}개`;
    SND.play('boxShake');
    function draw() {
      if (!alive) return;
      const t = (performance.now() - t0) / 1000, W = cvb.width, H = cvb.height;
      q.clearRect(0, 0, W, H);
      q.save(); q.translate(W / 2, H * 0.62); const s = H / 260; q.scale(s, s);
      // 빛
      if (stage >= 1) { q.save(); q.rotate(t * 0.5); const rg = q.createRadialGradient(0, 0, 10, 0, 0, 120); rg.addColorStop(0, 'rgba(255,230,120,.35)'); rg.addColorStop(1, 'rgba(255,230,120,0)'); q.fillStyle = rg; for (let i = 0; i < 12; i++) { q.rotate(Math.PI / 6); q.beginPath(); q.moveTo(0, 0); q.lineTo(-18, -120); q.lineTo(18, -120); q.fill(); } q.restore(); }
      if (stage === 0) {
        const sh = Math.sin(t * 40) * Math.min(6, 2 + taps * 2);
        q.rotate(sh * 0.01);
        boxShape(q, B.col, 0);
      } else if (idx < 0) boxShape(q, B.col, 1);
      else {
        const it = items[idx], k = Math.min(1, (performance.now() - shownAt) / 250);
        q.scale(0.6 + k * 0.4, 0.6 + k * 0.4);
        itemShape(q, it, t);
      }
      q.restore();
      requestAnimationFrame(draw);
    }
    let shownAt = 0;
    function nextItem() {
      idx++;
      if (idx >= items.length) { alive = false; scr.classList.add('hide'); scr.onclick = null; done && done(); return; }
      shownAt = performance.now();
      const it = items[idx];
      $('#boxtxt').textContent = it.k === 'coin' ? `🪙 코인 ${it.v}` : it.k === 'gem' ? `💎 젬 ${it.v}` : it.k === 'pts' ? `${D.HERO[it.hero].name} 강화석 +${it.v}` : it.k === 'hero' ? `✨ 새 영웅! ${D.HERO[it.id].name}` : '';
      $('#boxsub').textContent = it.k === 'hero' ? `${D.RARITY[D.HERO[it.id].rarity].name} · ${D.HERO[it.id].role}` : `${idx + 1} / ${items.length}`;
      SND.play(it.k === 'hero' ? 'legend' : 'item');
    }
    scr.onclick = () => {
      if (stage === 0) { taps++; SND.play('boxShake'); if (taps >= 2 || performance.now() - t0 > 900) { stage = 1; SND.play('boxOpen'); setTimeout(nextItem, 350); } return; }
      if (idx >= 0) nextItem();
    };
    draw();
  }
  function boxShape(q, col, open) {
    q.fillStyle = 'rgba(0,0,0,.3)'; q.beginPath(); q.ellipse(0, 50, 80, 16, 0, 0, 7); q.fill();
    q.fillStyle = '#1a1030'; q.fillRect(-72, -40, 144, 94);
    q.fillStyle = col; q.fillRect(-66, -34, 132, 82);
    q.fillStyle = 'rgba(255,255,255,.25)'; q.fillRect(-66, -34, 132, 10);
    q.fillStyle = '#ffd23a'; q.fillRect(-12, -34, 24, 82);
    q.save(); if (open) { q.translate(-76, -40); q.rotate(-0.6); q.translate(76, 40); }
    q.fillStyle = '#1a1030'; q.fillRect(-78, -66, 156, 32);
    q.fillStyle = col; q.fillRect(-72, -60, 144, 22);
    q.fillStyle = '#ffd23a'; q.fillRect(-12, -60, 24, 22);
    q.restore();
    if (open) { q.fillStyle = 'rgba(255,240,180,.9)'; q.beginPath(); q.ellipse(0, -36, 60, 12, 0, 0, 7); q.fill(); }
  }
  function itemShape(q, it, t) {
    if (it.k === 'hero') { const H = D.HERO[it.id]; q.scale(3.2, 3.2); RND.drawCharacter(q, H.animal, H.skins[0].c, 0, 10, 1, 0, -0.3, 0, t, { uid: 9 }); return; }
    if (it.k === 'pts') { const H = D.HERO[it.hero]; q.save(); q.scale(1.6, 1.6); RND.drawCharacter(q, H.animal, H.skins[0].c, -26, 20, 1, 0, 0, 0, t, { uid: 9 }); q.restore(); q.fillStyle = '#3a8aff'; q.beginPath(); q.moveTo(50, -50); q.lineTo(80, -20); q.lineTo(50, 10); q.lineTo(20, -20); q.fill(); q.fillStyle = '#a8d0ff'; q.beginPath(); q.moveTo(50, -50); q.lineTo(80, -20); q.lineTo(50, -20); q.fill(); return; }
    if (it.k === 'gem') { q.scale(4, 4); RND.gemShape(q, 0, -8, 1, '#5aff9a'); return; }
    // 코인 더미
    for (let i = 0; i < 7; i++) { const x = (i % 4) * 30 - 45, y = -Math.floor(i / 4) * 22 + 10; q.fillStyle = '#a86a00'; q.beginPath(); q.ellipse(x, y + 4, 22, 10, 0, 0, 7); q.fill(); q.fillStyle = '#ffd23a'; q.beginPath(); q.ellipse(x, y, 22, 10, 0, 0, 7); q.fill(); q.fillStyle = '#fff0a0'; q.beginPath(); q.ellipse(x - 4, y - 2, 8, 3, 0, 0, 7); q.fill(); }
  }

  /* ---------- 시작 ---------- */
  SND.setVol(S().set.music, S().set.sfx);
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => { SND.init(); if (!$('#lobby').classList.contains('hide')) SND.music('lobby'); }, { once: true, passive: true }));
  toLobby();
  requestAnimationFrame(loop);
  window.UI = { toLobby, refreshLobby, reward, openBoxAnim, toast };
})();
