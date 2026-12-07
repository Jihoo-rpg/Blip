// 고양이 그림: 8마리 모두 몸 · 머리 · 꼬리 모양과 소품이 다름 (곡선으로 직접 그림)
(function () {
const TAU = Math.PI * 2;
// shape: body(몸통 폭 · 모양) · head(머리 모양) · ear(귀) · tail(꼬리) · acc(소품) · voice(울음 높이)
const SKINS = [
  { id: 'basic', name: '기본 고양이', price: 0, fur: '#a9b3c4', dark: '#6f7a8e', belly: '#f4f1ea', ear: '#f3a9b8', eye: '#5fbf6a', nose: '#e88a9a', pattern: 'tabby', fx: 'puff',
    body: 'normal', head: 'round', earS: 'normal', tail: 'normal', acc: ['collar'], voice: 1, desc: '방울 목걸이 줄무늬 고양이' },
  { id: 'black', name: '검은 고양이', price: 150, fur: '#2b2a33', dark: '#18171d', belly: '#3b3a45', ear: '#7d5a6b', eye: '#f6d33c', nose: '#5b4652', pattern: 'none', fx: 'shadow',
    body: 'slim', head: 'small', earS: 'tall', tail: 'long', acc: [], pupil: 'slit', voice: .82, desc: '날씬하고 꼬리가 긴 밤의 고양이' },
  { id: 'cheese', name: '치즈 고양이', price: 300, fur: '#f2a54a', dark: '#d97a26', belly: '#fff3dc', ear: '#f6b7a6', eye: '#4aa3d8', nose: '#e98a85', pattern: 'tabby', fx: 'star',
    body: 'chubby', head: 'wide', earS: 'short', tail: 'thick', acc: [], voice: .9, desc: '통통한 볼살 먹보 고양이' },
  { id: 'space', name: '우주 고양이', price: 600, fur: '#f5f5f8', dark: '#cfd3de', belly: '#ffffff', ear: '#f3b1c1', eye: '#6c7cf0', nose: '#f08fa4', pattern: 'none', fx: 'cosmo',
    body: 'suit', head: 'round', earS: 'normal', tail: 'suit', acc: ['helmet', 'jetpack'], voice: 1.12, desc: '우주복 · 제트팩 · 헬멧' },
  { id: 'ninja', name: '닌자 고양이', price: 800, fur: '#36415a', dark: '#232b3d', belly: '#b9c2d6', ear: '#9b7f95', eye: '#ffffff', nose: '#c88a96', pattern: 'none', fx: 'leaf',
    body: 'gi', head: 'round', earS: 'normal', tail: 'normal', acc: ['hood', 'scarf', 'katana'], voice: 1.05, desc: '두건 · 긴 목도리 · 등에 칼' },
  { id: 'robot', name: '로봇 고양이', price: 1000, fur: '#c3ccd8', dark: '#8794a6', belly: '#e8edf3', ear: '#ff8b4a', eye: '#3df2ff', nose: '#5b6676', pattern: 'robot', fx: 'spark',
    body: 'box', head: 'box', earS: 'metal', tail: 'robot', acc: ['antenna'], voice: 1, robo: 1, desc: '네모 머리 · 마디 꼬리 기계 고양이' },
  { id: 'rainbow', name: '무지개 고양이', price: 1500, fur: '#ffffff', dark: '#ffd1ec', belly: '#ffffff', ear: '#ffb3d9', eye: '#b06cff', nose: '#ff7fb6', pattern: 'rainbow', fx: 'rainbow',
    body: 'fluffy', head: 'fluffy', earS: 'tuft', tail: 'fluffy', acc: ['horn', 'mane'], voice: 1.25, desc: '뿔 달린 복슬복슬 유니콘냥' },
  { id: 'gold', name: '황금 고양이', price: 3000, fur: '#f5c542', dark: '#c98f12', belly: '#fff0b3', ear: '#ffb36b', eye: '#e2332f', nose: '#d97b3a', pattern: 'gold', fx: 'gold',
    body: 'normal', head: 'round', earS: 'normal', tail: 'normal', acc: ['crown', 'cape', 'medal'], voice: 1, desc: '왕관 · 붉은 망토의 고양이 왕' },
];
const RB = ['#ff5a6e', '#ffa53a', '#ffe14a', '#5be37a', '#4ab8ff', '#9b6bff'];
const OUT = 'rgba(59,35,20,.92)'; // 갈색 외곽선 (냥냥 시리즈 느낌)
const has = (S, a) => S.acc && S.acc.includes(a);
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function furFill(g, S, t, x0, y0, x1, y1) {
  if (S.pattern === 'rainbow') { const gr = g.createLinearGradient(x0, y0, x1, y1); ['#ffd6e6', '#ffe9c7', '#fffbd0', '#dcffe0', '#d6f0ff', '#eadcff'].forEach((c, i) => gr.addColorStop(i / 5, c)); return gr; }
  if (S.pattern === 'gold') { const gr = g.createLinearGradient(x0, y0, x1, y1), k = (t * .35) % 1; gr.addColorStop(0, '#d9a21e'); gr.addColorStop(Math.max(0, k - .15), '#f5c542'); gr.addColorStop(k, '#fff4c2'); gr.addColorStop(Math.min(1, k + .15), '#f5c542'); gr.addColorStop(1, '#c98f12'); return gr; }
  if (S.pattern === 'robot') { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, '#eef2f7'); gr.addColorStop(.5, S.fur); gr.addColorStop(1, '#93a0b2'); return gr; }
  return S.fur;
}
const limbCol = (S) => S.body === 'suit' ? '#f2f2f6' : S.body === 'gi' ? '#2a3247' : S.pattern === 'rainbow' ? '#fff' : S.pattern === 'gold' ? '#eab43a' : S.pattern === 'robot' ? '#a9b4c3' : S.fur;
const BW = { normal: 1, slim: .82, chubby: 1.3, suit: 1.08, gi: 1, box: 1.05, fluffy: 1.12 };

// ---- 등 뒤 소품 (망토 · 제트팩 · 칼) ----
function backAcc(g, S, t, P) {
  const lx = P.tailLag.x, ly = P.tailLag.y;
  if (has(S, 'cape')) { // 펄럭이는 망토
    const fl = Math.sin(t * 8) * 5;
    g.beginPath(); g.moveTo(-15, 2); g.quadraticCurveTo(-26 + lx * .5, 26 + ly * .3, -22 + lx * 1.1 + fl, 50 + ly * .6);
    g.quadraticCurveTo(0 + lx * .9, 56 + ly * .5 - fl, 22 + lx * 1.1 - fl, 50 + ly * .6); g.quadraticCurveTo(26 + lx * .5, 26 + ly * .3, 15, 2); g.closePath();
    g.fillStyle = '#c42a3a'; g.fill(); g.strokeStyle = OUT; g.lineWidth = 2.2; g.stroke();
    g.strokeStyle = '#ffd84a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-22 + lx * 1.1 + fl, 48 + ly * .6); g.quadraticCurveTo(0 + lx * .9, 54 + ly * .5 - fl, 22 + lx * 1.1 - fl, 48 + ly * .6); g.stroke();
  }
  if (has(S, 'jetpack')) {
    g.fillStyle = '#d7dbe6'; g.strokeStyle = OUT; g.lineWidth = 2; for (const s of [-1, 1]) { rr(g, s * 11 - 6, 4, 12, 26, 5); g.fill(); g.stroke(); g.fillStyle = '#ff9a3c'; g.fillRect(s * 11 - 6, 10, 12, 4); g.fillStyle = '#d7dbe6'; }
    if (P.pose === 'fly' || P.pose === 'fall') for (const s of [-1, 1]) { const f = 10 + Math.random() * 9; const gr = g.createLinearGradient(0, 30, 0, 30 + f); gr.addColorStop(0, '#fff6b0'); gr.addColorStop(.5, '#ffa53a'); gr.addColorStop(1, 'rgba(255,80,40,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(s * 11 - 5, 30); g.lineTo(s * 11, 30 + f); g.lineTo(s * 11 + 5, 30); g.fill(); }
  }
  if (has(S, 'katana')) { g.save(); g.rotate(.75); g.fillStyle = '#1c1c24'; rr(g, -3, -26, 6, 52, 2); g.fill(); g.fillStyle = '#c8303b'; rr(g, -3.5, -36, 7, 12, 2); g.fill(); g.fillStyle = '#d9b44a'; g.fillRect(-6, -25, 12, 3); g.restore(); }
}
// ---- 꼬리 ----
function tail(g, S, t, P) {
  const sw = Math.sin(t * 5 + P.ph) * .35, lag = P.tailLag, kind = S.tail;
  const len = kind === 'long' ? 1.45 : kind === 'thick' ? .8 : kind === 'fluffy' ? 1.05 : 1;
  const bx = -10 * P.face, by = 26 + (S.body === 'chubby' ? 4 : 0);
  const pt = (k) => { // 꼬리 곡선 위의 점
    const c1x = bx - 22 * P.face * len + lag.x * .3, c1y = by + 6 + lag.y * .3, c2x = bx - 30 * P.face * len + lag.x * .7 + sw * 14, c2y = by - 18 * len + lag.y * .7;
    let ex = bx - 22 * P.face * len + lag.x + sw * 22, ey = by - 34 * len + lag.y;
    if (kind === 'long') { ex += Math.sin(t * 3) * 6 * P.face; }
    const u = 1 - k; return [u * u * u * bx + 3 * u * u * k * c1x + 3 * u * k * k * c2x + k * k * k * ex, u * u * u * by + 3 * u * u * k * c1y + 3 * u * k * k * c2y + k * k * k * ey];
  };
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 'robot') { // 마디 꼬리
    for (let i = 0; i <= 7; i++) { const [x, y] = pt(i / 7); g.fillStyle = i % 2 ? '#8794a6' : '#c3ccd8'; g.strokeStyle = OUT; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, 5 - i * .2, 0, TAU); g.fill(); g.stroke(); }
    const [x, y] = pt(1); g.fillStyle = '#ff8b4a'; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x, y - 8); g.lineTo(x + 6, y); g.lineTo(x, y + 6); g.closePath(); g.fill(); g.stroke(); return;
  }
  const w = kind === 'thick' ? 13 : kind === 'fluffy' ? 16 : kind === 'long' ? 6.5 : 8;
  const path = () => { g.beginPath(); for (let i = 0; i <= 12; i++) { const [x, y] = pt(i / 12); i ? g.lineTo(x, y) : g.moveTo(x, y); } };
  path(); g.strokeStyle = OUT; g.lineWidth = w + 3; g.stroke();
  path(); g.strokeStyle = kind === 'suit' ? '#f2f2f6' : S.pattern === 'rainbow' ? '#fff' : S.pattern === 'gold' ? '#f0b92e' : S.fur; g.lineWidth = w; g.stroke();
  if (kind === 'fluffy') { for (let i = 2; i <= 12; i += 2) { const [x, y] = pt(i / 12); g.fillStyle = RB[(i / 2 + (t * 4 | 0)) % 6]; g.globalAlpha = .55; g.beginPath(); g.arc(x, y, w * .45, 0, TAU); g.fill(); } g.globalAlpha = 1; }
  if (S.pattern === 'tabby') { path(); g.strokeStyle = S.dark; g.lineWidth = w; g.setLineDash([3, 6]); g.stroke(); g.setLineDash([]); }
  if (kind === 'suit') { const [x, y] = pt(.5); g.fillStyle = '#ff9a3c'; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
  const [ex, ey] = pt(1);
  g.fillStyle = S.id === 'basic' || S.id === 'cheese' ? S.dark : kind === 'long' ? '#4a3a5a' : kind === 'suit' ? '#ff9a3c' : S.pattern === 'rainbow' ? RB[(t * 6 | 0) % 6] : S.fur; g.beginPath(); g.arc(ex, ey, w * .55, 0, TAU); g.fill();
}
// ---- 다리 ----
function leg(g, S, t, x0, y0, x1, y1, thick, front) {
  g.lineCap = 'round';
  if (S.robo) { // 피스톤 다리
    g.strokeStyle = OUT; g.lineWidth = thick + 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = '#8794a6'; g.lineWidth = thick - 1; g.stroke(); const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; g.strokeStyle = '#d7dee8'; g.lineWidth = thick - 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(mx, my); g.stroke();
    g.fillStyle = '#5b6676'; g.beginPath(); g.arc(mx, my, thick * .32, 0, TAU); g.fill();
    g.fillStyle = '#7a8698'; rr(g, x1 - thick * .65, y1 - thick * .45, thick * 1.3, thick * .95, 3); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.5; g.stroke(); return;
  }
  g.strokeStyle = OUT; g.lineWidth = thick + 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  g.strokeStyle = limbCol(S); g.lineWidth = thick; g.stroke();
  if (S.pattern === 'rainbow') { g.strokeStyle = 'rgba(255,190,230,.6)'; g.lineWidth = thick * .4; g.stroke(); }
  // 발 (우주복은 장화, 닌자는 버선)
  g.fillStyle = S.body === 'suit' ? '#ff9a3c' : S.id === 'black' ? '#3a3944' : S.body === 'gi' ? '#1c2232' : S.belly;
  g.strokeStyle = OUT; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x1, y1, thick * .64, thick * .56, 0, 0, TAU); g.fill(); g.stroke();
  if (front && S.body !== 'suit' && S.body !== 'gi') { g.fillStyle = S.ear; g.beginPath(); g.arc(x1, y1 + 1, thick * .22, 0, TAU); g.fill(); }
}
// ---- 몸통 ----
function body(g, S, t, P) {
  const k = BW[S.body] || 1;
  g.save(); g.translate(0, 18 + P.stretch * 2); g.rotate(P.bodyTilt);
  if (S.body === 'box') { rr(g, -15 * k, -12, 30 * k, 36, 9); }
  else if (S.body === 'fluffy') { g.beginPath(); for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU, rx = 17 * k + Math.sin(i * 2.7) * 2.5, ry = 19; const x = Math.cos(a) * (rx + (i % 2) * 3), y = 6 + Math.sin(a) * (ry + (i % 2) * 3); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); }
  else { const w = 14 * k, w2 = 20 * k; g.beginPath(); g.moveTo(-w, -12); g.bezierCurveTo(-w2, 4, -w2 + 3, 22 + (S.body === 'chubby' ? 4 : 0), 0, 24 + (S.body === 'chubby' ? 5 : 0)); g.bezierCurveTo(w2 - 3, 22 + (S.body === 'chubby' ? 4 : 0), w2, 4, w, -12); g.closePath(); }
  g.fillStyle = S.body === 'suit' ? '#f2f2f6' : S.body === 'gi' ? '#2a3247' : furFill(g, S, t, -20, -14, 20, 24); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2.2; g.stroke();
  g.save(); g.clip();
  if (S.pattern === 'tabby') { g.strokeStyle = S.dark; g.lineWidth = 3.5; g.lineCap = 'round'; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 20 * k, -4 + i * 8); g.quadraticCurveTo(s * 12 * k, -1 + i * 8, s * 9 * k, -6 + i * 8); g.stroke(); } }
  if (S.body === 'suit') { g.fillStyle = '#ff9a3c'; g.fillRect(-25, 8, 50, 5); g.fillStyle = '#3a4a6a'; rr(g, -8, -4, 16, 10, 2); g.fill(); for (let i = 0; i < 3; i++) { g.fillStyle = ['#ff5a5a', '#5be37a', '#ffe14a'][i]; g.beginPath(); g.arc(-4 + i * 4, 1, 1.4 + ((t * 3 + i | 0) % 2) * .4, 0, TAU); g.fill(); } }
  if (S.body === 'gi') { g.fillStyle = '#b9c2d6'; g.beginPath(); g.moveTo(-8, -14); g.lineTo(0, 4); g.lineTo(8, -14); g.fill(); g.fillStyle = '#c8303b'; g.fillRect(-25, 8, 50, 5); g.fillStyle = '#9e1f2a'; g.fillRect(4, 8, 4, 12); }
  if (S.body === 'box') { g.fillStyle = '#2b3445'; rr(g, -9, -2, 18, 13, 3); g.fill(); g.fillStyle = '#3df2ff'; const h = 3 + Math.abs(Math.sin(t * 4)) * 6; for (let i = 0; i < 4; i++) g.fillRect(-7 + i * 4, 9 - h * (.4 + ((i + (t * 5 | 0)) % 3) * .2), 3, h * (.4 + ((i + (t * 5 | 0)) % 3) * .2)); g.fillStyle = '#7f8ca0'; for (const [x, y] of [[-12, -8], [12, -8], [-12, 20], [12, 20]]) { g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill(); } }
  if (S.body !== 'suit' && S.body !== 'gi' && S.body !== 'box') { g.beginPath(); g.ellipse(0, 7, 9 * k, 13 + (S.body === 'chubby' ? 3 : 0), 0, 0, TAU); g.fillStyle = S.belly; g.fill(); }
  g.restore();
  if (S.body === 'fluffy') { g.strokeStyle = OUT; g.lineWidth = 2; }
  g.restore();
}
// ---- 머리 ----
function headShape(g, S) {
  if (S.head === 'box') { rr(g, -21, -17, 42, 34, 10); return; }
  if (S.head === 'wide') { g.beginPath(); g.ellipse(0, 1, 24, 18, 0, 0, TAU); return; }
  if (S.head === 'small') { g.beginPath(); g.ellipse(0, 0, 18, 16.5, 0, 0, TAU); return; }
  if (S.head === 'fluffy') { g.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, r = (i % 2 ? 19 : 21.5); const x = Math.cos(a) * r * 1.05, y = Math.sin(a) * r * .9; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); return; }
  g.beginPath(); g.ellipse(0, 0, 21, 18, 0, 0, TAU);
}
function ears(g, S, t, P) {
  const ef = P.earFlop, kind = S.earS;
  for (const s of [-1, 1]) {
    g.save();
    const bx = kind === 'short' ? 15 : kind === 'tall' ? 11 : 13, by = kind === 'short' ? -11 : -14;
    g.translate(s * bx, by); g.rotate(s * ((kind === 'short' ? .45 : .25) + ef * .5));
    const h = kind === 'tall' ? 24 : kind === 'short' ? 12 : 19;
    if (kind === 'metal') { g.beginPath(); g.moveTo(-8, 4); g.lineTo(-2, -h); g.lineTo(9, 4); g.closePath(); g.fillStyle = '#c3ccd8'; g.fill(); g.strokeStyle = OUT; g.lineWidth = 2.2; g.stroke(); g.fillStyle = '#ff8b4a'; g.beginPath(); g.moveTo(-3, 1); g.lineTo(-1, -h + 8); g.lineTo(4, 1); g.closePath(); g.fill(); g.restore(); continue; }
    g.beginPath(); g.moveTo(-8, 4); g.quadraticCurveTo(-4, -h + 3, 1, -h); g.quadraticCurveTo(6, -h + 7, 9, 4); g.closePath();
    g.fillStyle = has(S, 'hood') ? '#232b3d' : furFill(g, S, t, -8, -h, 9, 4); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2.2; g.stroke();
    g.beginPath(); g.moveTo(-4, 2); g.quadraticCurveTo(-1, -h + 9, 1, -h + 7); g.quadraticCurveTo(4, -h + 12, 5, 2); g.closePath(); g.fillStyle = S.ear; g.fill();
    if (kind === 'tuft') { g.strokeStyle = '#fff'; g.lineWidth = 1.5; for (const d of [-2, 0, 2]) { g.beginPath(); g.moveTo(1 + d, -h); g.lineTo(2 + d * 2, -h - 5); g.stroke(); } }
    g.restore();
  }
}
function head(g, S, t, P) {
  g.save(); g.translate(0, -6 + P.headBob); g.rotate(P.headTilt);
  if (has(S, 'mane')) { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = Math.cos(a) * 21, y = Math.sin(a) * 17 + 3; g.fillStyle = ['#ffb3d9', '#b3e0ff', '#fff3b3', '#c9b3ff'][i % 4]; g.beginPath(); g.arc(x, y, 8.5, 0, TAU); g.fill(); } }
  ears(g, S, t, P);
  headShape(g, S); g.fillStyle = furFill(g, S, t, -21, -18, 21, 18); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2.4; g.stroke();
  g.save(); headShape(g, S); g.clip();
  if (S.pattern === 'tabby') { g.strokeStyle = S.dark; g.lineWidth = 3; g.lineCap = 'round'; for (const x of [-6, 0, 6]) { g.beginPath(); g.moveTo(x, -18); g.lineTo(x * .8, -10); g.stroke(); } for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 23, -2); g.lineTo(s * 15, 0); g.moveTo(s * 23, 4); g.lineTo(s * 15, 5); g.stroke(); } }
  if (S.head === 'box') { g.fillStyle = '#1d2433'; rr(g, -17, -9, 34, 14, 5); g.fill(); }
  if (has(S, 'hood')) { g.fillStyle = '#232b3d'; g.fillRect(-26, -24, 52, 16); g.fillRect(-26, 6, 52, 18); g.fillStyle = '#c8303b'; g.fillRect(-26, -12, 52, 4); }
  if (S.id === 'cheese') { g.fillStyle = 'rgba(255,255,255,.35)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 14, 8, 8, 6, 0, 0, TAU); g.fill(); } }
  g.restore();
  // 볼 터치
  if (!has(S, 'hood') && S.head !== 'box') { g.fillStyle = 'rgba(255,120,150,.35)'; const cx = S.head === 'wide' ? 14 : 12; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * cx, 7, 4.5, 3, 0, 0, TAU); g.fill(); } }
  eyes(g, S, t, P);
  if (!has(S, 'hood') && S.head !== 'box') {
    g.fillStyle = S.nose; g.beginPath(); g.moveTo(-3, 3); g.lineTo(3, 3); g.lineTo(0, 6.5); g.closePath(); g.fill();
    g.strokeStyle = OUT; g.lineWidth = 1.6; g.lineCap = 'round';
    if (P.mood === 'scared') { g.fillStyle = '#5a2a35'; g.beginPath(); g.ellipse(0, 11, 3.2, 4, 0, 0, TAU); g.fill(); }
    else if (P.mood === 'happy') { g.fillStyle = '#5a2a35'; g.beginPath(); g.moveTo(-5, 8); g.quadraticCurveTo(0, 15, 5, 8); g.closePath(); g.fill(); g.fillStyle = '#ff8fa8'; g.beginPath(); g.arc(0, 11.5, 2, 0, Math.PI); g.fill(); }
    else { g.beginPath(); g.moveTo(-5, 8); g.quadraticCurveTo(-2.5, 11, 0, 7.5); g.quadraticCurveTo(2.5, 11, 5, 8); g.stroke(); }
    if (S.id === 'black') { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-2.5, 8.5); g.lineTo(-1.5, 11); g.lineTo(-.5, 8.5); g.fill(); } // 송곳니
    g.strokeStyle = S.id === 'black' ? 'rgba(255,255,255,.55)' : 'rgba(60,50,60,.5)'; g.lineWidth = 1;
    const wl = S.head === 'wide' ? 33 : 29;
    for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(s * 9, 5 + k * 2); g.quadraticCurveTo(s * 20, 3 + k * 4, s * wl, 2 + k * 5 + P.whisk); g.stroke(); }
  }
  if (S.head === 'box') { g.fillStyle = '#5b6676'; for (let i = -2; i <= 2; i++) g.fillRect(i * 4 - 1, 9, 2, 4); }
  // 머리 소품
  if (has(S, 'scarf')) { const fl = Math.sin(t * 9) * 4; g.strokeStyle = '#c8303b'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-14 * P.face, 15); g.quadraticCurveTo(-34 * P.face + P.tailLag.x * .3, 12 + fl, -54 * P.face + P.tailLag.x * .6, 18 + fl * 2 + P.tailLag.y * .3); g.stroke(); g.beginPath(); g.moveTo(-14 * P.face, 17); g.quadraticCurveTo(-30 * P.face + P.tailLag.x * .3, 24 + fl, -46 * P.face + P.tailLag.x * .5, 32 + fl + P.tailLag.y * .3); g.stroke(); g.fillStyle = '#c8303b'; rr(g, -15, 13, 30, 6, 3); g.fill(); }
  if (has(S, 'antenna')) { g.strokeStyle = OUT; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -17); g.lineTo(0, -30); g.stroke(); g.fillStyle = (t * 3 | 0) % 2 ? '#ff4a4a' : '#ff8b4a'; g.beginPath(); g.arc(0, -32, 3.5, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,90,60,.25)'; g.beginPath(); g.arc(0, -32, 7, 0, TAU); g.fill(); g.fillStyle = '#8794a6'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 21, 0, 4, 0, TAU); g.fill(); } }
  if (has(S, 'horn')) { g.save(); g.translate(0, -16); g.fillStyle = '#ffe28a'; g.strokeStyle = '#c99a2a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-5, 2); g.lineTo(0, -18); g.lineTo(5, 2); g.closePath(); g.fill(); g.stroke(); for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(-5 + i * 1.2, 2 - i * 4.5); g.lineTo(5 - i * 1.2, -i * 4.5 + 1); g.stroke(); } g.restore(); }
  if (has(S, 'crown')) { g.save(); g.translate(0, -19); g.rotate(-.1); g.fillStyle = '#ffd84a'; g.strokeStyle = '#a8740a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-11, 2); g.lineTo(-12, -10); g.lineTo(-5, -3); g.lineTo(0, -12); g.lineTo(5, -3); g.lineTo(12, -10); g.lineTo(11, 2); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#e2332f'; g.beginPath(); g.arc(0, -2, 2.2, 0, TAU); g.fill(); g.fillStyle = '#4ab8ff'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 7, -1, 1.5, 0, TAU); g.fill(); } g.restore(); }
  if (has(S, 'helmet')) { g.beginPath(); g.arc(0, -2, 29, 0, TAU); g.fillStyle = 'rgba(170,215,255,.16)'; g.fill(); g.strokeStyle = 'rgba(220,240,255,.85)'; g.lineWidth = 2.5; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(0, -2, 23, -2.5, -1.7); g.stroke(); g.fillStyle = '#ff9a3c'; rr(g, -17, 22, 34, 6, 3); g.fill(); }
  if (has(S, 'collar')) { g.fillStyle = '#e2333f'; rr(g, -13, 14, 26, 5, 2.5); g.fill(); g.fillStyle = '#ffd84a'; g.strokeStyle = '#a8740a'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 21, 4, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-2, 22); g.lineTo(2, 22); g.stroke(); }
  if (has(S, 'medal')) { g.fillStyle = '#c42a3a'; g.beginPath(); g.moveTo(-6, 13); g.lineTo(0, 22); g.lineTo(6, 13); g.fill(); g.fillStyle = '#ffd84a'; g.strokeStyle = '#a8740a'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 24, 5, 0, TAU); g.fill(); g.stroke(); }
  g.restore();
}
function eyes(g, S, t, P) {
  const blink = P.blink, m = P.mood, lx = P.look.x * 2.2, ly = P.look.y * 1.8, gap = S.head === 'wide' ? 9 : S.head === 'small' ? 7 : 8;
  for (const s of [-1, 1]) {
    const x = s * gap, y = -3;
    g.save();
    if (m === 'happy' && !S.robo) { g.strokeStyle = has(S, 'hood') ? '#fff' : OUT; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.arc(x, y + 2, 4.5, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.restore(); continue; }
    if (S.robo) { g.fillStyle = S.eye; g.shadowColor = S.eye; g.shadowBlur = 8; if (m === 'happy') { g.lineWidth = 2.5; g.strokeStyle = S.eye; g.beginPath(); g.moveTo(x - 4, y + 1); g.lineTo(x, y - 3); g.lineTo(x + 4, y + 1); g.stroke(); } else { const h = blink > .5 ? 1.5 : m === 'scared' ? 8 : 6; rr(g, x - 4.5, y - h / 2, 9, h, 2); g.fill(); } g.restore(); continue; }
    const r = m === 'scared' ? 6.6 : m === 'focus' ? 5.2 : 6;
    const sy = blink > .5 ? .12 : m === 'focus' ? .78 : 1;
    g.translate(x, y); g.scale(1, sy);
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, r, r * 1.08, 0, 0, TAU); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.6; g.stroke();
    g.fillStyle = S.eye; g.beginPath(); g.ellipse(lx, ly, r * .72, r * .82, 0, 0, TAU); g.fill();
    g.fillStyle = '#1a1420';
    if (S.pupil === 'slit' && m !== 'scared') { g.beginPath(); g.ellipse(lx, ly, r * .16, r * .68, 0, 0, TAU); g.fill(); }
    else { g.beginPath(); g.ellipse(lx, ly, r * (m === 'scared' ? .25 : .38), r * (m === 'scared' ? .3 : .62), 0, 0, TAU); g.fill(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(lx - r * .3, ly - r * .38, r * .28, 0, TAU); g.fill(); g.beginPath(); g.arc(lx + r * .28, ly + r * .3, r * .13, 0, TAU); g.fill();
    g.restore();
    if (m === 'focus') { g.strokeStyle = has(S, 'hood') ? '#c8303b' : OUT; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 5 * s * -1 + s * -1, y - 9); g.lineTo(x + 5 * s, y - 7); g.stroke(); }
  }
}
// 메인 그리기. 원점은 가슴, 위쪽이 -y
function drawCat(g, S, t, P) {
  P.face = P.face || 1; P.ph = P.ph || 0; P.tailLag = P.tailLag || { x: 0, y: 0 }; P.look = P.look || { x: 0, y: 0 };
  P.blink = P.blink || 0; P.headBob = P.headBob || 0; P.headTilt = P.headTilt || 0; P.bodyTilt = P.bodyTilt || 0; P.earFlop = P.earFlop || 0; P.whisk = P.whisk || 0; P.stretch = P.stretch || 0;
  const pose = P.pose, sw = Math.sin(t * 7 + P.ph), k = BW[S.body] || 1, lt = S.body === 'slim' ? 1.15 : S.body === 'chubby' ? .85 : 1, th = S.body === 'chubby' ? 9 : S.body === 'slim' ? 7 : 8;
  g.save(); g.scale(P.scale || 1, P.scale || 1);
  backAcc(g, S, t, P);
  tail(g, S, t, P);
  const hx = 7 * k, fy = 34 + (S.body === 'chubby' ? 4 : 0);
  if (pose === 'hang') { const d = P.swing || 0; leg(g, S, t, -hx, fy, -hx - 2 - d * 6, fy + 16 * lt + Math.abs(d) * 2, th); leg(g, S, t, hx, fy, hx + 2 - d * 6 + sw * 1.5, fy + 16 * lt - Math.abs(d) * 2, th); }
  else if (pose === 'fly') { leg(g, S, t, -hx, fy, -16 * P.face - 4, fy + 12 * lt + sw * 2, th); leg(g, S, t, hx, fy, -10 * P.face + 10, fy + 16 * lt - sw * 2, th); }
  else if (pose === 'fall') { leg(g, S, t, -hx, fy, -17 + sw * 5, fy + 12 * lt + Math.cos(t * 13) * 4, th); leg(g, S, t, hx, fy, 17 - sw * 5, fy + 12 * lt - Math.cos(t * 13) * 4, th); }
  else { leg(g, S, t, -hx, fy, -hx - 1, fy + 14 * lt, th); leg(g, S, t, hx, fy, hx + 1, fy + 14 * lt, th); }
  body(g, S, t, P);
  const ax = 11 * k;
  if (pose === 'hang') { leg(g, S, t, -ax, 6, -4, -44, th, true); leg(g, S, t, ax, 6, 4, -48, th, true); }
  head(g, S, t, P);
  if (pose === 'fly') { leg(g, S, t, -9 * k, 10, 22 * P.face - 6, -2 + sw, th - .5, true); leg(g, S, t, 9 * k, 10, 26 * P.face + 4, 4 - sw, th - .5, true); }
  else if (pose === 'fall') { const a = Math.sin(t * 15) * 8; leg(g, S, t, -ax, 10, -24 * k, -12 + a, th - .5, true); leg(g, S, t, ax, 10, 24 * k, -12 - a, th - .5, true); }
  else if (pose === 'idle') { leg(g, S, t, -9 * k, 12, -7 * k, 26, th - .5, true); leg(g, S, t, 9 * k, 12, 7 * k, 26, th - .5, true); }
  g.restore();
}
window.CAT = { SKINS, drawCat, RB };
})();
