// 백그라운드: 단축키 · 오른쪽 클릭 메뉴 → 옆 패널을 열고 캡처한 것을 넘겨줌
import { activeTab, captureRegion, captureFull, blobToDataUrl } from './lib/capture.js';

chrome.runtime.onInstalled.addListener((d) => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: 'ss-region', title: '스냅 풀이: 영역 캡처해서 풀기', contexts: ['page', 'frame', 'link'] });
    chrome.contextMenus.create({ id: 'ss-image', title: '스냅 풀이: 이 이미지 풀기 · 번역', contexts: ['image'] });
    chrome.contextMenus.create({ id: 'ss-text', title: '스냅 풀이: 선택한 글 풀기 · 번역', contexts: ['selection'] });
  });
  if (d.reason === 'install') chrome.runtime.openOptionsPage();
});
chrome.runtime.onStartup && chrome.runtime.onStartup.addListener(() => chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {}));

// 옆 패널에 넘길 것: 패널이 열려 있으면 바로 받고, 막 열리는 중이면 저장해 둔 것을 읽음
async function hand(item) {
  await chrome.storage.session.set({ pending: Object.assign({ at: Date.now() }, item) });
  chrome.runtime.sendMessage({ type: 'pending' }).catch(() => {});
}
async function status(text, error) { chrome.runtime.sendMessage({ type: 'status', text, error: !!error }).catch(() => {}); }
// 사용자 동작(단축키 · 클릭) 안에서 곧바로 열어야 해서, 먼저 열고 나서 캡처
function openPanel(tab) { try { return chrome.sidePanel.open({ windowId: tab.windowId }); } catch (e) { return Promise.resolve(); } }

async function run(kind, tab, extra) {
  try {
    if (kind === 'region') { const img = await captureRegion(tab); if (img) await hand({ images: [img], source: '영역 캡처' }); else status('캡처를 취소했어요.'); }
    if (kind === 'full') await hand({ images: [await captureFull(tab)], source: '화면 전체' });
    if (kind === 'image') {
      const r = await fetch(extra.srcUrl); if (!r.ok) throw new Error('이미지를 불러오지 못했어요 (' + r.status + ')');
      const b = await r.blob(); if (!/^image\//.test(b.type)) throw new Error('이미지 형식이 아니에요.');
      await hand({ images: [await blobToDataUrl(b)], source: '페이지 이미지' });
    }
    if (kind === 'text') await hand({ text: extra.selectionText, source: '선택한 글' });
  } catch (e) { await hand({ error: e.message || String(e) }); }
}

chrome.commands.onCommand.addListener(async (cmd, tab) => {
  tab = tab || await activeTab().catch(() => null); if (!tab) return;
  openPanel(tab);
  run(cmd === 'capture-full' ? 'full' : 'region', tab);
});
chrome.contextMenus.onClicked.addListener((info, tab) => {
  openPanel(tab);
  if (info.menuItemId === 'ss-region') run('region', tab);
  if (info.menuItemId === 'ss-image') run('image', tab, info);
  if (info.menuItemId === 'ss-text') run('text', tab, info);
});
