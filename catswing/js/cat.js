// 고양이 그림: 8가지 스킨 · 표정 · 귀 · 꼬리 · 다리 움직임 (모두 곡선으로 그림)
(function () {
const TAU = Math.PI * 2;
// 스킨: 겉모습과 파티클만 다르고 능력은 같음
const SKINS = [
  { id: 'basic', name: '기본 고양이', price: 0, fur: '#a9b3c4', dark: '#6f7a8e', belly: '#f4f1ea', ear: '#f3a9b8', eye: '#5fbf6a', nose: '#e88a9a', pattern: 'tabby', fx: 'puff', desc: '줄무늬 회색 고양이' },
  { id: 'black', name: '검은 고양이', price: 150, fur: '#2b2a33', dark: '#18171d', belly: '#3b3a45', ear: '#7d5a6b', eye: '#f6d33c', nose: '#5b4652', pattern: 'none', fx: 'shadow', desc: '보랏빛 그림자를 남겨요' },
  { id: 'cheese', name: '치즈 고양이', price: 300, fur: '#f2a54a', dark: '#d97a26', belly: '#fff3dc', ear: '#f6b7a6', eye: '#4aa3d8', nose: '#e98a85', pattern: 'tabby', fx: 'star', desc: '노란 별가루가 반짝' },
  { id: 'space', name: '우주 고양이', price: 600, fur: '#f5f5f8', dark: '#cfd3de', belly: '#ffffff', ear: '#f3b1c1', eye: '#6c7cf0', nose: '#f08fa4', pattern: 'none', fx: 'cosmo', acc: 'helmet', desc: '헬멧 쓰고 별빛 비행' },
  { id: 'ninja', name: '닌자 고양이', price: 800, fur: '#36415a', dark: '#232b3d', belly: '#b9c2d6', ear: '#9b7f95', eye: '#ffffff', nose: '#c88a96', pattern: 'none', fx: 'leaf', acc: 'ninja', desc: '나뭇잎과 연기를 남겨요' },
  { id: 'robot', name: '로봇 고양이', price: 1000, fur: '#c3ccd8', dark: '#8794a6', belly: '#e8edf3', ear: '#ff8b4a', eye: '#3df2ff', nose: '#5b6676', pattern: 'robot', fx: 'spark', acc: 'antenna', desc: '불꽃 튀는 기계 고양이' },
  { id: 'rainbow', name: '무지개 고양이', price: 1500, fur: '#ffffff', dark: '#ffd1ec', belly: '#ffffff', ear: '#ffb3d9', eye: '#b06cff', nose: '#ff7fb6', pattern: 'rainbow', fx: 'rainbow', desc: '무지개 꼬리를 그려요' },
  { id: 'gold', name: '황금 고양이', price: 3000, fur: '#f5c542', dark: '#c98f12', belly: '#fff0b3', ear: '#ffb36b', eye: '#e2332f', nose: '#d97b3a', pattern: 'gold', fx: 'gold', acc: 'crown', desc: '반짝이는 황금빛 전설' },
];
const RB = ['#ff5a6e', '#ffa53a', '#ffe14a', '#5be37a', '#4ab8ff', '#9b6bff'];

function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function furFill(g, S, t, x0, y0, x1, y1) {
  if (S.pattern === 'rainbow') { const gr = g.createLinearGradient(x0, y0, x1, y1); RB.forEach((c, i) => gr.addColorStop(i / (RB.length - 1), c)); return gr; }
  if (S.pattern === 'gold') { const gr = g.createLinearGradient(x0, y0, x1, y1), k = (t * .35) % 1; gr.addColorStop(0, '#d9a21e'); gr.addColorStop(Math.max(0, k - .15), '#f5c542'); gr.addColorStop(k, '#fff4c2'); gr.addColorStop(Math.min(1, k + .15), '#f5c542'); gr.addColorStop(1, '#c98f12'); return gr; }
  if (S.pattern === 'robot') { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, '#e3e9f1'); gr.addColorStop(.5, S.fur); gr.addColorStop(1, '#93a0b2'); return gr; }
  return S.fur;
}
const OUT = 'rgba(59,35,20,.92)'; // 갈색 외곽선 (냥냥 시리즈 느낌)
// 꼬리: 몸 뒤에서 나와 바람 · 움직임에 따라 흔들림
function tail(g, S, t, P) {
  const sw = Math.sin(t * 5 + P.ph) * .35, lag = P.tailLag;
  const bx = -10 * P.face, by = 26;
  const c1x = bx - 22 * P.face + lag.x * .3, c1y = by + 6 + lag.y * .3;
  const c2x = bx - 30 * P.face + lag.x * .7 + sw * 14, c2y = by - 18 + lag.y * .7;
  const ex = bx - 22 * P.face + lag.x + sw * 22, ey = by - 34 + lag.y;
  g.lineCap = 'round';
  g.strokeStyle = OUT; g.lineWidth = 11; g.beginPath(); g.moveTo(bx, by); g.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey); g.stroke();
  g.strokeStyle = S.pattern === 'rainbow' ? RB[(t * 6 | 0) % 6] : S.pattern === 'gold' ? '#f0b92e' : S.fur; g.lineWidth = 8; g.stroke();
  if (S.pattern === 'tabby') { g.strokeStyle = S.dark; g.lineWidth = 8; g.setLineDash([3, 6]); g.lineDashOffset = 0; g.stroke(); g.setLineDash([]); }
  if (S.acc === 'antenna') { g.fillStyle = '#ff8b4a'; g.beginPath(); g.arc(ex, ey, 4.5, 0, TAU); g.fill(); }
  else { g.fillStyle = S.pattern === 'rainbow' ? '#fff' : S.id === 'basic' || S.id === 'cheese' ? S.dark : S.fur; g.beginPath(); g.arc(ex, ey, 4, 0, TAU); g.fill(); }
}
// 다리 (발바닥까지)
function leg(g, S, t, x0, y0, x1, y1, thick, front) {
  g.lineCap = 'round';
  g.strokeStyle = OUT; g.lineWidth = thick + 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  g.strokeStyle = S.pattern === 'rainbow' ? '#fff' : S.pattern === 'gold' ? '#eab43a' : S.pattern === 'robot' ? '#a9b4c3' : S.fur; g.lineWidth = thick; g.stroke();
  // 발 (흰 양말 · 분홍 발바닥)
  g.fillStyle = S.id === 'black' ? '#3a3944' : S.id === 'robot' ? '#7a8698' : S.id === 'ninja' ? '#1c2232' : S.belly;
  g.strokeStyle = OUT; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x1, y1, thick * .62, thick * .55, 0, 0, TAU); g.fill(); g.stroke();
  if (front && S.id !== 'robot') { g.fillStyle = S.ear; g.beginPath(); g.arc(x1, y1 + 1, thick * .22, 0, TAU); g.fill(); }
}
function body(g, S, t, P) {
  // 몸통 (아래로 둥근 콩 모양)
  g.save();
  g.translate(0, 18 + P.stretch * 2); g.rotate(P.bodyTilt);
  g.beginPath(); g.moveTo(-14, -12); g.bezierCurveTo(-20, 4, -17, 22, 0, 24); g.bezierCurveTo(17, 22, 20, 4, 14, -12); g.closePath();
  g.fillStyle = furFill(g, S, t, -18, -14, 18, 24); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2.2; g.stroke();
  if (S.pattern === 'tabby') { g.save(); g.clip(); g.strokeStyle = S.dark; g.lineWidth = 3.5; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-19, -4 + i * 8); g.quadraticCurveTo(-12, -1 + i * 8, -9, -6 + i * 8); g.stroke(); g.beginPath(); g.moveTo(19, -4 + i * 8); g.quadraticCurveTo(12, -1 + i * 8, 9, -6 + i * 8); g.stroke(); } g.restore(); }
  if (S.pattern === 'robot') { g.fillStyle = '#7f8ca0'; for (const [x, y] of [[-10, 14], [10, 14], [-12, -4], [12, -4]]) { g.beginPath(); g.arc(x, y, 1.4, 0, TAU); g.fill(); } g.fillStyle = '#2b3445'; rr(g, -7, 0, 14, 10, 3); g.fill(); g.fillStyle = (t * 2 | 0) % 2 ? '#3df2ff' : '#ff8b4a'; g.beginPath(); g.arc(0, 5, 2.2, 0, TAU); g.fill(); }
  else { g.beginPath(); g.ellipse(0, 6, 9, 13, 0, 0, TAU); g.fillStyle = S.belly; g.globalAlpha = S.id === 'black' ? .9 : 1; g.fill(); g.globalAlpha = 1; }
  if (S.acc === 'ninja') { g.fillStyle = '#c8303b'; g.fillRect(-16, -8, 32, 4); }
  g.restore();
}
function head(g, S, t, P) {
  g.save(); g.translate(0, -6 + P.headBob); g.rotate(P.headTilt);
  // 귀 (움직임에 따라 뒤로 젖혀짐)
  const ef = P.earFlop;
  for (const s of [-1, 1]) {
    g.save(); g.translate(s * 13, -14); g.rotate(s * (.25 + ef * .5));
    g.beginPath(); g.moveTo(-8, 4); g.quadraticCurveTo(-4, -16, 1, -19); g.quadraticCurveTo(6, -12, 9, 4); g.closePath();
    g.fillStyle = S.acc === 'ninja' ? '#232b3d' : furFill(g, S, t, -8, -19, 9, 4); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2.2; g.stroke();
    g.beginPath(); g.moveTo(-4, 2); g.quadraticCurveTo(-1, -10, 1, -12); g.quadraticCurveTo(4, -7, 5, 2); g.closePath(); g.fillStyle = S.ear; g.fill();
    g.restore();
  }
  // 얼굴
  g.beginPath(); g.ellipse(0, 0, 21, 18, 0, 0, TAU); g.fillStyle = furFill(g, S, t, -21, -18, 21, 18); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2.4; g.stroke();
  if (S.pattern === 'tabby') { g.save(); g.clip(); g.strokeStyle = S.dark; g.lineWidth = 3; g.lineCap = 'round'; for (const x of [-6, 0, 6]) { g.beginPath(); g.moveTo(x, -18); g.lineTo(x * .8, -10); g.stroke(); } for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 21, -2); g.lineTo(s * 15, 0); g.moveTo(s * 21, 4); g.lineTo(s * 15, 5); g.stroke(); } g.restore(); }
  if (S.pattern === 'robot') { g.strokeStyle = '#8794a6'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-21, -2); g.lineTo(21, -2); g.stroke(); }
  if (S.acc === 'ninja') { // 두건 (눈만 보임)
    g.save(); g.beginPath(); g.ellipse(0, 0, 21, 18, 0, 0, TAU); g.clip();
    g.fillStyle = '#232b3d'; g.fillRect(-25, -22, 50, 15); g.fillRect(-25, 7, 50, 15);
    g.fillStyle = '#c8303b'; g.fillRect(-25, -11, 50, 4); g.restore();
    // 머리띠 끈 휘날림
    const fl = Math.sin(t * 9) * 4;
    g.strokeStyle = '#c8303b'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-19 * P.face, -9); g.quadraticCurveTo(-32 * P.face, -14 + fl, -42 * P.face + P.tailLag.x * .2, -6 + fl * 1.6); g.stroke();
    g.beginPath(); g.moveTo(-19 * P.face, -8); g.quadraticCurveTo(-30 * P.face, -2 + fl, -38 * P.face + P.tailLag.x * .2, 4 + fl); g.stroke();
  }
  // 볼 터치
  if (S.acc !== 'ninja') { g.fillStyle = 'rgba(255,120,150,.35)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 12, 7, 4.5, 3, 0, 0, TAU); g.fill(); } }
  eyes(g, S, t, P);
  if (S.acc !== 'ninja') {
    // 코 · 입 (w 모양)
    g.fillStyle = S.nose; g.beginPath(); g.moveTo(-3, 3); g.lineTo(3, 3); g.lineTo(0, 6.5); g.closePath(); g.fill();
    g.strokeStyle = OUT; g.lineWidth = 1.6; g.lineCap = 'round';
    if (P.mood === 'scared') { g.fillStyle = '#5a2a35'; g.beginPath(); g.ellipse(0, 11, 3.2, 4, 0, 0, TAU); g.fill(); }
    else if (P.mood === 'happy') { g.fillStyle = '#5a2a35'; g.beginPath(); g.moveTo(-5, 8); g.quadraticCurveTo(0, 15, 5, 8); g.closePath(); g.fill(); g.fillStyle = '#ff8fa8'; g.beginPath(); g.arc(0, 11.5, 2, 0, Math.PI); g.fill(); }
    else { g.beginPath(); g.moveTo(-5, 8); g.quadraticCurveTo(-2.5, 11, 0, 7.5); g.quadraticCurveTo(2.5, 11, 5, 8); g.stroke(); }
    // 수염
    g.strokeStyle = S.id === 'black' ? 'rgba(255,255,255,.55)' : 'rgba(60,50,60,.5)'; g.lineWidth = 1;
    for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(s * 9, 5 + k * 2); g.quadraticCurveTo(s * 20, 3 + k * 4, s * 29, 2 + k * 5 + P.whisk); g.stroke(); }
  }
  // 소품
  if (S.acc === 'antenna') { g.strokeStyle = OUT; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -18); g.lineTo(0, -30); g.stroke(); g.fillStyle = (t * 3 | 0) % 2 ? '#ff4a4a' : '#ff8b4a'; g.beginPath(); g.arc(0, -32, 3.5, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,90,60,.25)'; g.beginPath(); g.arc(0, -32, 7, 0, TAU); g.fill(); }
  if (S.acc === 'crown') { g.save(); g.translate(0, -20); g.rotate(-.1); g.fillStyle = '#ffd84a'; g.strokeStyle = '#a8740a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-10, 2); g.lineTo(-11, -9); g.lineTo(-5, -3); g.lineTo(0, -11); g.lineTo(5, -3); g.lineTo(11, -9); g.lineTo(10, 2); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#e2332f'; g.beginPath(); g.arc(0, -2, 2, 0, TAU); g.fill(); g.restore(); }
  if (S.acc === 'helmet') { // 유리 헬멧
    g.beginPath(); g.arc(0, -2, 29, 0, TAU); g.fillStyle = 'rgba(170,215,255,.16)'; g.fill(); g.strokeStyle = 'rgba(220,240,255,.85)'; g.lineWidth = 2.5; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(0, -2, 23, -2.5, -1.7); g.stroke();
    g.fillStyle = '#ff9a3c'; rr(g, -17, 22, 34, 6, 3); g.fill();
  }
  g.restore();
}
function eyes(g, S, t, P) {
  const blink = P.blink, m = P.mood, lx = P.look.x * 2.2, ly = P.look.y * 1.8;
  for (const s of [-1, 1]) {
    const x = s * 8, y = -3;
    g.save();
    if (m === 'happy') { g.strokeStyle = OUT; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.arc(x, y + 2, 4.5, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.restore(); continue; }
    if (S.id === 'robot') { g.fillStyle = '#1d2433'; rr(g, x - 6, y - 5, 12, 10, 3); g.fill(); g.fillStyle = S.eye; g.shadowColor = S.eye; g.shadowBlur = 8; const h = blink > .5 ? 1.5 : m === 'scared' ? 7 : 5; rr(g, x - 4, y - h / 2, 8, h, 2); g.fill(); g.restore(); continue; }
    const r = m === 'scared' ? 6.6 : m === 'focus' ? 5.2 : 6;
    const sy = blink > .5 ? .12 : m === 'focus' ? .78 : 1;
    g.translate(x, y); g.scale(1, sy);
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, r, r * 1.08, 0, 0, TAU); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.6; g.stroke();
    if (S.acc !== 'ninja' || true) {
      g.fillStyle = S.eye; g.beginPath(); g.ellipse(lx, ly, r * .72, r * .82, 0, 0, TAU); g.fill();
      g.fillStyle = '#1a1420'; g.beginPath(); g.ellipse(lx, ly, r * (m === 'scared' ? .25 : .38), r * (m === 'scared' ? .3 : .62), 0, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(lx - r * .3, ly - r * .38, r * .28, 0, TAU); g.fill(); g.beginPath(); g.arc(lx + r * .28, ly + r * .3, r * .13, 0, TAU); g.fill();
    }
    g.restore();
    if (m === 'focus') { g.strokeStyle = OUT; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 6 * s * -1 - 1 * s, y - 9); g.lineTo(x + 5 * s, y - 7); g.stroke(); }
  }
}
// 메인 그리기. P: { pose:'hang'|'fly'|'fall'|'idle', face, t, ... } — 원점은 가슴, 위쪽이 -y
function drawCat(g, S, t, P) {
  P.face = P.face || 1; P.ph = P.ph || 0; P.tailLag = P.tailLag || { x: 0, y: 0 }; P.look = P.look || { x: 0, y: 0 };
  P.blink = P.blink || 0; P.headBob = P.headBob || 0; P.headTilt = P.headTilt || 0; P.bodyTilt = P.bodyTilt || 0; P.earFlop = P.earFlop || 0; P.whisk = P.whisk || 0; P.stretch = P.stretch || 0;
  const pose = P.pose, sw = Math.sin(t * 7 + P.ph);
  g.save(); g.scale(P.scale || 1, P.scale || 1);
  tail(g, S, t, P);
  // 뒷다리
  if (pose === 'hang') { const d = P.swing || 0; leg(g, S, t, -7, 34, -9 - d * 6, 50 + Math.abs(d) * 2, 8); leg(g, S, t, 7, 34, 9 - d * 6 + sw * 1.5, 50 - Math.abs(d) * 2, 8); }
  else if (pose === 'fly') { leg(g, S, t, -7, 34, -16 * P.face - 4, 46 + sw * 2, 8); leg(g, S, t, 7, 34, -10 * P.face + 10, 50 - sw * 2, 8); }
  else if (pose === 'fall') { leg(g, S, t, -7, 34, -17 + sw * 5, 46 + Math.cos(t * 13) * 4, 8); leg(g, S, t, 7, 34, 17 - sw * 5, 46 - Math.cos(t * 13) * 4, 8); }
  else { leg(g, S, t, -7, 34, -8, 48, 8); leg(g, S, t, 7, 34, 8, 48, 8); }
  body(g, S, t, P);
  // 앞발: 매달리면 위로 (줄을 잡음), 날 때는 앞으로, 떨어질 땐 버둥
  if (pose === 'hang') { leg(g, S, t, -11, 6, -4, -44, 8, true); leg(g, S, t, 11, 6, 4, -48, 8, true); }
  head(g, S, t, P);
  if (pose === 'fly') { leg(g, S, t, -9, 10, 22 * P.face - 6, -2 + sw, 7.5, true); leg(g, S, t, 9, 10, 26 * P.face + 4, 4 - sw, 7.5, true); }
  else if (pose === 'fall') { const a = Math.sin(t * 15) * 8; leg(g, S, t, -11, 10, -24, -12 + a, 7.5, true); leg(g, S, t, 11, 10, 24, -12 - a, 7.5, true); }
  else if (pose === 'idle') { leg(g, S, t, -9, 12, -7, 26, 7.5, true); leg(g, S, t, 9, 12, 7, 26, 7.5, true); }
  g.restore();
}
window.CAT = { SKINS, drawCat, RB };
})();
