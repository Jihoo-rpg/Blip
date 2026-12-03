// 옆 패널: 캡처 · 파일 받기 → 방식(번역 · 설명 · 정답 · 힌트)에 맞춰 Claude에게 묻고, 이어서 대화
import { captureRegion, captureFull } from './lib/capture.js';
import { readFile, shrink } from './lib/files.js';
import { ask, systemPrompt, buildContent, MODES } from './lib/claude.js';
import { md } from './lib/md.js';

const $ = (s) => document.querySelector(s);
const LANGS = ['한국어', '영어', '일본어', '중국어(간체)', '중국어(번체)', '스페인어', '프랑스어', '독일어', '베트남어', '러시아어', '아랍어', '포르투갈어', '인도네시아어', '태국어'];
const DEF = { apiKey: '', model: 'claude-sonnet-5-5', mode: 'answer', targetLang: '한국어', answerLang: '한국어', showOriginal: false, autoRun: true };
let S = Object.assign({}, DEF);
let item = null;          // 지금 다루는 캡처 · 파일
let messages = [];        // 대화 (API 형식)
let busy = null;          // 진행 중인 요청 (AbortController)

// ---- 설정 ----
async function loadSettings() { S = Object.assign({}, DEF, await chrome.storage.local.get(Object.keys(DEF))); }
const saveSetting = (k, v) => { S[k] = v; chrome.storage.local.set({ [k]: v }); };
chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local') for (const k in ch) if (k in DEF) S[k] = ch[k].newValue; if (area === 'local' && ch.apiKey) checkKey(); });

// ---- 화면 요소 ----
function renderModes() {
  const box = $('#modes'); box.innerHTML = '';
  for (const [id, m] of Object.entries(MODES)) {
    const b = document.createElement('button'); b.className = 'mode'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', S.mode === id);
    b.innerHTML = `${m.name}<small>${m.hint}</small>`;
    b.onclick = () => { if (S.mode === id && !item) return; saveSetting('mode', id); renderModes(); syncOpts(); if (item && !busy) start(); };
    box.appendChild(b);
  }
}
function syncOpts() { $('.opts').style.display = S.mode === 'translate' ? '' : 'none'; $('#quick').hidden = !messages.length; $('#quick [data-q="정답이랑 풀이를 알려줘"]').hidden = S.mode !== 'tutor'; }
function status(text, err, html) { const el = $('#status'); if (!text) { el.hidden = true; return; } el.hidden = false; el.classList.toggle('err', !!err); if (html) el.innerHTML = text; else el.textContent = text; }
function checkKey() {
  if (!S.apiKey) { status('먼저 <a href="#" id="goSet">설정</a>에서 Anthropic API 키를 넣어 주세요. (한 번만 하면 돼요)', true, true); const a = $('#goSet'); if (a) a.onclick = (e) => { e.preventDefault(); chrome.runtime.openOptionsPage(); }; return false; }
  if ($('#status').classList.contains('err') && /API 키/.test($('#status').textContent)) status('');
  return true;
}
function emptyThread() {
  $('#thread').innerHTML = `<div class="empty">문제 · 슬라이드 · 외국어 화면을<br><b>영역 캡처</b>하거나 <b>파일</b>을 넣으면<br>고른 방식으로 바로 알려 드려요.<br><br>⬚ <b>Alt+Shift+S</b> 아무 페이지에서 바로 캡처<br>🖱 페이지에서 오른쪽 클릭 → 「스냅 풀이」</div>`;
}

// ---- 첨부 미리보기 ----
function renderPreview() {
  const pv = $('#preview'); pv.innerHTML = ''; pv.hidden = !item; $('.dropmsg').hidden = !!item; $('#slideBar').hidden = !(item && item.slides);
  if (!item) return;
  const add = (el) => { const x = document.createElement('button'); x.className = 'x'; x.textContent = '✕'; x.title = '빼기'; x.onclick = () => { item = null; renderPreview(); }; el.appendChild(x); pv.appendChild(el); };
  if (item.images && item.images.length) for (const src of item.images) { const d = document.createElement('div'); d.className = 'th'; const im = new Image(); im.src = src; d.appendChild(im); add(d); }
  if (item.pdf) { const d = document.createElement('div'); d.className = 'th doc'; d.textContent = '📄 ' + item.name; add(d); }
  if (item.slides) { const d = document.createElement('div'); d.className = 'th doc'; d.textContent = `📊 ${item.name} · 슬라이드 ${item.slides.length}장`; add(d); $('#slideInfo').textContent = `그림 ${item.slides.reduce((n, s) => n + s.images.length, 0)}개 포함`; }
  if (item.text) { const d = document.createElement('div'); d.className = 'th doc'; d.textContent = '📝 ' + item.text.slice(0, 24) + (item.text.length > 24 ? '…' : ''); add(d); }
}
function pickSlides(slides) {
  const raw = $('#slideRange').value.trim(); if (!raw) return slides.length > 30 ? slides.slice(0, 30) : slides;
  const want = new Set(); for (const part of raw.split(/[,\s]+/)) { const m = part.match(/^(\d+)(?:-(\d+))?$/); if (m) for (let k = +m[1]; k <= +(m[2] || m[1]); k++) want.add(k); }
  return slides.filter(s => want.has(s.num));
}

// ---- 대화 화면 ----
function addUser(text, imgs) {
  const w = document.createElement('div'); w.className = 'msg user';
  const col = document.createElement('div');
  if (imgs && imgs.length) { const sh = document.createElement('div'); sh.className = 'shots'; for (const s of imgs.slice(0, 4)) { const im = new Image(); im.src = s; sh.appendChild(im); } col.appendChild(sh); }
  if (text) { const b = document.createElement('div'); b.className = 'bubble'; b.textContent = text; col.appendChild(b); }
  w.appendChild(col); $('#thread').appendChild(w); scrollEnd();
}
function addAI(label) {
  const w = document.createElement('div'); w.className = 'msg ai';
  w.innerHTML = `<div class="card"><div class="meta"><span>${label}</span><span class="acts"><button data-a="copy">복사</button><button data-a="redo">다시</button></span></div><div class="md"><span class="typing"><i></i><i></i><i></i></span></div></div>`;
  $('#thread').appendChild(w); scrollEnd(); return w;
}
let stick = true;
$('#thread').addEventListener('scroll', () => { const t = $('#thread'); stick = t.scrollHeight - t.scrollTop - t.clientHeight < 60; });
function scrollEnd() { if (stick) { const t = $('#thread'); t.scrollTop = t.scrollHeight; } }

// ---- Claude에게 묻기 ----
async function run(userContent, label, shots, note) {
  if (!checkKey()) return;
  if (busy) busy.abort();
  messages.push({ role: 'user', content: userContent });
  const node = addAI(label), out = node.querySelector('.md'), meta = node.querySelector('.meta span');
  const ctrl = new AbortController(); busy = ctrl; $('#sendBtn').hidden = true; $('#stopBtn').hidden = false;
  let raf = 0, latest = '';
  const paint = () => { raf = 0; out.innerHTML = md(latest); scrollEnd(); };
  try {
    const t0 = performance.now();
    const r = await ask({ key: S.apiKey, model: S.model, system: systemPrompt(S.mode, S), messages, signal: ctrl.signal,
      onThinking: () => { meta.textContent = label + ' · 생각하는 중…'; },
      onText: (_, full) => { latest = full; meta.textContent = label; if (!raf) raf = requestAnimationFrame(paint); } });
    latest = r.text; paint();
    if (r.stop === 'max_tokens') out.insertAdjacentHTML('beforeend', '<p><em>— 답이 길어서 여기서 끊겼어요. 「계속해줘」라고 물어보세요.</em></p>');
    meta.textContent = `${label} · ${((performance.now() - t0) / 1000).toFixed(1)}초`;
    messages.push({ role: 'assistant', content: r.text });
    if (messages.length === 2) saveHistory(label, shots, r.text);
  } catch (e) {
    messages.pop();
    if (e.name === 'AbortError') { out.insertAdjacentHTML('beforeend', '<p><em>— 멈췄어요.</em></p>'); if (latest) messages.push({ role: 'user', content: userContent }, { role: 'assistant', content: latest }); }
    else { out.innerHTML = `<p style="color:var(--bad)">${(e.message || String(e)).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c])).replace(/\n/g, '<br>')}</p>`; if (e.code === 'nokey' || e.code === 401) out.insertAdjacentHTML('beforeend', '<p><a href="#" class="opt">설정 열기</a></p>'); const a = out.querySelector('.opt'); if (a) a.onclick = (ev) => { ev.preventDefault(); chrome.runtime.openOptionsPage(); }; }
  } finally {
    if (busy === ctrl) busy = null; $('#sendBtn').hidden = false; $('#stopBtn').hidden = true; syncOpts();
  }
  node.querySelector('[data-a=copy]').onclick = () => { navigator.clipboard.writeText(latest); node.querySelector('[data-a=copy]').textContent = '복사됨'; setTimeout(() => { const b = node.querySelector('[data-a=copy]'); if (b) b.textContent = '복사'; }, 1200); };
  node.querySelector('[data-a=redo]').onclick = () => { if (busy || node !== $('#thread').lastElementChild || messages[messages.length - 1]?.role !== 'assistant') return; messages.splice(-2, 2); node.remove(); run(userContent, label, shots, note); };
}

// 새 첨부로 처음부터
function start() {
  if (!item) return;
  const it = Object.assign({}, item); if (it.slides) { it.slides = pickSlides(it.slides); if (!it.slides.length) { status('그 범위의 슬라이드가 없어요.', true); return; } }
  const note = $('#askIn').value.trim(); $('#askIn').value = ''; autoGrow();
  messages = []; $('#thread').innerHTML = '';
  const m = MODES[S.mode];
  const label = m.name + (S.mode === 'translate' ? ` → ${S.targetLang}` : '') + (it.slides ? ` · 슬라이드 ${it.slides.length}장` : '');
  const shots = (it.images || []).concat(it.slides ? it.slides.flatMap(s => s.images).slice(0, 2) : []);
  addUser(note || (it.slides ? `📊 ${it.name}` : it.pdf ? `📄 ${it.name}` : it.text ? it.text.slice(0, 200) : ''), it.images || []);
  status('');
  run(buildContent(it, note || ({ translate: '전부 번역해 줘.', explain: '이 내용을 설명해 줘.', answer: '문제를 풀고 정답을 알려 줘.', tutor: '스스로 풀 수 있게 힌트를 줘.' })[S.mode]), label, shots, note);
}
async function setItem(it) {
  item = it; renderPreview(); status('');
  if (S.autoRun !== false) start(); else status('방식을 고르면 시작해요.');
}

// ---- 캡처 · 파일 ----
$('#regionBtn').onclick = async () => { try { status('페이지에서 풀이할 부분을 드래그하세요… (Esc 취소)'); const img = await captureRegion(); if (!img) { status('캡처를 취소했어요.'); return; } await setItem({ images: [await shrink(img)], source: '영역 캡처' }); } catch (e) { status(e.message, true); } };
$('#fullBtn').onclick = async () => { try { const img = await captureFull(); await setItem({ images: [await shrink(img)], source: '화면 전체' }); } catch (e) { status(e.message, true); } };
$('#fileIn').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) await takeFile(f); };
async function takeFile(f) {
  try { status(`「${f.name}」 읽는 중…`); const r = await readFile(f); if (r.kind === 'pptx' && r.slides.length > 30) status(`슬라이드가 ${r.slides.length}장이라 처음 30장만 보내요. 아래 칸에 범위를 적으면 바꿀 수 있어요.`); else status(''); await setItem(r); }
  catch (e) { status(e.message, true); }
}
const drop = $('#drop');
['dragenter', 'dragover'].forEach(t => document.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(t => document.addEventListener(t, (e) => { e.preventDefault(); if (t === 'drop' || !e.relatedTarget) drop.classList.remove('over'); }));
document.addEventListener('drop', async (e) => { const f = e.dataTransfer.files[0]; if (f) await takeFile(f); });
document.addEventListener('paste', async (e) => { for (const it of e.clipboardData.items) { if (it.type.startsWith('image/')) { e.preventDefault(); await takeFile(Object.assign(it.getAsFile(), {})); return; } } });

// 백그라운드(단축키 · 오른쪽 클릭)에서 넘어온 것
async function takePending() {
  const { pending } = await chrome.storage.session.get('pending'); if (!pending || Date.now() - pending.at > 120000) return;
  await chrome.storage.session.remove('pending');
  if (pending.error) { status(pending.error, true); return; }
  if (pending.images) pending.images = await Promise.all(pending.images.map(s => shrink(s)));
  await setItem(pending);
}
chrome.runtime.onMessage.addListener((m) => { if (m.type === 'pending') takePending(); if (m.type === 'status') status(m.text, m.error); });

// ---- 이어서 묻기 ----
const askIn = $('#askIn');
function autoGrow() { askIn.style.height = 'auto'; askIn.style.height = Math.min(140, askIn.scrollHeight) + 'px'; }
askIn.addEventListener('input', autoGrow);
askIn.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#askForm').requestSubmit(); } });
$('#askForm').onsubmit = (e) => {
  e.preventDefault(); const q = askIn.value.trim(); if (!q || busy) return;
  if (!messages.length) { if (item) { start(); return; } item = { text: q, source: '입력한 글' }; askIn.value = ''; autoGrow(); renderPreview(); messages = []; $('#thread').innerHTML = ''; addUser(q); run(buildContent({}, q), MODES[S.mode].name, [], q); return; }
  askIn.value = ''; autoGrow(); addUser(q); run(q, '이어서', [], q);
};
$('#stopBtn').onclick = () => busy && busy.abort();
$('#quick').addEventListener('click', (e) => { const q = e.target.dataset.q; if (!q || busy || !messages.length) return; addUser(q); run(q, e.target.textContent, [], q); });

// ---- 기록 (최근 20개, 이 브라우저에만) ----
async function saveHistory(label, shots, text) {
  let thumb = ''; try { if (shots && shots[0]) thumb = await shrink(shots[0], 160); } catch (e) {}
  const { history = [] } = await chrome.storage.local.get('history');
  history.unshift({ at: Date.now(), label, thumb, text: text.slice(0, 20000) });
  await chrome.storage.local.set({ history: history.slice(0, 20) });
}
$('#histBtn').onclick = async () => {
  const { history = [] } = await chrome.storage.local.get('history'); const list = $('#histList'); list.innerHTML = history.length ? '' : '<p style="color:var(--dim)">아직 기록이 없어요.</p>';
  for (const h of history) {
    const d = document.createElement('div'); d.className = 'hitem'; const dt = new Date(h.at);
    d.innerHTML = `${h.thumb ? `<img alt="">` : ''}<div style="min-width:0"><div class="t"></div><small>${h.label} · ${dt.getMonth() + 1}/${dt.getDate()} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}</small></div>`;
    if (h.thumb) d.querySelector('img').src = h.thumb; d.querySelector('.t').textContent = h.text.replace(/[#*|>\-]/g, ' ').replace(/\s+/g, ' ').slice(0, 80);
    d.onclick = () => { $('#hist').close(); messages = []; item = null; renderPreview(); $('#thread').innerHTML = ''; if (h.thumb) addUser('', [h.thumb]); const n = addAI(h.label + ' · 기록'); n.querySelector('.md').innerHTML = md(h.text); n.querySelector('.acts').hidden = true; syncOpts(); };
    list.appendChild(d);
  }
  $('#hist').showModal();
};
$('#histClose').onclick = () => $('#hist').close();
$('#histClear').onclick = async () => { await chrome.storage.local.set({ history: [] }); $('#hist').close(); };
$('#setBtn').onclick = () => chrome.runtime.openOptionsPage();

// ---- 시작 ----
(async () => {
  await loadSettings();
  const sel = $('#targetLang'); for (const l of LANGS) { const o = document.createElement('option'); o.textContent = l; sel.appendChild(o); }
  sel.value = S.targetLang; sel.onchange = () => { saveSetting('targetLang', sel.value); if (item && S.mode === 'translate' && !busy) start(); };
  $('#showOrig').checked = !!S.showOriginal; $('#showOrig').onchange = (e) => saveSetting('showOriginal', e.target.checked);
  renderModes(); syncOpts(); emptyThread(); renderPreview(); checkKey();
  await takePending();
})();
