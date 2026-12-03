// 메뉴 화면: 타이틀 · 선수 만들기 · 커리어 본부 · 훈련 · 기록 · 설정 · 일시정지 · 조작법
(function () {
const $ = (s) => document.querySelector(s), esc = (s) => HUD.esc(s);
const C = CAREER, G = GAME, ui = $('#ui');
const STAT_NAMES = { striking: '펀치', kicking: '킥', power: '파워', speed: '스피드', chin: '맷집', cardio: '체력' };
let UI_toast = null, preview = null, camA = 0, previewInfo = null;

// ---- 메뉴 배경: 옥타곤 안의 내 선수 ----
function setPreview(info) {
  G.setup();
  if (preview) { G.scene.remove(preview.c.g); preview = null; }
  previewInfo = info;
  if (!info) return;
  preview = new FIGHT.Fighter(G.scene, Object.assign({ stats: FIGHT.STYLE.kick, stance: 'orth', seed: 7 }, info));
  preview.x = 0; preview.z = 0; preview.yaw = 0;
}
G.menuTick = (dt) => {
  camA += dt * .18; const A = G.A, S = ARENA.STAGE;
  if (preview) { preview.update(dt, null, {}, A); preview.c.g.visible = true; }
  if (G.ref) G.ref.g.visible = false;
  A.update(performance.now() / 1000, .35);
  const R = ui.dataset.screen === 'create' ? 2.6 : 3.4, side = innerWidth > innerHeight ? -.9 : 0;
  const a = ui.dataset.screen === 'create' ? .35 + Math.sin(camA * .7) * .35 : camA;
  G.camera.position.set(Math.sin(a) * R + Math.cos(a) * side, S + 1.55, Math.cos(a) * R - Math.sin(a) * side);
  G.camera.lookAt(Math.cos(a) * side * .5, S + 1.05, -Math.sin(a) * side * .5);
  G.renderer.render(G.scene, G.camera);
};

function show(name, html) { ui.dataset.screen = name; ui.innerHTML = html; ui.classList.add('on'); $('#hud').innerHTML = ''; }
function hide() { ui.classList.remove('on'); ui.innerHTML = ''; ui.dataset.screen = ''; }
function rec(r) { return `${r.w}-${r.l}${r.d ? '-' + r.d : ''}`; }

// ---- 타이틀 ----
function title() {
  if (G.fight) { G.fight.dispose(); G.fight = null; }
  const d = C.load();
  setPreview(d ? C.info(d.me) : { name: '', look: { skin: 0xc99a6e, hair: 0x111111, hairStyle: 'buzz', shorts: 0xb3181f, trim: '#d4a531', glove: 0x151515, muscle: .9 }, seed: 3 });
  show('title', `<div class="ttl">
    <div class="logo"><div class="crown"><i></i><i></i><i></i></div><h1 class="disp">케이지 킹스</h1><div class="en">CAGE KINGS</div></div>
    <div class="menu">
      ${d && d.live ? `<button class="big" data-go="resume">경기 이어하기<small>${esc(d.me.name)} vs ${esc(d.next.opp.name)} · CK ${d.event} · ${d.live.round}라운드</small></button>` : ''}
      ${d ? `<button class="${d.live ? '' : 'big'}" data-go="hub">커리어 이어하기<small>슬롯 ${C.slot} · ${esc(d.me.name)} · ${rec(d.me.record)} · ${C.rankName(d.champ ? 0 : d.rank)} · 다음 CK ${d.event}</small></button>` : `<button class="big" data-go="create">커리어 시작<small>내 선수를 만들고 CK 1부터</small></button>`}
      <button data-go="slots">저장 슬롯 · 백업<small>새 커리어 · 불러오기 · 다른 기기로 옮기기</small></button>
      <button data-go="quick">빠른 대결<small>아무 상대와 한 판</small></button>
      <button data-go="controls">조작법</button>
      <button data-go="settings">설정</button>
    </div>
    <div class="foot">마우스 · 키보드 / 휴대폰 터치 모두 가능</div>
  </div>`);
  bind();
}
// ---- 저장 슬롯 ----
function ago(t) { if (!t) return ''; const m = (Date.now() - t) / 60000 | 0; return m < 1 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? (m / 60 | 0) + '시간 전' : (m / 1440 | 0) + '일 전'; }
function slots() {
  const cards = [1, 2, 3].map(n => {
    const d = C.peek(n), cur = n === C.slot;
    if (!d) return `<div class="slot ${cur ? 'cur' : ''}"><div class="sn">슬롯 ${n}</div><div class="se">비어 있음</div><div class="sb2"><button class="gold" data-new="${n}">새 커리어</button><button data-imp="${n}">백업 코드 불러오기</button></div></div>`;
    const me = d.me, r = me.record;
    return `<div class="slot ${cur ? 'cur' : ''}"><div class="sn">슬롯 ${n}${cur ? ' · 사용 중' : ''}</div>
      <div class="sm"><b>${esc(me.name)}</b> ${me.nick ? '“' + esc(me.nick) + '”' : ''}<br>${C.WEIGHTS[me.weight][0]} · ${me.style === 'boxer' ? '복싱' : '킥복싱'} · ${r.w}승 ${r.l}패${r.d ? ' ' + r.d + '무' : ''} · ${d.champ ? '챔피언' : C.rankName(d.rank)}<br><small>다음 CK ${d.event}${d.live ? ' · 경기 중 저장됨' : ''} · ${ago(d.savedAt)} 저장</small></div>
      <div class="sb2"><button class="gold" data-load="${n}">불러오기</button><button data-exp="${n}">백업 코드</button><button class="ghost" data-del="${n}">지우기</button></div></div>`;
  }).join('');
  show('slots', `<div class="panel left wide"><h2 class="disp">저장 슬롯</h2>
    <div class="hint" style="margin-top:0">커리어는 경기가 끝날 때마다, 경기 중에도 몇 초마다 이 기기에 자동 저장돼요. 휴대폰 ↔ 맥으로 옮길 땐 <b>백업 코드</b>를 복사해서 다른 기기에서 불러오세요.</div>
    <div class="slots">${cards}</div><div class="btns"><button data-go="title" class="ghost">뒤로</button></div></div>`);
  ui.querySelectorAll('[data-load]').forEach(b => b.onclick = () => { C.setSlot(+b.dataset.load); hub(); });
  ui.querySelectorAll('[data-new]').forEach(b => b.onclick = () => { C.setSlot(+b.dataset.new); create(); });
  ui.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (b.dataset.sure) { C.wipe(+b.dataset.del); slots(); } else { b.dataset.sure = 1; b.textContent = '정말 지우기?'; b.classList.add('warn'); } });
  ui.querySelectorAll('[data-exp]').forEach(b => b.onclick = () => backupOut(+b.dataset.exp));
  ui.querySelectorAll('[data-imp]').forEach(b => b.onclick = () => backupIn(+b.dataset.imp));
  bind();
}
function backupOut(n) {
  const sd = C.peek(n), code = C.exportCode(sd), me = sd.me;
  show('backup', `<div class="panel left wide"><h2 class="disp">백업 코드 — 슬롯 ${n}</h2>
    <div class="hint" style="margin-top:0">${esc(me.name)}의 커리어 전체예요. 복사해서 메모나 카톡에 보내 두고, 다른 기기에서 <b>저장 슬롯 → 백업 코드 불러오기</b>에 붙여 넣으세요.</div>
    <textarea id="code" readonly>${code}</textarea>
    <div class="btns"><button class="gold" id="cp">코드 복사</button><button id="dl">파일로 받기</button><button data-go="slots" class="ghost">뒤로</button></div></div>`);
  $('#cp').onclick = async () => { const t = $('#code'); t.select(); let ok = false; try { await navigator.clipboard.writeText(code); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (e2) { } } toast(ok ? '복사했어요' : '코드를 길게 눌러 직접 복사하세요'); };
  $('#dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' })); a.download = `cagekings_${me.name}_${me.record.w}승.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  bind();
}
function backupIn(n) {
  show('backup', `<div class="panel left wide"><h2 class="disp">백업 코드 불러오기 — 슬롯 ${n}</h2>
    <div class="hint" style="margin-top:0">CK1- 로 시작하는 코드를 붙여 넣거나 받아 둔 파일을 고르세요.${C.peek(n) ? ' <b style="color:#ff8a8a">이 슬롯의 지금 커리어는 덮어써져요.</b>' : ''}</div>
    <textarea id="code" placeholder="CK1-..."></textarea>
    <label class="file">파일 고르기<input type="file" id="fl" accept=".txt,text/plain"></label>
    <div class="btns"><button class="gold" id="go">불러오기</button><button data-go="slots" class="ghost">뒤로</button></div><div class="err" id="er"></div></div>`);
  $('#fl').onchange = (e) => { const f = e.target.files[0]; if (!f) return; f.text().then(t => $('#code').value = t.trim()); };
  $('#go').onclick = () => { const err = C.importCode($('#code').value, n); if (err) { $('#er').textContent = err; return; } toast('불러왔어요'); hub(); };
  bind();
}
let toastT = 0;
function toast(t) { let e = $('#toast'); if (!e) { e = document.createElement('div'); e.id = 'toast'; document.body.appendChild(e); } e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1600); }
UI_toast = toast;
// ---- 선수 만들기 ----
const draft = { name: '', nick: '', weight: 3, style: 'kick', stance: 'orth', look: { skin: C.SKINS[2], hair: C.HAIRS[0], hairStyle: 'buzz', beard: null, shorts: C.SHORTS[0], trim: '#ffffff', glove: 0x151515, muscle: .8, h: 1 } };
function swatches(key, list, cur, fmt) { return list.map((v, i) => `<button class="sw ${v === cur ? 'on' : ''}" data-set="${key}" data-i="${i}" style="background:${fmt ? fmt(v) : C.hex(v)}"></button>`).join(''); }
function chips(key, list, cur) { return list.map(([v, n]) => `<button class="chip ${v === cur ? 'on' : ''}" data-set="${key}" data-v="${v}">${n}</button>`).join(''); }
function create() {
  setPreview({ name: draft.name, look: draft.look, stance: draft.stance, seed: 7 });
  const L = draft.look;
  const styleDesc = { boxer: '복싱 — 주먹만 · 발놀림 · 머리 움직임', kick: '킥복싱 — 주먹 + 로우킥 · 미들킥 · 하이킥 · 니킥' };
  show('create', `<div class="panel left">
    <h2 class="disp">선수 만들기</h2>
    <label>이름<input id="nm" maxlength="12" value="${esc(draft.name)}" placeholder="예: 김도윤"></label>
    <label>별명<input id="nk" maxlength="10" value="${esc(draft.nick)}" placeholder="예: 태풍 (없어도 됨)"></label>
    <div class="lbl">체급</div><div class="row">${chips('weight', C.WEIGHTS.map((w, i) => [i, w[0]]), draft.weight)}</div>
    <div class="lbl">종목 <span class="sub">${styleDesc[draft.style]}</span></div><div class="row">${chips('style', C.STYLE_KEYS.map(k => [k, FIGHT.STYLE[k].name]), draft.style)}</div>
    <div class="lbl">자세</div><div class="row">${chips('stance', [['orth', '오서독스 (왼손 · 왼발 앞)'], ['south', '사우스포 (오른손 · 오른발 앞)']], draft.stance)}</div>
    <div class="lbl">피부</div><div class="row">${swatches('skin', C.SKINS, L.skin)}</div>
    <div class="lbl">머리</div><div class="row">${chips('hairStyle', [['buzz', '짧게 민'], ['short', '짧은'], ['side', '옆 가르마'], ['bald', '삭발'], ['long', '긴'], ['pony', '묶은']], L.hairStyle)}</div>
    <div class="row">${swatches('hair', C.HAIRS, L.hair)}</div>
    <div class="lbl">수염</div><div class="row">${chips('beard', [['', '없음'], ['goatee', '염소'], ['full', '덥수룩'], ['mustache', '콧수염']], L.beard || '')}</div>
    <div class="lbl">반바지</div><div class="row">${swatches('shorts', C.SHORTS, L.shorts)}</div>
    <div class="row">${swatches('trim', C.TRIMS, L.trim, v => v)}</div>
    <div class="lbl">근육</div><input type="range" id="mus" min="40" max="110" value="${Math.round(L.muscle * 100)}">
    <div class="btns"><button data-go="title" class="ghost">뒤로</button><button id="mk" class="gold">CK 1 데뷔전으로</button></div>
  </div>`);
  $('#nm').oninput = (e) => draft.name = e.target.value.trim();
  $('#nk').oninput = (e) => draft.nick = e.target.value.trim();
  $('#mus').oninput = (e) => { L.muscle = e.target.value / 100; clearTimeout(create._t); create._t = setTimeout(() => setPreview({ name: draft.name, look: L, stance: draft.stance, seed: 7 }), 120); };
  ui.querySelectorAll('[data-set]').forEach(b => b.onclick = () => {
    const k = b.dataset.set, i = b.dataset.i, v = b.dataset.v;
    if (k === 'weight') draft.weight = +v; else if (k === 'style') draft.style = v; else if (k === 'stance') draft.stance = v;
    else if (k === 'skin') L.skin = C.SKINS[i]; else if (k === 'hair') L.hair = C.HAIRS[i]; else if (k === 'shorts') L.shorts = C.SHORTS[i]; else if (k === 'trim') L.trim = C.TRIMS[i];
    else if (k === 'hairStyle') L.hairStyle = v; else if (k === 'beard') L.beard = v || null;
    const sc = ui.querySelector('.panel').scrollTop; create(); ui.querySelector('.panel').scrollTop = sc;
  });
  $('#mk').onclick = () => {
    if (!draft.name) { $('#nm').focus(); $('#nm').classList.add('bad'); return; }
    C.create({ name: draft.name, nick: draft.nick, style: draft.style, stance: draft.stance, weight: draft.weight, look: JSON.parse(JSON.stringify(L)) });
    hub();
  };
  bind();
}
// ---- 커리어 본부 ----
function hub(after) {
  const d = C.load(); if (!d) return title();
  const me = d.me, n = d.next, o = n.opp, W = C.WEIGHTS[me.weight];
  setPreview(C.info(me));
  const rows = d.roster.filter(x => x.rank <= 15).sort((a, b) => a.rank - b.rank);
  const meRow = d.rank <= 15 || d.champ;
  const rank = rows.map(x => `<div class="rk ${x.id === o.id ? 'next' : ''}"><b>${x.rank === 0 ? '<i class="cr"></i>' : x.rank}</b><span>${esc(x.name)}</span><em>${rec(x.record)}</em></div>`);
  if (meRow) { const at = d.champ ? 0 : rows.findIndex(x => x.rank > d.rank); const mine = `<div class="rk me"><b>${d.champ ? '<i class="cr"></i>' : d.rank}</b><span>${esc(me.name)}</span><em>${rec(me.record)}</em></div>`; if (d.champ) rank.splice(0, 1, mine); else rank.splice(at < 0 ? rank.length : at, 0, mine); }
  const hist = d.history.slice(0, 8).map(h => `<div class="hs ${h.res}"><b>${h.res === 'W' ? '승' : h.res === 'L' ? '패' : '무'}</b><span>${esc(h.ev)}${h.title ? ' · 타이틀' : ''}</span><span>${esc(h.opp)}</span><em>${esc(h.method)} · ${h.round}R</em></div>`).join('') || '<div class="empty">아직 경기가 없다. 데뷔전을 치르자.</div>';
  const R = me.record;
  show('hub', `<div class="hubw">
    <div class="panel me">
      <div class="who"><div class="nm disp">${esc(me.name)}</div>${me.nick ? `<div class="nk">“${esc(me.nick)}”</div>` : ''}<div class="meta">${W[0]} · ${FIGHT.STYLE[me.style].name} · ${me.stance === 'south' ? '사우스포' : '오서독스'}</div></div>
      <div class="bigrec"><div><b>${R.w}</b><small>승</small></div><div><b>${R.l}</b><small>패</small></div><div><b>${R.d}</b><small>무</small></div></div>
      <div class="fin"><span>KO/TKO <b>${R.ko}</b></span><span>서브미션 <b>${R.sub}</b></span><span>판정 <b>${R.dec}</b></span></div>
      <div class="rankb ${d.champ ? 'champ' : ''}">${d.champ ? `챔피언 · 방어 ${d.defenses}회` : d.rank === 99 ? '랭킹 밖 · 신인' : '체급 랭킹 #' + d.rank}</div>
      ${d.champ ? '' : `<div class="tshot">${me.record.w >= C.TITLE_WINS ? (d.rank <= 3 ? '챔피언 도전 자격 획득!' : '20승 달성 — 랭킹 3위 안에 들면 챔피언 도전') : `챔피언 도전까지 <b>${C.TITLE_WINS - me.record.w}승</b> 남음`}<i style="width:${Math.min(100, me.record.w / C.TITLE_WINS * 100)}%"></i></div>`}
      ${after ? `<div class="after ${after.res}">${after.res === 'W' ? '승리' : after.res === 'L' ? '패배' : '무승부'} · 훈련 포인트 +${after.gain}${after.msg ? '<br>' + esc(after.msg) : ''}</div>` : ''}
      <div class="btns col"><button data-go="train">훈련 <small>${me.points}포인트</small></button><button id="sv">저장하기 <small>슬롯 ${C.slot} · ${ago(d.savedAt)} 자동 저장됨</small></button><button data-go="slots">저장 슬롯 · 백업</button><button data-go="title" class="ghost">메인 메뉴</button></div>
    </div>
    <div class="panel card-next">
      <div class="evt disp">CK ${d.event}</div>
      <div class="evs">${n.title ? '<span class="tt">타이틀전 · 5라운드</span>' : n.main ? '메인 이벤트 · 3라운드' : '언더카드 · 3라운드'}</div>
      <div class="vs2"><div class="a"><small>레드</small><b>${esc(me.name)}</b><em>${rec(me.record)}</em></div><div class="x disp">VS</div><div class="b"><small>블루</small><b>${esc(o.name)}</b>${o.nick ? `<i>“${esc(o.nick)}”</i>` : ''}<em>${rec(o.record)} · ${FIGHT.STYLE[o.style].name} · ${C.rankName(o.rank)}</em></div></div>
      <div class="scout">${scout(o)}</div>
      <button class="gold go" id="fight">입장하기</button>
    </div>
    <div class="panel side">
      <h3>${W[0]} 랭킹</h3><div class="ranks">${rank.join('')}</div>
      <h3>최근 경기</h3><div class="hist">${hist}</div>
    </div>
  </div>`);
  $('#fight').onclick = () => startCareerFight();
  $('#sv').onclick = () => { toast(C.save() ? `저장했어요 (슬롯 ${C.slot})` : '저장하지 못했어요 — 저장 공간을 확인하세요'); hub(after); };
  bind();
}
function scout(o) {
  const s = o.stats, top = Object.keys(STAT_NAMES).sort((a, b) => s[b] - s[a]).slice(0, 3).map(k => STAT_NAMES[k]);
  const tip = { boxer: '펀치가 날카롭다. 잽으로 거리를 잡고, 들어올 때 카운터를 노려라.', kick: '킥이 무겁다. 같은 쪽 미들킥을 계속 막으면 팔이 부러진다 — 피하거나 안으로 파고들어라.' }[o.style] || '';
  return `<div class="st">강점: ${top.join(' · ')}</div><div class="tip">${tip}</div>`;
}
// ---- 훈련 ----
function train() {
  const d = C.load(), me = d.me;
  setPreview(C.info(me));
  show('train', `<div class="panel left">
    <h2 class="disp">훈련</h2><div class="pts">남은 포인트 <b>${me.points}</b> <small>(한 번에 +2)</small></div>
    <div class="stats">${Object.keys(STAT_NAMES).map(k => `<div class="sr"><span>${STAT_NAMES[k]}</span><div class="sb"><i style="width:${me.stats[k]}%"></i></div><b>${me.stats[k]}</b><button data-up="${k}" ${me.points <= 0 || me.stats[k] >= 99 ? 'disabled' : ''}>+</button></div>`).join('')}</div>
    <div class="btns"><button data-go="hub" class="gold">완료</button></div>
  </div>`);
  ui.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { C.upgrade(b.dataset.up); const sc = ui.querySelector('.panel').scrollTop; train(); ui.querySelector('.panel').scrollTop = sc; });
  bind();
}
// ---- 설정 ----
function settings() {
  const d = C.load() || { settings: { roundLen: 120, diff: 0 } }, s = d.settings || (d.settings = { roundLen: 120, diff: 0 });
  show('settings', `<div class="panel left"><h2 class="disp">설정</h2>
    <div class="lbl">라운드 시간</div><div class="row">${chips('roundLen', [[60, '1분'], [120, '2분'], [180, '3분'], [300, '5분']], s.roundLen)}</div>
    <div class="lbl">난이도</div><div class="row">${chips('diff', [[-0.2, '쉬움'], [0, '보통'], [0.2, '어려움'], [0.4, '챔피언']], s.diff)}</div>
    <div class="btns"><button data-go="title" class="gold">완료</button></div></div>`);
  ui.querySelectorAll('[data-set]').forEach(b => b.onclick = () => { s[b.dataset.set] = +b.dataset.v; if (C.data) C.save(); else try { localStorage.setItem('cagekings.settings', JSON.stringify(s)); } catch (e) { } settings(); });
  bind();
}
function getSettings() { const d = C.load(); if (d && d.settings) return d.settings; try { return JSON.parse(localStorage.getItem('cagekings.settings')) || { roundLen: 120, diff: 0 }; } catch (e) { return { roundLen: 120, diff: 0 }; } }
// ---- 조작법 ----
const HELP = `<h4>조작법 — 키보드 · 마우스</h4><div class="cols">
<div><b>움직임</b><br><kbd>W A S D</kbd> 스텝 · <kbd>Shift</kbd> 대시<br><kbd>Tab</kbd> 자세 바꾸기<br><kbd>마우스</kbd> 시선 · <kbd>V</kbd> 1인칭/3인칭</div>
<div><b>방어</b><br><kbd>Space</kbd> 가드 (킥을 팔로 계속 막으면 팔이 망가짐)<br><kbd>Q</kbd><kbd>E</kbd> 슬립 (좌 · 우)<br><kbd>C</kbd> 덕킹 · 위빙</div>
<div><b>펀치</b><br><kbd>J</kbd>/좌클릭 잽 · <kbd>K</kbd>/우클릭 스트레이트<br><kbd>U</kbd> 훅 · <kbd>I</kbd> 뒷손 훅<br><kbd>N</kbd> 어퍼 · <kbd>M</kbd> 뒷손 어퍼<br><kbd>H</kbd> 바디 잽 · <kbd>;</kbd> 바디 스트레이트<br><kbd>O</kbd> 오버핸드 · <kbd>F</kbd> 수퍼맨 펀치</div>
<div><b>킥 (킥복싱만)</b><br><kbd>L</kbd> 로우킥 · <kbd>P</kbd> 미들킥 · <kbd>[</kbd> 하이킥<br><kbd>R</kbd> 앞차기 · <kbd>Y</kbd> 옆차기<br><kbd>]</kbd> 뒤돌려차기 · <kbd>'</kbd> 내려찍기 · <kbd>X</kbd> 니킥</div>
<div><b>다운되면</b><br>심판이 10까지 셈 — <kbd>Space</kbd> · 공격 버튼 연타로 일어나기</div>
<div><b>부상</b><br>한쪽 팔 · 다리를 많이 맞으면 부러져서 그쪽으로 못 침</div>
</div><div class="hint"><kbd>/</kbd> 이 창 열고 닫기 · <kbd>Esc</kbd> 일시정지</div>`;
function controls() {
  show('controls', `<div class="panel left wide">${HELP}<div class="hint">휴대폰: 왼쪽 아래를 끌어서 이동, 오른쪽 버튼으로 공격 · 방어. 다운되면 아무 버튼이나 연타.</div><div class="btns"><button data-go="title" class="gold">확인</button></div></div>`);
  bind();
}
$('#help').innerHTML = HELP;
// ---- 경기 시작 ----
let liveTimer = 0;
function startCareerFight(resume) {
  const d = C.load(), me = d.me, n = d.next, s = getSettings();
  hide(); setPreview(null);
  const lv = Math.max(.15, Math.min(.95, .35 + (n.opp.rank === 99 ? 0 : (16 - n.opp.rank) * .025) + (n.title ? .1 : 0) + (s.diff || 0)));
  let after = null;
  const F = G.startFight(C.info(me), C.info(n.opp), { event: 'CK ' + d.event, weight: C.WEIGHTS[me.weight][0], title: n.title, career: true, rules: C.rules(), rounds: n.title ? 5 : 3, roundLen: s.roundLen || 120, aiLevel: lv,
    onResult: (R) => { clearInterval(liveTimer); if (C.data.live) delete C.data.live; after = C.finish(R); },
    onEnd: () => { G.fight.dispose(); G.fight = null; $('#hud').innerHTML = ''; TOUCH.show(false); hub(after); } });
  if (resume && d.live) G.restore(F, d.live);
  // 경기 중 자동 저장 (3초마다 · 창 닫을 때)
  clearInterval(liveTimer);
  liveTimer = setInterval(() => { if (G.fight !== F) return clearInterval(liveTimer); const sn = G.snapshot(F); if (sn) C.saveLive(sn); }, 3000);
  TOUCH.show(true, C.rules());
}
function saveLiveNow() { const F = G.fight; if (F && F.opts.career && F.phase !== 'end') { const sn = G.snapshot(F); if (sn) C.saveLive(sn); } }
addEventListener('pagehide', saveLiveNow); document.addEventListener('visibilitychange', () => { if (document.hidden) saveLiveNow(); });
function quick() {
  show('quick', `<div class="panel left"><h2 class="disp">빠른 대결</h2><div class="btns col"><button class="gold" data-q="boxing">복싱<small>주먹만 · 3라운드</small></button><button class="gold" data-q="kick">킥복싱<small>주먹 + 발 + 니킥 · 3라운드</small></button><button data-go="title" class="ghost">뒤로</button></div></div>`);
  ui.querySelectorAll('[data-q]').forEach(b => b.onclick = () => quickStart(b.dataset.q));
  bind();
}
function quickStart(rules) {
  const s = getSettings(), d = C.load();
  const style = rules === 'boxing' ? 'boxer' : 'kick';
  const me = d ? Object.assign(C.info(d.me), { style }) : { name: '도전자', nick: '', style, stance: 'orth', seed: 5, look: C.randomLook(Math.random), stats: C.statsFor(style, .9), record: { w: 0, l: 0, d: 0 } };
  const look = C.randomLook(Math.random);
  const opp = { name: ['라울 페레이라', '이반 볼코프', '켄지 오가와', '말릭 디알로', '강태현', '마테오 로시'][Math.random() * 6 | 0], nick: '', style, stance: Math.random() < .25 ? 'south' : 'orth', seed: Math.random() * 1e9 | 0, look, stats: C.statsFor(style, .92), record: { w: 10, l: 3, d: 0 } };
  hide(); setPreview(null);
  G.startFight(me, opp, { event: '빠른 대결', weight: '', rules, rounds: 3, roundLen: s.roundLen || 120, aiLevel: .5 + (s.diff || 0), onEnd: () => { G.fight.dispose(); G.fight = null; $('#hud').innerHTML = ''; TOUCH.show(false); title(); } });
  TOUCH.show(true, rules);
}
// ---- 일시정지 ----
G.togglePause = () => {
  G.paused = !G.paused;
  if (document.pointerLockElement) document.exitPointerLock();
  let p = $('#pause');
  if (!G.paused) { if (p) p.remove(); return; }
  p = document.createElement('div'); p.id = 'pause';
  const car = G.fight && G.fight.opts.career;
  p.innerHTML = `<div class="panel"><h2 class="disp">일시정지</h2><div class="btns col"><button id="pz1" class="gold">계속하기</button>${car ? '<button id="pz4">저장하고 나가기<small>나중에 이 라운드부터 이어서</small></button>' : ''}<button id="pz2">조작법</button><button id="pz3" class="ghost">기권하고 나가기</button></div></div>`;
  document.body.appendChild(p);
  $('#pz1').onclick = () => G.togglePause();
  $('#pz2').onclick = () => $('#help').classList.toggle('on');
  if (car) $('#pz4').onclick = () => { const sn = G.snapshot(); if (sn) C.saveLive(sn); clearInterval(liveTimer); G.togglePause(); G.fight.dispose(); G.fight = null; $('#hud').innerHTML = ''; TOUCH.show(false); toast('저장했어요'); title(); };
  $('#pz3').onclick = () => { G.togglePause(); const F = G.fight; if (F && F.phase !== 'end') { G.endFight(F, 'o', 'TKO', '기권'); } };
};
const GO = { title, create, hub: () => hub(), train, settings, controls, quick, slots, resume: () => startCareerFight(true) };
function bind() { ui.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { SFX.init(); GO[b.dataset.go](); }); }
window.UI = { title, hub, create };
})();
