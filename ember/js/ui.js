/* =====================================================================
   ui.js — 화면(제목·챕터·멈춤·설정·어시스트·결과·엔딩) · 저장 · HUD · 힌트
   저장: localStorage 'ember.v1'
   ===================================================================== */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const CH = LEVELS.CHAPTERS;
  const KEY = 'ember.v1';
  const DEF = {
    v: 1, ch: {}, cur: null, owned: [], deaths: 0,
    set: { music: 0.6, sfx: 0.8, shake: 1, grab: 'hold', timer: 1, tsize: 1, portraitOk: false },
    assist: { speed: 1, stamina: 0, dashes: 1, invincible: 0 },
    hints: {},
  };
  let S;
  try { S = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = Object.assign({}, DEF); }
  S.set = Object.assign({}, DEF.set, S.set || {}); S.assist = Object.assign({}, DEF.assist, S.assist || {}); S.hints = S.hints || {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };

  const G = GAME;
  G.owned = (ci, ri, id) => S.owned.includes(`${ci}-${ri}-${id}`);
  const usingAssist = () => S.assist.speed < 1 || +S.assist.stamina || +S.assist.dashes === 2 || +S.assist.invincible;
  function applyAssist() {
    G.assist = { speed: +S.assist.speed, stamina: !!+S.assist.stamina, dashes: +S.assist.dashes, invincible: !!+S.assist.invincible };
  }
  function applySet() {
    AUD.setVol(+S.set.music, +S.set.sfx);
    G.settings.shake = +S.set.shake;
    IN.grabToggle = S.set.grab === 'toggle';
    $('#hTimeW').style.display = +S.set.timer ? '' : 'none';
    document.documentElement.style.setProperty('--ts', S.set.tsize);
  }
  applyAssist(); applySet();

  const fmt = t => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`; };
  const emberTotal = ci => CH[ci].rooms.reduce((n, r) => n + r.map.join('').split('e').length - 1, 0);
  const ownedIn = ci => S.owned.filter(k => k.startsWith(ci + '-')).length;
  const unlocked = ci => ci === 0 || (S.ch[CH[ci - 1].id] && S.ch[CH[ci - 1].id].done);

  /* ---------- 화면 전환 ---------- */
  const screens = ['title', 'chapters', 'pause', 'settings', 'assist', 'complete', 'ending'];
  let back = null;
  function show(id) {
    if (id) ['#hint', '#roomName', '#banner'].forEach(s => $(s).classList.remove('on'));
    screens.forEach(s => $('#' + s).classList.toggle('on', s === id));
    $('#hud').classList.toggle('on', G.mode === 'play' && !id);
    $('#touch').classList.toggle('on', G.mode === 'play' && !id && isTouch());
    menuFocus(id);
  }
  const isTouch = () => IN.usingTouch || matchMedia('(pointer:coarse)').matches;
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 1800); }

  /* ---------- 키보드로 메뉴 고르기 ---------- */
  let focusList = [], fi = 0;
  function menuFocus(id) {
    focusList = id ? [...document.querySelectorAll('#' + id + ' .btn:not([disabled]), #' + id + ' .card:not(.lock)')].filter(b => b.offsetParent !== null) : [];
    fi = 0; mark();
  }
  function mark() { document.querySelectorAll('.sel').forEach(b => b.classList.remove('sel')); if (focusList[fi]) { focusList[fi].classList.add('sel'); focusList[fi].scrollIntoView && focusList[fi].scrollIntoView({ block: 'nearest', inline: 'center' }); } }
  addEventListener('keydown', e => {
    if (!focusList.length) return;
    const k = e.code;
    if (['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(k)) { fi = (fi + 1) % focusList.length; mark(); AUD.play('click'); }
    else if (['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(k)) { fi = (fi - 1 + focusList.length) % focusList.length; mark(); AUD.play('click'); }
    else if (['Enter', 'Space', 'KeyC', 'KeyJ'].includes(k)) { e.preventDefault(); focusList[fi] && focusList[fi].click(); }
    else if (k === 'Escape' || k === 'KeyX') { if (back) { e.preventDefault(); back(); } }
  });
  document.addEventListener('click', e => { if (e.target.closest('.btn,.card,.opt')) { AUD.init(); AUD.play('select'); } }, true);

  /* ---------- 제목 ---------- */
  function toTitle() {
    G.mode = 'menu'; G.paused = false;
    G.menuScene(4);
    G.W.embers.forEach(e => e.st = 3);
    AUD.startMusic(5);
    AUD.setWind(false);
    $('#bContinue').style.display = S.cur ? '' : 'none';
    if (S.cur) $('#bContinue').textContent = `이어하기 · ${CH[S.cur.ci].name} ${S.cur.ri + 1}번 방`;
    $('#bPlay').classList.toggle('main', !S.cur);
    const tot = CH.reduce((n, c, i) => n + emberTotal(i), 0);
    const done = CH.filter(c => S.ch[c.id] && S.ch[c.id].done).length;
    $('#tStats').innerHTML = `완주한 챕터 ${done}/${CH.length} · 불씨 ${S.owned.length}/${tot} · 넘어진 횟수 ${S.deaths}`;
    back = null;
    show('title');
  }
  $('#bContinue').onclick = () => { if (!S.cur) return; start(S.cur.ci, S.cur.ri, S.cur); };
  $('#bPlay').onclick = () => toChapters();
  $('#bSet').onclick = () => openSettings(toTitle);
  $('#bAssist').onclick = () => openAssist(toTitle);

  /* ---------- 챕터 ---------- */
  const chArt = {};
  function chapterArt(ci) {
    if (chArt[ci]) return chArt[ci];
    const C = CH[ci], W = PHYS.build(C.rooms[0]);
    const cv = ART.mk(320, 120), g = cv.getContext('2d');
    const bg = ART.renderBg(C.tile, 320, 180);
    for (const L of bg) g.drawImage(L.c, 0, -30);
    g.drawImage(ART.renderRoom(W, C.tile), 0, -60);
    return (chArt[ci] = cv.toDataURL());
  }
  function toChapters() {
    const list = $('#chList'); list.innerHTML = '';
    CH.forEach((C, ci) => {
      const st = S.ch[C.id] || {};
      const lock = !unlocked(ci);
      const b = document.createElement('button');
      b.className = 'card' + (lock ? ' lock' : '');
      b.innerHTML = `${st.done ? '<span class="badge">완주</span>' : ''}<div class="no">CHAPTER ${ci + 1}</div><div class="nm">${lock ? '???' : C.name}</div><div class="sb">${lock ? '앞 챕터를 깨면 열려요' : C.sub}</div>
        <div class="art" style="background-image:url(${lock ? '' : chapterArt(ci)});${lock ? 'background:#120a10' : ''}"></div>
        <div class="st">🔥 불씨 ${ownedIn(ci)}/${emberTotal(ci)}<br>⏱ 최고 ${st.best ? fmt(st.best) : '-'}<br>✕ 최소 넘어짐 ${st.bestD != null ? st.bestD : '-'}</div>`;
      b.onclick = () => { if (lock) { toast('앞 챕터를 먼저 깨 주세요'); return; } start(ci, 0); };
      list.appendChild(b);
    });
    back = toTitle; show('chapters');
  }
  $('#chBack').onclick = () => toTitle();

  /* ---------- 게임 시작/진행 ---------- */
  let bannerT = null;
  function start(ci, ri, resume) {
    AUD.init(); applyAssist();
    show(null);
    G.start(ci, ri, resume);
    show(null);
    if (!resume || ri === 0) chapterBanner(ci);
    S.cur = { ci, ri, deaths: G.deaths, time: G.time, emb: G.emb.slice() }; save();
    back = null;
  }
  function chapterBanner(ci) {
    const C = CH[ci];
    $('#bnA').textContent = `CHAPTER ${ci + 1}`; $('#bnB').textContent = C.name; $('#bnC').textContent = C.sub;
    const b = $('#banner'); b.classList.add('on'); AUD.play('chapter');
    clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('on'), 2600);
  }
  let hintT = null, rnT = null;
  G.onRoom = (ci, ri, R) => {
    if (G.mode !== 'play') return;
    const rn = $('#roomName'); rn.textContent = `${CH[ci].name} · ${R.name}`; rn.classList.add('on');
    clearTimeout(rnT); rnT = setTimeout(() => rn.classList.remove('on'), 3000);
    const h = $('#hint');
    const key = `${ci}-${ri}`;
    if (R.hint && G.mode === 'play' && (!S.hints[key] || S.hints[key] < 2)) {
      let txt = R.hint;
      if (isTouch()) txt = txt.replace('← → 이동 · 점프', '왼쪽을 끌어서 이동 · 오른쪽 점프 버튼').replace('방향 + 대시 버튼', '스틱 방향 + 대시 버튼').replace('잡기 버튼을 누르고 있으면', '잡기 버튼을 누르고 있으면');
      else txt = txt.replace('← → 이동 · 점프', '← → 이동 · Space 점프').replace('방향 + 대시 버튼', '방향키 + X').replace('잡기 버튼을', 'Z(또는 Shift)를');
      h.innerHTML = txt; h.classList.add('on');
      clearTimeout(hintT); hintT = setTimeout(() => h.classList.remove('on'), 6500);
      S.hints[key] = (S.hints[key] || 0) + 1;
    } else h.classList.remove('on');
    if (G.mode === 'play') { S.cur = { ci, ri, deaths: G.deaths, time: G.time, emb: G.emb.slice() }; save(); }
  };
  G.onDeath = () => { S.deaths++; if (S.deaths % 5 === 0) save(); };
  G.onEmber = key => { if (!S.owned.includes(key)) { S.owned.push(key); save(); } toast('🔥 불씨를 모았어요!'); };
  G.onChapterEnd = () => {
    const ci = G.ci, C = CH[ci];
    const st = S.ch[C.id] || {};
    const newT = !st.best || G.time < st.best, newD = st.bestD == null || G.deaths < st.bestD;
    st.done = true; if (newT) st.best = G.time; if (newD) st.bestD = G.deaths; st.assist = usingAssist();
    S.ch[C.id] = st; S.cur = null; save();
    AUD.stopMusic(1.5); AUD.setWind(false);
    if (ci === CH.length - 1) { ending(); return; }
    $('#cNo').textContent = `CHAPTER ${ci + 1}`; $('#cName').textContent = C.name;
    $('#cTime').textContent = fmt(G.time); $('#cTimeRec').textContent = newT ? '새 기록!' : '';
    $('#cDeath').textContent = G.deaths; $('#cDeathRec').textContent = newD ? '새 기록!' : '';
    const got = G.emb.filter(k => k.startsWith(ci + '-')).length;
    $('#cEmb').textContent = `${ownedIn(ci)}/${emberTotal(ci)}`;
    $('#cAssist').textContent = usingAssist() ? '어시스트 모드로 완주했어요' : (got ? `이번에 불씨 ${got}개를 찾았어요` : '');
    $('#cNext').style.display = ci < CH.length - 1 ? '' : 'none';
    setTimeout(() => { AUD.startMusic(5); }, 800);
    back = null; show('complete');
  };
  $('#cNext').onclick = () => start(G.ci + 1, 0);
  $('#cMenu').onclick = () => toChapters();
  function ending() {
    let t = 0, d = 0;
    CH.forEach(C => { const st = S.ch[C.id] || {}; t += st.best || 0; d += st.bestD || 0; });
    const tot = CH.reduce((n, c, i) => n + emberTotal(i), 0);
    $('#eTime').textContent = fmt(t); $('#eDeath').textContent = d; $('#eEmb').textContent = `${S.owned.length}/${tot}`;
    setTimeout(() => AUD.startMusic(5), 600);
    show('ending');
  }
  $('#eMenu').onclick = () => toTitle();

  /* ---------- 멈춤 ---------- */
  function pause() {
    if (G.mode !== 'play') return;
    if (G.paused) { resume(); return; }
    G.paused = true; AUD.duck(true);
    back = resume; show('pause');
  }
  function resume() { G.paused = false; AUD.duck(false); back = null; IN.clear(); show(null); }
  G.onPause = () => {
    if (G.mode === 'play') { if ($('#settings').classList.contains('on') || $('#assist').classList.contains('on')) { back && back(); return; } pause(); }
  };
  $('#pauseBtn').onclick = e => { e.stopPropagation(); pause(); };
  $('#pResume').onclick = resume;
  $('#pRetry').onclick = () => { resume(); applyAssist(); G.retryRoom(); };
  $('#pAssist').onclick = () => openAssist(pause2);
  $('#pSet').onclick = () => openSettings(pause2);
  function pause2() { back = resume; show('pause'); }
  $('#pQuit').onclick = () => {
    S.cur = { ci: G.ci, ri: G.ri, deaths: G.deaths, time: G.time, emb: G.emb.slice() }; save();
    G.paused = false; AUD.duck(false); AUD.stopMusic(); toTitle();
  };
  addEventListener('blur', () => { if (G.mode === 'play' && !G.paused && !G.wipe) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play') { if (!G.paused) pause(); S.cur = { ci: G.ci, ri: G.ri, deaths: G.deaths, time: G.time, emb: G.emb.slice() }; save(); } });

  /* ---------- 설정 / 어시스트 ---------- */
  function bindOpts(sel, obj, attr, after) {
    document.querySelectorAll(sel).forEach(box => {
      const k = box.dataset[attr];
      box.querySelectorAll('.opt').forEach(o => {
        o.classList.toggle('on', String(obj[k]) === o.dataset.v);
        o.onclick = () => { obj[k] = isNaN(+o.dataset.v) ? o.dataset.v : +o.dataset.v; box.querySelectorAll('.opt').forEach(x => x.classList.toggle('on', x === o)); save(); after(); };
      });
    });
  }
  function openSettings(ret) {
    $('#sMusic').value = S.set.music; $('#sSfx').value = S.set.sfx;
    bindOpts('#settings .opts', S.set, 'k', applySet);
    back = ret; $('#sBack').onclick = ret; show('settings');
  }
  $('#sMusic').oninput = e => { S.set.music = +e.target.value; applySet(); save(); };
  $('#sSfx').oninput = e => { S.set.sfx = +e.target.value; applySet(); save(); AUD.play('jump'); };
  function openAssist(ret) {
    bindOpts('#assist .opts', S.assist, 'a', () => { applyAssist(); });
    back = ret; $('#aBack').onclick = ret; show('assist');
  }

  /* ---------- HUD ---------- */
  let hudAcc = 0;
  G.onFrame = dt => {
    hudAcc += dt;
    if (G.mode === 'play' && hudAcc > 0.05) {
      hudAcc = 0;
      $('#hEmb').textContent = `${ownedIn(G.ci)}/${emberTotal(G.ci)}`;
      $('#hDeath').textContent = G.deaths;
      $('#hTime').textContent = fmt(G.time);
    }
    // 폰 세로 안내
    const portrait = innerHeight > innerWidth * 1.1 && isTouch() && !S.set.portraitOk && G.mode === 'play';
    $('#rotate').classList.toggle('on', portrait);
    if (G.mode === 'play' && !G.paused) $('#touch').classList.toggle('on', isTouch() && !document.querySelector('.scr.on:not(#rotate)'));
  };
  $('#rotSkip').onclick = () => { S.set.portraitOk = true; save(); };

  IN.setupTouch(document.getElementById('touch'));
  // 처음 화면
  toTitle();
  setTimeout(() => { $('#fade').style.opacity = 0; }, 100);
  // 첫 터치/키에 소리 켜기
  const wake = () => { AUD.init(); if (G.mode === 'menu' && !AUD.__m) { AUD.__m = 1; AUD.startMusic(5); } };
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, wake, { once: false, passive: true }));
  window.EMBER_UI = { S, save, toTitle, start, show };
})();
