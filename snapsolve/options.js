import { MODELS } from './lib/claude.js';
const $ = (s) => document.querySelector(s);
const LANGS = ['한국어', '영어', '일본어', '중국어(간체)', '중국어(번체)', '스페인어', '프랑스어', '독일어', '베트남어', '러시아어', '아랍어', '포르투갈어', '인도네시아어', '태국어'];
const fill = (sel, items) => { for (const it of items) { const o = document.createElement('option'); o.value = it.id || it; o.textContent = it.name || it; sel.appendChild(o); } };
fill($('#model'), MODELS); fill($('#answerLang'), LANGS); fill($('#targetLang'), LANGS);

const s = await chrome.storage.local.get(['apiKey', 'model', 'answerLang', 'targetLang', 'autoRun']);
$('#key').value = s.apiKey || ''; $('#model').value = s.model || 'claude-sonnet-5-5'; $('#answerLang').value = s.answerLang || '한국어'; $('#targetLang').value = s.targetLang || '한국어'; $('#autoRun').checked = s.autoRun !== false;
for (const k of ['model', 'answerLang', 'targetLang']) $('#' + k).onchange = (e) => chrome.storage.local.set({ [k]: e.target.value });
$('#autoRun').onchange = (e) => chrome.storage.local.set({ autoRun: e.target.checked });
$('#show').onclick = () => { const k = $('#key'); k.type = k.type === 'password' ? 'text' : 'password'; $('#show').textContent = k.type === 'password' ? '보기' : '숨기기'; };
$('#shortcuts').onclick = (e) => { e.preventDefault(); chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }); };

// 저장하면서 진짜로 되는지 짧게 물어봄
$('#save').onclick = async () => {
  const key = $('#key').value.trim(), msg = $('#keyMsg');
  if (!key) { await chrome.storage.local.set({ apiKey: '' }); msg.className = 'msgline'; msg.textContent = '키를 지웠어요.'; return; }
  if (!/^sk-ant-/.test(key)) { msg.className = 'msgline bad'; msg.textContent = 'Anthropic 키는 sk-ant- 로 시작해요. 다시 확인해 주세요.'; return; }
  msg.className = 'msgline'; msg.textContent = '확인 중…';
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: $('#model').value, max_tokens: 16, messages: [{ role: 'user', content: '안녕' }] }) });
    if (r.ok) { await chrome.storage.local.set({ apiKey: key }); msg.className = 'msgline ok'; msg.textContent = '✓ 저장했어요. 이제 패널에서 바로 쓸 수 있어요.'; return; }
    let m = ''; try { m = (await r.json()).error.message; } catch (e) {}
    if (r.status === 401) { msg.className = 'msgline bad'; msg.textContent = '키가 맞지 않아요. 다시 복사해 주세요.'; return; }
    await chrome.storage.local.set({ apiKey: key }); msg.className = 'msgline bad'; msg.textContent = `저장은 했지만 확인 요청이 실패했어요 (${r.status}) ${m}`;
  } catch (e) { await chrome.storage.local.set({ apiKey: key }); msg.className = 'msgline bad'; msg.textContent = '저장했어요. 다만 인터넷 연결 문제로 확인은 못 했어요.'; }
};
