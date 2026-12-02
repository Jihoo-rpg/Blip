// 메인 메뉴 · 일시정지 · 월드 목록 · 캐릭터 꾸미기 · 설정 · 조작법
import { Saves } from '../save/save.js';
import { DEFAULT_LOOK, HATS, FACES } from '../player/model.js';
const $ = (s) => document.querySelector(s);
const PANELS = ['#menu', '#pause', '#panelLoad', '#panelNew', '#panelChar', '#panelSet', '#panelKeys', '#panelCredits'];
const fmtTime = (s) => { s = Math.floor(s || 0); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}시간 ${m}분` : `${m}분`; };
const fmtDate = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

export function setupMenus(game) {
  const sfx = game.sfx;
  let from = 'main'; // 보조 패널을 닫으면 돌아갈 곳
  const hideAll = () => PANELS.forEach(p => $(p).hidden = true);
  const back = () => { hideAll(); if (game.state === 'menu') $('#menu').hidden = false; else if (game.state === 'paused') $('#pause').hidden = false; game.cam.mode = game.state === 'menu' ? 'orbit' : game.cam.mode; };
  const open = (id) => { hideAll(); $(id).hidden = false; sfx.ui(); };
  document.querySelectorAll('.mbtn,.btn,.tab').forEach(b => b.addEventListener('mouseenter', () => sfx.ui('hover')));
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => { sfx.ui(); if (b.dataset.close === 'spawn') game.spawnMenu.close(); else back(); }));

  async function refreshContinue() {
    const list = await Saves.list(); const last = list.find(w => w.id === Saves.lastId()) || list[0];
    const btn = document.querySelector('[data-m="continue"]'); btn.disabled = !last; $('#contInfo').textContent = last ? `${last.name} · ${fmtTime(last.playTime)}` : '저장된 월드 없음';
    $('[data-m="load"]').disabled = !list.length; return last;
  }
  document.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', async () => {
    sfx.start(); sfx.ui(); const m = b.dataset.m;
    if (m === 'continue') { const last = await refreshContinue(); if (last) game.loadWorld(await Saves.get(last.id)); }
    if (m === 'new') { open('#panelNew'); $('#newName').value = '나의 월드'; $('#newName').focus(); }
    if (m === 'load') { await renderSaves(); open('#panelLoad'); }
    if (m === 'character') openChar();
    if (m === 'settings') openSettings();
    if (m === 'controls') open('#panelKeys');
    if (m === 'credits') open('#panelCredits');
  }));
  $('#newGo').addEventListener('click', () => { sfx.ui(); game.newWorld($('#newName').value.trim() || '나의 월드'); });
  $('#newName').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#newGo').click(); });
  document.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', async () => {
    sfx.ui(); const p = b.dataset.p;
    if (p === 'resume') game.resume();
    if (p === 'save') game.saveNow();
    if (p === 'character') openChar();
    if (p === 'settings') openSettings();
    if (p === 'controls') open('#panelKeys');
    if (p === 'menu') { await game.toMenu(); }
  }));

  // ---- 월드 목록 ----
  async function renderSaves() {
    const list = await Saves.list(), el = $('#saveList'); el.innerHTML = '';
    if (!list.length) { el.innerHTML = '<p style="color:var(--dim)">아직 저장된 월드가 없어요.</p>'; return; }
    for (const w of list.filter(w => !w.id.endsWith('~tmp'))) {
      const row = document.createElement('div'); row.className = 'save';
      row.innerHTML = `<div><b></b><span>${fmtDate(w.savedAt)} · 플레이 ${fmtTime(w.playTime)} · 물체 ${(w.props || []).length}개</span></div><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn pri" data-a="load">불러오기</button><button class="btn" data-a="ren">이름 바꾸기</button><button class="btn" data-a="dup">복제</button><button class="btn" data-a="exp">내보내기</button><button class="btn danger" data-a="del">삭제</button></div>`;
      row.querySelector('b').textContent = w.name;
      row.addEventListener('click', async (e) => { const a = e.target.dataset && e.target.dataset.a; if (!a) return; sfx.ui();
        if (a === 'load') game.loadWorld(await Saves.get(w.id));
        if (a === 'ren') { const n = prompt('새 이름', w.name); if (n && n.trim()) { await Saves.rename(w.id, n.trim().slice(0, 24)); renderSaves(); } }
        if (a === 'dup') { await Saves.duplicate(w.id); renderSaves(); }
        if (a === 'exp') Saves.exportFile(await Saves.get(w.id));
        if (a === 'del') { if (confirm(`「${w.name}」을 지울까요? 되돌릴 수 없어요.`)) { await Saves.remove(w.id); renderSaves(); refreshContinue(); } } });
      el.appendChild(row);
    }
  }
  $('#importFile').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; try { await Saves.importFile(f); game.toast('월드를 가져왔어요'); renderSaves(); refreshContinue(); } catch (err) { alert('가져오지 못했어요: ' + err.message); } e.target.value = ''; });

  // ---- 캐릭터 꾸미기 (바뀌면 바로 보이고 자동 저장) ----
  const COLORS = { skin: ['#f6d7bd', '#f2c9a5', '#dba77f', '#b98058', '#8a5a3c', '#5e3c28', '#9be0c8', '#c8b6ff'], top: ['#e8743b', '#3b82c4', '#3fae6a', '#e0c23c', '#d6465e', '#8e5bd6', '#f4f1ea', '#2d3138'], bottom: ['#33507a', '#2d3138', '#6b5a45', '#4e6b3a', '#a23b3b', '#e9e4d8', '#3a3f6b', '#7a7f87'], shoes: ['#2b2b30', '#f4f4f4', '#c83a2e', '#3b82c4', '#e0c23c', '#6b4a33'], hatColor: ['#d93a3a', '#3b82c4', '#f2c03a', '#3fae6a', '#2d3138', '#f4f1ea'] };
  const NAMES = { skin: '피부', top: '상의', bottom: '하의', shoes: '신발', hatColor: '모자 색' };
  const HATN = { none: '없음', cap: '야구모자', beanie: '비니', hardhat: '안전모', crown: '왕관' }, FACEN = { dot: '동글', happy: '웃음', sleepy: '졸림', wide: '왕눈' };
  function openChar() {
    open('#panelChar'); const L = Object.assign({}, DEFAULT_LOOK, game.model.look), el = $('#charRows'); el.innerHTML = '';
    const set = (k, v) => { L[k] = v; game.model.applyLook(L); game.settings.look = Object.assign({}, L); game.applySettings(); };
    for (const k of Object.keys(COLORS)) {
      const r = document.createElement('div'); r.className = 'row'; r.innerHTML = `<label>${NAMES[k]}</label><div class="swatches"></div>`;
      const sw = r.querySelector('.swatches');
      for (const c of COLORS[k]) { const b = document.createElement('button'); b.className = 'sw' + (L[k] === c ? ' on' : ''); b.style.background = c; b.title = c; b.onclick = () => { set(k, c); sw.querySelectorAll('.sw').forEach(x => x.classList.remove('on')); b.classList.add('on'); sfx.ui(); }; sw.appendChild(b); }
      const pick = document.createElement('input'); pick.type = 'color'; pick.value = L[k]; pick.style.cssText = 'width:30px;height:30px;border:0;background:none;padding:0'; pick.oninput = () => set(k, pick.value); sw.appendChild(pick);
      el.appendChild(r);
    }
    const sel = (label, key, opts, names) => { const r = document.createElement('div'); r.className = 'row'; r.innerHTML = `<label>${label}</label>`; const s = document.createElement('select'); for (const o of opts) { const op = document.createElement('option'); op.value = o; op.textContent = names[o]; s.appendChild(op); } s.value = L[key]; s.onchange = () => set(key, s.value); r.appendChild(s); el.appendChild(r); };
    sel('모자', 'hat', HATS, HATN); sel('얼굴', 'face', FACES, FACEN);
    const g = document.createElement('div'); g.className = 'row'; g.innerHTML = '<label>안경</label>'; const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!L.glasses; cb.onchange = () => set('glasses', cb.checked); g.appendChild(cb); el.appendChild(g);
    // 캐릭터를 앞에서 보이게
    if (game.state === 'menu' || game.state === 'paused') { game.cam.mode = 'third'; game.cam.yaw = game.rag.yaw; game.cam.pitch = -.05; game.cam.dist = 3.2; }
  }

  // ---- 설정 ----
  let tab = 'g';
  document.querySelectorAll('#setTabs .tab').forEach(t => t.addEventListener('click', () => { tab = t.dataset.t; document.querySelectorAll('#setTabs .tab').forEach(x => x.classList.toggle('on', x === t)); renderSet(); sfx.ui(); }));
  function openSettings() { open('#panelSet'); renderSet(); }
  function renderSet() {
    const S = game.settings, el = $('#setBody'); el.innerHTML = '';
    const row = (label, input) => { const r = document.createElement('div'); r.className = 'row'; const l = document.createElement('label'); l.textContent = label; r.append(l, input); el.appendChild(r); };
    const range = (key, min, max, step, fmt, target = S, after) => { const w = document.createElement('div'); w.style.cssText = 'display:flex;align-items:center;gap:10px'; const i = document.createElement('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = target[key]; const o = document.createElement('span'); o.style.cssText = 'min-width:46px;text-align:right'; o.textContent = fmt(target[key]); i.oninput = () => { target[key] = +i.value; o.textContent = fmt(+i.value); after ? after() : game.applySettings(); }; w.append(i, o); return w; };
    const select = (key, opts) => { const s = document.createElement('select'); for (const [v, n] of opts) { const o = document.createElement('option'); o.value = v; o.textContent = n; s.appendChild(o); } s.value = String(S[key]); s.onchange = () => { S[key] = key === 'fpsCap' ? +s.value : s.value; game.applySettings(); }; return s; };
    const check = (key, after) => { const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!S[key]; c.onchange = () => { S[key] = c.checked; after ? after() : game.applySettings(); }; return c; };
    const pct = v => Math.round(v * 100) + '%';
    if (tab === 'g') {
      row('그래픽 품질', select('quality', [['low', '낮음'], ['medium', '보통'], ['high', '높음'], ['ultra', '최고']]));
      row('해상도 배율', range('resScale', .5, 1, .05, pct));
      row('그림자 품질', select('shadows', [['off', '끄기'], ['low', '낮음'], ['high', '높음'], ['ultra', '최고']]));
      row('렌더 거리', range('renderDist', 80, 400, 10, v => v + 'm'));
      row('안티에일리어싱 (다시 시작하면 적용)', check('aa'));
      row('FPS 제한', select('fpsCap', [['0', '없음'], ['30', '30'], ['60', '60'], ['120', '120']]));
      row('화면 밝기', range('bright', .6, 1.5, .05, pct));
    } else if (tab === 'c') {
      row('마우스 · 카메라 감도', range('sens', .3, 2.5, .05, v => v.toFixed(2)));
      row('카메라 거리', range('camDist', 1.8, 9, .1, v => v.toFixed(1) + 'm'));
      row('Y축 반전', check('invertY'));
      row('카메라 흔들림 세기', range('shake', 0, 1.5, .05, pct));
    } else if (tab === 's') {
      row('전체 볼륨', range('vMaster', 0, 1, .02, pct)); row('환경음 (바람 · 새)', range('vAmb', 0, 1, .02, pct)); row('효과음', range('vSfx', 0, 1, .02, pct)); row('UI 소리', range('vUi', 0, 1, .02, pct));
      const p = document.createElement('p'); p.style.cssText = 'color:var(--dim);font-size:12.5px'; p.textContent = '배경음악은 아직 없어요 (허락된 음원이나 직접 만든 곡을 넣을 예정).'; el.appendChild(p);
    } else if (tab === 'e') {
      row('자동 저장 (1분마다)', check('autosave'));
      row('FPS 표시', check('showFps')); row('도움말 표시', check('showHelp'));
      const fb = document.createElement('button'); fb.className = 'btn'; fb.textContent = '전체화면 전환'; fb.onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); }; row('전체화면', fb);
      row('언어', (() => { const s = document.createElement('span'); s.textContent = '한국어'; return s; })());
    } else if (tab === 'w') {
      if (!game.worldData) { el.innerHTML = '<p style="color:var(--dim)">월드에 들어간 뒤 바꿀 수 있어요.</p>'; return; }
      const W = game.worldData.settings = Object.assign({ gravity: 1, physSpeed: 1, limit: 200, autoClean: true }, game.worldData.settings);
      row('중력 세기', range('gravity', .1, 2, .05, pct, W, () => game.applyWorld()));
      row('물리 속도 (슬로모션)', range('physSpeed', .2, 1.5, .05, pct, W, () => game.applyWorld()));
      row('물체 생성 제한', range('limit', 20, 400, 10, v => v + '개', W, () => game.applyWorld()));
      const c = document.createElement('input'); c.type = 'checkbox'; c.checked = W.autoClean; c.onchange = () => { W.autoClean = c.checked; }; row('월드 밖으로 떨어진 물체 자동 정리', c);
    }
  }
  return {
    hideAll, back,
    async showMain() { hideAll(); $('#menu').hidden = false; await refreshContinue(); },
    showPause() { hideAll(); $('#pause').hidden = false; },
  };
}
