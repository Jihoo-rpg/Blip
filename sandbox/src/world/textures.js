// 캔버스로 그리는 재질 텍스처 (외부 이미지 없이)
const T = window.THREE;
const cache = {};
let maxAniso = 4;
export function setAniso(a) { maxAniso = a; }
function make(key, w, h, draw, rep) {
  const k = key + (rep ? rep.join('x') : '');
  if (cache[k]) return cache[k];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); draw(c, w, h);
  const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = maxAniso;
  if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return cache[k] = t;
}
const rnd = Math.random;
function speck(c, w, h, n, a, sz) { for (let i = 0; i < n; i++) { c.fillStyle = rnd() < .5 ? `rgba(255,255,255,${a * rnd()})` : `rgba(0,0,0,${a * rnd()})`; const s = (sz || 2) * (.5 + rnd()); c.fillRect(rnd() * w, rnd() * h, s, s); } }

export const TEX = {
  // 광장 바닥: 엇갈린 돌판
  paving: (rep) => make('paving', 512, 512, (c, w, h) => {
    c.fillStyle = '#cbbfae'; c.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) { const off = (r % 2) * rh; for (let x = -off; x < w; x += rh * 2) {
      const tone = 180 + rnd() * 40 | 0; c.fillStyle = `rgb(${tone + 6},${tone - 2},${tone - 16})`; c.fillRect(x + 2, r * rh + 2, rh * 2 - 4, rh - 4);
      c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(x + 2, r * rh + 2, rh * 2 - 4, 3); } }
    speck(c, w, h, 14000, .1, 1.5);
  }, rep),
  grass: (rep) => make('grass', 512, 512, (c, w, h) => {
    c.fillStyle = '#5d8a3a'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(${rnd() < .5 ? '140,160,60' : '40,80,30'},.16)`; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 40 + rnd() * 90, 40 + rnd() * 90, 0, 0, 7); c.fill(); }
    for (let i = 0; i < 20000; i++) { const x = rnd() * w, y = rnd() * h, l = 3 + rnd() * 6, g = 110 + rnd() * 80; c.strokeStyle = `rgba(${50 + rnd() * 50 | 0},${g | 0},${30 + rnd() * 30 | 0},.7)`; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd() - .5) * 3, y - l); c.stroke(); }
  }, rep),
  concrete: (rep, base = '#b5b0a6') => make('concrete' + base, 256, 256, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h); speck(c, w, h, 9000, .12, 1.4);
    for (let i = 0; i < 10; i++) { c.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${.03 + rnd() * .03})`; c.fillRect(rnd() * w, rnd() * h, 30 + rnd() * 80, 30 + rnd() * 80); }
  }, rep),
  // 나무 상자: 판자 + 모서리 띠
  crate: () => make('crate', 256, 256, (c, w, h) => {
    c.fillStyle = '#b07a46'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { c.fillStyle = `hsl(28,${45 + rnd() * 10}%,${42 + rnd() * 8}%)`; c.fillRect(0, i * h / 4 + 1, w, h / 4 - 2); }
    for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(60,35,15,${.15 + rnd() * .2})`; c.lineWidth = 1; const y = rnd() * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + (rnd() - .5) * 6, w * .6, y + (rnd() - .5) * 6, w, y); c.stroke(); }
    c.fillStyle = '#7d5530'; c.fillRect(0, 0, w, 22); c.fillRect(0, h - 22, w, 22); c.fillRect(0, 0, 22, h); c.fillRect(w - 22, 0, 22, h);
    c.save(); c.translate(w / 2, h / 2); c.rotate(Math.PI / 4); c.fillRect(-w * .7, -11, w * 1.4, 22); c.restore();
    c.fillStyle = '#5b5b5f'; for (const [x, y] of [[11, 11], [w - 11, 11], [11, h - 11], [w - 11, h - 11]]) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); }
  }),
  wood: (rep) => make('wood', 256, 64, (c, w, h) => {
    c.fillStyle = '#a8743f'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(${rnd() < .5 ? '60,35,15' : '190,140,90'},.3)`; c.lineWidth = 1 + rnd() * 1.5; const y = rnd() * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + (rnd() - .5) * 8, w * .6, y + (rnd() - .5) * 8, w, y + (rnd() - .5) * 6); c.stroke(); }
  }, rep),
  metal: (rep) => make('metal', 256, 256, (c, w, h) => {
    c.fillStyle = '#9aa2a9'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { c.strokeStyle = `rgba(255,255,255,${rnd() * .07})`; c.beginPath(); const y = rnd() * h; c.moveTo(0, y); c.lineTo(w, y + (rnd() - .5) * 4); c.stroke(); }
    speck(c, w, h, 3000, .08, 1.2);
  }, rep),
  // 줄무늬 철판 (드럼통)
  barrel: () => make('barrel', 256, 256, (c, w, h) => {
    c.fillStyle = '#2f6aa8'; c.fillRect(0, 0, w, h);
    for (const y of [.18, .5, .82]) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, h * y - 6, w, 12); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, h * y - 6, w, 3); }
    speck(c, w, h, 3000, .1, 1.5);
  }),
  brick: (rep) => make('brick', 256, 256, (c, w, h) => {
    c.fillStyle = '#bdb5a8'; c.fillRect(0, 0, w, h);
    const bh = h / 8, bw = w / 4;
    for (let r = 0; r < 8; r++) for (let x = -(r % 2) * bw / 2; x < w; x += bw) { const t = 140 + rnd() * 40 | 0; c.fillStyle = `rgb(${t + 30},${t - 40},${t - 60})`; c.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4); }
    speck(c, w, h, 5000, .12, 1.5);
  }, rep),
  bark: () => make('bark', 128, 256, (c, w, h) => {
    c.fillStyle = '#5a4535'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { const x = rnd() * w; c.strokeStyle = `rgba(${rnd() < .5 ? '30,20,12' : '120,100,80'},.5)`; c.lineWidth = 1 + rnd() * 3; c.beginPath(); c.moveTo(x, 0); let y = 0, xx = x; while (y < h) { y += 10 + rnd() * 20; xx += (rnd() - .5) * 6; c.lineTo(xx, y); } c.stroke(); }
  }),
  leaves: () => make('leaves', 256, 256, (c, w, h) => {
    c.fillStyle = '#3f6e2b'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const g = 80 + rnd() * 90; c.fillStyle = `rgba(${40 + rnd() * 50 | 0},${g | 0},${25 + rnd() * 25 | 0},.9)`; c.save(); c.translate(rnd() * w, rnd() * h); c.rotate(rnd() * 6); c.beginPath(); c.ellipse(0, 0, 3 + rnd() * 3, 1.5 + rnd() * 1.5, 0, 0, 7); c.fill(); c.restore(); }
  }, [2, 2]),
  water: () => make('water', 256, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#3f9fc4'); g.addColorStop(1, '#2a7fa8'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { c.strokeStyle = `rgba(255,255,255,${.05 + rnd() * .12})`; c.lineWidth = 1 + rnd(); c.beginPath(); const x = rnd() * w, y = rnd() * h; c.ellipse(x, y, 10 + rnd() * 20, 2 + rnd() * 3, 0, 0, 7); c.stroke(); }
  }, [3, 3]),
  hazard: (rep) => make('hazard', 128, 128, (c, w, h) => {
    c.fillStyle = '#f2c230'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d1d1f';
    for (let i = -h; i < w; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 16, 0); c.lineTo(i + 16 + h, h); c.lineTo(i + h, h); c.closePath(); c.fill(); }
  }, rep),
  ice: (rep) => make('ice', 256, 256, (c, w, h) => {
    c.fillStyle = '#d6f0fb'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(255,255,255,${.3 + rnd() * .4})`; c.lineWidth = 1; c.beginPath(); let x = rnd() * w, y = rnd() * h; c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (rnd() - .5) * 60; y += (rnd() - .5) * 60; c.lineTo(x, y); } c.stroke(); }
    for (let i = 0; i < 60; i++) { c.strokeStyle = 'rgba(120,170,200,.18)'; c.beginPath(); c.arc(rnd() * w, rnd() * h, 10 + rnd() * 40, rnd() * 6, rnd() * 6 + 1.5); c.stroke(); }
  }, rep),
};
