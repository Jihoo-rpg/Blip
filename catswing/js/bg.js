// 배경 테마 6개: 하늘 + 여러 겹 (멀수록 천천히 움직임) + 날씨 입자. 점수에 따라 부드럽게 바뀜
(function () {
const TAU = Math.PI * 2;
function rng(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const THEMES = [
  { id: 'forest', name: '숲', at: 0, sky: ['#7fd0ff', '#c9f0ff', '#f2fbe6'], sun: '#fff7c9', amb: 'leaf', rope: '#8a5a33', rope2: '#c79a62' },
  { id: 'city', name: '도시', at: 20, sky: ['#ff8a6b', '#ffb88a', '#ffe0b5'], sun: '#fff1d6', amb: 'light', rope: '#5b5f6e', rope2: '#a3a8b8' },
  { id: 'desert', name: '사막', at: 45, sky: ['#ffbf5a', '#ffd98a', '#fff1c9'], sun: '#fffbe8', amb: 'sand', rope: '#9b6a3a', rope2: '#e0b47a' },
  { id: 'snow', name: '설산', at: 75, sky: ['#5f8fd8', '#a9cdf5', '#e8f4ff'], sun: '#ffffff', amb: 'snow', rope: '#6a4a3a', rope2: '#c7a68f' },
  { id: 'cloud', name: '구름 위', at: 110, sky: ['#b58cff', '#ffa8d8', '#ffe2f1'], sun: '#fff8ff', amb: 'spark', rope: '#d16fa4', rope2: '#ffd0ea' },
  { id: 'space', name: '우주', at: 150, sky: ['#070b24', '#1b1450', '#3b1b5e'], sun: null, amb: 'star', rope: '#7de3ff', rope2: '#e6fbff' },
];
const TW = 1600; // 반복되는 그림 한 장의 너비 (세계 단위)
// ---- 층별 그림 (H = 높이 · 아래쪽 정렬) ----
function hills(g, w, h, col, amp, base, n, r, bumps) {
  g.fillStyle = col; g.beginPath(); g.moveTo(0, h);
  for (let x = 0; x <= w; x += 8) { let y = base; for (let k = 0; k < bumps.length; k++) y += Math.sin(x / w * TAU * bumps[k][0] + bumps[k][1]) * amp * bumps[k][2]; g.lineTo(x, h - y); }
  g.lineTo(w, h); g.closePath(); g.fill();
}
function tree(g, x, y, s, col, kind) {
  if (kind === 'pine') { g.fillStyle = col; for (let i = 0; i < 3; i++) { const yy = y - i * s * .55, ww = s * (.9 - i * .22); g.beginPath(); g.moveTo(x - ww, yy); g.lineTo(x, yy - s * .9); g.lineTo(x + ww, yy); g.closePath(); g.fill(); } g.fillRect(x - s * .08, y, s * .16, s * .3); return; }
  g.fillStyle = col; g.fillRect(x - s * .07, y - s * .5, s * .14, s * .6);
  for (const [dx, dy, r] of [[0, -.95, .5], [-.38, -.7, .38], [.38, -.7, .4], [0, -.55, .42]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, TAU); g.fill(); }
}
const LAYERS = {
  forest: [
    { f: .12, h: 420, draw(g, w, h, R) { hills(g, w, h, '#a7d7c4', 90, 230, 0, R, [[2, 0, 1], [5, 1, .4], [9, 2, .15]]); hills(g, w, h, '#8cc6ae', 70, 150, 0, R, [[3, 1, 1], [7, 3, .3]]); } },
    { f: .3, h: 380, draw(g, w, h, R) { hills(g, w, h, '#5aa77a', 40, 110, 0, R, [[4, 2, 1], [9, 1, .3]]); for (let i = 0; i < 38; i++) { const x = R() * w; tree(g, x, h - 100 - R() * 50, 50 + R() * 50, R() < .5 ? '#3f8a5d' : '#4a9866', R() < .5 ? 'pine' : 'round'); } } },
    { f: .6, h: 260, draw(g, w, h, R) { for (let i = 0; i < 22; i++) { const x = R() * w; tree(g, x, h - 30, 90 + R() * 80, '#2f6b48', R() < .55 ? 'pine' : 'round'); } hills(g, w, h, '#2a5f41', 18, 40, 0, R, [[6, 0, 1], [13, 2, .4]]); g.fillStyle = '#3b7a52'; for (let x = 0; x < w; x += 14) { g.beginPath(); g.moveTo(x, h - 38); g.lineTo(x + 5, h - 56 - R() * 14); g.lineTo(x + 10, h - 38); g.fill(); } } },
  ],
  city: [
    { f: .12, h: 460, draw(g, w, h, R) { g.fillStyle = '#d9849a'; for (let x = 0; x < w;) { const bw = 40 + R() * 70, bh = 120 + R() * 260; g.fillRect(x, h - bh, bw, bh); x += bw + 4; } } },
    { f: .3, h: 420, draw(g, w, h, R) { for (let x = 0; x < w;) { const bw = 60 + R() * 90, bh = 140 + R() * 240; g.fillStyle = '#7d4f7a'; g.fillRect(x, h - bh, bw, bh); g.fillStyle = 'rgba(255,220,140,.75)'; for (let wy = h - bh + 14; wy < h - 20; wy += 18) for (let wx = x + 8; wx < x + bw - 10; wx += 14) if (R() < .45) g.fillRect(wx, wy, 7, 9); if (R() < .3) { g.fillStyle = '#7d4f7a'; g.fillRect(x + bw / 2 - 2, h - bh - 40, 4, 40); g.fillStyle = '#ff5a5a'; g.beginPath(); g.arc(x + bw / 2, h - bh - 42, 3.5, 0, TAU); g.fill(); } x += bw + 8; } } },
    { f: .6, h: 280, draw(g, w, h, R) { for (let x = 0; x < w;) { const bw = 120 + R() * 140, bh = 90 + R() * 150; g.fillStyle = '#3d2547'; g.fillRect(x, h - bh, bw, bh); g.fillStyle = '#4d3058'; g.fillRect(x, h - bh, bw, 8); if (R() < .5) { g.fillStyle = '#3d2547'; g.fillRect(x + 20, h - bh - 30, 26, 30); g.fillRect(x + 30, h - bh - 50, 4, 20); } if (R() < .4) { g.strokeStyle = '#3d2547'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + bw - 30, h - bh); g.lineTo(x + bw - 30, h - bh - 46); g.lineTo(x + bw - 50, h - bh - 30); g.stroke(); } x += bw + 30 + R() * 40; } } },
  ],
  desert: [
    { f: .12, h: 400, draw(g, w, h, R) { g.fillStyle = '#e6a970'; for (let i = 0; i < 6; i++) { const x = R() * w, bw = 160 + R() * 200, bh = 100 + R() * 140; g.beginPath(); g.moveTo(x - 30, h); g.lineTo(x, h - bh); g.lineTo(x + bw, h - bh); g.lineTo(x + bw + 30, h); g.fill(); } hills(g, w, h, '#efbf86', 30, 80, 0, R, [[3, 0, 1], [7, 1, .3]]); } },
    { f: .3, h: 320, draw(g, w, h, R) { hills(g, w, h, '#e9a85e', 60, 120, 0, R, [[2, 1, 1], [5, 0, .5], [11, 2, .12]]); hills(g, w, h, '#d99447', 40, 60, 0, R, [[3, 2, 1], [8, 1, .3]]); } },
    { f: .6, h: 260, draw(g, w, h, R) { hills(g, w, h, '#b9733a', 16, 36, 0, R, [[4, 0, 1], [10, 1, .3]]); g.fillStyle = '#5f7a3a'; for (let i = 0; i < 10; i++) { const x = R() * w, s = 40 + R() * 60, y = h - 34; g.beginPath(); g.roundRect ? g.roundRect(x - s * .12, y - s, s * .24, s, s * .12) : g.rect(x - s * .12, y - s, s * .24, s); g.fill(); g.beginPath(); g.roundRect ? g.roundRect(x - s * .42, y - s * .65, s * .14, s * .35, s * .07) : g.rect(x - s * .42, y - s * .65, s * .14, s * .35); g.fill(); g.fillRect(x - s * .42, y - s * .36, s * .32, s * .1); g.beginPath(); g.roundRect ? g.roundRect(x + s * .28, y - s * .8, s * .14, s * .4, s * .07) : g.rect(x + s * .28, y - s * .8, s * .14, s * .4); g.fill(); g.fillRect(x + s * .1, y - s * .46, s * .32, s * .1); } } },
  ],
  snow: [
    { f: .12, h: 480, draw(g, w, h, R) { for (let i = 0; i < 9; i++) { const x = R() * w, bw = 200 + R() * 220, bh = 220 + R() * 220; g.fillStyle = '#9fb9e0'; g.beginPath(); g.moveTo(x - bw / 2, h); g.lineTo(x, h - bh); g.lineTo(x + bw / 2, h); g.fill(); g.fillStyle = '#f4f9ff'; g.beginPath(); g.moveTo(x - bw * .16, h - bh * .68); g.lineTo(x, h - bh); g.lineTo(x + bw * .16, h - bh * .68); g.lineTo(x + bw * .06, h - bh * .72); g.lineTo(x - bw * .04, h - bh * .64); g.closePath(); g.fill(); } } },
    { f: .3, h: 360, draw(g, w, h, R) { hills(g, w, h, '#dfeaf8', 40, 100, 0, R, [[3, 1, 1], [7, 0, .3]]); for (let i = 0; i < 40; i++) { const x = R() * w, s = 40 + R() * 40, y = h - 90 - R() * 20; tree(g, x, y, s, '#3d5f73', 'pine'); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - s * .3, y - s * 1.1); g.lineTo(x, y - s * 1.55); g.lineTo(x + s * .3, y - s * 1.1); g.fill(); } } },
    { f: .6, h: 240, draw(g, w, h, R) { hills(g, w, h, '#ffffff', 22, 46, 0, R, [[5, 0, 1], [11, 1, .3]]); for (let i = 0; i < 12; i++) { const x = R() * w, s = 70 + R() * 60; tree(g, x, h - 36, s, '#284556', 'pine'); g.fillStyle = '#f2f8ff'; for (let k = 0; k < 3; k++) { const yy = h - 36 - k * s * .55; g.beginPath(); g.ellipse(x, yy - s * .55, s * (.42 - k * .1), s * .1, 0, 0, TAU); g.fill(); } } } },
  ],
  cloud: [
    { f: .1, h: 520, draw(g, w, h, R) { g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 26; i++) { const x = R() * w, y = h - 120 - R() * 260, s = 60 + R() * 90; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + (k - 2) * s * .5, y - Math.sin(k / 4 * Math.PI) * s * .4, s * .5, 0, TAU); g.fill(); } } } },
    { f: .28, h: 380, draw(g, w, h, R) { g.fillStyle = '#fff2fa'; for (let x = -40; x < w + 40; x += 70) { const s = 60 + R() * 60; g.beginPath(); g.arc(x, h - 120 + R() * 30, s, 0, TAU); g.fill(); } g.fillRect(0, h - 110, w, 110); } },
    { f: .55, h: 240, draw(g, w, h, R) { g.fillStyle = '#ffffff'; for (let x = -40; x < w + 40; x += 80) { const s = 50 + R() * 50; g.beginPath(); g.arc(x, h - 50 + R() * 20, s, 0, TAU); g.fill(); } g.fillRect(0, h - 40, w, 40); g.fillStyle = 'rgba(255,190,230,.35)'; for (let x = -40; x < w + 40; x += 80) { g.beginPath(); g.arc(x + 20, h - 20, 40, 0, TAU); g.fill(); } } },
  ],
  space: [
    { f: .05, h: 900, draw(g, w, h, R) { for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${.25 + R() * .6})`; const s = R() < .9 ? 1 + R() : 2.2; g.fillRect(R() * w, R() * h, s, s); } const neb = (x, y, r, c) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }; neb(w * .2, h * .3, 260, 'rgba(160,80,255,.22)'); neb(w * .7, h * .55, 320, 'rgba(60,180,255,.16)'); neb(w * .9, h * .2, 200, 'rgba(255,90,180,.15)'); } },
    { f: .15, h: 700, draw(g, w, h, R) { const pl = (x, y, r, c1, c2, ring) => { const gr = g.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); if (ring) { g.strokeStyle = 'rgba(255,220,180,.55)'; g.lineWidth = r * .12; g.beginPath(); g.ellipse(x, y, r * 1.7, r * .45, -.3, 0, TAU); g.stroke(); } }; pl(w * .25, h * .35, 70, '#ffb38a', '#a24a4a', true); pl(w * .72, h * .6, 40, '#8ae0ff', '#2a5aa8'); pl(w * .55, h * .2, 18, '#e6e6f0', '#7a7a90'); } },
    { f: .45, h: 300, draw(g, w, h, R) { for (let i = 0; i < 14; i++) { const x = R() * w, y = h - 40 - R() * 240, r = 10 + R() * 26; g.fillStyle = '#3a2f5c'; g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, rr = r * (.75 + R() * .35); k ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); g.fillStyle = '#2a2147'; g.beginPath(); g.arc(x + r * .2, y + r * .1, r * .25, 0, TAU); g.fill(); } } },
  ],
};
// 미리 그려둔 층 (현재 · 다음 테마만 메모리에)
const cache = {};
let RS = 1;
function layerCanvas(theme, i) {
  const key = theme.id + i + ':' + RS; if (cache[key]) return cache[key];
  const L = LAYERS[theme.id][i], c = document.createElement('canvas');
  c.width = Math.ceil(TW * RS); c.height = Math.ceil(L.h * RS);
  const g = c.getContext('2d'); g.scale(RS, RS);
  // 이음매가 안 보이게 같은 그림을 왼쪽 · 오른쪽에도 한 번씩 (가장자리에 걸친 나무 등이 이어짐)
  for (const dx of [-TW, 0, TW]) { g.save(); g.translate(dx, 0); L.draw(g, TW, L.h, rng(1234 + i * 77 + theme.at)); g.restore(); }
  return cache[key] = c;
}
function prune(keep) { for (const k in cache) if (!keep.some(id => k.startsWith(id))) delete cache[k]; }
function setScale(s) { const n = Math.min(1.25, Math.max(.5, s)); if (Math.abs(n - RS) > .05) { RS = n; for (const k in cache) delete cache[k]; } }
// 그리기: camX(세계 x), 화면 크기(세계 단위 vw, vh), 줌 s, alpha
function drawTheme(g, th, camX, camY, vw, vh, alpha, t) {
  g.save(); g.globalAlpha = alpha;
  const gr = g.createLinearGradient(0, 0, 0, vh); gr.addColorStop(0, th.sky[0]); gr.addColorStop(.6, th.sky[1]); gr.addColorStop(1, th.sky[2]);
  g.fillStyle = gr; g.fillRect(0, 0, vw, vh);
  // 해 · 달
  if (th.sun) { const sx = vw * .78 - (camX * .02) % (vw * 1.5), sy = vh * .2; const sg = g.createRadialGradient(sx, sy, 10, sx, sy, 160); sg.addColorStop(0, th.sun); sg.addColorStop(.25, th.sun + 'cc'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(sx - 160, sy - 160, 320, 320); g.fillStyle = th.sun; g.beginPath(); g.arc(sx, sy, th.id === 'desert' ? 54 : 40, 0, TAU); g.fill(); }
  // 떠다니는 구름 (우주 제외)
  if (th.id !== 'space') { g.fillStyle = th.id === 'city' ? 'rgba(255,230,220,.7)' : 'rgba(255,255,255,.8)'; for (let i = 0; i < 6; i++) { const span = vw + 600, x = ((i * 523 - camX * .06 - t * 8) % span + span) % span - 300, y = 70 + (i * 97) % 200; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + k * 34, y - (k % 2) * 12, 40, 22, 0, 0, TAU); g.fill(); } } }
  const yShift = Math.max(-140, Math.min(140, -camY * .15));
  LAYERS[th.id].forEach((L, i) => {
    const c = layerCanvas(th, i), off = ((camX * L.f) % TW + TW) % TW, y = vh - L.h + yShift * (L.f + .3);
    for (let x = -off; x < vw; x += TW) g.drawImage(c, x, y, TW, L.h);
    if (y + L.h < vh) { g.fillStyle = bottomColor(th, i); g.fillRect(0, y + L.h - 1, vw, vh - y - L.h + 1); }
  });
  g.restore();
}
function bottomColor(th, i) { return { forest: ['#8cc6ae', '#5aa77a', '#2a5f41'], city: ['#d9849a', '#7d4f7a', '#3d2547'], desert: ['#efbf86', '#d99447', '#b9733a'], snow: ['#9fb9e0', '#dfeaf8', '#ffffff'], cloud: ['#fff', '#fff2fa', '#ffffff'], space: ['#070b24', '#1b1450', '#2a2147'] }[th.id][i]; }
function themeFor(score) { let k = 0; for (let i = 0; i < THEMES.length; i++) if (score >= THEMES[i].at) k = i; return k; }
window.BG = { THEMES, drawTheme, themeFor, prune, setScale, layerCanvas };
})();
