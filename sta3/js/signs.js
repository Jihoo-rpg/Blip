'use strict';
/* ===================== 가게 간판 (입체 채널 간판) =====================
   두께 있는 라이트박스 + 그 앞에 튀어나온 글자(여러 겹으로 쌓아 옆면이 보이게).
   가게마다 어울리는 글꼴 · 색 · 그림(떡볶이 · 치킨 · 커피 · 약국 …). 밤엔 네온처럼 빛나요. */

const SFONT = { pop: "'Jua','Do Hyeon',sans-serif", hand: "'Gaegu','Gamja Flower','Jua',sans-serif", brush: "'Nanum Brush Script','Dokdo','Black Han Sans',serif", bold: "'Black Han Sans','Do Hyeon',sans-serif", serif: "'Song Myung','Nanum Myeongjo',serif", round: "'Do Hyeon','Jua',sans-serif", neon: "'Yeon Sung','Jua',sans-serif", clean: "'Noto Sans KR',sans-serif" };
// 가게 이름 → 꾸밈 (글꼴 · 바탕 · 글자색 · 테두리 · 그림)
const SSTYLE = {
  '떡볶이': { f: 'hand', bg: ['#ffdf3a', '#ffb300'], fg: '#d31f1f', ol: '#ffffff', ic: 'tteok' }, 'BBQ 치킨': { f: 'bold', bg: ['#e4252f', '#a5111a'], fg: '#ffffff', ol: '#5a0a0a', ic: 'chicken' }, '교촌치킨': { f: 'serif', bg: ['#2a2018', '#14100c'], fg: '#e8c36a', ol: '#000', ic: 'chicken' },
  '스타벅스': { f: 'clean', bg: ['#0b6b4c', '#004a33'], fg: '#ffffff', ol: '#003322', ic: 'coffee' }, '이디야커피': { f: 'clean', bg: ['#1d2f6b', '#14214a'], fg: '#ffffff', ol: '#0a1230', ic: 'coffee' }, '약국': { f: 'bold', bg: ['#ffffff', '#e6f2e8'], fg: '#1f8a3e', ol: '#ffffff', ic: 'cross' },
  '호프': { f: 'neon', bg: ['#3a1d06', '#1c0d02'], fg: '#ffcf3a', ol: '#7a3a00', ic: 'beer' }, '삼겹살': { f: 'brush', bg: ['#f6e3c4', '#e8caa0'], fg: '#a11c1c', ol: '#fff6e8', ic: 'pig' }, '국밥': { f: 'brush', bg: ['#2b1c12', '#170e08'], fg: '#f4e2c0', ol: '#000', ic: 'bowl' },
  '마라탕': { f: 'bold', bg: ['#c0392b', '#7a120c'], fg: '#ffd23a', ol: '#3a0505', ic: 'bowl' }, '횟집': { f: 'brush', bg: ['#e6f3ff', '#bfe0ff'], fg: '#0d4a8a', ol: '#ffffff', ic: 'fish' }, '곱창': { f: 'brush', bg: ['#2a0f0f', '#120505'], fg: '#ff6a3a', ol: '#000', ic: 'fire' },
  '족발 보쌈': { f: 'serif', bg: ['#5a3a22', '#3a2414'], fg: '#ffe6b0', ol: '#1a0e06', ic: 'pig' }, '김밥천국': { f: 'pop', bg: ['#ff9f1a', '#e67e00'], fg: '#ffffff', ol: '#8a3a00', ic: 'kimbap' }, '노래방': { f: 'neon', bg: ['#2a0a3a', '#12021c'], fg: '#ff5ae0', ol: '#ffffff', ic: 'mic' },
  'PC방': { f: 'bold', bg: ['#0a0f1a', '#000000'], fg: '#3affd8', ol: '#003a30', ic: 'pc' }, '당구장': { f: 'round', bg: ['#0f5a3a', '#073020'], fg: '#ffffff', ol: '#022', ic: 'ball' }, '미용실': { f: 'hand', bg: ['#fde6f3', '#f7c6e2'], fg: '#c2187a', ol: '#ffffff', ic: 'scissors' },
  '부동산': { f: 'round', bg: ['#2e86de', '#1b5ea8'], fg: '#ffffff', ol: '#0a2a50', ic: 'house' }, '안경': { f: 'clean', bg: ['#f4f4f4', '#dcdcdc'], fg: '#222222', ol: '#ffffff', ic: 'glasses' }, '휴대폰': { f: 'bold', bg: ['#ff7a1a', '#d25a00'], fg: '#ffffff', ol: '#5a2000', ic: 'phone' },
  '은행': { f: 'clean', bg: ['#0e7c6b', '#075448'], fg: '#ffffff', ol: '#033', ic: 'won' }, '편의점': { f: 'round', bg: ['#27ae60', '#1a7a42'], fg: '#ffffff', ol: '#063', ic: null }, 'GS25': { f: 'clean', bg: ['#ffffff', '#e8f6ff'], fg: '#0a9bd8', ol: '#ffffff', ic: null, stripe: '#0a9bd8' },
  'CU': { f: 'clean', bg: ['#6c2c8f', '#4a1a66'], fg: '#c6f01e', ol: '#2a0a3a', ic: null }, '세븐일레븐': { f: 'bold', bg: ['#ffffff', '#f0f0f0'], fg: '#0a7a3a', ol: '#ffffff', ic: null, stripe: '#e8352f' }, '올리브영': { f: 'clean', bg: ['#ffffff', '#f2f8e6'], fg: '#7fb02a', ol: '#ffffff', ic: null, stripe: '#9bc53d' },
  '다이소': { f: 'bold', bg: ['#e3242b', '#b01218'], fg: '#ffffff', ol: '#600', ic: null }, '파리바게뜨': { f: 'serif', bg: ['#1c3f94', '#12296a'], fg: '#ffffff', ol: '#061640', ic: 'bread' }, '코인빨래': { f: 'pop', bg: ['#5dade2', '#2e86c1'], fg: '#ffffff', ol: '#0a3a5a', ic: 'wash' },
  '병원': { f: 'clean', bg: ['#ffffff', '#eef4fb'], fg: '#1a4f9a', ol: '#ffffff', ic: 'cross2' }, '태권도': { f: 'brush', bg: ['#ffffff', '#f0f0f0'], fg: '#111111', ol: '#ffffff', ic: 'fist', stripe: '#d61f2b' },
};
// 그림 (간판 왼쪽)
const ICON = {
  tteok(g, x, y, s) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y + s * .25, s * .48, s * .14, 0, 0, 7); g.fill(); g.strokeStyle = '#ccc'; g.lineWidth = 2; g.stroke(); for (let i = 0; i < 5; i++) { g.fillStyle = '#e63a1f'; g.beginPath(); g.ellipse(x - s * .3 + i * s * .15, y + (i % 2) * s * .1, s * .09, s * .2, .6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(x - s * .32 + i * s * .15, y - s * .05 + (i % 2) * s * .1, s * .03, s * .07, .6, 0, 7); g.fill(); } g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(x + s * .3, y - s * .1, s * .08, 0, 7); g.fill(); },
  chicken(g, x, y, s) { g.fillStyle = '#c9762a'; g.beginPath(); g.ellipse(x - s * .05, y - s * .05, s * .3, s * .24, -.6, 0, 7); g.fill(); g.fillStyle = '#f4ecd8'; g.fillRect(x + s * .12, y + s * .1, s * .2, s * .08); g.beginPath(); g.arc(x + s * .34, y + s * .1, s * .06, 0, 7); g.arc(x + s * .34, y + s * .2, s * .06, 0, 7); g.fill(); g.fillStyle = 'rgba(255,220,150,.5)'; g.beginPath(); g.ellipse(x - s * .12, y - s * .14, s * .1, s * .05, -.6, 0, 7); g.fill(); },
  coffee(g, x, y, s) { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x - s * .26, y - s * .3); g.lineTo(x + s * .26, y - s * .3); g.lineTo(x + s * .2, y + s * .36); g.lineTo(x - s * .2, y + s * .36); g.fill(); g.fillStyle = '#6b3a1a'; g.fillRect(x - s * .25, y - s * .06, s * .5, s * .16); g.strokeStyle = '#fff'; g.lineWidth = 3; for (const d of [-.1, .05]) { g.beginPath(); g.moveTo(x + d * s, y - s * .38); g.quadraticCurveTo(x + d * s + 8, y - s * .48, x + d * s, y - s * .58); g.stroke(); } },
  cross(g, x, y, s) { g.fillStyle = '#1f8a3e'; g.fillRect(x - s * .11, y - s * .36, s * .22, s * .72); g.fillRect(x - s * .36, y - s * .11, s * .72, s * .22); },
  cross2(g, x, y, s) { g.fillStyle = '#e02020'; g.fillRect(x - s * .1, y - s * .32, s * .2, s * .64); g.fillRect(x - s * .32, y - s * .1, s * .64, s * .2); },
  beer(g, x, y, s) { g.fillStyle = '#ffb400'; g.fillRect(x - s * .22, y - s * .2, s * .38, s * .5); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - s * .12, y - s * .22, s * .11, 0, 7); g.arc(x + s * .05, y - s * .25, s * .12, 0, 7); g.fill(); g.strokeStyle = '#ffb400'; g.lineWidth = s * .07; g.beginPath(); g.arc(x + s * .2, y + s * .05, s * .11, -1.4, 1.4); g.stroke(); },
  pig(g, x, y, s) { g.fillStyle = '#f5a0b0'; g.beginPath(); g.arc(x, y, s * .3, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - s * .26, y - s * .16); g.lineTo(x - s * .3, y - s * .38); g.lineTo(x - s * .1, y - s * .28); g.moveTo(x + s * .26, y - s * .16); g.lineTo(x + s * .3, y - s * .38); g.lineTo(x + s * .1, y - s * .28); g.fill(); g.fillStyle = '#e57a90'; g.beginPath(); g.ellipse(x, y + s * .07, s * .13, s * .09, 0, 0, 7); g.fill(); g.fillStyle = '#7a2a3a'; for (const d of [-1, 1]) { g.beginPath(); g.arc(x + d * s * .05, y + s * .07, s * .025, 0, 7); g.fill(); g.beginPath(); g.arc(x + d * s * .12, y - s * .08, s * .03, 0, 7); g.fill(); } },
  bowl(g, x, y, s) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y - s * .02, s * .34, 0, Math.PI); g.fill(); g.fillStyle = '#c0392b'; g.beginPath(); g.ellipse(x, y - s * .02, s * .34, s * .08, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; for (const d of [-.12, 0, .12]) { g.beginPath(); g.moveTo(x + d * s, y - s * .14); g.quadraticCurveTo(x + d * s + 7, y - s * .26, x + d * s, y - s * .38); g.stroke(); } },
  fish(g, x, y, s) { g.fillStyle = '#2e86de'; g.beginPath(); g.ellipse(x - s * .04, y, s * .3, s * .15, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + s * .22, y); g.lineTo(x + s * .4, y - s * .16); g.lineTo(x + s * .4, y + s * .16); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - s * .2, y - s * .03, s * .04, 0, 7); g.fill(); },
  fire(g, x, y, s) { g.fillStyle = '#ff7a1a'; g.beginPath(); g.moveTo(x, y - s * .4); g.quadraticCurveTo(x + s * .35, y, x + s * .15, y + s * .3); g.quadraticCurveTo(x, y + s * .38, x - s * .15, y + s * .3); g.quadraticCurveTo(x - s * .35, y, x, y - s * .4); g.fill(); g.fillStyle = '#ffd23a'; g.beginPath(); g.ellipse(x, y + s * .14, s * .1, s * .16, 0, 0, 7); g.fill(); },
  kimbap(g, x, y, s) { for (const d of [-1, 1]) { g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(x + d * s * .17, y, s * .17, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + d * s * .17, y, s * .13, 0, 7); g.fill(); g.fillStyle = '#f4c542'; g.fillRect(x + d * s * .17 - 3, y - 6, 6, 5); g.fillStyle = '#2e9a3e'; g.fillRect(x + d * s * .17 + 2, y, 5, 5); g.fillStyle = '#e67e22'; g.fillRect(x + d * s * .17 - 7, y + 1, 5, 5); } },
  mic(g, x, y, s) { g.fillStyle = '#d0d0d0'; g.beginPath(); g.arc(x, y - s * .18, s * .16, 0, 7); g.fill(); g.fillStyle = '#ff5ae0'; g.fillRect(x - s * .06, y - s * .04, s * .12, s * .4); g.strokeStyle = '#fff'; g.lineWidth = 2; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x - s * .14, y - s * .18 + i * 5); g.lineTo(x + s * .14, y - s * .18 + i * 5); g.stroke(); } },
  pc(g, x, y, s) { g.fillStyle = '#3affd8'; g.fillRect(x - s * .32, y - s * .3, s * .64, s * .42); g.fillStyle = '#000'; g.fillRect(x - s * .27, y - s * .25, s * .54, s * .32); g.fillStyle = '#3affd8'; g.fillRect(x - s * .06, y + s * .12, s * .12, s * .12); g.fillRect(x - s * .2, y + s * .24, s * .4, s * .05); },
  ball(g, x, y, s) { const c = ['#f4c542', '#d61f2b', '#ffffff']; c.forEach((cl, i) => { g.fillStyle = cl; g.beginPath(); g.arc(x - s * .2 + i * s * .2, y + (i === 1 ? -s * .15 : s * .08), s * .13, 0, 7); g.fill(); }); },
  scissors(g, x, y, s) { g.strokeStyle = '#c2187a'; g.lineWidth = s * .06; for (const d of [-1, 1]) { g.beginPath(); g.arc(x - s * .18, y + d * s * .16, s * .1, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x - s * .1, y + d * s * .1); g.lineTo(x + s * .34, y - d * s * .14); g.stroke(); } },
  house(g, x, y, s) { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x - s * .36, y); g.lineTo(x, y - s * .34); g.lineTo(x + s * .36, y); g.fill(); g.fillRect(x - s * .26, y, s * .52, s * .32); g.fillStyle = '#2e86de'; g.fillRect(x - s * .07, y + s * .1, s * .14, s * .22); },
  glasses(g, x, y, s) { g.strokeStyle = '#222'; g.lineWidth = s * .06; for (const d of [-1, 1]) { g.beginPath(); g.arc(x + d * s * .19, y, s * .14, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(x - s * .05, y - s * .02); g.lineTo(x + s * .05, y - s * .02); g.stroke(); },
  phone(g, x, y, s) { g.fillStyle = '#ffffff'; g.fillRect(x - s * .17, y - s * .34, s * .34, s * .68); g.fillStyle = '#ff7a1a'; g.fillRect(x - s * .13, y - s * .27, s * .26, s * .48); },
  won(g, x, y, s) { g.fillStyle = '#ffffff'; g.font = `900 ${s * .7}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('₩', x, y); },
  bread(g, x, y, s) { g.fillStyle = '#e0a15a'; g.beginPath(); g.ellipse(x, y, s * .34, s * .2, 0, 0, 7); g.fill(); g.strokeStyle = '#a8662a'; g.lineWidth = 3; for (const d of [-.15, 0, .15]) { g.beginPath(); g.moveTo(x + d * s - 4, y - 8); g.lineTo(x + d * s + 4, y + 8); g.stroke(); } },
  wash(g, x, y, s) { g.fillStyle = '#ffffff'; g.fillRect(x - s * .3, y - s * .34, s * .6, s * .68); g.fillStyle = '#2e86c1'; g.beginPath(); g.arc(x, y + s * .04, s * .2, 0, 7); g.fill(); g.fillStyle = '#bfe0ff'; g.beginPath(); g.arc(x, y + s * .04, s * .14, 0, 7); g.fill(); },
  fist(g, x, y, s) { g.fillStyle = '#d61f2b'; g.beginPath(); g.arc(x, y, s * .3, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.font = `900 ${s * .38}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('道', x, y + 2); },
};
/* ---------- 글자판 아틀라스: 2048×2048 쪽을 선반식으로 채워요 (모자라면 새 쪽) ---------- */
const PAGES = []; const ARTC = new Map();
function newPage() { const c = document.createElement('canvas'); c.width = c.height = 2048; const p = { c, g: c.getContext('2d'), shelves: [], top: 0, geo: { panel: [], side: [], face: [] } }; PAGES.push(p); return p; }
// 높이가 같은 것끼리 한 줄(선반)에 모아요 → 빈틈이 적어요
function alloc(w, h) { w = Math.min(2040, Math.ceil(w)); h = Math.min(2040, Math.ceil(h)); for (const p of PAGES) { const sh = p.shelves.find(s => s.h === h && s.x + w <= 2048); if (sh) return take(p, sh, w, h); if (p.top + h <= 2048) { const s2 = { y: p.top, h, x: 0 }; p.top += h + 2; p.shelves.push(s2); return take(p, s2, w, h); } }
  const p = newPage(); const s2 = { y: 0, h, x: 0 }; p.top = h + 2; p.shelves.push(s2); return take(p, s2, w, h); }
function take(p, sh, w, h) { const r = { p, x: sh.x, y: sh.y, w, h }; sh.x += w + 2; r.uv = [(r.x + 1.5) / 2048, 1 - (r.y + h - 1.5) / 2048, (r.x + w - 1.5) / 2048, 1 - (r.y + 1.5) / 2048]; return r; }
const hash = t => { let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); };
// 글자 스타일 자동 고르기 (이름에 맞는 글꼴)
function autoStyle(text, bg, fg) {
  const st = SSTYLE[text]; if (st) return st; let f = ['bold', 'round', 'clean', 'pop'][hash(text) % 4];
  if (/먹자골목|떡볶이|분식|포장/.test(text)) f = 'hand'; else if (/건설|법원|가정지원|구청|경찰서|국밥|족발/.test(text)) f = 'serif'; else if (/^[0-9]+$/.test(text) || /호선|역|대교|병원|LOTTE|MALL/.test(text)) f = 'clean'; else if (/롯데월드|매직|어드벤처|야구장/.test(text)) f = 'pop'; else if (/차정만|기호|반대|MICE/.test(text)) f = 'bold'; else if (/노래|PC|당구|호프|소주/.test(text)) f = 'neon';
  const clear = !bg || bg.indexOf('rgba(0,0,0,0)') === 0; const c0 = clear ? null : bg; let ol = clear ? d3shade(fg || '#ffffff', .35) : d3shade(bg, .4);
  return { f, bg: c0 ? [d3shade(c0, 1.18), d3shade(c0, .8)] : null, fg: fg || '#ffffff', ol, ic: null }; }
// 글자판 그림 (바탕 칸 + 투명 글자 칸)
function drawText(g, text, W, H, st, left, vert) { const font = SFONT[st.f] || SFONT.bold; g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (vert) { const chars = [...text.replace(/ /g, '')]; const cs = Math.min(W * .82, (H - 12) / chars.length); g.font = `900 ${cs}px ${font}`; chars.forEach((ch, i) => { const y = 6 + cs * (i + .5); g.lineWidth = cs * .14; g.strokeStyle = st.ol; g.strokeText(ch, W / 2, y); g.fillStyle = st.fg; g.fillText(ch, W / 2, y); }); return; }
  const tw = W - left - 14; let fs = H * .74; g.font = `900 ${fs}px ${font}`; while (g.measureText(text).width > tw && fs > 14) { fs -= 2; g.font = `900 ${fs}px ${font}`; }
  const tx = left + tw / 2, ty = H / 2 + fs * .04; g.lineWidth = Math.max(4, fs * .13); g.strokeStyle = st.ol; g.strokeText(text, tx, ty); g.fillStyle = st.fg; g.fillText(text, tx, ty);
  const hl = g.createLinearGradient(0, ty - fs / 2, 0, ty + fs / 2); hl.addColorStop(0, 'rgba(255,255,255,.35)'); hl.addColorStop(.5, 'rgba(255,255,255,0)'); g.fillStyle = hl; g.globalCompositeOperation = 'source-atop'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
function signArt(text, st, aspect, phys) {
  const vert = aspect < .8; const key = text + '|' + (st.bg ? st.bg.join() : 'x') + '|' + st.fg + '|' + (vert ? 'v' : 'h') + '|' + aspect.toFixed(1) + '|' + Math.round(phys || 0); if (ARTC.has(key)) return ARTC.get(key);
  const q = v => MOBILE ? (v <= 52 ? 32 : v <= 72 ? 48 : 64) : (v <= 52 ? 48 : v <= 72 ? 64 : 96); let H = q(clamp((phys || 2) * 34, 44, 96)), W = Math.round(H * aspect); if (vert) { W = q(clamp((phys || 1) * 60, 44, 96)); H = Math.round(W / aspect); } if (W > 2040) { W = 2040; H = Math.round(W / aspect); } if (H > 2040) { H = 2040; W = Math.round(H * aspect); }
  let A = null; const B = alloc(W, H); if (st.bg) A = alloc(W, H);
  const left = st.ic && !vert ? H * 1.05 : 12;
  if (A) { const g = A.p.g; g.save(); g.beginPath(); g.rect(A.x, A.y, W, H); g.clip(); g.translate(A.x, A.y); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, st.bg[0]); gr.addColorStop(1, st.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (st.stripe) { g.fillStyle = st.stripe; g.fillRect(0, H * .86, W, H * .08); } const bw = Math.max(3, Math.min(W, H) * .035); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = bw; g.strokeRect(bw * 1.5, bw * 1.5, W - bw * 3, H - bw * 3); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = bw; g.strokeRect(bw / 2, bw / 2, W - bw, H - bw);
    const gl = g.createLinearGradient(0, 0, 0, H * .5); gl.addColorStop(0, 'rgba(255,255,255,.22)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(bw, bw, W - bw * 2, H * .45);
    if (st.ic && ICON[st.ic] && !vert) { g.save(); ICON[st.ic](g, H * .55, H / 2, H * .8); g.restore(); } g.restore(); }
  { const g = B.p.g; g.save(); g.beginPath(); g.rect(B.x, B.y, W, H); g.clip(); g.translate(B.x, B.y); g.clearRect(0, 0, W, H); drawText(g, text, W, H, st, left, vert); g.restore(); }
  const r = { A, B, dark: new T.Color(d3shade(st.ol === '#ffffff' || st.ol === '#fff' ? st.fg : st.ol, .75)).getHex() }; ARTC.set(key, r); return r;
}
function sPlane(list, uv, w, h, x, y, z, ry, col) { const g = new T.PlaneGeometry(w, h); const a = g.attributes.uv; a.setXY(0, uv[0], uv[3]); a.setXY(1, uv[2], uv[3]); a.setXY(2, uv[0], uv[1]); a.setXY(3, uv[2], uv[1]); g.rotateY(ry); g.translate(x, y, z); list.push(tint(g, col == null ? 0xffffff : col)); }
// 입체 간판: (x,y,z) 가운데, 폭 w · 높이 h, ry 방향. 바탕이 있으면 두께 있는 라이트박스 + 튀어나온 글자, 투명이면 채널 글자(겹겹이 쌓아 두께)
function sign3(text, x, y, z, w, h, ry, bg, fg, opt) {
  opt = opt || {}; ry = ry || 0; const st = opt.style || autoStyle(text, bg, fg); const art = signArt(text, st, w / h, Math.min(w, h)); const nx = Math.sin(ry), nz = Math.cos(ry);
  const thin = opt.thin || (h > w * 1.3 && w < 1.3) || w * h < 1; const D = opt.depth != null ? opt.depth : thin ? .05 : Math.min(.45, .12 + Math.min(w, h) * .06); const lay = thin ? .012 : Math.min(.05, .015 + h * .01);
  const sides = opt.one ? [1] : [1, -1];
  if (art.A) { const box = new T.BoxGeometry(w + (thin ? .02 : .1), h + (thin ? .02 : .1), D); box.rotateY(ry); box.translate(x, y, z); G.solid.push(tint(box, new T.Color(st.bg[1]).multiplyScalar(.5).getHex())); }
  for (const sd of sides) { const ryy = sd > 0 ? ry : ry + Math.PI, fx = nx * sd, fz = nz * sd; const base = art.A ? D / 2 + .004 : 0;
    if (art.A) sPlane(art.A.p.geo.panel, art.A.uv, w, h, x + fx * base, y, z + fz * base, ryy);
    const n = thin ? 2 : 4; for (let i = 1; i <= n; i++) { const o = base + i * lay; sPlane(i < n ? art.B.p.geo.side : art.B.p.geo.face, art.B.uv, w, h, x + fx * o, y, z + fz * o, ryy, i < n ? art.dark : 0xffffff); } }
  return true;
}
function shopSign(name, color, x, y, z, w, h, ry) { const st = SSTYLE[name] || { f: ['bold', 'pop', 'round', 'brush', 'hand'][hash(name) % 5], bg: [color, d3shade(color, .65)], fg: '#ffffff', ol: d3shade(color, .35), ic: null };
  // 벽에 붙은 간판: 상자는 벽에서 띄워서, 앞면만
  const nx = Math.sin(ry), nz = Math.cos(ry); return sign3(name, x - nx * .18, y, z - nz * .18, w, h, ry, null, null, { style: st, depth: .35, one: true }); }
function shopSignMeshes(add) { MAP.shopMats = []; for (const p of PAGES) { const tex = new T.CanvasTexture(p.c); tex.encoding = T.sRGBEncoding; tex.anisotropy = 8;
    const pm = new T.MeshLambertMaterial({ map: tex, vertexColors: true, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .12 }), fm = new T.MeshLambertMaterial({ map: tex, vertexColors: true, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .1, alphaTest: .5 }), sm = new T.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: .5 });
    MAP.shopMats.push(pm, fm); add(p.geo.panel, pm); add(p.geo.face, fm); add(p.geo.side, sm); } }
