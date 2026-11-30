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
    if (ts === 'tank') { g.fillStyle = hex(skin); g.fillRect(x, y, w, yT(.86) - y); // 어깨 위는 살
      // 겨드랑이 (옆) 과 앞 · 뒤 파인 곳
      for (const cx of [x + w * .25, x + w * .75]) { g.beginPath(); g.ellipse(cx, yT(.86), w * .09, h * .2, 0, 0, Math.PI * 2); g.fill(); }
      g.beginPath(); g.ellipse(x + w * .5, yT(.94), w * .1, h * .13, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(x, yT(.94), w * .08, h * .1, 0, 0, Math.PI * 2); g.ellipse(x + w, yT(.94), w * .08, h * .1, 0, 0, Math.PI * 2); g.fill();
      if (S.tattoo) { inkTattoo(g, x, y, w * .22, yT(.8) - y, 3, .6); inkTattoo(g, x + w * .78, y, w * .22, yT(.8) - y, 5, .6); inkTattoo(g, x + w * .4, y, w * .2, yT(.9) - y, 9, .4); }
      g.fillStyle = hex(top); for (const sx of [.36, .64, .1, .9]) g.fillRect(x + w * sx - 4, y, 8, yT(.84) - y);
      g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 1; for (let i = 0; i < w; i += 4) { g.beginPath(); g.moveTo(x + i, yT(.85)); g.lineTo(x + i, yT(.12)); g.stroke(); } // 골지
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
    if (ts !== 'dress') { g.fillStyle = hex(pants); g.fillRect(x, yT(.16), w, h * .16); g.fillStyle = '#1b130d'; g.fillRect(x, yT(.19), w, h * .035); g.fillStyle = '#c9b27a'; g.fillRect(x + w * .48, yT(.19), w * .04, h * .035); if (S.tucked === false || ts === 'hoodie' || ts === 'tee' && !S.tucked) { g.fillStyle = hex(top); g.fillRect(x, yT(.21), w, h * .05); } }
    wrapShade(x, y, w, h, 1); noise(x, y, w, h, .05, 900);
    // 가슴 · 배 근육 그림자 (러닝셔츠 · 근육형)
    if (S.muscle && ts === 'tank') { g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 3; g.beginPath(); g.arc(x + w * .5, yT(.7), w * .1, .2, Math.PI - .2); g.stroke(); }
  });
  // ---- 팔 ---- (아래 0 = 손끝, 1 = 어깨)
  R(REG.arm, (x, y, w, h) => { const yT = v => y + h - v * h; g.fillStyle = hex(skin); g.fillRect(x, y, w, h);
    const sleeveTo = ts === 'tank' ? 1.1 : ['long', 'jacket', 'suit', 'hoodie', 'shirt'].includes(ts) ? .22 : ts === 'dress' ? .92 : .64;
    if (sleeveTo < 1) { g.fillStyle = hex(top); g.fillRect(x, y, w, yT(sleeveTo) - y); g.fillStyle = shade(top, .75); g.fillRect(x, yT(sleeveTo) - 4, w, 4); folds(x, y, w, yT(sleeveTo) - y, 10, .12); if (ts === 'suit' || ts === 'shirt' && S.cuff) { g.fillStyle = '#f2f2f2'; g.fillRect(x, yT(sleeveTo), w, 6); } }
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, yT(.08), w, h * .08); // 손가락 사이
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1; for (const sx of [.42, .5, .58]) { g.beginPath(); g.moveTo(x + w * sx, yT(.0)); g.lineTo(x + w * sx, yT(.09)); g.stroke(); }
    if (S.tattoo === 'sleeve') inkTattoo(g, x, yT(sleeveTo < 1 ? sleeveTo : 1.02), w, yT(.14) - yT(sleeveTo < 1 ? sleeveTo : 1.02), 11, 1.6); else if (S.tattoo) { g.fillStyle = 'rgba(20,40,60,.55)'; g.font = "900 18px serif"; g.fillText('龍', x + w * .28, yT(.75)); }
    wrapShade(x, y, w, h, .8); noise(x, y, w, h, .04, 300); });
  R(REG.hand, (x, y, w, h) => { g.fillStyle = hex(skin); g.fillRect(x, y, w, h); });
  R(REG.neck, (x, y, w, h) => { g.fillStyle = shade(skin, .92); g.fillRect(x, y, w, h); if (S.tattoo === 'sleeve') inkTattoo(g, x + w * .62, y + h * .2, w * .2, h * .8, 13, .3); if (S.chain) { g.fillStyle = '#d9b44a'; for (let i = 0; i < w; i += 3) { g.beginPath(); g.arc(x + i, y + h * .88 + Math.sin(i / w * Math.PI) * 3, 1.4, 0, 7); g.fill(); } } if (ts === 'suit' || ts === 'shirt') { g.fillStyle = '#f2f2f2'; g.fillRect(x, y + h * .65, w, h * .35); } });
  // ---- 다리 ---- (0 = 발목, 1 = 엉덩이)
  R(REG.leg, (x, y, w, h) => { const yT = v => y + h - v * h; const jeans = S.jeans !== false && [0x2b3a55, 0x334466, 0x4a6e8a, 0x3d5a80].includes(pants);
    if (ts === 'dress') { g.fillStyle = hex(skin); g.fillRect(x, y, w, h); g.fillStyle = hex(top); g.fillRect(x, y, w, yT(.55) - y); }
    else if (S.shorts) { g.fillStyle = hex(skin); g.fillRect(x, y, w, h); g.fillStyle = hex(pants); g.fillRect(x, y, w, yT(.58) - y); }
    else { g.fillStyle = hex(pants); g.fillRect(x, y, w, h); if (jeans) { noise(x, y, w, h, .07, 1400); g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.ellipse(x + w * .5, yT(.5), w * .14, h * .12, 0, 0, 7); g.fill(); g.ellipse(x + w * .5, yT(.78), w * .16, h * .14, 0, 0, 7); g.fill(); g.strokeStyle = '#c9a24a'; g.setLineDash([3, 3]); g.lineWidth = 1.2; for (const sx of [.25, .75]) { g.beginPath(); g.moveTo(x + w * sx, y); g.lineTo(x + w * sx, y + h); g.stroke(); } g.setLineDash([]); }
      folds(x, yT(.6), w, h * .15, 8, .15); g.fillStyle = shade(pants, .7); g.fillRect(x, yT(.04), w, h * .04); if (S.slacks) { g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + w * .5, y); g.lineTo(x + w * .5, y + h); g.stroke(); } }
    wrapShade(x, y, w, h, .9); });
  // ---- 신발 ----
  R(REG.shoe, (x, y, w, h) => { g.fillStyle = hex(S.shoes); g.fillRect(x, y, w, h); g.fillStyle = S.shoes === 0xeeeeee || S.sneaker ? '#ffffff' : '#0c0c0c'; g.fillRect(x, y + h * .75, w, h * .25); if (S.sneaker) { g.strokeStyle = S.sneakerC || '#c0392b'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + w * .2, y + h * .45); g.lineTo(x + w * .8, y + h * .6); g.stroke(); } wrapShade(x, y, w, h, .6); });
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
    const so = new T.Mesh(soleGeo(F, !!S.sneaker || S.shoes === 0xeeeeee), new T.MeshLambertMaterial({ color: S.sneaker || S.shoes === 0xeeeeee ? 0xf2f2f2 : 0x14100c })); so.castShadow = true; bones['ft' + side].add(so); }
  if (typeof GLS !== 'undefined' && GLS) bones.head.add(GLS);
  const mesh = new T.SkinnedMesh(B.geo, B.mat); mesh.add(bones.hips); mesh.updateMatrixWorld(true); mesh.bind(new T.Skeleton(BONES.map(n => bones[n]))); mesh.castShadow = true; mesh.frustumCulled = false;
  const g = new T.Group(); g.add(mesh); const sc = (S.h || 1) * (S.kid ? .66 : 1); mesh.scale.setScalar(sc); if (S.kid) bones.head.scale.setScalar(1.22);
  const c = { g, mesh, B: bones, hands, glassesMesh: (typeof GLS !== 'undefined' ? GLS : null), spec: S, sc, x: 0, z: 0, y: 0, yaw: 0, vx: 0, vz: 0, vy: 0, an: { mode: 'idle', ph: 0, t: 0, side: 0, pitch: 0, sp: 0 }, hp: 100, armor: 0, dead: false, r: .38 * sc };
  scene.add(g); return c;
}
// 행인 모습 20가지를 미리 정해 두고 돌려 써요 (텍스처 · 모양 공유)
const PED_POOL = []; function pedSpec() { if (PED_POOL.length < 30) { const s = randomPedSpec(); s.pool = PED_POOL.length; PED_POOL.push(s); return s; } return PED_POOL[Math.floor(Math.random() * PED_POOL.length)]; }
