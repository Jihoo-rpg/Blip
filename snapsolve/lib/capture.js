// 화면 캡처: 영역 드래그 선택 · 보이는 화면 전체 · 잘라내기 (백그라운드와 옆 패널이 같이 씀)

// 페이지 안에서 실행되는 함수 (밖의 변수를 쓰면 안 됨): 화면을 어둡게 덮고 드래그한 사각형을 돌려줌
function pickRegionInPage() {
  return new Promise((resolve) => {
    const old = document.getElementById('__snapsolve_overlay'); if (old) old.remove();
    const ov = document.createElement('div'); ov.id = '__snapsolve_overlay';
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483647;cursor:crosshair;background:rgba(10,14,22,.35);user-select:none;touch-action:none';
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;border:2px solid #ff7a2d;background:rgba(255,122,45,.08);box-shadow:0 0 0 99999px rgba(10,14,22,.45);display:none;border-radius:4px';
    const tip = document.createElement('div');
    tip.textContent = '풀이할 부분을 드래그하세요 · Esc 취소';
    tip.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);background:#161b24;color:#fff;font:600 14px system-ui,sans-serif;padding:8px 14px;border-radius:999px;white-space:nowrap;box-shadow:0 6px 20px rgba(0,0,0,.35);pointer-events:none';
    ov.append(box, tip); document.documentElement.appendChild(ov);
    let sx = 0, sy = 0, dragging = false;
    const done = (r) => { ov.remove(); removeEventListener('keydown', onKey, true); setTimeout(() => resolve(r), 60); }; // 덮개가 사라진 뒤 캡처되게
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); done(null); } };
    addEventListener('keydown', onKey, true);
    ov.addEventListener('pointerdown', (e) => { dragging = true; sx = e.clientX; sy = e.clientY; ov.setPointerCapture(e.pointerId); box.style.display = 'block'; ov.style.background = 'transparent'; tip.style.display = 'none'; move(e); });
    const move = (e) => { if (!dragging) return; const x = Math.min(sx, e.clientX), y = Math.min(sy, e.clientY), w = Math.abs(e.clientX - sx), h = Math.abs(e.clientY - sy); Object.assign(box.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); };
    ov.addEventListener('pointermove', move);
    ov.addEventListener('pointerup', (e) => {
      dragging = false; const x = Math.min(sx, e.clientX), y = Math.min(sy, e.clientY), w = Math.abs(e.clientX - sx), h = Math.abs(e.clientY - sy);
      if (w < 8 || h < 8) { done({ full: true, dpr: devicePixelRatio, vw: innerWidth, vh: innerHeight }); return; } // 그냥 클릭하면 화면 전체
      done({ x, y, w, h, dpr: devicePixelRatio, vw: innerWidth, vh: innerHeight });
    });
  });
}

export async function activeTab() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab) throw new Error('캡처할 탭을 찾지 못했어요.');
  return tab;
}

const blocked = (url = '') => /^(chrome|edge|about|chrome-extension|devtools|view-source):/.test(url) || /chromewebstore\.google\.com|chrome\.google\.com\/webstore/.test(url);

export async function captureFull(tab) {
  tab = tab || await activeTab();
  if (blocked(tab.url)) throw new Error('이 페이지(크롬 설정 · 웹스토어 등)는 브라우저가 캡처를 막아요. 다른 탭에서 해 주세요.');
  return chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
}

export async function captureRegion(tab) {
  tab = tab || await activeTab();
  if (blocked(tab.url)) throw new Error('이 페이지(크롬 설정 · 웹스토어 등)는 브라우저가 캡처를 막아요. 다른 탭에서 해 주세요.');
  let res;
  try { [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: pickRegionInPage }); }
  catch (e) { throw new Error('이 페이지에서는 영역 선택을 띄울 수 없어요. 「화면 전체」를 써 보세요. (' + e.message + ')'); }
  const r = res && res.result; if (!r) return null; // 취소
  const shot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
  if (r.full) return shot;
  return crop(shot, r);
}

// 캡처 이미지에서 사각형만 잘라내기 (화면 배율 반영)
export async function crop(dataUrl, r) {
  const bmp = await createImageBitmap(await (await fetch(dataUrl)).blob());
  const k = bmp.width / r.vw; // 실제 픽셀 / CSS 픽셀
  const sx = Math.max(0, Math.round(r.x * k)), sy = Math.max(0, Math.round(r.y * k));
  const sw = Math.min(bmp.width - sx, Math.round(r.w * k)), sh = Math.min(bmp.height - sy, Math.round(r.h * k));
  const c = new OffscreenCanvas(sw, sh); c.getContext('2d').drawImage(bmp, sx, sy, sw, sh, 0, 0, sw, sh);
  return blobToDataUrl(await c.convertToBlob({ type: 'image/png' }));
}

export async function blobToDataUrl(blob) {
  const buf = new Uint8Array(await blob.arrayBuffer()); let s = '';
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return `data:${blob.type || 'image/png'};base64,${btoa(s)}`;
}
