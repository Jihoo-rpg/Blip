(function () {
'use strict';
// 사람 캐릭터 (STA3에서 가져온 몸 · 얼굴 · 동작) — 농구용 최소 환경
const T = THREE; const MOBILE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth < 1100);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const dist2 = (ax, az, bx, bz) => (ax - bx) * (ax - bx) + (az - bz) * (az - bz);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const wrapA = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
function mergeGeos(list) {
  const geos = list.map(g => g.index ? g.toNonIndexed() : g); let n = 0; for (const g of geos) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), UV = new Float32Array(n * 2); let o = 0;
  for (const g of geos) { const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
    if (g.attributes.color) C.set(g.attributes.color.array, o * 3); else C.fill(1, o * 3, (o + c) * 3);
    if (g.attributes.uv) UV.set(g.attributes.uv.array, o * 2); o += c; }
  const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(P, 3)); out.setAttribute('normal', new T.BufferAttribute(N, 3)); out.setAttribute('color', new T.BufferAttribute(C, 3)); out.setAttribute('uv', new T.BufferAttribute(UV, 2)); out.computeBoundingSphere(); return out;
}
function tint(g, color) { const c = new T.Color(color); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; }
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; } return t; }
let scene = null; const CARS = []; const colNear = () => []; const sfx = () => {}; const FX = { smoke() {}, dust() {}, wisp() {}, exhale() {} };

'use strict';
/* ===================== 캐릭터 몸 · 얼굴 · 옷 (산안드레아스 방식) =====================
   몸통 · 팔 · 다리 · 머리를 '둥근 단면을 이은 관'으로 만들고(관절은 두 뼈에 나눠 붙여서 부드럽게 휘어요),
   얼굴 · 옷 · 머리카락은 캔버스에 직접 그린 텍스처 한 장(512×512)에 모아요.
   관 위치 = (θ, t): θ는 둘레(0 = 앞), t는 아래(0)→위(1). 텍스처의 각 영역에 그대로 펼쳐져요. */
const TX = 512;
const gs = x => Math.exp(-x * x); // 종 모양 (부드러운 볼록)
const REG = { torso: [0, 0, 256, 256], arm: [256, 0, 384, 256], leg: [384, 0, 512, 256], head: [0, 256, 256, 512], hair: [256, 256, 384, 384], shoe: [448, 256, 512, 320], hat: [256, 384, 384, 512], acc: [384, 384, 512, 512], neck: [384, 320, 448, 384], hand: [384, 256, 448, 320] };
const HY0 = 1.6, HH = .265; // 머리 아래 · 높이
const keys = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const a = K[i - 1], b = K[i], u = (t - a[0]) / (b[0] - a[0]), s = u * u * (3 - 2 * u); return a[1] + (b[1] - a[1]) * s; } return K[K.length - 1][1]; };
// 뼈 무게: 높이 y에 따라 두 뼈 사이를 부드럽게 나눠요
function wBand(y, bands) { for (let i = 0; i < bands.length; i++) { const [y0, y1, a, b] = bands[i]; if (y >= y0 && y <= y1) { const u = (y - y0) / (y1 - y0 || 1); return b == null ? [[a, 1]] : [[a, 1 - u], [b, u]]; } } return [[bands[bands.length - 1][2], 1]]; }
/* 표면 하나: N(둘레 칸) × K(높이 칸). fn(θ, t) → { p:[x,y,z], w:[[뼈, 무게]..] } */
function surf(N, K, fn, reg, capBot, capTop) {
  const P = [], UV = [], SI = [], SW = [], I = [];
  const [x0, y0, x1, y1] = reg;
  const put = (p, w, u, v) => { P.push(p[0], p[1], p[2]); UV.push(u, v); const s = [0, 0, 0, 0], ww = [0, 0, 0, 0]; w.slice(0, 4).forEach(([b, q], j) => { s[j] = BI[b]; ww[j] = q; }); SI.push(...s); SW.push(...ww); };
  for (let k = 0; k <= K; k++) { const t = k / K; for (let i = 0; i <= N; i++) { const th = -Math.PI + i / N * Math.PI * 2; const r = fn(th, t); put(r.p, r.w, (x0 + (x1 - x0) * i / N) / TX, 1 - (y1 - (y1 - y0) * t) / TX); } }
  const row = N + 1; for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const a = k * row + i, b = a + 1, c = a + row, d = c + 1; I.push(a, b, d, a, d, c); }
  const cap = (t, flip) => { let cx = 0, cy = 0, cz = 0; const base = (t ? K : 0) * row; for (let i = 0; i < N; i++) { cx += P[(base + i) * 3]; cy += P[(base + i) * 3 + 1]; cz += P[(base + i) * 3 + 2]; } const r = fn(0, t); const ci = P.length / 3; put([cx / N, cy / N + (t ? .004 : -.004), cz / N], r.w, (x0 + x1) / 2 / TX, 1 - (t ? y0 + 2 : y1 - 2) / TX); for (let i = 0; i < N; i++) { const a = base + i, b = base + i + 1; if (flip) I.push(ci, b, a); else I.push(ci, a, b); } };
  if (capBot) cap(0, false); if (capTop) cap(1, true);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(SW, 4)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function mergeBody(list) { const gs = list.map(g => g.toNonIndexed()); let n = 0; for (const g of gs) n += g.attributes.position.count; const A = { position: [3, Float32Array], normal: [3, Float32Array], uv: [2, Float32Array], skinIndex: [4, Uint16Array], skinWeight: [4, Float32Array] }; const out = new T.BufferGeometry();
  for (const k in A) { const [s, Ty] = A[k]; const arr = new Ty(n * s); let o = 0; for (const g of gs) { arr.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(arr, s)); } out.computeBoundingSphere(); return out; }

/* ---------- 몸 만들기 ---------- */
function buildBody(S) {
  const F = !!S.female, fat = S.fat || 0, mus = S.muscle || 0, list = [];
  const sw = S.shW || 1, hipS = S.hipW || 1, chS = S.chest || 1;
  const sh = ((F ? .205 : .235) + fat * .03 + mus * .02) * sw; // 어깨 (팔 중심 x)
  const hipW = ((F ? .192 : .178) + fat * .045) * hipS, waist = ((F ? .138 : .158) + fat * .07) * (F ? hipS * .95 : 1);
  // 몸통 (y .78 → 1.56) : 엉덩이 · 허리 · 가슴 · 어깨(삼각근이 팔 윗부분을 덮어요) · 승모근 → 목
  const RX = [[0, hipW * .8], [.09, hipW], [.22, hipW * .99], [.38, waist], [.55, (.165 + fat * .05 + mus * .012) * chS], [.72, ((F ? .175 : .198) + mus * .03 + fat * .02) * chS], [.83, sh + .045 + mus * .012], [.9, sh + .03], [.95, sh * .62], [1, .06]];
  const RZ = [[0, .1 + fat * .02], [.09, .122 + fat * .03 + (F ? .012 : 0)], [.22, .118 + fat * .04], [.38, .106 + fat * .06], [.55, .118 + fat * .055 + mus * .01], [.72, (.13 + mus * .02) * chS], [.83, .112 + mus * .01], [.9, .1], [.95, .085], [1, .055]];
  const sm = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  list.push(surf(20, 18, (th, t) => { const y = .78 + t * .78; let rx = keys(RX, t), rz = keys(RZ, t); const c = Math.cos(th), sn = Math.sin(th);
    // 살짝 각진 단면 (산안드레아스 느낌)
    const sq = (v) => Math.sign(v) * Math.pow(Math.abs(v), .78);
    let fz = 0; if (fat && c > 0) fz += fat * .075 * c * c * gs((t - .36) / .14); if (F && c > 0) fz += .05 * (S.bust || 1) * Math.max(0, c) ** 3 * gs((t - .71) / .075) * (Math.abs(sn) > .08 ? 1 : .8); if (mus && c > 0) fz += mus * .024 * c * gs((t - .73) / .07); if (c < 0 && t < .2) fz += -c * .03 * (F ? 1.6 : 1) * gs((t - .1) / .08);
    const x = sq(sn) * rx, z = sq(c) * rz + (c > 0 ? fz : c < 0 && t < .2 ? -fz : 0);
    let w = wBand(y, [[0, .93, 'hips'], [.93, 1.08, 'hips', 'spine'], [1.08, 1.17, 'spine'], [1.17, 1.3, 'spine', 'chest'], [1.3, 1.5, 'chest'], [1.5, 1.6, 'chest', 'neck']]);
    // 어깨 살은 팔 뼈를 같이 따라가고, 엉덩이 아래쪽은 허벅지를 따라가요 → 이음새 없이 한 몸
    const side = x > 0 ? 'L' : 'R'; const ka = sm((Math.abs(x) - sh * .55) / (sh * .5)) * sm((y - 1.33) / .1) * .75; const kl = sm((Math.abs(x) - .02) / .09) * sm((.9 - y) / .12) * .65;
    const add = (b, k) => { if (k <= 0) return; w = w.map(([n, q]) => [n, q * (1 - k)]); w.push([b, k]); };
    add('ua' + side, ka); add('th' + side, kl);
    return { p: [x, y, z], w }; }, REG.torso, true, false));
  // 목
  list.push(surf(10, 3, (th, t) => { const y = 1.49 + t * .13; const r = .056 + (1 - t) * .014 + fat * .014 + mus * .01; return { p: [Math.sin(th) * r, y, Math.cos(th) * r * .95 - .008], w: wBand(y, [[0, 1.52, 'chest', 'neck'], [1.52, 1.6, 'neck', 'head'], [1.6, 3, 'head']]) }; }, REG.neck, false, false));
  // 머리 (y 1.58 → 1.93) · 앞쪽에 코 · 턱 · 눈두덩
  // 머리: 턱 → 광대 → 관자 → 정수리. 앞쪽에 콧대 · 콧방울 · 눈두덩(움푹) · 눈썹뼈 · 광대 · 입술 · 턱끝을 깎아 넣어요
  const HX = [[0, .03], [.06, .05], [.16, .066], [.3, .074], [.45, .079], [.6, .083], [.72, .082], [.84, .072], [.93, .05], [1, .004]];
  const HZ = [[0, .05], [.06, .07], [.16, .085], [.3, .093], [.45, .098], [.6, .1], [.72, .098], [.84, .086], [.93, .06], [1, .004]];
  const fp = S.face || {}; const hw = (fp.w || 1) * (1 + fat * .12), hd = (fp.d || 1) * (1 + fat * .06), jaw = fp.jaw || 1, crown = fp.crown || 1;
  const HXf = t => keys(HX, t) * hw * (t < .4 ? lerp(jaw, 1, t / .4) : t > .7 ? lerp(1, crown, (t - .7) / .3) : 1), HZf = t => keys(HZ, t) * hd * (t < .3 ? lerp(.92 + jaw * .08, 1, t / .3) : 1);
  const NS = S.cast ? 34 : 26, NK = S.cast ? 30 : 22;
  list.push(surf(NS, NK, (th, t) => { const y = HY0 + t * HH; let rx = HXf(t), rz = HZf(t); const c = Math.cos(th), s = Math.sin(th), at = Math.abs(th);
    let f = 0; const nL = fp.noseLen || 1, nY = fp.noseY || 0, nt = t - nY;
    // 코: 콧대(위는 좁고 낮게) → 코끝(높게) → 아래로 쑥 들어감, 콧방울은 넓게
    const nH = nt > .6 ? 0 : nt > .41 ? lerp(.024, .006, (nt - .41) / (.19 * nL)) : nt > .35 ? .024 * (nt - .35) / .06 : 0; const nWd = (nt > .45 ? .13 : lerp(.27, .13, (nt - .35) / .1)) * (fp.noseW || 1);
    f += nH * (fp.nose || 1) * Math.max(0, 1 - (at / nWd) ** 2); if (nt > .345 && nt < .4) f += .007 * gs((at - .2 * (fp.noseW || 1)) / .06); // 콧방울
    f -= .008 * gs((at - .33) / .12) * gs((t - .565) / .045); // 눈두덩 (움푹)
    f += .008 * (fp.brow || 1) * Math.max(0, 1 - at / .85) * gs((t - .635) / .04) * (1 - .3 * gs(at / .1)); // 눈썹뼈
    f += .007 * (1 + (fp.cheek || 0)) * gs((at - .72) / .16) * gs((t - .47) / .07); // 광대
    f -= .005 * (fp.hollow || 0) * gs((at - .78) / .18) * gs((t - .32) / .07); // 볼 패임
    f += .006 * gs(at / .32) * gs((t - .295) / .025) + .005 * gs(at / .3) * gs((t - .255) / .022) - .004 * gs(at / .35) * gs((t - .275) / .012); // 윗입술 · 아랫입술 · 입 선
    f += .011 * (fp.chin || 1) * gs(at / .38) * gs((t - .1) / .05) * (F ? .6 : 1); // 턱끝
    const jawOut = (F ? .002 : .008) * jaw * gs((at - 1.25) / .3) * gs((t - .22) / .07); // 사각턱
    const ear = gs((at - Math.PI / 2) / .14) * gs((t - .52) / .085) * .022 * (fp.ear || 1); // 귀
    const flat = c > 0 ? 1 - .14 * c * c * (t > .2 && t < .78 ? 1 : 0) : 1; // 얼굴 앞은 납작하게
    return { p: [s * (rx + ear + jawOut), y, c * rz * flat + (c > 0 ? f : 0) - .004], w: [['head', 1]] }; }, REG.head, false, true));
  // 팔 (어깨 → 손끝, 손은 벙어리장갑 모양)
  const AR = [[0, .008], [.06, .014], [.13, .03], [.2, .036], [.29, .041], [.44, .05], [.55, .046], [.63, .052], [.8, .06 + mus * .014 + fat * .014], [.9, .06 + mus * .012], [.96, .05], [1, .03]];
  for (const sg of [1, -1]) { const S_ = sg > 0 ? 'L' : 'R';
    list.push(surf(10, 16, (th, t) => { const y = .82 + t * .68; let r = keys(AR, t); const hand = t < .2; const rx = hand ? r * .8 : r, rz = hand ? r * .95 : r; const x = sg * (sh - (1 - t) * .025 - (t > .86 ? (t - .86) * .12 : 0));
      const w = wBand(y, [[0, .93, 'ha' + S_], [.93, .99, 'ha' + S_, 'fa' + S_], [.99, 1.13, 'fa' + S_], [1.13, 1.23, 'fa' + S_, 'ua' + S_], [1.23, 1.4, 'ua' + S_], [1.42, 1.55, 'ua' + S_, 'chest']]);
      return { p: [x + Math.sin(th) * rx, y, Math.cos(th) * rz + (hand ? .008 : 0)], w }; }, REG.arm, true, true));
  // 다리 (엉덩이 → 발목)
    const LR = [[0, .047], [.1, .056], [.25, .068 + fat * .01 + mus * .006], [.42, .062], [.52, .07 + fat * .015], [.75, .092 + fat * .03 + (F ? .01 : 0) + mus * .008], [.9, .098 + fat * .03], [1, .088]];
    list.push(surf(12, 14, (th, t) => { const y = .06 + t * .92; const r = keys(LR, t); const x = sg * (F ? .085 : .092) * (1 + fat * .25) * hipS; const calf = Math.cos(th) < 0 && t > .2 && t < .42 ? 1.12 : 1;
      const w = wBand(y, [[0, .1, 'ft' + S_, 'sh' + S_], [.1, .42, 'sh' + S_], [.42, .52, 'sh' + S_, 'th' + S_], [.52, .86, 'th' + S_], [.86, 1.05, 'th' + S_, 'hips']]);
      return { p: [x + Math.sin(th) * r * (t > .7 ? 1.05 : 1), y, Math.cos(th) * r * calf], w }; }, REG.leg, false, true));
    // 신발 (앞으로 누운 관)
    list.push(surf(10, 6, (th, t) => { const z = -.065 + t * .27; const hw = keys([[0, .03], [.15, .048], [.55, .054], [.85, .045], [1, .015]], t), hh = keys([[0, .035], [.15, .05], [.5, .045], [.85, .03], [1, .012]], t); const y = .045 + Math.cos(th) * hh * (Math.cos(th) < 0 ? .5 : 1) + (t < .4 ? .01 : 0);
      return { p: [sg * (F ? .085 : .092) * (1 + fat * .25) * hipS + Math.sin(th) * hw, Math.max(0, y), z], w: [['ft' + S_, t < .25 ? .6 : 1], ['sh' + S_, t < .25 ? .4 : 0]] }; }, REG.shoe, true, true));
  }
  // 머리카락 · 모자 · 안경
  const HS = S.hairStyle; const hseed = (S.hair || 0) % 97 + (S.top || 0) % 13; const hl = th => { const a = Math.abs(th); return a < .5 ? .76 - (S.part ? .03 : 0) + (F ? .02 : 0) - .015 * Math.cos(th * 6 + hseed) : a < 1.05 ? .76 - (a - .5) * .05 : a < 1.35 ? .73 - (a - 1.05) * .4 : a < 1.85 ? .61 : .61 - (a - 1.85) * .18 * (HS === 'long' ? 2.2 : 1); };
  if (HS && HS !== 'bald' && HS !== 'buzz') { const thick = HS === 'side' ? .016 : HS === 'afro' ? .05 : .012;
    list.push(surf(30, 10, (th, t0) => { const tb = hl(th); const t = tb + (1 - tb) * t0; const y = HY0 + t * HH; const c = Math.cos(th), s = Math.sin(th); const k = 1 + (thick + (HS === 'side' && c > .3 ? .01 * (1 - t0) : 0)) / .085; const tuft = (HS === 'long' || F ? .0025 : .0055) * (1 + Math.sin(th * 9 + hseed) * Math.sin(t * 17 + hseed * .7)) + (t0 > .6 ? .006 * (t0 - .6) : 0); const rx = HXf(t) * k + .004 + tuft, rz = HZf(t) * k + .004 + tuft;
      return { p: [s * rx, y + (t0 > .9 ? thick * .4 : 0), c * rz - .004 + (HS === 'side' && c > 0 && t0 < .5 ? .008 : 0) + (c > .6 && t0 < .12 ? .004 : 0)], w: [['head', 1]] }; }, REG.hair, false, true));
    if (HS === 'long') list.push(surf(12, 6, (th, t) => { const y = 1.72 - t * .3; const rx = .095 - t * .01, rz = .035; return { p: [Math.sin(th) * rx, y, -.075 + Math.cos(th) * rz - t * .02], w: wBand(y, [[0, 1.56, 'chest', 'neck'], [1.56, 1.66, 'neck', 'head'], [1.66, 3, 'head']]) }; }, REG.hair, true, true));
    if (HS === 'pony') list.push(surf(8, 5, (th, t) => { const y = 1.77 - t * .24; const r = .032 * (1 - t * .5); return { p: [Math.sin(th) * r, y, -.11 - t * .03 + Math.cos(th) * r], w: [['head', 1]] }; }, REG.hair, true, true)); }
  if (S.hat === 'cap' || S.hat === 'beanie') { const t0 = S.hat === 'cap' ? .66 : .56; list.push(surf(18, 5, (th, u) => { const t = t0 + (1 - t0) * u; const y = HY0 + t * HH + .006; const k = 1.16; return { p: [Math.sin(th) * HXf(t) * k, y + (S.hat === 'beanie' ? u * .03 : 0), Math.cos(th) * HZf(t) * k - .004], w: [['head', 1]] }; }, REG.hat, false, true));
    if (S.hat === 'cap') list.push(surf(10, 2, (th, u) => { const r = u * .09; return { p: [Math.sin(th) * r * .95, HY0 + .74 * HH - u * .012, .088 + Math.max(0, Math.cos(th)) * r + .005], w: [['head', 1]] }; }, REG.hat, false, false)); }
  if (S.hat === 'fedora') { list.push(surf(14, 2, (th, u) => { const r = .11 + u * .08; return { p: [Math.sin(th) * r, HY0 + .84 * HH + (1 - u) * .01, Math.cos(th) * r * .95], w: [['head', 1]] }; }, REG.hat, false, false)); list.push(surf(14, 3, (th, u) => { const r = .1 - u * .015; return { p: [Math.sin(th) * r, HY0 + .84 * HH + u * .1, Math.cos(th) * r * .95], w: [['head', 1]] }; }, REG.hat, false, true)); }

  return mergeBody(list);
}

/* ---------- 텍스처 그리기 (얼굴 · 옷) ---------- */
const hex = c => '#' + new T.Color(c).getHexString();
const shade = (c, k) => { const o = new T.Color(c); o.multiplyScalar(k); return '#' + o.getHexString(); };
// 문신 (이레즈미 풍 소매 · 어깨): 먹선 + 비늘 + 구름 + 바람 + 바랜 색
function inkTattoo(g, x, y, w, h, seed, dense) { let sd = seed || 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.lineCap = 'round'; g.lineJoin = 'round';
  // 바탕 바람 · 물결 (옅은 먹)
  g.fillStyle = 'rgba(28,36,52,.38)'; for (let i = 0; i < 7 * dense; i++) { const cx = x + R() * w, cy = y + R() * h, r = 6 + R() * 12; g.beginPath(); for (let k = 0; k < 3; k++) g.arc(cx + k * r * .8, cy - k * 2, r * (1 - k * .18), Math.PI, 0); g.fill(); }
  // 용 몸통: 굵은 S자 띠 + 비늘
  const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push([x + w * (.5 + .38 * Math.sin(t * Math.PI * 2.2 + seed)), y + h * t]); }
  g.strokeStyle = 'rgba(15,20,28,.9)'; g.lineWidth = Math.min(w * .32, 26); g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.stroke();
  g.strokeStyle = 'rgba(120,40,35,.75)'; g.lineWidth = Math.min(w * .26, 21); g.stroke();
  g.strokeStyle = 'rgba(15,20,28,.85)'; g.lineWidth = 1.4; for (let i = 1; i < pts.length; i++) { const [px, py] = pts[i], [qx, qy] = pts[i - 1]; const ang = Math.atan2(py - qy, px - qx) + Math.PI / 2; for (let k = -1; k <= 1; k++) { const ox = Math.cos(ang) * k * 6, oy = Math.sin(ang) * k * 6; g.beginPath(); g.arc(px + ox, py + oy, 4, Math.atan2(py - qy, px - qx) - 1.2, Math.atan2(py - qy, px - qx) + 1.2); g.stroke(); } }
  // 구름 (말린 소용돌이)
  for (let i = 0; i < 5 * dense; i++) { const cx = x + R() * w, cy = y + R() * h, r = 5 + R() * 7; g.fillStyle = 'rgba(230,225,215,.35)'; g.strokeStyle = 'rgba(15,20,28,.85)'; g.lineWidth = 1.8; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.arc(cx + r * 1.2, cy + 2, r * .8, 0, 7); g.fill(); g.beginPath(); g.arc(cx, cy, r, .5, 5.8); g.stroke(); g.beginPath(); g.arc(cx, cy, r * .5, .5, 5); g.stroke(); g.beginPath(); g.arc(cx + r * 1.2, cy + 2, r * .8, -1, 4); g.stroke(); }
  // 불꽃 · 바람 획
  g.strokeStyle = 'rgba(15,20,28,.8)'; g.lineWidth = 2.2; for (let i = 0; i < 9 * dense; i++) { const sx = x + R() * w, sy = y + R() * h; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + 10 - R() * 20, sy - 8, sx + 14 - R() * 28, sy - 18); g.stroke(); }
  g.fillStyle = 'rgba(40,70,90,.16)'; g.fillRect(x, y, w, h); g.restore(); }
// 맨몸 상체 (격투기 선수): 가슴 · 복근 · 쇄골 음영, 반바지 허리 밴드
function barePaint(g, S, x, y, w, h, yT) {
  const sk = S.skin, cx = x + w * .5, m = .6 + (S.muscle || 0) * .4;
  g.fillStyle = hex(sk); g.fillRect(x, y, w, h);
  const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, 'rgba(0,0,0,.28)'); gr.addColorStop(.25, 'rgba(0,0,0,.12)'); gr.addColorStop(.5, 'rgba(255,255,255,.07)'); gr.addColorStop(.75, 'rgba(0,0,0,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  // 가슴 아래 선 · 가운데 골
  g.strokeStyle = `rgba(60,25,10,${.22 * m})`; g.lineWidth = 3.5;
  for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(cx, yT(.66)); g.quadraticCurveTo(cx + sd * w * .1, yT(.6), cx + sd * w * .17, yT(.68)); g.stroke(); }
  g.lineWidth = 2; g.beginPath(); g.moveTo(cx, yT(.9)); g.lineTo(cx, yT(.3)); g.stroke();
  // 복근 (가로 마디)
  g.lineWidth = 2; g.strokeStyle = `rgba(60,25,10,${.16 * m})`;
  for (const t of [.52, .43, .34]) for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(cx + sd * 3, yT(t)); g.quadraticCurveTo(cx + sd * w * .04, yT(t + .015), cx + sd * w * .075, yT(t - .005)); g.stroke(); }
  // 복근 옆선 · 쇄골
  for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(cx + sd * w * .085, yT(.58)); g.quadraticCurveTo(cx + sd * w * .095, yT(.4), cx + sd * w * .07, yT(.2)); g.stroke(); g.beginPath(); g.moveTo(cx + sd * w * .02, yT(.95)); g.quadraticCurveTo(cx + sd * w * .08, yT(.93), cx + sd * w * .14, yT(.95)); g.stroke(); }
  // 가슴 하이라이트 · 유두
  g.fillStyle = 'rgba(255,255,255,.06)'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(cx + sd * w * .09, yT(.75), w * .07, h * .09, 0, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(90,40,30,.45)'; for (const sd of [-1, 1]) { g.beginPath(); g.arc(cx + sd * w * .1, yT(.7), 2.4, 0, 7); g.fill(); }
  // 등: 척추 골 · 날개뼈
  g.strokeStyle = 'rgba(60,25,10,.14)'; g.lineWidth = 2.5; for (const ex of [x, x + w]) { g.beginPath(); g.moveTo(ex, yT(.92)); g.lineTo(ex, yT(.2)); g.stroke(); }
  for (const bx of [x + w * .06, x + w * .94]) { g.beginPath(); g.ellipse(bx, yT(.74), w * .05, h * .12, 0, 0, 7); g.stroke(); }
  if (S.tattoo) inkTattoo(g, cx + w * .12, yT(.85), w * .12, h * .25, 7, .5);
  // 반바지 허리 밴드
  g.fillStyle = hex(S.pants); g.fillRect(x, yT(.15), w, h * .15); g.fillStyle = S.trimC || '#ffffff'; g.fillRect(x, yT(.15), w, h * .025);
  for (let i = 0; i < 500; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.04)'; g.fillRect(x + Math.random() * w, y + Math.random() * h, 1.5, 1.5); }
}
function jerseyPaint(g, S, x, y, w, h, yT) { // 농구 저지: 둥근 목 · 깊은 겨드랑이, 테두리, 옆구리 줄, 앞뒤 등번호
  const tc = S.trimC || '#ffffff', skin = hex(S.skin); g.fillStyle = hex(S.top); g.fillRect(x, y, w, yT(.8) - y);
  const holes = [[x + w * .25, yT(.92), w * .1, h * .25], [x + w * .75, yT(.92), w * .1, h * .25], [x + w * .5, yT(1.01), w * .085, h * .1], [x, yT(1.01), w * .065, h * .055], [x + w, yT(1.01), w * .065, h * .055]];
  g.fillStyle = skin; for (const [cx, cy, rx, ry] of holes) { g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = tc; g.lineWidth = 4; for (const [cx, cy, rx, ry] of holes) { g.beginPath(); g.ellipse(cx, cy, rx + 2, ry + 2, 0, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = tc; for (const sx of [.25, .75]) g.fillRect(x + w * sx - 3, yT(.64), 6, yT(.14) - yT(.64));
  g.fillStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < 260; i++) g.fillRect(x + Math.random() * w, yT(.85) + Math.random() * (yT(.14) - yT(.85)), 2, 2); // 메시 구멍
  if (S.print != null && S.print !== '') { const num = String(S.print); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const draw = (cx, cy, sz) => { g.font = `900 ${sz}px 'Arial Black','Helvetica Neue',Arial,sans-serif`; g.lineWidth = 5; g.strokeStyle = S.numEdge || 'rgba(0,0,0,.55)'; g.strokeText(num, cx, cy); g.fillStyle = S.printC || tc; g.fillText(num, cx, cy); };
    draw(x + w * .5, yT(.56), 38); draw(x, yT(.58), 46); draw(x + w, yT(.58), 46); } }
function paintBody(S, size) {
  const cvs = document.createElement('canvas'); cvs.width = cvs.height = size; const g = cvs.getContext('2d'); g.scale(size / TX, size / TX);
  const skin = S.skin, F = !!S.female;
  const R = (r, f) => { g.save(); g.beginPath(); g.rect(r[0], r[1], r[2] - r[0], r[3] - r[1]); g.clip(); f(r[0], r[1], r[2] - r[0], r[3] - r[1]); g.restore(); };
  // 둘레 음영: 가운데(앞)는 밝고 옆 · 뒤는 어둡게
  const wrapShade = (x, y, w, h, k) => { const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, `rgba(0,0,0,${.3 * k})`); gr.addColorStop(.25, `rgba(0,0,0,${.18 * k})`); gr.addColorStop(.5, 'rgba(255,255,255,.06)'); gr.addColorStop(.75, `rgba(0,0,0,${.18 * k})`); gr.addColorStop(1, `rgba(0,0,0,${.3 * k})`); g.fillStyle = gr; g.fillRect(x, y, w, h); };
  const noise = (x, y, w, h, a, n) => { for (let i = 0; i < (n || 600); i++) { g.fillStyle = Math.random() < .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; g.fillRect(x + Math.random() * w, y + Math.random() * h, 1.5, 1.5); } };
  const folds = (x, y, w, h, n, a) => { g.strokeStyle = `rgba(0,0,0,${a || .14})`; g.lineWidth = 2; for (let i = 0; i < n; i++) { const fx = x + Math.random() * w, fy = y + Math.random() * h; g.beginPath(); g.moveTo(fx, fy); g.quadraticCurveTo(fx + rnd(-10, 10), fy + rnd(4, 12), fx + rnd(-14, 14), fy + rnd(10, 26)); g.stroke(); } };
  const ts = S.topStyle, top = S.top, pants = S.pants;
  // ---- 몸통 ----
  R(REG.torso, (x, y, w, h) => { g.fillStyle = hex(top); g.fillRect(x, y, w, h);
    const yT = v => y + h - v * h; // t → 화면 y
    if (ts === 'bare') { barePaint(g, S, x, y, w, h, yT); return; }
    if (ts === 'tank' || ts === 'jersey') { g.fillStyle = hex(skin); g.fillRect(x, y, w, yT(.86) - y); // 어깨 위는 살
      // 겨드랑이 (옆) 과 앞 · 뒤 파인 곳
      for (const cx of [x + w * .25, x + w * .75]) { g.beginPath(); g.ellipse(cx, yT(.86), w * .09, h * .2, 0, 0, Math.PI * 2); g.fill(); }
      g.beginPath(); g.ellipse(x + w * .5, yT(.94), w * .1, h * .13, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(x, yT(.94), w * .08, h * .1, 0, 0, Math.PI * 2); g.ellipse(x + w, yT(.94), w * .08, h * .1, 0, 0, Math.PI * 2); g.fill();
      if (S.tattoo) { inkTattoo(g, x, y, w * .22, yT(.8) - y, 3, .6); inkTattoo(g, x + w * .78, y, w * .22, yT(.8) - y, 5, .6); inkTattoo(g, x + w * .4, y, w * .2, yT(.9) - y, 9, .4); }
      g.fillStyle = hex(top); for (const sx of [.36, .64, .1, .9]) g.fillRect(x + w * sx - 4, y, 8, yT(.84) - y);
      if (ts === 'tank') { g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 1; for (let i = 0; i < w; i += 4) { g.beginPath(); g.moveTo(x + i, yT(.85)); g.lineTo(x + i, yT(.12)); g.stroke(); } } // 골지
      if (ts === 'jersey') jerseyPaint(g, S, x, y, w, h, yT);
      if (S.dirty) { g.fillStyle = 'rgba(120,90,50,.18)'; g.fillRect(x + w * .35, yT(.5), w * .3, h * .2); } }
    else { folds(x, yT(.85), w, h * .6, 22, .12); }
    if (ts === 'tee' || ts === 'long' || ts === 'school' || ts === 'hoodie') { g.fillStyle = shade(top, .7); g.beginPath(); g.ellipse(x + w * .5, yT(.985), w * .11, h * .06, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = hex(skin); g.beginPath(); g.ellipse(x + w * .5, yT(.99), w * .085, h * .045, 0, 0, Math.PI * 2); g.fill();
      if (S.print) { g.fillStyle = S.printC || 'rgba(255,255,255,.85)'; g.font = "900 22px 'Black Han Sans',sans-serif"; g.textAlign = 'center'; g.fillText(S.print, x + w * .5, yT(.66)); } }
    if (ts === 'hoodie') { g.fillStyle = shade(top, .78); g.fillRect(x + w * .38, yT(.42), w * .24, h * .16); g.strokeStyle = shade(top, .6); g.lineWidth = 2; g.strokeRect(x + w * .38, yT(.42), w * .24, h * .16); g.strokeStyle = '#eee'; g.beginPath(); g.moveTo(x + w * .47, yT(.95)); g.lineTo(x + w * .46, yT(.78)); g.moveTo(x + w * .53, yT(.95)); g.lineTo(x + w * .54, yT(.78)); g.stroke(); g.fillStyle = shade(top, .8); g.fillRect(x, yT(1), w * .3, h * .06); g.fillRect(x + w * .7, yT(1), w * .3, h * .06); }
    if (ts === 'jacket' || ts === 'suit') { const inner = ts === 'suit' ? '#f2f2f2' : hex(S.inner || 0x2b2b2b); g.fillStyle = inner; g.beginPath(); g.moveTo(x + w * .43, yT(1)); g.lineTo(x + w * .57, yT(1)); g.lineTo(x + w * (ts === 'suit' ? .52 : .55), yT(ts === 'suit' ? .62 : .2)); g.lineTo(x + w * (ts === 'suit' ? .48 : .45), yT(ts === 'suit' ? .62 : .2)); g.closePath(); g.fill();
      g.strokeStyle = shade(top, .55); g.lineWidth = 3; g.beginPath(); g.moveTo(x + w * .42, yT(.98)); g.lineTo(x + w * .47, yT(.7)); g.moveTo(x + w * .58, yT(.98)); g.lineTo(x + w * .53, yT(.7)); g.stroke(); // 깃
      if (ts === 'suit') { g.fillStyle = hex(S.tie || 0x8a1c1c); g.beginPath(); g.moveTo(x + w * .49, yT(.96)); g.lineTo(x + w * .51, yT(.96)); g.lineTo(x + w * .515, yT(.6)); g.lineTo(x + w * .5, yT(.55)); g.lineTo(x + w * .485, yT(.6)); g.fill(); g.fillStyle = '#111'; for (const v of [.5, .38]) { g.beginPath(); g.arc(x + w * .52, yT(v), 2.5, 0, 7); g.fill(); } }
      else { g.strokeStyle = '#999'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + w * .55, yT(.95)); g.lineTo(x + w * .55, yT(.18)); g.stroke(); if (S.leather) { g.fillStyle = 'rgba(255,255,255,.12)'; for (const sx of [.33, .67]) g.fillRect(x + w * sx - 4, yT(.85), 8, h * .5); } } }
    if (ts === 'school') { g.fillStyle = '#c0392b'; for (const sx of [.4, .6]) g.fillRect(x + w * sx - 4, yT(.95), 8, h * .45); g.fillStyle = '#a93226'; g.fillRect(x + w * .05, yT(.85), w * .2, h * .4); g.fillRect(x + w * .75, yT(.85), w * .2, h * .4); }
    if (ts === 'shirt') { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + w * .5, yT(.97)); g.lineTo(x + w * .5, yT(.15)); g.stroke(); g.fillStyle = '#eee'; for (let v = .3; v < .95; v += .12) { g.beginPath(); g.arc(x + w * .5 + 3, yT(v), 2, 0, 7); g.fill(); } g.fillStyle = shade(top, .85); g.beginPath(); g.moveTo(x + w * .42, yT(1)); g.lineTo(x + w * .5, yT(.92)); g.lineTo(x + w * .58, yT(1)); g.fill(); if (S.check) { g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 3; for (let i = 0; i < w; i += 14) { g.beginPath(); g.moveTo(x + i, y); g.lineTo(x + i, y + h); g.stroke(); } for (let i = 0; i < h; i += 14) { g.beginPath(); g.moveTo(x, y + i); g.lineTo(x + w, y + i); g.stroke(); } } }
    // 아래쪽은 바지 · 허리띠 (원피스는 그대로)
    if (ts === 'jersey') { g.fillStyle = hex(pants); g.fillRect(x, yT(.13), w, h * .13); g.fillStyle = S.trimC || '#fff'; g.fillRect(x, yT(.13), w, h * .018); }
    else if (ts !== 'dress') { g.fillStyle = hex(pants); g.fillRect(x, yT(.16), w, h * .16); g.fillStyle = '#1b130d'; g.fillRect(x, yT(.19), w, h * .035); g.fillStyle = '#c9b27a'; g.fillRect(x + w * .48, yT(.19), w * .04, h * .035); if (S.tucked === false || ts === 'hoodie' || ts === 'tee' && !S.tucked) { g.fillStyle = hex(top); g.fillRect(x, yT(.21), w, h * .05); } }
    wrapShade(x, y, w, h, 1); noise(x, y, w, h, .05, 900);
    // 가슴 · 배 근육 그림자 (러닝셔츠 · 근육형)
    if (S.muscle && ts === 'tank') { g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 3; g.beginPath(); g.arc(x + w * .5, yT(.7), w * .1, .2, Math.PI - .2); g.stroke(); }
  });
  // ---- 팔 ---- (아래 0 = 손끝, 1 = 어깨)
  R(REG.arm, (x, y, w, h) => { const yT = v => y + h - v * h; g.fillStyle = hex(skin); g.fillRect(x, y, w, h);
    const sleeveTo = ts === 'tank' || ts === 'jersey' || ts === 'bare' ? 1.1 : ['long', 'jacket', 'suit', 'hoodie', 'shirt'].includes(ts) ? .22 : ts === 'dress' ? .92 : .64;
    if (sleeveTo < 1) { g.fillStyle = hex(top); g.fillRect(x, y, w, yT(sleeveTo) - y); g.fillStyle = shade(top, .75); g.fillRect(x, yT(sleeveTo) - 4, w, 4); folds(x, y, w, yT(sleeveTo) - y, 10, .12); if (ts === 'suit' || ts === 'shirt' && S.cuff) { g.fillStyle = '#f2f2f2'; g.fillRect(x, yT(sleeveTo), w, 6); } }
    if (S.armSleeve) { g.fillStyle = S.armSleeve; g.fillRect(x, yT(.93), w, yT(.19) - yT(.93)); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, yT(.93), w, 3); }
    if (S.wrist) { g.fillStyle = S.wrist; g.fillRect(x, yT(.21), w, h * .045); }
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, yT(.08), w, h * .08); // 손가락 사이
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1; for (const sx of [.42, .5, .58]) { g.beginPath(); g.moveTo(x + w * sx, yT(.0)); g.lineTo(x + w * sx, yT(.09)); g.stroke(); }
    if (S.tattoo === 'sleeve') inkTattoo(g, x, yT(sleeveTo < 1 ? sleeveTo : 1.02), w, yT(.14) - yT(sleeveTo < 1 ? sleeveTo : 1.02), 11, 1.6); else if (S.tattoo) { g.fillStyle = 'rgba(20,40,60,.55)'; g.font = "900 18px serif"; g.fillText('龍', x + w * .28, yT(.75)); }
    wrapShade(x, y, w, h, .8); noise(x, y, w, h, .04, 300); });
  R(REG.hand, (x, y, w, h) => { g.fillStyle = hex(skin); g.fillRect(x, y, w, h); });
  R(REG.neck, (x, y, w, h) => { g.fillStyle = shade(skin, .92); g.fillRect(x, y, w, h); if (S.tattoo === 'sleeve') inkTattoo(g, x + w * .62, y + h * .2, w * .2, h * .8, 13, .3); if (S.chain) { g.fillStyle = '#d9b44a'; for (let i = 0; i < w; i += 3) { g.beginPath(); g.arc(x + i, y + h * .88 + Math.sin(i / w * Math.PI) * 3, 1.4, 0, 7); g.fill(); } } if (ts === 'suit' || ts === 'shirt') { g.fillStyle = '#f2f2f2'; g.fillRect(x, y + h * .65, w, h * .35); } });
  // ---- 다리 ---- (0 = 발목, 1 = 엉덩이)
  R(REG.leg, (x, y, w, h) => { const yT = v => y + h - v * h; const jeans = S.jeans !== false && [0x2b3a55, 0x334466, 0x4a6e8a, 0x3d5a80].includes(pants);
    if (ts === 'dress') { g.fillStyle = hex(skin); g.fillRect(x, y, w, h); g.fillStyle = hex(top); g.fillRect(x, y, w, yT(.55) - y); }
    else if (S.shorts) { const lo = S.bshorts ? .44 : S.fightShorts ? .6 : .58; g.fillStyle = hex(skin); g.fillRect(x, y, w, h); if (S.socks) { g.fillStyle = S.socks; g.fillRect(x, yT(.2), w, h * .2); } g.fillStyle = hex(pants); g.fillRect(x, y, w, yT(lo) - y);
      if (S.fightShorts) { g.fillStyle = S.trimC || '#fff'; g.fillRect(x + w * .75 - 5, y, 10, yT(lo) - y); g.fillRect(x, yT(lo) - 4, w, 4); g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.moveTo(x + w * .75, yT(lo)); g.lineTo(x + w * .75 - 12, yT(lo) - 26); g.lineTo(x + w * .75 + 12, yT(lo) - 26); g.fill(); }
      if (S.bshorts) { g.fillStyle = S.trimC || '#fff'; for (const sx of [.25, .75]) g.fillRect(x + w * sx - 4, y, 8, yT(lo) - y); g.fillRect(x, yT(lo) - 5, w, 5); g.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < 6; i++) g.fillRect(x + Math.random() * w, yT(lo + .1), 2, h * .25); } }
    else { g.fillStyle = hex(pants); g.fillRect(x, y, w, h); if (jeans) { noise(x, y, w, h, .07, 1400); g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.ellipse(x + w * .5, yT(.5), w * .14, h * .12, 0, 0, 7); g.fill(); g.ellipse(x + w * .5, yT(.78), w * .16, h * .14, 0, 0, 7); g.fill(); g.strokeStyle = '#c9a24a'; g.setLineDash([3, 3]); g.lineWidth = 1.2; for (const sx of [.25, .75]) { g.beginPath(); g.moveTo(x + w * sx, y); g.lineTo(x + w * sx, y + h); g.stroke(); } g.setLineDash([]); }
      folds(x, yT(.6), w, h * .15, 8, .15); g.fillStyle = shade(pants, .7); g.fillRect(x, yT(.04), w, h * .04); if (S.slacks) { g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + w * .5, y); g.lineTo(x + w * .5, y + h); g.stroke(); } }
    wrapShade(x, y, w, h, .9); });
  // ---- 신발 ----
  R(REG.shoe, (x, y, w, h) => { if (S.barefoot) { g.fillStyle = hex(S.skin); g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, y + h * .8, w, h * .2); g.strokeStyle = 'rgba(60,30,20,.25)'; g.lineWidth = 1; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x + w * (.38 + i * .05), y); g.lineTo(x + w * (.38 + i * .05), y + h * .3); g.stroke(); } return; } g.fillStyle = hex(S.shoes); g.fillRect(x, y, w, h); g.fillStyle = S.shoes === 0xeeeeee || S.sneaker ? '#ffffff' : '#0c0c0c'; g.fillRect(x, y + h * .75, w, h * .25); if (S.sneaker) { g.strokeStyle = S.sneakerC || '#c0392b'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + w * .2, y + h * .45); g.lineTo(x + w * .8, y + h * .6); g.stroke(); } wrapShade(x, y, w, h, .6); });
  // ---- 머리 (얼굴) ---- 0 = 목, 1 = 정수리, 가운데(x+128) = 앞
  R(REG.head, (x, y, w, h) => { const yT = v => y + h - v * h, cx = x + w / 2; g.fillStyle = hex(skin); g.fillRect(x, y, w, h);
    // 볼 · 턱 음영
    const gr = g.createRadialGradient(cx, yT(.5), 10, cx, yT(.5), w * .32); gr.addColorStop(0, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, yT(.12), w, h * .12); // 턱 밑
    // 사실적인 얼굴 음영: 관자놀이 · 턱선 · 눈두덩 · 코 옆 그림자 · 콧대 하이라이트 · 광대 · 팔자 주름 · 모공
    { const fp0 = S.face || {}; const eyY0 = .56 + (fp0.eyeY || 0), eg0 = 15 * (fp0.eyeGap || 1);
      for (const s2 of [-1, 1]) { const jx = cx + s2 * w * .2; const jg = g.createLinearGradient(cx + s2 * w * .1, 0, jx, 0); jg.addColorStop(0, 'rgba(0,0,0,0)'); jg.addColorStop(1, 'rgba(40,20,10,.22)'); g.fillStyle = jg; g.fillRect(Math.min(cx + s2 * w * .1, jx), yT(.75), Math.abs(jx - cx - s2 * w * .1), h * .62);
        const so = g.createRadialGradient(cx + s2 * eg0, yT(eyY0) - 1, 2, cx + s2 * eg0, yT(eyY0) - 1, 16); so.addColorStop(0, 'rgba(60,30,20,.26)'); so.addColorStop(1, 'rgba(60,30,20,0)'); g.fillStyle = so; g.fillRect(cx + s2 * eg0 - 17, yT(eyY0) - 17, 34, 34);
        const ck = g.createRadialGradient(cx + s2 * 22, yT(.45), 1, cx + s2 * 22, yT(.45), 13); ck.addColorStop(0, 'rgba(255,240,225,.16)'); ck.addColorStop(1, 'rgba(255,240,225,0)'); g.fillStyle = ck; g.fillRect(cx + s2 * 22 - 14, yT(.45) - 14, 28, 28);
        const ns = g.createLinearGradient(cx + s2 * 3, 0, cx + s2 * 9, 0); ns.addColorStop(0, 'rgba(70,35,20,0)'); ns.addColorStop(1, 'rgba(70,35,20,.2)'); g.fillStyle = ns; g.fillRect(Math.min(cx + s2 * 3, cx + s2 * 9), yT(.56), 6, h * .18);
        g.strokeStyle = 'rgba(80,40,25,.16)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx + s2 * 8, yT(.38)); g.quadraticCurveTo(cx + s2 * 14, yT(.3), cx + s2 * 12, yT(.24)); g.stroke(); }
      const br = g.createLinearGradient(cx - 2, 0, cx + 2, 0); br.addColorStop(0, 'rgba(255,245,235,0)'); br.addColorStop(.5, 'rgba(255,245,235,.25)'); br.addColorStop(1, 'rgba(255,245,235,0)'); g.fillStyle = br; g.fillRect(cx - 2.5, yT(.58), 5, h * .17);
      g.fillStyle = 'rgba(255,245,235,.18)'; g.beginPath(); g.ellipse(cx, yT(.405), 3.5, 2.5, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,245,235,.1)'; g.beginPath(); g.ellipse(cx, yT(.7), 16, 6, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(70,35,20,.14)'; g.fillRect(cx - 1.6, yT(.33), 3.2, h * .035); g.fillStyle = 'rgba(70,35,20,.16)'; g.beginPath(); g.ellipse(cx, yT(.225), 6, 2, 0, 0, 7); g.fill();
      for (let i = 0; i < 700; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(90,50,30,.06)' : 'rgba(255,240,230,.05)'; g.fillRect(x + Math.random() * w, y + Math.random() * h, 1.2, 1.2); } }
    // 귀 (옆, θ = ±90° → x ± w/4)
    for (const ex of [cx - w / 4, cx + w / 4]) { g.fillStyle = shade(skin, .82); g.beginPath(); g.ellipse(ex, yT(.52), 8, 16, 0, 0, 7); g.fill(); g.strokeStyle = shade(skin, .6); g.lineWidth = 2; g.beginPath(); g.ellipse(ex, yT(.52), 4, 10, 0, 0, 7); g.stroke(); }
    // 수염 자국 · 수염
    const hairC = hex(S.hair); if (!F && S.stubble !== false) { g.fillStyle = 'rgba(40,40,50,.14)'; g.beginPath(); g.ellipse(cx, yT(.2), w * .2, h * .13, 0, 0, 7); g.fill(); }
    const hairs = (ex, ey, rx, ry, n, a) => { g.strokeStyle = hairC; g.lineWidth = 1.3; g.globalAlpha = a; for (let i = 0; i < n; i++) { const an = Math.random() * 7, rr = Math.sqrt(Math.random()); const px = ex + Math.cos(an) * rx * rr, py = ey + Math.sin(an) * ry * rr; g.beginPath(); g.moveTo(px, py); g.lineTo(px + rnd(-1, 1), py + rnd(1.5, 3)); g.stroke(); } g.globalAlpha = 1; };
    if (S.beard === 'goatee' || S.beard === 'full') hairs(cx, yT(.17), S.beard === 'full' ? w * .21 : w * .055, h * (S.beard === 'full' ? .11 : .07), S.beard === 'full' ? 700 : 260, .75);
    if (S.beard === 'mustache' || S.beard === 'goatee' || S.beard === 'full') hairs(cx, yT(.318), w * .065, 3.5, 160, .85);
    // 입
    const fp = S.face || {}; const lw = w * .055 * (fp.lipW || 1), lt = (F ? 4.2 : 3) * (fp.lipT || 1), my = yT(.27 + (fp.mouthY || 0));
    g.fillStyle = F ? (S.lip || '#b5484f') : shade(skin, .62); g.beginPath(); g.ellipse(cx, my, lw, lt, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(cx, my + lt * .45, lw * .6, lt * .35, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(60,20,20,.75)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx - lw, my); g.quadraticCurveTo(cx, my + (S.frown ? -2 : fp.smile ? 3 : 1.2), cx + lw, my); g.stroke();
    if (fp.mole) { g.fillStyle = 'rgba(50,30,20,.8)'; g.beginPath(); g.arc(cx + fp.mole * 22, yT(.34), 1.8, 0, 7); g.fill(); }
    if (fp.freckle) { g.fillStyle = 'rgba(120,70,40,.35)'; for (let i = 0; i < 40; i++) { const s2 = Math.random() < .5 ? -1 : 1; g.beginPath(); g.arc(cx + s2 * rnd(8, 30), yT(rnd(.4, .5)), rnd(.8, 1.6), 0, 7); g.fill(); } }
    // 코 (그림자)
    const nwp = (fp.noseW || 1); g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.moveTo(cx - 4 * nwp, yT(.5)); g.lineTo(cx - 9 * nwp, yT(.36)); g.lineTo(cx + 9 * nwp, yT(.36)); g.lineTo(cx + 4 * nwp, yT(.5)); g.fill(); g.fillStyle = 'rgba(60,25,20,.55)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 5 * nwp, yT(.365), 2.6 * nwp, 1.6, 0, 0, 7); g.fill(); }
    // 눈 (흰자 · 눈동자 · 윗꺼풀)
    const eg = 15 * (fp.eyeGap || 1), ew = 7.5 * (fp.eyeS || 1), eh = 3.4 * (fp.eyeH || 1), eyY = .56 + (fp.eyeY || 0), tilt = (fp.eyeTilt || 0);
    if (S.makeup) { g.fillStyle = S.makeup; g.globalAlpha = .35; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * eg, yT(eyY) - 3, ew * 1.1, eh * 1.6, 0, Math.PI, Math.PI * 2); g.fill(); } g.globalAlpha = 1; }
    for (const s of [-1, 1]) { const ex = cx + s * eg, ey = yT(eyY); g.fillStyle = '#f4efe6'; g.beginPath(); g.ellipse(ex, ey, ew, eh, s * tilt, 0, 7); g.fill(); g.fillStyle = S.eye || '#2a1a10'; g.beginPath(); g.arc(ex + s * -.6, ey + .3, 2.9 * Math.min(1.15, fp.eyeH || 1), 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(ex + s * -.6, ey + .3, 1.3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(ex + s * -.6 + 1, ey - 1, 1.2, 1.2);
      g.strokeStyle = 'rgba(20,10,5,.9)'; g.lineWidth = (F ? 2.6 : 1.8) * (fp.lid || 1); g.beginPath(); g.ellipse(ex, ey, ew, eh, s * tilt, Math.PI, Math.PI * 2); g.stroke(); if (fp.dbl) { g.strokeStyle = 'rgba(60,30,20,.35)'; g.lineWidth = 1; g.beginPath(); g.ellipse(ex, ey - 1.5, ew * .9, eh * 1.2, s * tilt, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(ex - 7, ey + 6); g.quadraticCurveTo(ex, ey + 8, ex + 7, ey + 5); g.stroke();
      // 눈썹
      const by = yT(.635 + (fp.eyeY || 0) + (fp.browY || 0)), ba = (S.angry ? 3 : 0) + (fp.browA || 0) * 3; g.strokeStyle = S.hairStyle === 'bald' ? 'rgba(40,30,20,.7)' : hairC; g.lineWidth = (F ? 2.5 : 4) * (fp.browT || 1); g.lineCap = 'round'; g.beginPath(); g.moveTo(ex - s * 8.5 * (fp.eyeS || 1), by - ba * .3); g.quadraticCurveTo(ex, by - 2.5 * (fp.browArch || 1), ex + s * 9 * (fp.eyeS || 1), by + ba); g.stroke(); }
    if (F) { g.fillStyle = 'rgba(220,90,90,.13)'; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * 26, yT(.42), 10, 0, 7); g.fill(); } }
    if (S.old) { g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 1.2; for (const v of [.72, .76]) { g.beginPath(); g.moveTo(cx - 20, yT(v)); g.quadraticCurveTo(cx, yT(v) - 2, cx + 20, yT(v)); g.stroke(); } for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 12, yT(.4)); g.quadraticCurveTo(cx + s * 17, yT(.32), cx + s * 14, yT(.24)); g.stroke(); } }
    if (S.scar) { g.strokeStyle = 'rgba(120,40,40,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + 22, yT(.66)); g.lineTo(cx + 15, yT(.46)); g.stroke(); }
    // 머리카락 선 (앞이마 위 · 옆 · 뒤통수) — 짧은 머리는 텍스처만으로
    if (S.hairStyle !== 'bald') { const buzz = S.hairStyle === 'buzz'; g.fillStyle = hairC; g.globalAlpha = buzz ? .82 : 1; g.beginPath(); g.moveTo(x, yT(.42)); g.lineTo(x + w * .18, yT(.4)); g.lineTo(x + w * .3, yT(.62)); g.quadraticCurveTo(cx - 24, yT(.8), cx, yT(.79)); g.quadraticCurveTo(cx + 24, yT(.8), x + w * .7, yT(.62)); g.lineTo(x + w * .82, yT(.4)); g.lineTo(x + w, yT(.42)); g.lineTo(x + w, y); g.lineTo(x, y); g.closePath(); g.fill(); g.globalAlpha = 1; noise(x, y, w, yT(.62) - y, buzz ? .12 : .08, buzz ? 900 : 400); }
    else { g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.ellipse(cx, yT(.88), 30, 12, 0, 0, 7); g.fill(); }
  });
  // 머리카락 · 모자 · 안경 영역
  R(REG.hair, (x, y, w, h) => { g.fillStyle = hex(S.hair); g.fillRect(x, y, w, h); { const hc = new T.Color(S.hair); for (let i = 0; i < 900; i++) { const sx = x + Math.random() * w, sy = y + Math.random() * h; const L = rnd(4, 12); const lt = Math.random() < .5; g.strokeStyle = lt ? `rgba(255,255,255,${.05 + hc.r * .1})` : 'rgba(0,0,0,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + rnd(-1.5, 1.5), sy + L); g.stroke(); } } g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1.5; for (let i = 0; i < 70; i++) { const sx = x + Math.random() * w; g.beginPath(); g.moveTo(sx, y + Math.random() * h * .3); g.lineTo(sx + rnd(-4, 4), y + h * rnd(.5, 1)); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 30; i++) { const sx = x + Math.random() * w; g.beginPath(); g.moveTo(sx, y + h * .2); g.lineTo(sx + rnd(-3, 3), y + h * .7); g.stroke(); } });
  R(REG.hat, (x, y, w, h) => { g.fillStyle = hex(S.hatC || 0x1d3557); g.fillRect(x, y, w, h); if (S.hat === 'cap' && S.capText) { g.fillStyle = '#fff'; g.font = "900 20px 'Black Han Sans',sans-serif"; g.textAlign = 'center'; g.fillText(S.capText, x + w / 2, y + h * .55); } wrapShade(x, y, w, h, .5); });
  R(REG.acc, (x, y, w, h) => { g.fillStyle = S.glasses === true ? '#080808' : hex(S.glasses || 0x222222); g.fillRect(x, y, w, h); });
  const t = new T.CanvasTexture(cvs); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
}

/* ---------- makeChar: 뼈대 + 몸 + 텍스처 ---------- */
const BODY_CACHE = new Map();
/* ---------- 손 (손바닥 · 손가락 4개 · 엄지) — 편 손 / 쥔 주먹, 손목 뼈에 붙여요 ---------- */
const HANDG = {}, SKINM = {};
function handGeo(kind, s) { const k = kind + s; if (HANDG[k]) return HANDG[k]; const P = []; const add = (g) => P.push(g);
  const ell = (rx, ry, rz, x, y, z, rot) => { const g = new T.SphereGeometry(1, 10, 8); g.scale(rx, ry, rz); if (rot) g.rotateX(rot); g.translate(x, y, z); return g; };
  const cap = (r, L, x, y, z, rx, rz) => { const g = new T.CylinderGeometry(r, r * .92, L, 7, 1); g.translate(0, -L / 2, 0); const tip = new T.SphereGeometry(r * .92, 7, 5); tip.translate(0, -L, 0); const m = mergeGeos([g, tip]); m.rotateX(rx || 0); m.rotateZ(rz || 0); m.translate(x, y, z); return m; };
  if (kind === 'open') { add(ell(.041, .05, .017, 0, -.052, .004)); // 손바닥
    [[-.027, .062, -.06], [-.009, .07, -.02], [.009, .068, .02], [.026, .056, .07]].forEach(([fx, L, spread], i) => { const x = fx * s; add(cap(.0098 - i * .0004, L * .55, x, -.095, .006, -.25, spread * s)); add(cap(.009 - i * .0004, L * .48, x + Math.sin(spread * s) * -L * .5, -.095 - L * .5, .006 + L * .14, -.75, spread * s)); });
    add(cap(.012, .045, -.036 * s, -.03, .018, -.5, -.55 * s)); add(cap(.011, .035, -.058 * s, -.064, .036, -.9, -.25 * s)); } // 엄지
  else { add(ell(.044, .046, .03, 0, -.05, .006)); // 주먹: 손바닥 + 말아쥔 손가락 + 마디 + 엄지
    add(ell(.044, .022, .028, 0, -.088, .018)); for (let i = 0; i < 4; i++) add(ell(.0115, .012, .013, (-.03 + i * .02) * s, -.092, .044));
    for (let i = 0; i < 4; i++) add(ell(.0105, .011, .012, (-.03 + i * .02) * s, -.108, .028)); add(cap(.0115, .05, -.038 * s, -.06, .036, Math.PI / 2 - .15, -.4 * s)); }
  const m = mergeGeos(P.map(g => g.index ? g.toNonIndexed() : g)); m.computeVertexNormals(); return HANDG[k] = m; }
function skinMat(hex) { return SKINM[hex] || (SKINM[hex] = new T.MeshLambertMaterial({ color: new T.Color(hex).convertSRGBToLinear() })); }
function soleGeo(F, sneaker) { const k = 'sole' + F + sneaker; if (HANDG[k]) return HANDG[k]; const w = F ? .088 : .1; const b = new T.BoxGeometry(w, .018, .26, 2, 1, 4); const p = b.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), x = p.getX(i); const nz = (z + .14) / .28; const taper = nz > .8 ? 1 - (nz - .8) * 1.6 : nz < .12 ? .86 + nz : 1; p.setX(i, x * taper); if (nz > .9 && p.getY(i) > 0) p.setY(i, p.getY(i) + .008); } b.computeVertexNormals(); b.translate(0, -.036, .072); return HANDG[k] = b; }
function bodyKey(S) { return JSON.stringify(S); }
function makeChar(spec) {
  const S = Object.assign({ skin: pick(SKIN), hair: pick(HAIRC), hairStyle: 'short', top: pick(CLOTH), topStyle: 'tee', pants: pick(PANTS), shoes: 0x1c1c1c, fat: 0, h: 1 }, spec || {});
  let B = spec && spec.pool != null ? BODY_CACHE.get('pool' + spec.pool) : BODY_CACHE.get(bodyKey(S));
  if (!B) { const geo = buildBody(S); const map = paintBody(S, 512); B = { geo, mat: new T.MeshLambertMaterial({ map, skinning: true }) }; BODY_CACHE.set(spec && spec.pool != null ? 'pool' + spec.pool : bodyKey(S), B); }
  const fat = S.fat || 0, F = !!S.female, sh = ((F ? .205 : .235) + fat * .03 + (S.muscle || 0) * .02) * (S.shW || 1);
  const bones = {}; const mk = (n, x, y, z, par) => { const b = new T.Bone(); b.name = n; b.position.set(x, y, z); if (par) bones[par].add(b); bones[n] = b; return b; };
  mk('hips', 0, .92, 0); mk('spine', 0, .12, 0, 'hips'); mk('chest', 0, .24, 0, 'spine'); mk('neck', 0, .22, 0, 'chest'); mk('head', 0, .1, 0, 'neck');
  for (const [s, side] of [[1, 'L'], [-1, 'R']]) { mk('ua' + side, s * sh, .19, 0, 'chest'); mk('fa' + side, 0, -.29, 0, 'ua' + side); mk('ha' + side, 0, -.24, 0, 'fa' + side); const lx = s * (F ? .085 : .092) * (1 + fat * .25) * (S.hipW || 1); mk('th' + side, lx, -.02, 0, 'hips'); mk('sh' + side, 0, -.44, 0, 'th' + side); mk('ft' + side, 0, -.42, 0, 'sh' + side); }
  if (S.glasses) { const gc = S.glasses === true ? 0x111111 : S.glasses; const P = []; const fz = .098 * ((S.face || {}).d || 1) * (1 + fat * .06) * .9; const ey = HY0 + .56 * HH - 1.6 - .0; const eg = .033 * ((S.face || {}).eyeGap || 1);
    const sun = !!S.sun; for (const sd of [-1, 1]) { const r = new T.TorusGeometry(sun ? .024 : .021, .0028, 4, 14); r.scale(1.15, .85, 1); r.translate(sd * eg, ey, fz); P.push(tint(r, gc)); const ln = new T.CircleGeometry(sun ? .023 : .02, 12); ln.scale(1.15, .85, 1); ln.translate(sd * eg, ey, fz + (sun ? .001 : -.001)); P.push(tint(ln, sun ? 0x050505 : 0x2a3a44)); const tp = new T.BoxGeometry(.003, .003, .1); tp.translate(sd * .068, ey + .004, fz - .05); P.push(tint(tp, gc)); }
    const br = new T.BoxGeometry(.016, .003, .003); br.translate(0, ey + .004, fz + .002); P.push(tint(br, gc)); const GG = mergeGeos(P.map(g => g.index ? g.toNonIndexed() : g)); GG.translate(0, -ey, -fz); var GLS = new T.Mesh(GG, new T.MeshPhongMaterial({ vertexColors: true, transparent: !S.sun, opacity: S.sun ? 1 : .85, shininess: 100, specular: 0x666666, side: T.DoubleSide })); GLS.position.set(0, ey, fz); GLS.userData.home = [0, ey, fz]; }
  const sm = skinMat(S.skin); const hands = {};
  for (const [side, sg] of [['L', 1], ['R', -1]]) { const o = new T.Mesh(handGeo('open', sg), sm), f = new T.Mesh(handGeo('fist', sg), sm); f.visible = false; o.castShadow = f.castShadow = true; bones['ha' + side].add(o); bones['ha' + side].add(f); hands[side] = [o, f];
    if (S.barefoot) continue;
    const so = new T.Mesh(soleGeo(F, !!S.sneaker || S.shoes === 0xeeeeee), new T.MeshLambertMaterial({ color: S.sneaker || S.shoes === 0xeeeeee ? 0xf2f2f2 : 0x14100c })); so.castShadow = true; bones['ft' + side].add(so); }
  if (typeof GLS !== 'undefined' && GLS) bones.head.add(GLS);
  const mesh = new T.SkinnedMesh(B.geo, B.mat); mesh.add(bones.hips); mesh.updateMatrixWorld(true); mesh.bind(new T.Skeleton(BONES.map(n => bones[n]))); mesh.castShadow = true; mesh.frustumCulled = false;
  const g = new T.Group(); g.add(mesh); const sc = (S.h || 1) * (S.kid ? .66 : 1); mesh.scale.setScalar(sc); if (S.kid) bones.head.scale.setScalar(1.22);
  const c = { g, mesh, B: bones, hands, glassesMesh: (typeof GLS !== 'undefined' ? GLS : null), spec: S, sc, x: 0, z: 0, y: 0, yaw: 0, vx: 0, vz: 0, vy: 0, an: { mode: 'idle', ph: 0, t: 0, side: 0, pitch: 0, sp: 0 }, hp: 100, armor: 0, dead: false, r: .38 * sc };
  scene.add(g); return c;
}
// 행인 모습 20가지를 미리 정해 두고 돌려 써요 (텍스처 · 모양 공유)
const PED_POOL = []; function pedSpec() { if (PED_POOL.length < 30) { const s = randomPedSpec(); s.pool = PED_POOL.length; PED_POOL.push(s); return s; } return PED_POOL[Math.floor(Math.random() * PED_POOL.length)]; }

'use strict';
/* ===================== 사람 (산안드레아스 감성 캐릭터) =====================
   둥근 단면을 이어 만든 매끈한 저폴리 몸 + 손으로 그린 얼굴 · 옷 텍스처. 뼈대 17개, 사람 1명 = 그리기 1번.
   애니메이션은 코드로: 서기 · 걷기 · 뛰기 · 주먹 · 발차기 · 조준 · 운전 · 맞기 · 쓰러짐 · 수영 · 웅크리기 · 손들기 · 손짓 */
const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR'];
const BI = Object.fromEntries(BONES.map((n, i) => [n, i]));
const SKIN = [0xe8c3a0, 0xd9ab84, 0xc99872, 0xb07a55, 0xf1d2b6, 0x8d5a3b];
const HAIRC = [0x1a1512, 0x2b211c, 0x3a2a20, 0x5a4030, 0x8a6a4a, 0x222222, 0x9a9a9a, 0x6b3a2a];
const CLOTH = [0x2b2f36, 0x3d5a80, 0x8d2f2f, 0x2f6b4f, 0x6b5a3a, 0xdedede, 0x1d1d1d, 0x7a4f8f, 0xc9a227, 0x4a6e8a, 0x9b6b4b, 0xb84a62, 0x556b2f, 0xe07b39];
const PANTS = [0x2b3a55, 0x1f1f22, 0x4a4a4f, 0x6b5a45, 0x334466, 0x8a7b62, 0x2d2d2d];

/* 캐릭터 모양 · 텍스처는 body.js (makeChar) */
function removeChar(c) { if (!c) return; scene.remove(c.g); if (c.weapon) c.weapon = null; c.gone = true; }
function placeChar(c) { c.g.position.set(c.x, c.y, c.z); c.g.rotation.y = c.yaw; }

/* ---------- 애니메이션 (매 프레임 뼈 각도를 새로 계산) ---------- */
const _z = { x: 0, y: 0, z: 0 };
function resetPose(B) { for (const n of BONES) { B[n].rotation.set(0, 0, 0); } B.hips.position.y = .92; B.hips.position.z = 0; }
function animDone(c) { if (c.an.mode !== 'ride') groundFeet(c, c.an.mode, 0); }
// 주먹 쥘 때: 때리기 · 막기 · 총 · 방망이 · 운전 · 오토바이
const FIST_MODES = new Set(['fight', 'give', 'punch', 'guard', 'aim', 'shoot', 'melee', 'drive', 'ride', 'pull']);
function setFist(c) { if (!c.hands) return; const m = c.an.mode; const L = FIST_MODES.has(m) || (c.wep && c.wep !== 'fist' && m !== 'dead'), R = L || m === 'carry'; const want = (L ? 1 : 0) + (R ? 2 : 0); if (c._fist === want) return; c._fist = want; c.hands.L[0].visible = !L; c.hands.L[1].visible = L; c.hands.R[0].visible = !R; c.hands.R[1].visible = R; }
// 자세 다듬기: 관절 한계(팔꿈치·무릎은 한쪽으로만) · 팔이 몸통 안으로 들어가지 않게 · 이전 자세에서 부드럽게 이어지게
const _pq = new T.Quaternion();
const NOBLEND = { ragdoll: 1 };
const BLENDK = { hit: 9, dead: 7, getup: 8, idle: 10, punch: 18, fight: 12, grab: 14, shoot: 25, aim: 16 };
const RESET_T = { dead: 1, hit: 1, getup: 1, grab: 1, slump: 1, slumpup: 1 };
function animChar(c, dt) { const A = c.an, B = c.B; if (A.mode !== c._lm) { if (RESET_T[A.mode] && !A.keepT) A.t = 0; c._lm = A.mode; } A.keepT = false; animPose(c, dt); const m = A.mode;
  // 관절 한계
  B.faL.rotation.x = Math.min(B.faL.rotation.x, 0); B.faR.rotation.x = Math.min(B.faR.rotation.x, 0); B.shL.rotation.x = Math.max(B.shL.rotation.x, 0); B.shR.rotation.x = Math.max(B.shR.rotation.x, 0);
  // 팔이 몸통을 뚫지 않게: 아래로 내려온 팔은 살짝 바깥으로
  if (m !== 'sithit' && m !== 'sitdead' && m !== 'sitbound') { const bulk = .1 + (c.spec.muscle || 0) * .07 + (c.spec.fat || 0) * .09; for (const [u, s] of [[B.uaL, 1], [B.uaR, -1]]) { const down = Math.max(0, Math.cos(u.rotation.x)); const inward = s > 0 ? -u.rotation.z : u.rotation.z; if (down > .5 && inward < .6) u.rotation.z += s * bulk * down * (1 - Math.max(0, inward) / .6); } }
  // 부드럽게 이어 붙이기
  const P0 = c._pose; if (P0 && dt > 0 && !NOBLEND[m]) { const k = 1 - Math.exp(-dt * (A.blendK || BLENDK[m] || 13)); for (let i = 0; i < BONES.length; i++) { const b = B[BONES[i]]; _pq.copy(b.quaternion); b.quaternion.copy(P0[i]).slerp(_pq, k); } B.hips.position.y = c._hy + (B.hips.position.y - c._hy) * Math.min(1, k * 1.6); if (m !== 'ride' && !c.inCar) groundFeet(c, m, 0); }
  if (!c._pose) c._pose = BONES.map(() => new T.Quaternion()); for (let i = 0; i < BONES.length; i++) c._pose[i].copy(B[BONES[i]].quaternion); c._hy = B.hips.position.y; }
function animPose(c, dt) {
  { const A = c.an; if (A.mode === 'hold' || A.mode === 'held') { const mm = A.mode; A.mode = 'idle'; animPose(c, dt); A.mode = mm; const B = c.B;
    if (mm === 'hold') { B.uaL.rotation.set(-1.1, 0, -.28); B.uaR.rotation.set(-1.1, 0, .28); B.faL.rotation.set(-.5, 0, 0); B.faR.rotation.set(-.5, 0, 0); B.spine.rotation.x = .1; }
    else { const s = Math.sin(A.t * 9); B.uaL.rotation.set(-2.5, 0, -.35); B.uaR.rotation.set(-2.5, 0, .35); B.faL.rotation.set(-1.3 + s * .2, 0, 0); B.faR.rotation.set(-1.3 - s * .2, 0, 0); B.head.rotation.y = s * .3; B.spine.rotation.x = -.12; B.chest.rotation.z = s * .08; }
    return; } }
  const A = c.an, B = c.B; resetPose(B); c.g.rotation.x = 0; c.g.rotation.z = 0; A.t += dt; setFist(c);
  const sp = A.sp || 0; const m = A.mode;
  if (m === 'slump' || m === 'slumpup') { // 벽에 등 부딪히고 주르륵 미끄러져 주저앉기 → 다시 일어나기
    let e; if (m === 'slump') { const k = Math.min(1, Math.max(0, (A.t - .18) / .6)); e = k * k * (3 - 2 * k); } else { const k = Math.min(1, A.t / 1.25); e = 1 - k * k * (3 - 2 * k); }
    const hit = m === 'slump' ? Math.max(0, 1 - A.t / .3) : 0; B.hips.position.y = .92 - .76 * e; B.thL.rotation.x = -1.5 * e; B.thR.rotation.x = -1.3 * e; B.shL.rotation.x = .45 * e; B.shR.rotation.x = .85 * e; B.thL.rotation.z = .15 * e; B.thR.rotation.z = -.2 * e;
    B.ftL.rotation.x = -(B.thL.rotation.x + B.shL.rotation.x) * .6; B.ftR.rotation.x = -(B.thR.rotation.x + B.shR.rotation.x) * .6; B.spine.rotation.x = -.35 * hit + .15 * e; B.head.rotation.x = -.4 * hit + .45 * e * (m === 'slump' ? 1 : .5); B.head.rotation.z = .2 * e;
    B.uaL.rotation.set(.1 * e, 0, .35 + .2 * e); B.uaR.rotation.set(.1 * e, 0, -.35 - .2 * e); B.faL.rotation.x = -.3 * e; B.faR.rotation.x = -.3 * e; if (m === 'slumpup') { const push = Math.sin((1 - e) * Math.PI); B.uaL.rotation.x -= .8 * push; B.uaR.rotation.x -= .8 * push; B.spine.rotation.x += .5 * push; } return; }
  if (m === 'getup') { const k = Math.min(1, A.t / 1.25), e = (1 - k) * (1 - k); c.g.rotation.x = -Math.PI / 2 * e * (A.fall || 1); B.hips.position.y = .92 - .78 * e; c.g.position.y = c.y + .16 * e; const push = Math.sin(k * Math.PI);
    B.uaL.rotation.set(-1.2 * push, 0, .9 * e); B.uaR.rotation.set(-1.2 * push, 0, -.9 * e); B.faL.rotation.x = B.faR.rotation.x = -.6 * push; B.thL.rotation.x = -1.4 * push; B.shL.rotation.x = 1.6 * push; B.thR.rotation.x = -.6 * push; B.shR.rotation.x = .9 * push; B.spine.rotation.x = .6 * push; return; }
  if (m === 'grab') { fightStance(B, .7); B.uaL.rotation.set(-1.35, 0, -.12); B.faL.rotation.x = -.35; B.uaR.rotation.set(-.6, 0, .42); B.faR.rotation.x = -2.2; B.spine.rotation.x = .12; B.chest.rotation.y = -.15; animDone(c); return; }
  if (m === 'dead') { const k = Math.min(1, A.t / .55); const e = k * k; c.g.rotation.x = -Math.PI / 2 * e * (A.fall || 1); B.hips.position.y = .92 - .78 * e; B.uaL.rotation.z = 1.2 * e; B.uaR.rotation.z = -1.2 * e; B.thL.rotation.x = -.3 * e; B.shL.rotation.x = .5 * e; B.head.rotation.y = .5 * e; c.g.position.y = c.y + .16 * e; return; }
  if (m === 'drive' || m === 'passenger') { B.thL.rotation.x = B.thR.rotation.x = -1.8; B.shL.rotation.x = B.shR.rotation.x = 1.02; B.ftL.rotation.x = B.ftR.rotation.x = .55; B.thL.rotation.z = .08; B.thR.rotation.z = -.08; B.hips.position.y = .5; B.spine.rotation.x = -.3; B.neck.rotation.x = .12; B.head.rotation.x = .15; B.uaL.rotation.x = B.uaR.rotation.x = m === 'drive' ? -1.05 : -.3; B.faL.rotation.x = B.faR.rotation.x = m === 'drive' ? -.55 : -.9; B.uaL.rotation.z = -.15; B.uaR.rotation.z = .15; B.uaL.rotation.y = (A.steer || 0) * .3; B.uaR.rotation.y = (A.steer || 0) * .3; B.head.rotation.y = (A.look || 0); return; }
  if (m === 'ride') { B.hips.position.y = .5; B.thL.rotation.x = B.thR.rotation.x = -1.1; B.thL.rotation.z = .12; B.thR.rotation.z = -.12; B.shL.rotation.x = B.shR.rotation.x = 1.75; B.ftL.rotation.x = B.ftR.rotation.x = -.35; B.spine.rotation.x = .45; B.chest.rotation.x = .2; B.head.rotation.x = -.55;
    B.uaL.rotation.x = B.uaR.rotation.x = -1.05; B.uaL.rotation.z = -.28; B.uaR.rotation.z = .28; B.faL.rotation.x = B.faR.rotation.x = -.45; const st = (A.steer || 0) * .25; B.chest.rotation.y = -st; animDone(c); return; }
  if (m === 'smoke') { // 담배: 허리 높이에 들고 있다가 → 팔꿈치 접어 입으로 → 한 모금 → 내리고 내뿜기
    const t = A.t % 6, k = t < .7 ? t / .7 : t < 2.1 ? 1 : t < 2.8 ? 1 - (t - 2.1) / .7 : 0, e = k * k * (3 - 2 * k);
    B.uaR.rotation.set(-.18 - .67 * e, .9 * e, .12 + .18 * e); B.faR.rotation.set(-1.05 - 1.45 * e, 0, 0); B.haR.rotation.x = .2 - .3 * e;
    B.head.rotation.x = -.05 + .16 * e; B.uaL.rotation.x = .05; B.uaL.rotation.z = -.06; B.faL.rotation.x = -.15; B.spine.rotation.x = .02; B.hips.rotation.y = .12; B.chest.rotation.y = -.1;
    B.thR.rotation.x = .06; B.thL.rotation.x = -.04; B.thL.rotation.z = -.05; animDone(c); return; }
  if (m === 'sithit' || m === 'sitdead' || m === 'sitbound') { B.thL.rotation.x = B.thR.rotation.x = -1.5; B.shL.rotation.x = B.shR.rotation.x = 1.5; B.hips.position.y = .48; B.thL.rotation.z = .08; B.thR.rotation.z = -.08;
    B.uaL.rotation.x = B.uaR.rotation.x = .35; B.uaL.rotation.z = .25; B.uaR.rotation.z = -.25; B.faL.rotation.x = B.faR.rotation.x = -.3; // 손은 의자 뒤로 묶임
    if (m === 'sithit') { const e = Math.exp(-A.t * 5), s = (A.side ? 1 : -1); B.spine.rotation.x = -.35 * e; B.chest.rotation.y = .35 * e * s; B.head.rotation.y = .9 * e * s; B.head.rotation.x = -.35 * e + .12; B.head.rotation.z = .25 * e * s; }
    else if (m === 'sitdead') { const k = Math.min(1, A.t / .6), e = k * k; B.spine.rotation.x = .45 * e; B.chest.rotation.x = .2 * e; B.head.rotation.x = .95 * e; B.head.rotation.y = .3 * e; B.head.rotation.z = .25 * e; B.chest.rotation.z = .12 * e; }
    else { B.head.rotation.x = .15 + Math.sin(A.t * 7) * .04; B.spine.rotation.x = .1; }
    return; }
  if (m === 'glassesoff') { const t = A.t; const up = t < .55 ? Math.sin(t / .55 * Math.PI / 2) : t < 1.1 ? 1 - (t - .55) / .55 * .45 : t < 1.9 ? .55 : Math.max(0, .55 - (t - 1.9) * 1.2);
    B.uaR.rotation.x = -1.5 * up; B.uaR.rotation.z = .35 * up; B.faR.rotation.x = -2.2 * Math.min(1, up * 1.3); B.head.rotation.x = t < .6 ? -.08 * up : 0; B.head.rotation.y = t > .6 && t < 1.4 ? .12 : 0;
    const gm = c.glassesMesh; if (gm) { if (t > .5 && t < 1.85 && gm.parent !== B.haR) { B.haR.add(gm); gm.position.set(.01, -.1, .05); gm.rotation.set(-1.2, 0, 0); } if (t >= 1.85) gm.visible = false; } }
  else if (m === 'give') { const k = Math.min(1, A.t / .5); B.uaL.rotation.x = -.95 * k; B.faL.rotation.x = -.35 * k; B.spine.rotation.x = .08 * k; }
  else if (m === 'receive') { const k = Math.min(1, A.t / .5); B.uaR.rotation.x = -.85 * k; B.faR.rotation.x = -.4 * k; }
  if (m === 'glassesoff' || m === 'give' || m === 'receive') { if (m !== 'give') { B.uaL.rotation.z = .1; B.faL.rotation.x = -.15; } animDone(c); return; }
  if (m === 'reach') { B.uaR.rotation.x = -1.25; B.uaR.rotation.z = .15; B.faR.rotation.x = -.35; B.spine.rotation.x = .12; B.uaL.rotation.x = -.2; animDone(c); return; }
  if (m === 'pull') { const k = Math.min(1, A.t / .3), y = Math.sin(Math.min(1, A.t / .6) * Math.PI); B.hips.position.y = .92 - .16 * k; B.thL.rotation.z = .42 * k; B.thR.rotation.z = -.42 * k; B.thL.rotation.x = -.35 * k; B.thR.rotation.x = .25 * k; B.shL.rotation.x = .6 * k; B.shR.rotation.x = .35 * k;
    B.spine.rotation.x = -.3 * k * y + .15 * (1 - y); B.spine.rotation.y = -.25 * k; B.uaL.rotation.x = B.uaR.rotation.x = -1.35 + .7 * y; B.uaL.rotation.z = -.3; B.uaR.rotation.z = .3; B.faL.rotation.x = B.faR.rotation.x = -1.1 * y - .2; animDone(c); return; }
  if (m === 'getin') { B.hips.position.y = .78; B.spine.rotation.x = .45; B.thL.rotation.x = -.9; B.shL.rotation.x = 1.1; B.thR.rotation.x = -.3; B.shR.rotation.x = .5; B.head.rotation.x = .3; B.uaL.rotation.x = B.uaR.rotation.x = -.8; animDone(c); return; }
  if (m === 'swim') { A.ph += dt * 5; c.g.rotation.x = 1.35; B.hips.position.y = .3; const s = Math.sin(A.ph); B.uaL.rotation.x = -Math.PI + Math.sin(A.ph) * 1.2; B.uaR.rotation.x = -Math.PI - Math.sin(A.ph) * 1.2; B.thL.rotation.x = s * .4; B.thR.rotation.x = -s * .4; B.neck.rotation.x = -.9; return; }
  // 이동 사이클 (걷기 · 뛰기): 다리를 앞으로 보낼 때 무릎을 굽히고, 디딜 땐 펴요. 발은 땅과 평평하게, 팔은 반대로
  const run = sp > 3.2, sprint = sp > 6; const stride = run ? (sprint ? 3.3 : 2.7) : 1.45; A.ph += dt * (sp < .2 ? 0 : Math.PI * 2 * sp / stride);
  if (sp > .2) { const k = run ? (sprint ? 1 : .85) : clamp(sp / 1.5, .45, 1.1), A1 = (run ? .72 : .4) * k;
    for (const [S_, off] of [['L', 0], ['R', Math.PI]]) { const ph = A.ph + off, sn = Math.sin(ph), cs = Math.cos(ph);
      const th = -sn * A1 - (run ? .12 : .02), knee = (run ? 1.45 : .78) * k * Math.pow(Math.max(0, cs), 1.4) + (run ? .3 : .06) + (sn < 0 ? -sn * .08 : 0);
      B['th' + S_].rotation.x = th; B['sh' + S_].rotation.x = knee; B['ft' + S_].rotation.x = -(th + knee) * .85 + (sn > .6 && !run ? (sn - .6) * .5 : 0); }
    const s = Math.sin(A.ph), aw = (run ? .55 : .42) * k; B.uaL.rotation.x = s * aw; B.uaR.rotation.x = -s * aw; B.uaL.rotation.z = run ? .14 : .07; B.uaR.rotation.z = run ? -.14 : -.07;
    B.faL.rotation.x = run ? -1.35 : -.18 - Math.max(0, -B.uaL.rotation.x) * .5; B.faR.rotation.x = run ? -1.35 : -.18 - Math.max(0, -B.uaR.rotation.x) * .5;
    B.hips.rotation.y = s * (run ? .14 : .1); B.chest.rotation.y = -s * (run ? .2 : .14); B.hips.rotation.z = Math.cos(A.ph) * .035; B.head.rotation.y = s * .03; B.spine.rotation.x = sprint ? .3 : run ? .17 : .04; B.head.rotation.x = run ? -.12 : 0; }
  else { const t = A.t, br = Math.sin(t * 1.9) * .018; B.chest.rotation.x = br; B.spine.rotation.x = .02; B.hips.rotation.z = Math.sin(t * .45 + c.x) * .025; B.thL.rotation.x = -.04; B.shL.rotation.x = .1; B.ftL.rotation.x = -.06; B.thR.rotation.z = -.04; B.thL.rotation.z = .02;
    B.uaL.rotation.z = .1; B.uaR.rotation.z = -.1; B.uaL.rotation.x = .03 + br; B.uaR.rotation.x = .03 - br; B.faL.rotation.x = B.faR.rotation.x = -.18; if (c.fidget) B.head.rotation.y = Math.sin(t * .4 + c.x) * .5; }
  if (m === 'jump' || (c.vy && Math.abs(c.vy) > .5 && !c.onGround)) { B.thL.rotation.x = -.9; B.shL.rotation.x = 1.3; B.thR.rotation.x = -.3; B.shR.rotation.x = .6; B.uaL.rotation.z = .9; B.uaR.rotation.z = -.9; }
  // 윗몸 동작 (걷는 중에도 겹쳐요)
  if (m === 'punch') { const k = A.t / (A.dur || .32), e = k < .4 ? k / .4 : 1 - (k - .4) / .6; const side = A.side ? 'L' : 'R', o = A.side ? 'R' : 'L', sg = A.side ? -1 : 1;
    if (A.kick) { B.thR.rotation.x = -1.6 * e; B.shR.rotation.x = .3 * (1 - e); B.spine.rotation.x = -.25 * e; B.uaL.rotation.z = .6 * e; B.uaR.rotation.z = -.6 * e; }
    else { // 산안드레아스식 펀치: 자세 낮추고 → 살짝 당겼다가 → 허리 돌리며 뻗기 → 가드로 복귀
      const dur = A.dur || .36, q = Math.min(1, A.t / dur); const w = q < .22 ? Math.sin(q / .22 * Math.PI / 2) : Math.max(0, 1 - (q - .22) / .12); const s1 = q < .22 ? 0 : q < .45 ? (q - .22) / .23 : q < .6 ? 1 : Math.max(0, 1 - (q - .6) / .4), e2 = s1 * s1 * (3 - 2 * s1);
      fightStance(B, 1); const inP = sg, inO = -sg; // 오른손 안쪽 = +z
      B['ua' + side].rotation.x = -.55 - .95 * e2 + .15 * w; B['ua' + side].rotation.z = inP * (.38 - .1 * e2); B['fa' + side].rotation.x = -2.15 + 2.0 * e2;
      B['ua' + o].rotation.x = -.6; B['ua' + o].rotation.z = inO * .42; B['fa' + o].rotation.x = -2.25;
      B.chest.rotation.y = sg * (-.22 * w + .55 * e2); B.spine.rotation.x = .14 + .1 * e2; B.head.rotation.y = -B.chest.rotation.y * .7; B.head.rotation.x = -.1;
      B.thL.rotation.x -= .12 * e2; B.ftL.rotation.x = -(B.thL.rotation.x + B.shL.rotation.x); if (c.grab && side === 'R') { B.uaL.rotation.set(-1.35, 0, -.12); B.faL.rotation.x = -.35; } } }
  if (m === 'fight') { fightStance(B, 1); B.uaR.rotation.x = B.uaL.rotation.x = -.6; B.uaR.rotation.z = .42; B.uaL.rotation.z = -.42; B.faR.rotation.x = B.faL.rotation.x = -2.25; B.spine.rotation.x = .14; B.head.rotation.x = -.1; const b = Math.sin(A.t * 6) * .02; B.hips.position.y -= b; }
  if (m === 'guard') { B.uaL.rotation.x = B.uaR.rotation.x = -.9; B.faL.rotation.x = B.faR.rotation.x = -1.7; B.uaL.rotation.z = -.2; B.uaR.rotation.z = .2; B.spine.rotation.x = .1; }
  if (m === 'aim' || m === 'shoot') { const p = A.pitch || 0, two = A.two; B.uaR.rotation.x = -Math.PI / 2 - p; B.uaR.rotation.z = .1; B.faR.rotation.x = 0; B.chest.rotation.y = .12;
    if (two) { B.uaL.rotation.x = -Math.PI / 2 - p + .15; B.uaL.rotation.z = -.55; B.faL.rotation.x = -.35; B.faL.rotation.y = .4; } else { B.uaL.rotation.x = -.15; }
    if (m === 'shoot' && A.t < .08) { B.uaR.rotation.x += .18; if (two) B.uaL.rotation.x += .18; } B.head.rotation.x = p * .6; }
  if (m === 'melee') { const k = A.t / .45, e = k < .35 ? -k / .35 : Math.min(1, (k - .35) / .25); B.uaR.rotation.x = -1.2 - e * 1.4 * -1; B.uaR.rotation.z = .6 - e * .9; B.uaL.rotation.x = -1; B.uaL.rotation.z = -.5; B.chest.rotation.y = e * .7; }
  if (m === 'hit') { const k = Math.max(0, 1 - A.t / .35); B.spine.rotation.x = -.35 * k; B.head.rotation.x = -.4 * k; B.uaL.rotation.z = .7 * k; B.uaR.rotation.z = -.7 * k; }
  if (m === 'cower') { B.hips.position.y = .55; B.thL.rotation.x = B.thR.rotation.x = -1.7; B.shL.rotation.x = B.shR.rotation.x = 2; B.spine.rotation.x = .6; B.uaL.rotation.x = B.uaR.rotation.x = -2.4; B.faL.rotation.x = B.faR.rotation.x = -1.8; }
  if (m === 'hands') { B.uaL.rotation.x = B.uaR.rotation.x = -2.9; B.uaL.rotation.z = .35; B.uaR.rotation.z = -.35; B.faL.rotation.x = B.faR.rotation.x = -.4; }
  if (m === 'talk') { const t = A.t; B.uaL.rotation.x = -.5 + Math.sin(t * 3.1) * .25; B.faL.rotation.x = -1.1; B.uaR.rotation.x = -.3 + Math.sin(t * 2.3 + 1) * .3; B.faR.rotation.x = -.9 + Math.sin(t * 4) * .2; B.head.rotation.y = Math.sin(t * 1.3) * .2; B.head.rotation.x = Math.sin(t * 5) * .04; }
  if (m === 'phone') { B.uaR.rotation.x = -.5; B.uaR.rotation.z = .5; B.faR.rotation.x = -2.3; B.head.rotation.z = -.15; }
  if (m === 'carry') { B.uaL.rotation.x = B.uaR.rotation.x = -.6; B.faL.rotation.x = B.faR.rotation.x = -1.1; }
  if (m === 'hug') { B.uaL.rotation.x = B.uaR.rotation.x = -1.3; B.uaL.rotation.z = -.6; B.uaR.rotation.z = .6; B.faL.rotation.y = .9; B.faR.rotation.y = -.9; }
  if (m === 'sit') { B.thL.rotation.x = B.thR.rotation.x = -1.5; B.shL.rotation.x = B.shR.rotation.x = 1.5; B.hips.position.y = .48; B.uaL.rotation.x = B.uaR.rotation.x = -.4; B.faL.rotation.x = B.faR.rotation.x = -.8; }
  groundFeet(c, m, sp);
}
// 발 붙이기: 발목이 땅(발목 높이)보다 내려가지 않게, 걸을 땐 디딘 발이 땅에 딱 붙게
const _fv = new T.Vector3();
function fightStance(B, k) { B.hips.position.y -= .05 * k; B.thL.rotation.x = -.32 * k; B.shL.rotation.x = .36 * k; B.thR.rotation.x = .22 * k; B.shR.rotation.x = .3 * k; B.thL.rotation.z = .07 * k; B.thR.rotation.z = -.09 * k;
  B.ftL.rotation.x = -(B.thL.rotation.x + B.shL.rotation.x); B.ftR.rotation.x = -(B.thR.rotation.x + B.shR.rotation.x); B.hips.rotation.y = -.25 * k; B.chest.rotation.y = .1 * k; }
// 맞고 밀려나기 · 날아가 쓰러지기 · 일어나기 · 멱살 잡힘 (부드럽게, 벽 통과 없이)
function wallPush(c, r) { for (const o of colNear(c.x, c.z, r + 2)) { if (o.h <= (c.y || 0) + .45 || o.off) continue; if (o.circ) { const dx = c.x - o.cx, dz = c.z - o.cz, d = Math.hypot(dx, dz), m = r + o.r; if (d < m && d > 1e-6) { c.x += dx / d * (m - d); c.z += dz / d * (m - d); } continue; }
  const cx = clamp(c.x, o.x0, o.x1), cz = clamp(c.z, o.z0, o.z1), dx = c.x - cx, dz = c.z - cz, d = Math.hypot(dx, dz); if (d < r && d > 1e-6) { c.x = cx + dx / d * r; c.z = cz + dz / d * r; const nx = dx / d, nz = dz / d, vn = c.vx * nx + c.vz * nz; if (vn < 0) { c.vx -= nx * vn; c.vz -= nz * vn; } } } }
function ragStep(c, dt) { const A = c.an;
  if (c.grabbed) { A.mode = 'hit'; A.sp = 0; animChar(c, dt); placeChar(c); return; }
  if (c.ragT > 0 && c.knock) { // 넘어질 자리 확인: 몸 길이(1.85m)만큼 뒤가 비어 있어야 함 → 아니면 앞으로 쓰러지거나 벽에서 떨어지게
    const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw); const free = (sx, sz) => { const h = rayBlocked(c.x, c.z, c.x + sx * 1.9, c.z + sz * 1.9, .3); return h == null ? 1.9 : h * 1.9; };
    if (!A.fallSet) { A.fallSet = 1; const back = free(fx, fz); A.fall = 1; c.slump = back < 1.85; }
    const sd = 1, room = free(fx * sd, fz * sd); if (!c.slump && room < 1.85) { const need = Math.min(1.85 - room, 4 * dt); c.x -= fx * sd * need; c.z -= fz * sd * need; c.vx -= fx * sd * Math.max(0, c.vx * fx * sd + c.vz * fz * sd); c.vz -= fz * sd * Math.max(0, c.vx * fx * sd + c.vz * fz * sd); } }
  if (c.ragT > 0) { c.ragT -= dt; const f = Math.exp(-dt * (c.y > .05 ? .6 : 4.2)); c.x += c.vx * dt; c.z += c.vz * dt; c.vx *= f; c.vz *= f; wallPush(c, .3);
    if (c.vy || c.y > 0) { c.vy = (c.vy || 0) - 16 * dt; c.y += c.vy * dt; if (c.y <= 0) { c.y = 0; if (c.vy < -3) { sfx('punch', c.x, c.z, .5); FX.dust(c.x, c.z); } c.vy = 0; } }
    A.mode = c.knock ? (c.slump ? 'slump' : 'dead') : 'hit'; A.sp = 0; if (c.ragT <= 0 && c.knock) { c.knock = false; c.getupT = 1.25; A.fall = A.fall || 1; A.fallSet = 0; } animChar(c, dt); placeChar(c); return; }
  c.getupT -= dt; A.mode = c.slump ? 'slumpup' : 'getup'; if (c.getupT <= 0) c.slump = false; A.sp = 0; animChar(c, dt); placeChar(c); }
// 사람이 차를 뚫고 지나가지 않게
function carPush(c) { for (const car of CARS) { if (Math.abs(car.x - c.x) > 7 || Math.abs(car.z - c.z) > 7 || car === c.inCar) continue; for (const [x, z] of carCircles(car)) { const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz), m = car.r + (c.r || .3); if (d < m && d > 1e-4) { c.x += dx / d * (m - d); c.z += dz / d * (m - d); } } } }
function groundFeet(c, m, sp) { if (c.inCar || m === 'drive' || m === 'passenger' || m === 'ride' || m === 'getin' || m === 'sit' || m === 'sithit' || m === 'sitdead' || m === 'sitbound' || m === 'cower' || m === 'dead' || m === 'slump' || m === 'slumpup' || m === 'getup' || (c.vy && Math.abs(c.vy) > .5 && !c.onGround)) return; const B = c.B; c.mesh.updateMatrixWorld(true);
  let lo = 9; for (const f of [B.ftL, B.ftR]) { f.getWorldPosition(_fv); c.g.worldToLocal(_fv); lo = Math.min(lo, _fv.y); } const want = .048 * c.sc; const d = want - lo; if (sp > 3.2 ? d > 0 : Math.abs(d) > .002) B.hips.position.y += d / c.sc; }

/* ---------- 머리 위 말풍선 (짧은 대사) ---------- */
const BUB = new Map();
function bubble(c, text, sec) { const k = text; let tex = BUB.get(k); if (!tex) { tex = canvasTex(512, 96, (g, w, h) => { g.font = "900 44px 'Noto Sans KR',sans-serif"; const tw = Math.min(w - 10, g.measureText(text).width + 40); g.fillStyle = 'rgba(255,255,255,.92)'; g.strokeStyle = '#000'; g.lineWidth = 4; const x0 = (w - tw) / 2; g.beginPath(); g.roundRect ? g.roundRect(x0, 8, tw, 70, 18) : g.rect(x0, 8, tw, 70); g.fill(); g.stroke(); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 44, w - 30); }); BUB.set(k, tex); }
  if (c.bub) c.g.remove(c.bub); const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); sp.scale.set(2.8, .52, 1); sp.position.y = 2.25 * c.sc; sp.renderOrder = 20; c.g.add(sp); c.bub = sp; c.bubT = sec || 2.4; }
function tickBubble(c, dt) { if (c.bub) { c.bubT -= dt; if (c.bubT <= 0) { c.g.remove(c.bub); c.bub = null; } } }

/* ===================== 행인 (인도를 걸어 다니는 사람들) ===================== */
function randomFace(F, old) { const r = (a, b) => rnd(a, b); return { w: r(.9, 1.1), d: r(.94, 1.06), jaw: F ? r(.82, 1.02) : r(.88, 1.22), crown: r(.92, 1.06), chin: r(.5, 1.5), nose: r(.6, 1.5), noseW: r(.8, 1.3), noseLen: r(.8, 1.25), noseY: r(-.02, .02), brow: F ? r(.3, .9) : r(.6, 1.6), cheek: r(0, 1.3), hollow: old ? r(.5, 1.2) : r(0, .4), ear: r(.75, 1.35),
  eyeGap: r(.88, 1.12), eyeS: r(.82, 1.15), eyeH: F ? r(.95, 1.35) : r(.7, 1.15), eyeY: r(-.025, .02), eyeTilt: r(-.12, .14), lid: r(.8, 1.5), dbl: Math.random() < (F ? .6 : .3), browT: F ? r(.7, 1.1) : r(.75, 1.4), browA: r(-.6, .9), browArch: r(.4, 1.5), browY: r(-.015, .02),
  lipW: r(.8, 1.25), lipT: r(.75, 1.35), mouthY: r(-.015, .015), smile: Math.random() < .3, mole: Math.random() < .15 ? (Math.random() < .5 ? -1 : 1) : 0, freckle: Math.random() < .08 }; }
function randomPedSpec() { const female = Math.random() < .5, old = Math.random() < .15, kid = !old && Math.random() < .06;
  const ts = kid ? 'school' : female ? pick(['tee', 'shirt', 'jacket', 'dress', 'hoodie', 'long']) : pick(['tee', 'tee', 'shirt', 'jacket', 'hoodie', 'suit', 'tank', 'long']);
  const top = ts === 'suit' ? pick([0x1d1d1d, 0x2b2f3a, 0x3a3a3a, 0x4a4f5a]) : pick(CLOTH);
  return { female, kid, old, topStyle: ts, top, check: ts === 'shirt' && Math.random() < .4, print: ts === 'tee' && Math.random() < .35 ? pick(['SEOUL', '잠실', 'BLIP', 'NY', '1988', 'LOVE', '★']) : null,
    inner: pick([0xeeeeee, 0x222222, 0x8a8a8a]), leather: ts === 'jacket' && Math.random() < .4, tie: pick([0x8a1c1c, 0x1d3557, 0x2f4f2f, 0x555555]), pants: ts === 'suit' ? top : pick(PANTS), slacks: ts === 'suit', shorts: !female && ts === 'tank' && Math.random() < .5,
    skin: pick(SKIN.slice(0, 5)), hair: old ? pick([0x9a9a9a, 0xcfcfcf, 0x6a6a6a]) : pick(HAIRC), hairStyle: female ? pick(['long', 'pony', 'short', 'long', 'side']) : pick(['short', 'buzz', 'side', 'short', 'bald']),
    hat: Math.random() < .14 ? pick(['cap', 'beanie', 'fedora']) : null, hatC: pick(CLOTH), glasses: Math.random() < .18 ? pick([true, 0x6b5a3a, 0x222222]) : null, beard: !female && Math.random() < .18 ? pick(['mustache', 'goatee', 'full']) : null,
    fat: Math.random() < .25 ? rnd(.3, 1.1) : Math.random() < .2 ? 0 : rnd(0, .2), muscle: !female && Math.random() < .2 ? rnd(.3, .9) : 0, h: female ? rnd(.92, 1.03) : rnd(.95, 1.09), shW: female ? rnd(.9, 1.04) : rnd(.92, 1.12), hipW: female ? rnd(.95, 1.12) : rnd(.9, 1.06), chest: rnd(.92, 1.08), bust: rnd(.6, 1.4),
    face: randomFace(female, old), lip: pick(['#b5484f', '#c2525a', '#9e3b4a', '#d06a6a', '#a8565c']), makeup: female && Math.random() < .4 ? pick(['#8a5a6a', '#6a5a8a', '#9a6a4a']) : null, eye: pick(['#2a1a10', '#3a2414', '#1d120a', '#4a3020']), shoes: pick([0x1c1c1c, 0xeeeeee, 0x5a3a22, 0x3a3a3a]), sneaker: Math.random() < .3, sneakerC: pick(['#c0392b', '#2e86de', '#27ae60']) }; }

window.HUMAN = { makeChar, animChar, placeChar, randomPedSpec, randomFace, fightStance, BONES, setScene(s) { scene = s; } };
})();
