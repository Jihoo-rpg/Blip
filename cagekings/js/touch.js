// 휴대폰 터치 조작: 왼쪽 이동 스틱 · 오른쪽 공격 / 방어 버튼 · 바닥 안내 버튼 누르기
(function () {
const G = GAME, $ = (s) => document.querySelector(s);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || /touch/.test(location.search);
G.touch = isTouch; G.touchCtl = {};
// [표시, 키, 종류]  종류: tap = 누르면 한 번, hold = 누르는 동안
const PUNCH = [['잽', 'KeyJ'], ['스트', 'KeyK'], ['훅', 'KeyU'], ['뒷훅', 'KeyI'], ['어퍼', 'KeyM'], ['바디', 'Semicolon']];
const KICK = [['로우', 'KeyL'], ['미들', 'KeyP'], ['하이', 'BracketLeft'], ['앞차기', 'KeyR'], ['니킥', 'KeyX']];
const SPECIAL = [['옆차기', 'KeyY'], ['뒤돌려', 'BracketRight'], ['내려찍기', 'Quote'], ['수퍼맨', 'KeyF'], ['오버핸드', 'KeyO'], ['팔꿈치', 'KeyZ'], ['바디잽', 'KeyH'], ['앞어퍼', 'KeyN']];
let root = null, stick = null, sp = 0;
function build() {
  root = document.createElement('div'); root.id = 'touch';
  root.innerHTML = `
    <div class="stick"><div class="base"></div><div class="nub"></div></div>
    <div class="tl"><button data-k="Escape" class="sm">Ⅱ</button><button data-k="KeyV" class="sm">시점</button><button data-k="Tab" class="sm">자세</button></div>
    <div class="defs"><button data-h="block" class="def">가드</button><button data-h="slipL" class="def">슬립◀</button><button data-h="slipR" class="def">▶슬립</button><button data-h="duck" class="def">덕킹</button><button data-h="dash" class="def">대시</button></div>
    <div class="atk">
      <div class="grp p">${PUNCH.map(([n, k]) => `<button data-k="${k}">${n}</button>`).join('')}</div>
      <div class="grp k">${KICK.map(([n, k]) => `<button data-k="${k}">${n}</button>`).join('')}<button class="sp" data-sp="1">${SPECIAL[0][0]}</button></div>
      <div class="grp g"><button data-k="KeyG">클린치</button><button data-k="KeyT">태클</button><button data-k="KeyB">덮치기</button></div>
    </div>`;
  document.body.appendChild(root);
  const prevent = (e) => { e.preventDefault(); };
  // 한 번 누르는 버튼
  root.querySelectorAll('[data-k]').forEach(b => {
    b.addEventListener('touchstart', (e) => { prevent(e); b.classList.add('on'); G.keyDown(b.dataset.k); }, { passive: false });
    b.addEventListener('touchend', (e) => { prevent(e); b.classList.remove('on'); G.keyUp(b.dataset.k); }, { passive: false });
    b.addEventListener('mousedown', () => G.keyDown(b.dataset.k)); b.addEventListener('mouseup', () => G.keyUp(b.dataset.k));
  });
  // 특수기 버튼: 길게 누르면 다음 기술로 바뀜, 짧게 누르면 사용
  const spb = root.querySelector('[data-sp]'); let spT = 0;
  spb.addEventListener('touchstart', (e) => { prevent(e); spT = performance.now(); spb.classList.add('on'); }, { passive: false });
  spb.addEventListener('touchend', (e) => { prevent(e); spb.classList.remove('on'); if (performance.now() - spT > 380) { sp = (sp + 1) % SPECIAL.length; spb.textContent = SPECIAL[sp][0]; } else { const k = SPECIAL[sp][1]; G.keyDown(k); G.keyUp(k); } }, { passive: false });
  // 누르는 동안 버튼 (방어)
  root.querySelectorAll('[data-h]').forEach(b => {
    const h = b.dataset.h;
    b.addEventListener('touchstart', (e) => { prevent(e); b.classList.add('on'); G.touchCtl[h] = true; if (h === 'block') G.keyDown('Space'); }, { passive: false });
    const up = (e) => { prevent(e); b.classList.remove('on'); G.touchCtl[h] = false; if (h === 'block') G.keyUp('Space'); };
    b.addEventListener('touchend', up, { passive: false }); b.addEventListener('touchcancel', up, { passive: false });
  });
  // 이동 스틱
  const st = root.querySelector('.stick'), nub = st.querySelector('.nub'); let id = null, cx = 0, cy = 0;
  st.addEventListener('touchstart', (e) => { prevent(e); const t = e.changedTouches[0]; id = t.identifier; const r = st.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; move(t); }, { passive: false });
  st.addEventListener('touchmove', (e) => { prevent(e); for (const t of e.changedTouches) if (t.identifier === id) move(t); }, { passive: false });
  const end = (e) => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; G.touchCtl.mx = G.touchCtl.mz = 0; nub.style.transform = ''; } };
  st.addEventListener('touchend', end); st.addEventListener('touchcancel', end);
  function move(t) { let dx = t.clientX - cx, dy = t.clientY - cy; const R = 46, l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } nub.style.transform = `translate(${dx}px,${dy}px)`; G.touchCtl.mx = dx / R; G.touchCtl.mz = -dy / R; }
  // 화면 오른쪽 위를 끌면 시선
  let lid = null, lx = 0, ly = 0;
  $('#c').addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; lid = t.identifier; lx = t.clientX; ly = t.clientY; }, { passive: true });
  $('#c').addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === lid) { G.look.yaw -= (t.clientX - lx) * .004; G.look.pitch -= (t.clientY - ly) * .004; lx = t.clientX; ly = t.clientY; } }, { passive: true });
}
// 바닥 · 클린치 안내 버튼을 누를 수 있게
document.addEventListener('click', (e) => {
  const s = e.target.closest('#grapUI [data-code]'); if (!s) return;
  G.keyDown(s.dataset.code); setTimeout(() => G.keyUp(s.dataset.code), 60);
});
document.addEventListener('touchstart', (e) => {
  const s = e.target.closest && e.target.closest('#grapUI [data-code], #grapUI .gsub'); if (!s) return; e.preventDefault();
  const c = s.dataset.code || 'Space'; G.keyDown(c); setTimeout(() => G.keyUp(c), 40);
}, { passive: false });
window.TOUCH = { show(on) { if (!isTouch) return; if (!root) build(); root.style.display = on ? '' : 'none'; document.body.classList.toggle('touching', on); } };
})();
