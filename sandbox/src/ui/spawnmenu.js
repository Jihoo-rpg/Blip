// 물체 생성 메뉴 (Q): 카테고리 · 검색 · 썸네일 · 최근 사용 · 즐겨찾기 · 상세 정보
import { CATALOG, Props, buildCompound } from '../objects/props.js';
import { MATS } from '../physics/physics.js';
const T = window.THREE;
const $ = (s) => document.querySelector(s);
const MATN = { wood: '나무', metal: '금속', rubber: '고무', ice: '얼음', plastic: '플라스틱', concrete: '콘크리트' };

// 썸네일: 작은 렌더러로 한 번씩 찍어서 이미지로
function makeThumbs() {
  const out = {}, W = 160;
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(W, W); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping;
  const sc = new T.Scene(); sc.add(new T.HemisphereLight(0xffffff, 0x445566, .9)); const d = new T.DirectionalLight(0xffffff, 1.1); d.position.set(3, 5, 4); sc.add(d);
  const cam = new T.PerspectiveCamera(30, 1, .05, 50);
  for (const [k, def] of Object.entries(CATALOG)) {
    const { g } = buildCompound(def.parts(), def.center); sc.add(g);
    const box = new T.Box3().setFromObject(g), size = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3()), R = Math.max(size.x, size.y, size.z);
    cam.position.set(c.x + R * 1.5, c.y + R * 1.1, c.z + R * 2.1); cam.lookAt(c); r.render(sc, cam); out[k] = r.domElement.toDataURL();
    sc.remove(g); g.traverse(o => o.geometry && o.geometry.dispose());
  }
  r.dispose(); r.forceContextLoss && r.forceContextLoss(); return out;
}

export function setupSpawnMenu(game) {
  let thumbs = null, cat = '최근', q = '';
  const el = $('#spawn');
  const cats = ['최근', '즐겨찾기', '기본', '가구', '건축'];
  const nav = $('#spawnCats');
  for (const c of cats) { const b = document.createElement('button'); b.textContent = c; b.onclick = () => { cat = c; render(); game.sfx.ui(); }; nav.appendChild(b); }
  $('#spawnSearch').addEventListener('input', (e) => { q = e.target.value.trim(); render(); });
  function info(k) {
    const d = CATALOG[k], P = MATS[d.mat], h = Props.halfSize(k);
    const vol = (h.x * 2) * (h.y * 2) * (h.z * 2);
    $('#spawnInfo').innerHTML = `<img src="${thumbs[k]}" alt=""><h3>${d.name}</h3>재질: ${MATN[d.mat]}<br>크기: ${(h.x * 2).toFixed(2)} × ${(h.y * 2).toFixed(2)} × ${(h.z * 2).toFixed(2)} m<br>마찰 ${P.friction} · 반발 ${P.restitution}<br><br>클릭하면 놓을 자리 미리보기가 나와요.`;
  }
  function render() {
    nav.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.textContent === cat));
    const grid = $('#spawnGrid'); grid.innerHTML = '';
    let keys = Object.keys(CATALOG);
    if (q) keys = keys.filter(k => CATALOG[k].name.includes(q) || MATN[CATALOG[k].mat].includes(q));
    else if (cat === '최근') keys = game.recentList.filter(k => CATALOG[k]).concat(keys.filter(k => !game.recentList.includes(k)).slice(0, game.recentList.length ? 0 : 12));
    else if (cat === '즐겨찾기') keys = keys.filter(k => game.favs.has(k));
    else keys = keys.filter(k => CATALOG[k].cat === cat);
    if (!keys.length) grid.innerHTML = `<p style="color:var(--dim);grid-column:1/-1">${cat === '즐겨찾기' ? '물체 오른쪽 위 ★을 누르면 여기에 모여요.' : '찾는 물체가 없어요.'}</p>`;
    for (const k of keys) {
      const it = document.createElement('div'); it.className = 'item'; it.innerHTML = `<img alt=""><div></div><button class="star" title="즐겨찾기">★</button>`;
      it.querySelector('img').src = thumbs[k]; it.querySelector('div').textContent = CATALOG[k].name;
      const st = it.querySelector('.star'); st.classList.toggle('on', game.favs.has(k));
      st.onclick = (e) => { e.stopPropagation(); if (game.favs.has(k)) game.favs.delete(k); else game.favs.add(k); localStorage.setItem('physbox_favs', JSON.stringify([...game.favs])); st.classList.toggle('on'); if (cat === '즐겨찾기') render(); };
      it.onmouseenter = () => info(k);
      it.onclick = () => { game.sfx.ui(); api.close(); game.tools.startPlace(k); game.toast(`${CATALOG[k].name} — 초록색일 때 왼쪽 클릭으로 놓기`); };
      grid.appendChild(it);
    }
  }
  const api = {
    open: false,
    show() { if (!thumbs) thumbs = makeThumbs(); game.tools.cancelPlace(); this.open = true; el.hidden = false; game.suppressPause = !!game.input.locked; game.input.exitLock(); render(); },
    close() { if (!this.open) return; this.open = false; el.hidden = true; if (game.state === 'play' && !game.input.isTouch) game.input.requestLock(); },
    toggle() { this.open ? this.close() : this.show(); },
  };
  return api;
}
