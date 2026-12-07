// 화면 · 버튼: 메인 · 플레이 HUD · 일시정지 · 게임 오버 · 상점 · 랭킹 · 오늘의 도전 · 업적 · 설정 · 튜토리얼
(function () {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const D = STORE.data, S = GAME.S;
let screen = 'home', overAt = 0;
function show(id) {
  screen = id;
  $$('.scr').forEach(e => e.classList.toggle('on', e.id === id || (id === 'play' && (e.id === 'hud' || (e.id === 'tut' && S.tut)))));
  if (id === 'home') refreshHome();
}
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function fmt(n) { return n.toLocaleString('ko-KR'); }
function coinsUI() { $$('[data-coins]').forEach(e => e.textContent = fmt(D.coins)); }
function refreshHome() {
  coinsUI(); const nk = $('[data-nick]'); if (nk) nk.textContent = NET.session ? NET.nick() : (NET.isGuestChosen() ? NET.nick() : '로그인'); $('[data-best]').textContent = fmt(D.best); $('[data-bestd]').textContent = fmt(D.bestDist) + 'm';
  const dl = STORE.daily().list, ready = dl.filter(q => q.prog >= q.goal && !q.claimed).length;
  $('[data-dbadge]').hidden = !ready; $('[data-dbadge]').textContent = ready || '!';
}
function toast(html, ms = 1800) { const t = $('#toast'); t.innerHTML = html; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms); }
// 부드러운 화면 전환 (하얗게 번쩍)
function flash(fn) { const f = $('#fade'); f.classList.add('on'); setTimeout(() => { fn(); f.classList.remove('on'); }, 200); }

// ---------------- 플레이 ----------------
function play() {
  SND.init(); SND.music.start(0); SND.click();
  flash(() => { GAME.start(); show('play'); hud(); tut(); if (!GAME.S.tut) setTimeout(() => region(0), 300); });
}
function hud() {
  $('[data-score]').textContent = S.score; $('[data-rcoins]').textContent = S.coinsRun;
  const c = $('[data-combo]'); c.classList.toggle('on', S.combo >= 3); c.textContent = 'COMBO x' + S.combo + (S.combo >= 2 ? `  ⚡${(1 + Math.min(.45, (S.combo - 1) * .05)).toFixed(2)}배` : ''); c.style.color = S.combo >= 10 ? '#ff5ad1' : S.combo >= 6 ? '#ff9a3a' : '#7fe7ff';
}
GAME.on.hud = hud;
GAME.on.grab = () => { const e = $('[data-score]'); e.classList.add('bump'); setTimeout(() => e.classList.remove('bump'), 120); };
GAME.on.frame = () => { if (screen === 'play') { $('[data-dist]').textContent = GAME.dist() + 'm'; tutFrame(); } };
function region(i) { const T = BG.THEMES[i], e = $('#region'); $('[data-rno]').textContent = '지역 ' + T.no; $('[data-rname]').textContent = T.name; $('[data-rtip]').textContent = T.tip; $('[data-rsong]').textContent = '♪ ' + SND.music.name(i); e.classList.add('on'); clearTimeout(region.t); region.t = setTimeout(() => e.classList.remove('on'), 2600); }
GAME.on.theme = (i) => region(i);
GAME.on.gust = () => toast('<b>모래바람!</b> 앞으로 밀려가요', 1500);
GAME.on.over = over;
GAME.on.tutDone = () => { $('#tut').classList.remove('on'); toast('좋아요! 이제 최대한 멀리 가 보세요', 2000); };
// 튜토리얼
function tut() { $('#tut').classList.toggle('on', !!S.tut); }
function tutFrame() {
  if (!S.tut) { $('#tut').classList.remove('on'); return; }
  const b = $('[data-tut]'), c = S.cat;
  if (c.mode === 'hang') { const now = GAME.inPerfect(); b.classList.toggle('now', now); b.textContent = now ? '지금! 눌러서 놓기' : S.grabs === 0 ? '앞으로 흔들릴 때 화면을 눌러요' : '타이밍 좋을 때 누르면 PERFECT!'; $('.hand').style.visibility = now ? 'visible' : 'hidden'; }
  else { b.classList.remove('now'); b.textContent = '다음 줄에 닿으면 자동으로 잡아요'; $('.hand').style.visibility = 'hidden'; }
}
// 게임 오버
function over() {
  const run = { score: S.score, coins: S.coinsRun, perfects: S.perfects, grabs: S.grabs, maxCombo: S.maxCombo, fades: S.fades, theme: Math.max(...S.themesSeen), dist: GAME.dist() };
  const res = STORE.finishRun(run);
  NET.cloud(); NET.submit(run).then(ok => { if (ok && screen === 'over') { const h = $('#over .hint'); if (h) h.textContent = '랭킹에 기록됐어요 · 스페이스바 · 화면 탭으로 바로 다시 시작'; } });
  SND.over();
  $('[data-oscore]').textContent = run.score; $('[data-obest]').textContent = fmt(D.best); $('[data-ocoins]').textContent = '+' + run.coins; $('[data-odist]').textContent = fmt(run.dist) + 'm'; $('[data-operf]').textContent = `${run.perfects} · x${run.maxCombo}`;
  $('[data-onew]').innerHTML = res.newBest ? '<span class="newbest">NEW BEST!</span>' : '';
  const gains = [];
  for (const q of res.daily) gains.push(`<div class="gain">도전 완료: ${esc(STORE.dailyName(q))}<span>받기는 메인에서</span></div>`);
  for (const a of res.ach) gains.push(`<div class="gain">업적: ${esc(a.name)}<span><i class="coin" style="display:inline-block;width:14px;height:14px;vertical-align:-2px"></i> +${a.reward}</span></div>`);
  $('[data-ogains]').innerHTML = gains.join('');
  $$('.gain').forEach((g, i) => g.style.animationDelay = (.3 + i * .15) + 's');
  overAt = performance.now(); show('over');
}
// ---------------- 상점 ----------------
let skinAnim = 0;
function skins() {
  const L = $('[data-skinlist]'); coinsUI();
  L.innerHTML = STORE.SKINS.map(s => { const own = STORE.owns(s.id), eq = D.skin === s.id; return `<button class="sk ${eq ? 'eq' : own ? 'own' : 'lock'}" data-sk="${s.id}"><canvas width="220" height="220"></canvas><div class="nm">${s.name}</div><div class="ds">${s.desc}</div><div class="pr">${eq ? '사용 중' : own ? '사용하기' : `<i class="coin"></i>${fmt(s.price)}`}</div></button>`; }).join('');
  $$('[data-sk]', L).forEach(b => b.onclick = () => {
    const id = b.dataset.sk, sk = STORE.SKINS.find(s => s.id === id);
    if (STORE.owns(id)) { STORE.equip(id); SND.click(); SND.meow(sk.voice, sk.robo); skins(); return; }
    if (D.coins < sk.price) { SND.click(); toast(`코인이 ${fmt(sk.price - D.coins)}개 부족해요`); b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], 260); return; }
    STORE.buy(id); SND.buy(); toast(`<b>${sk.name}</b> 구매 완료!`); const got = STORE.checkAch(); got.forEach(a => setTimeout(() => toast(`업적: ${a.name} +${a.reward}`), 1200)); skins();
  });
  cancelAnimationFrame(skinAnim);
  const cvs = $$('canvas', L), t0 = performance.now();
  const loop = () => { if (screen !== 'skins') return; const t = (performance.now() - t0) / 1000; cvs.forEach((c, i) => { const g = c.getContext('2d'); g.clearRect(0, 0, 220, 220); const gr = g.createRadialGradient(110, 120, 10, 110, 120, 110); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#f1ecfa'); g.fillStyle = gr; g.fillRect(0, 0, 220, 220); g.save(); g.translate(110, 108 + Math.sin(t * 2 + i) * 4); g.scale(1.45, 1.45); CAT.drawCat(g, STORE.SKINS[i], t + i, { pose: 'idle', face: 1, mood: (t + i) % 5 < .6 ? 'happy' : '', blink: (t * 1.3 + i) % 4 < .12 ? 1 : 0, tailLag: { x: Math.sin(t * 1.5 + i) * 8, y: 0 } }); g.restore(); }); skinAnim = requestAnimationFrame(loop); };
  loop();
}
// ---------------- 랭킹 (이 기기 기록) ----------------
let bt = 'all', boardSeq = 0;
// 작은 고양이 얼굴 (랭킹 · 계정)
function faceCanvas(skinId) { const c = document.createElement('canvas'); c.width = c.height = 68; const g = c.getContext('2d'), sk = STORE.SKINS.find(s => s.id === skinId) || STORE.SKINS[0]; g.translate(34, 44); g.scale(.95, .95); CAT.drawCat(g, sk, 1, { pose: 'idle', face: 1, mood: '' }); return c.toDataURL(); }
const faceCache = {}; const faceURL = (id) => faceCache[id] || (faceCache[id] = faceCanvas(id));
function board() {
  $$('[data-bt]').forEach(b => { b.classList.toggle('on', b.dataset.bt === bt); b.onclick = () => { bt = b.dataset.bt; SND.click(); board(); }; });
  const L = $('[data-blist]'), my = $('[data-myrank]'), hint = $('[data-bhint]'); my.classList.remove('on');
  if (bt === 'mine') {
    const R = D.board.slice(0, 15);
    L.innerHTML = R.length ? R.map((b, i) => { const d = new Date(b.date); return `<div class="li"><div class="rk">${i + 1}</div><img class="sk2" src="${faceURL(b.skin)}"><div class="mid">${esc(NET.nick())}<small>${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} · ${fmt(b.dist)}m · 콤보 x${b.combo || 0}</small></div><div class="sc">${b.score}</div></div>`; }).join('') : '<div class="empty">아직 기록이 없어요. 첫 판을 날아 봐요!</div>';
    hint.textContent = '이 기기에서 한 판들 (최고 점수 순)'; return;
  }
  L.innerHTML = '<div class="empty">불러오는 중…</div>';
  hint.textContent = bt === 'week' ? '월요일마다 새로 시작해요 · 판이 끝날 때마다 자동으로 올라가요' : bt === 'recent' ? '모든 플레이어가 방금 끝낸 판들' : '플레이어마다 최고 점수 · 판이 끝날 때마다 자동으로 올라가요';
  const seq = ++boardSeq;
  NET.board(bt === 'week' ? 'week' : bt === 'recent' ? 'recent' : 'all').then(list => {
    if (seq !== boardSeq || screen !== 'board') return;
    const me = NET.uid().replace(/[.#$\[\]\/]/g, '_');
    if (bt === 'recent') { L.innerHTML = list.length ? list.map(v => { const ago = Math.max(0, (Date.now() - v.t) / 60000 | 0); return `<div class="li"><img class="sk2" src="${faceURL(v.skin)}"><div class="mid">${esc(v.nick || '?')}<small>${ago < 1 ? '방금' : ago < 60 ? ago + '분 전' : (ago / 60 | 0) + '시간 전'} · ${fmt(v.dist || 0)}m</small></div><div class="sc">${v.score}</div></div>`; }).join('') : '<div class="empty">아직 아무도 안 했어요</div>'; return; }
    const pos = list.findIndex(v => v.id === me);
    if (pos >= 0) { my.innerHTML = `내 순위 <b style="font-family:var(--fat);font-size:20px">${pos + 1}위</b> / ${list.length}명 · 최고 ${list[pos].best}점`; my.classList.add('on'); }
    L.innerHTML = list.length ? list.slice(0, 50).map((v, i) => `<div class="li ${v.id === me ? 'me' : ''}"><div class="rk">${i + 1}</div><img class="sk2" src="${faceURL(v.skin)}"><div class="mid">${esc(v.nick || '?')}${v.acc ? '' : ' <small style="display:inline;opacity:.5">손님</small>'}<small>${fmt(v.dist || 0)}m · ${v.plays || 1}판 · 콤보 x${v.combo || 0}</small></div><div class="sc">${v.best}</div></div>`).join('') : '<div class="empty">아직 기록이 없어요. 첫 번째 주인공이 되어 보세요!</div>';
  }).catch(() => { if (seq === boardSeq) L.innerHTML = '<div class="empty">랭킹 서버에 연결하지 못했어요. 인터넷을 확인해 주세요.<br>(기록은 이 기기에 저장돼 있어요)</div>'; });
}
// ---------------- 계정 ----------------
let acTab = 'login', acBusy = false;
function acct() {
  const B = $('[data-acbody]'), s = NET.session;
  if (s) {
    B.innerHTML = `<div class="acwho"><img src="${faceURL(D.skin)}" width="56" height="56"><div><b>${esc(NET.nick())}</b><small>아이디 ${esc(s.id)} · 기록 · 코인 · 스킨이 자동으로 저장돼요</small></div></div>
      <input class="inp" data-nn maxlength="10" placeholder="닉네임 (랭킹에 표시)" value="${esc(NET.nick())}"><button class="btn green" data-nsave style="width:100%">닉네임 바꾸기</button>
      <button class="btn gray" data-logout style="width:100%;margin-top:10px">로그아웃</button><div class="note">다른 기기에서도 같은 아이디로 로그인하면 이어서 할 수 있어요.</div>`;
    $('[data-nsave]').onclick = () => { const v = $('[data-nn]').value.trim().slice(0, 10); if (!v) return; if (NET.bad(v)) { toast('쓸 수 없는 이름이에요'); return; } D.name = v; STORE.save(); NET.pushBest(); toast('닉네임을 바꿨어요'); refreshHome(); };
    $('[data-logout]').onclick = () => { NET.logout(); toast('로그아웃했어요'); refreshHome(); acct(); };
    return;
  }
  const su = acTab === 'signup';
  B.innerHTML = `<div class="tabs"><button class="${su ? '' : 'on'}" data-at="login">로그인</button><button class="${su ? 'on' : ''}" data-at="signup">회원가입</button></div>
    <input class="inp" data-id maxlength="12" placeholder="아이디 (영어 소문자 · 숫자 4~12자)" autocapitalize="off" autocomplete="username">
    <input class="inp" data-pw type="password" maxlength="30" placeholder="비밀번호 (4자 이상)" autocomplete="${su ? 'new-password' : 'current-password'}">
    ${su ? `<input class="inp" data-nk maxlength="10" placeholder="닉네임 (랭킹에 표시)" value="${esc(D.name && D.name !== '나' ? D.name : '')}">` : ''}
    <button class="btn play" data-ago style="width:100%;font-size:24px;margin-top:6px">${su ? '가입하기' : '로그인'}</button>
    <div style="margin-top:14px;padding-top:12px;border-top:2px dashed #e6d3ac"><input class="inp" data-gn maxlength="10" placeholder="게스트 이름 (랭킹에 표시)" value="${esc(D.name && D.name !== '나' ? D.name : '')}"><button class="btn gray" data-guest style="width:100%">게스트로 그냥 하기</button></div>
    <div class="note">Cat Swing 전용 계정이에요. 로그인하면 다른 기기에서도 같은 기록 · 코인 · 스킨으로 이어서 할 수 있고, 회원가입하면 지금까지의 기록도 그대로 옮겨져요.<br>⚠️ 다른 사이트에서 쓰는 비밀번호는 쓰지 마세요.</div>`;
  $$('[data-at]', B).forEach(b => b.onclick = () => { acTab = b.dataset.at; SND.click(); acct(); });
  $('[data-ago]').onclick = async () => {
    if (acBusy) return; acBusy = true; const id = $('[data-id]').value, pw = $('[data-pw]').value;
    try { const nick = su ? await NET.signup(id, pw, $('[data-nk]').value) : await NET.login(id, pw); SND.buy(); toast(su ? '가입 완료! 지금까지의 기록도 저장됐어요' : `어서 와요, ${esc(nick)}!`); GO.home(); }
    catch (e) { toast(typeof e === 'string' ? e : '서버에 연결하지 못했어요'); } finally { acBusy = false; }
  };
  $('[data-guest]').onclick = () => { try { NET.guest($('[data-gn]').value); SND.click(); toast('게스트로 시작해요 · 기록은 이 기기에 저장돼요'); GO.home(); } catch (e) { toast(e); } };
}
// ---------------- 오늘의 도전 ----------------
function daily() {
  const dl = STORE.daily().list;
  $('[data-dlist]').innerHTML = dl.map((q, i) => { const done = q.prog >= q.goal; return `<div class="li ${q.claimed ? 'done' : ''}"><div class="mid">${esc(STORE.dailyName(q))}<div class="bar"><i style="width:${Math.min(100, q.prog / q.goal * 100)}%"></i></div><small>${fmt(Math.min(q.prog, q.goal))} / ${fmt(q.goal)}</small></div>${q.claimed ? '<b style="color:#2f9447">완료</b>' : `<button class="btn ${done ? 'play' : 'gray'}" data-claim="${i}" ${done ? '' : 'disabled'} style="font-size:15px;padding:8px 12px"><i class="coin" style="width:16px;height:16px"></i>${q.reward}</button>`}</div>`; }).join('');
  $$('[data-claim]').forEach(b => b.onclick = () => { const r = STORE.claim(+b.dataset.claim); if (r) { SND.buy(); toast(`코인 +${r}`); coinsUI(); daily(); refreshHome(); } });
  const n = new Date(), mid = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), h = (mid - n) / 3600000;
  $('[data-dtime]').textContent = `새 도전까지 ${Math.floor(h)}시간 ${Math.floor(h % 1 * 60)}분`;
}
// ---------------- 업적 ----------------
function ach() {
  const A = STORE.ACH, got = A.filter(a => D.ach[a.id]).length;
  $('[data-acount]').textContent = `${got} / ${A.length} 달성`;
  $('[data-alist]').innerHTML = A.map(a => { const ok = !!D.ach[a.id]; return `<div class="li ${ok ? 'done' : 'lock'}"><div class="rk" style="background:${ok ? '#ffd84a' : '#efe8f8'}">${ok ? '★' : '?'}</div><div class="mid">${a.name}<small>${a.desc}</small></div><div style="display:flex;align-items:center;gap:4px;font-family:'Bagel Fat One'"><i class="coin" style="width:16px;height:16px"></i>${a.reward}</div></div>`; }).join('');
}
// ---------------- 설정 ----------------
function settings() {
  const st = STORE.set;
  $$('[data-tog]').forEach(b => { b.classList.toggle('on', !!st[b.dataset.tog]); b.onclick = () => { st[b.dataset.tog] = !st[b.dataset.tog]; STORE.save(); applySet(); SND.click(); settings(); }; });
  $$('[data-q] button').forEach(b => { b.classList.toggle('on', st.quality === b.dataset.v); b.onclick = () => { st.quality = b.dataset.v; STORE.save(); GAME.resize(); SND.click(); settings(); }; });
  const v = $('[data-vol]'); v.value = Math.round(st.vol * 100); v.oninput = () => { st.vol = v.value / 100; SND.set('vol', st.vol); STORE.save(); };
  const nm = $('[data-name]'); nm.value = NET.nick(); nm.onchange = () => { const v = nm.value.trim().slice(0, 10); if (!v || NET.bad(v)) { nm.value = NET.nick(); return; } D.name = v; STORE.save(); NET.pushBest(); };
  $('[data-retut]').onclick = () => { D.tutDone = false; STORE.save(); SND.click(); toast('다음 판에 튜토리얼이 나와요'); };
  const w = $('[data-wipe]'); w.textContent = '지우기'; w.onclick = () => { if (w.dataset.sure) STORE.reset(); else { w.dataset.sure = 1; w.textContent = '정말 지울까요?'; setTimeout(() => { delete w.dataset.sure; w.textContent = '지우기'; }, 3000); } };
}
function applySet() { const st = STORE.set; SND.set('sfx', st.sfx); SND.set('music', st.music); SND.set('vol', st.vol); }
// ---------------- 전체 화면 ----------------
function fullscreen() {
  const d = document, el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  else if (el.requestFullscreen || el.webkitRequestFullscreen) (el.requestFullscreen || el.webkitRequestFullscreen).call(el).catch?.(() => toast('이 브라우저는 전체 화면을 지원하지 않아요'));
  else toast('홈 화면에 추가하면 전체 화면으로 할 수 있어요');
}
// ---------------- 이동 ----------------
const GO = { acct: () => { show('acct'); acct(); }, play, home: () => { GAME.paused = false; flash(() => { GAME.menu(); show('home'); }); }, skins: () => { show('skins'); skins(); }, board: () => { show('board'); board(); }, daily: () => { show('daily'); daily(); }, ach: () => { show('ach'); ach(); }, settings: () => { show('settings'); settings(); } };
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go]'); if (b) { SND.init(); if (b.dataset.go !== 'play') SND.click(); GO[b.dataset.go](); return; }
  if (e.target.closest('[data-fs]')) { SND.click(); fullscreen(); return; }
  if (e.target.closest('[data-pause]')) { pause(true); return; }
  if (e.target.closest('[data-resume]')) { pause(false); return; }
});
function pause(on) { if (on && screen !== 'play') return; GAME.paused = on; SND.click(); if (on) { show('pause'); } else { screen = 'play'; $$('.scr').forEach(e => e.classList.toggle('on', e.id === 'hud' || (e.id === 'tut' && S.tut))); } }
// 탭 / 스페이스 = 줄 놓기 (게임 화면을 누를 때만)
function act() {
  SND.init();
  if (screen === 'play' && !GAME.paused) GAME.release();
  else if (screen === 'over' && performance.now() - overAt > 600) play();
}
document.getElementById('game').addEventListener('pointerdown', (e) => { e.preventDefault(); act(); });
$('#hud').addEventListener('pointerdown', (e) => { if (!e.target.closest('button,.chip')) act(); });
$('#tut').addEventListener('pointerdown', () => act());
$('#over').addEventListener('pointerdown', (e) => { if (e.target === $('#over')) act(); });
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowUp') { e.preventDefault(); if (e.repeat) return; if (screen === 'home' && e.code !== 'ArrowUp') play(); else if (screen === 'pause') pause(false); else act(); }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (screen === 'play') pause(true); else if (screen === 'pause') pause(false); else if (screen !== 'home' && screen !== 'over') GO.home(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && S.cat.mode !== 'dead') pause(true); });
// 시작
applySet(); GAME.boot(); show('home');
if (NET.needAccount()) setTimeout(() => GO.acct(), 500);
// 업적 (처음 실행 등) 확인
const first = STORE.checkAch(); if (first.length) setTimeout(() => toast(`업적: ${first[0].name}`), 800);
// 첫 클릭 때 음악
const startMusic = () => { SND.init(); SND.music.start(GAME.S.theme); removeEventListener('pointerdown', startMusic); removeEventListener('keydown', startMusic); };
addEventListener('pointerdown', startMusic); addEventListener('keydown', startMusic);
window.UI = { show, toast };
})();
