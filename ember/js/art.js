/* =====================================================================
   art.js — 그림 (모두 도형/픽셀로 직접 그려요. 이미지 파일 없음)
   - 챕터별 색, 지형 타일(자동 테두리·이끼/눈 덮개·장식), 배경, 장치, 여우불 '루미'
   ===================================================================== */
(function () {
  'use strict';
  const TS = 8;
  const PAL = {
    moss: {
      sky: ['#17213a', '#2e4268', '#6f6f9a', '#c79aa0'], far: '#26355a', mid: '#1c2a45', near: '#132036',
      base: '#46505c', dark: '#30363f', deep: '#1f242b', light: '#66717e', line: '#10131a',
      top: '#4f9a3e', topL: '#93d65e', topD: '#2b5f2a', deco: '#6cbf4c', deco2: '#c4e86c',
      spike: '#d4dbe5', spikeD: '#7a8496', plat: '#7d5634', platL: '#b2814e', light2: '#ffd27a', fog: 'rgba(120,150,200,.10)',
    },
    stone: {
      sky: ['#2b1630', '#7a3550', '#e0704a', '#ffc070'], far: '#8a3d48', mid: '#5c2838', near: '#3a1828',
      base: '#a8643a', dark: '#7a4228', deep: '#4c2818', light: '#d08a52', line: '#24100a',
      top: '#d9a35c', topL: '#ffd690', topD: '#9a6030', deco: '#e8b870', deco2: '#7fa24a',
      spike: '#f0e0c8', spikeD: '#9a7c60', plat: '#6a4a30', platL: '#a07a4c', light2: '#ffcf80', fog: 'rgba(255,160,90,.08)',
    },
    crystal: {
      sky: ['#05030c', '#120a26', '#22134a', '#341d62'], far: '#1a0f36', mid: '#120a28', near: '#0a0618',
      base: '#3c2c5e', dark: '#2a1e44', deep: '#180f2c', light: '#5a4688', line: '#07040e',
      top: '#5c4a90', topL: '#8f7ad0', topD: '#2c2050', deco: '#6ff0ff', deco2: '#ff8ae0',
      spike: '#9ef4ff', spikeD: '#3a8aa8', plat: '#4a3a70', platL: '#7c68b0', light2: '#8ff7ff', fog: 'rgba(140,100,255,.08)',
    },
    cliff: {
      sky: ['#5a8fd0', '#8bb8e8', '#c4def5', '#eef6ff'], far: '#9cb6d8', mid: '#6f8cb4', near: '#4a6890',
      base: '#56657e', dark: '#3c4860', deep: '#283246', light: '#7a8ba6', line: '#161c2a',
      top: '#6ab048', topL: '#b4e47a', topD: '#3c7a32', deco: '#8fd060', deco2: '#ffffff',
      spike: '#e6ecf5', spikeD: '#8090a8', plat: '#7d5634', platL: '#b2814e', light2: '#ffffff', fog: 'rgba(255,255,255,.06)',
    },
    snow: {
      sky: ['#04061a', '#0d1438', '#1d2a5e', '#3a3f7a'], far: '#1f2a5a', mid: '#151e46', near: '#0c1230',
      base: '#4e5478', dark: '#363b5a', deep: '#22263e', light: '#6e76a0', line: '#0a0c1c',
      top: '#e8eeff', topL: '#ffffff', topD: '#a8b4e0', deco: '#cfe0ff', deco2: '#9fffe0',
      spike: '#e8f4ff', spikeD: '#7c90c0', plat: '#5a6080', platL: '#8a92b8', light2: '#bfefff', fog: 'rgba(160,200,255,.07)',
    },
  };

  const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + (s | 0) * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /* ---------- 방 지형 미리 그리기 ---------- */
  function renderRoom(W, theme) {
    const P = PAL[theme] || PAL.moss;
    const cv = mk(W.pw, W.ph), g = cv.getContext('2d');
    const S = (x, y) => {
      if (x < 0 || x >= W.w || y < 0) return true;
      if (y >= W.h) return true;
      return W.grid[y * W.w + x] === 1;
    };
    // 깊이(빈칸에서 몇 칸 떨어졌나)
    const depth = new Uint8Array(W.w * W.h);
    for (let y = 0; y < W.h; y++) for (let x = 0; x < W.w; x++) {
      if (!S(x, y)) continue;
      let d = 4;
      for (let r = 1; r <= 3 && d === 4; r++) {
        for (let yy = -r; yy <= r && d === 4; yy++) for (let xx = -r; xx <= r; xx++) {
          const ax = x + xx, ay = y + yy;
          if (ax < 0 || ax >= W.w || ay < 0 || ay >= W.h) continue;
          if (!S(ax, ay)) { d = r; break; }
        }
      }
      depth[y * W.w + x] = d;
    }
    const px = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
    for (let y = 0; y < W.h; y++) for (let x = 0; x < W.w; x++) {
      if (!S(x, y)) continue;
      const d = depth[y * W.w + x], X = x * TS, Y = y * TS;
      g.fillStyle = d <= 1 ? P.base : d === 2 ? P.dark : P.deep;
      g.fillRect(X, Y, TS, TS);
      // 질감
      for (let i = 0; i < 5; i++) {
        const r = hash(x, y, i), q = hash(y, x, i + 9);
        const cx = X + ((r * 8) | 0), cy = Y + ((q * 8) | 0);
        px(cx, cy, d <= 1 ? (i % 2 ? P.light : P.dark) : (i % 2 ? P.dark : P.deep));
      }
      if (d <= 1 && hash(x, y, 77) > 0.7) { g.fillStyle = P.dark; g.fillRect(X + 2, Y + 4, 3, 1); g.fillRect(X + 4, Y + 5, 2, 1); }
      const up = !S(x, y - 1), dn = !S(x, y + 1), lf = !S(x - 1, y), rt = !S(x + 1, y);
      // 테두리 선
      g.fillStyle = P.line;
      if (dn) g.fillRect(X, Y + 7, 8, 1);
      if (lf) g.fillRect(X, Y, 1, 8);
      if (rt) g.fillRect(X + 7, Y, 1, 8);
      if (lf) { g.fillStyle = P.light; g.fillRect(X + 1, Y + 1, 1, 6); }
      if (dn) { g.fillStyle = P.dark; g.fillRect(X + 1, Y + 6, 6, 1); }
      // 윗면 덮개(이끼/모래/눈)
      if (up) {
        for (let i = 0; i < 8; i++) {
          const hh = 2 + ((hash(x * 8 + i, y, 3) * 2.4) | 0);
          g.fillStyle = P.top; g.fillRect(X + i, Y, 1, hh);
          g.fillStyle = P.topD; g.fillRect(X + i, Y + hh, 1, 1);
        }
        g.fillStyle = P.topL; g.fillRect(X, Y, 8, 1);
        g.fillStyle = P.line; g.fillRect(X, Y - 0, 8, 0);
      }
      // 바깥 모서리 둥글게
      if (up && lf) { g.clearRect(X, Y, 1, 1); px(X + 1, Y, P.topL); }
      if (up && rt) { g.clearRect(X + 7, Y, 1, 1); }
      if (dn && lf) g.clearRect(X, Y + 7, 1, 1);
      if (dn && rt) g.clearRect(X + 7, Y + 7, 1, 1);
    }
    // 장식: 풀, 덩굴, 고드름, 수정
    for (let y = 0; y < W.h; y++) for (let x = 0; x < W.w; x++) {
      if (!S(x, y)) continue;
      const X = x * TS, Y = y * TS;
      const up = y > 0 && !S(x, y - 1) && W.grid[(y - 1) * W.w + x] === 0;
      const dn = y < W.h - 1 && !S(x, y + 1) && W.grid[(y + 1) * W.w + x] === 0;
      const r = hash(x, y, 5);
      if (up && r > 0.45) {
        if (theme === 'moss' || theme === 'cliff') {
          g.fillStyle = P.deco;
          const n = 1 + ((r * 3) | 0);
          for (let i = 0; i < n; i++) { const gx = X + 1 + ((hash(x, y, i + 20) * 6) | 0), gh = 1 + ((hash(x, y, i + 30) * 3) | 0); g.fillRect(gx, Y - gh, 1, gh); }
          if (r > 0.88) { px(X + 4, Y - 3, P.deco2); px(X + 3, Y - 2, P.deco); }
        } else if (theme === 'crystal') {
          if (r > 0.7) { g.fillStyle = hash(x, y, 8) > 0.5 ? P.deco : P.deco2; g.fillRect(X + 3, Y - 3, 2, 3); g.fillRect(X + 2, Y - 1, 1, 1); g.fillStyle = '#ffffff'; g.fillRect(X + 3, Y - 3, 1, 1); }
        } else if (theme === 'stone') {
          if (r > 0.75) { g.fillStyle = P.deco2; g.fillRect(X + 2, Y - 2, 1, 2); g.fillRect(X + 4, Y - 3, 1, 3); g.fillRect(X + 5, Y - 1, 1, 1); }
          else if (r > 0.6) { g.fillStyle = P.dark; g.fillRect(X + 3, Y - 1, 3, 1); }
        } else if (theme === 'snow') {
          if (r > 0.8) { g.fillStyle = '#ffffff'; g.fillRect(X + 2, Y - 1, 4, 1); }
        }
      }
      if (dn && r < 0.35) {
        if (theme === 'moss') { g.fillStyle = P.topD; const l = 3 + ((r * 20) | 0) % 7; g.fillRect(X + 3, Y + 8, 1, l); px(X + 3, Y + 8 + l, P.deco); px(X + 2, Y + 9 + (l >> 1), P.deco); }
        else if (theme === 'snow' || theme === 'cliff') { g.fillStyle = theme === 'snow' ? '#dfeaff' : '#b8cde8'; g.fillRect(X + 3, Y + 8, 2, 2); g.fillRect(X + 3, Y + 10, 1, 2); }
        else if (theme === 'crystal') { g.fillStyle = P.deco; g.fillRect(X + 4, Y + 8, 1, 3); px(X + 4, Y + 11, '#ffffff'); }
      }
    }
    return cv;
  }

  /* ---------- 배경 (챕터별) ---------- */
  function renderBg(theme, w, h) {
    const P = PAL[theme] || PAL.moss;
    const L = [];
    // 하늘
    const sky = mk(w, h), g = sky.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, h);
    P.sky.forEach((c, i) => gr.addColorStop(i / (P.sky.length - 1), c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (theme === 'snow' || theme === 'crystal' || theme === 'moss') {
      for (let i = 0; i < (theme === 'snow' ? 140 : 60); i++) {
        const x = hash(i, 1, 2) * w, y = hash(i, 3, 4) * h * (theme === 'moss' ? 0.5 : 0.8);
        g.fillStyle = `rgba(255,255,255,${0.3 + hash(i, 5, 6) * 0.6})`;
        g.fillRect(x | 0, y | 0, 1, 1);
      }
    }
    if (theme === 'moss') { g.fillStyle = 'rgba(255,240,210,.9)'; g.beginPath(); g.arc(w * 0.78, h * 0.28, 12, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,210,.12)'; g.beginPath(); g.arc(w * 0.78, h * 0.28, 22, 0, 7); g.fill(); }
    if (theme === 'stone') { g.fillStyle = 'rgba(255,230,150,.95)'; g.beginPath(); g.arc(w * 0.3, h * 0.62, 26, 0, 7); g.fill(); g.fillStyle = 'rgba(255,200,120,.15)'; g.beginPath(); g.arc(w * 0.3, h * 0.62, 44, 0, 7); g.fill(); }
    L.push({ c: sky, k: 0 });
    // 산/언덕 3겹
    const ridge = (col, base, amp, seed, k, jag) => {
      const c = mk(w * 2, h), q = c.getContext('2d');
      q.fillStyle = col; q.beginPath(); q.moveTo(0, h);
      for (let x = 0; x <= w * 2; x += 2) {
        const t = x / (w * 2) * Math.PI * 2;
        let y = base + Math.sin(t * 2 + seed) * amp * 0.5 + Math.sin(t * 5 + seed * 3) * amp * 0.3 + Math.sin(t * 11 + seed) * amp * 0.12;
        if (jag) y += (hash(x >> 2, seed | 0, 1) - 0.5) * jag;
        q.lineTo(x, y);
      }
      q.lineTo(w * 2, h); q.closePath(); q.fill();
      return { c, k };
    };
    if (theme === 'crystal') {
      // 동굴: 거대한 수정 기둥 실루엣
      const c = mk(w * 2, h), q = c.getContext('2d');
      for (let i = 0; i < 26; i++) {
        const x = hash(i, 9, 1) * w * 2, bw = 6 + hash(i, 2, 2) * 16, bh = 40 + hash(i, 3, 3) * 110;
        q.fillStyle = i % 3 ? P.far : '#241650';
        q.beginPath(); q.moveTo(x - bw, h); q.lineTo(x - bw * 0.6, h - bh); q.lineTo(x, h - bh - bw); q.lineTo(x + bw * 0.6, h - bh); q.lineTo(x + bw, h); q.fill();
        q.fillStyle = 'rgba(140,240,255,.10)'; q.fillRect(x - 1, h - bh, 1, bh);
      }
      for (let i = 0; i < 18; i++) { const x = hash(i, 19, 1) * w * 2, bh = 20 + hash(i, 13, 3) * 60, bw = 5 + hash(i, 12, 2) * 10; q.fillStyle = P.mid; q.beginPath(); q.moveTo(x - bw, 0); q.lineTo(x, bh); q.lineTo(x + bw, 0); q.fill(); }
      L.push({ c, k: 0.15 });
      L.push(ridge(P.near, h * 0.86, 16, 2.2, 0.3, 6));
    } else {
      L.push(ridge(P.far, h * (theme === 'cliff' ? 0.5 : 0.55), 40, 1.3, 0.08, theme === 'snow' ? 4 : 2));
      if (theme === 'snow') {
        // 먼 설산 꼭대기 눈
        const c = L[L.length - 1].c, q = c.getContext('2d');
        q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(220,235,255,.35)'; q.fillRect(0, 0, w * 2, h * 0.42); q.globalCompositeOperation = 'source-over';
      }
      L.push(ridge(P.mid, h * 0.7, 30, 4.1, 0.18, 3));
      const nr = ridge(P.near, h * 0.84, 18, 2.2, 0.3, 4);
      // 가까운 실루엣 나무/기둥
      const q = nr.c.getContext('2d'); q.fillStyle = P.near;
      for (let i = 0; i < 30; i++) {
        const x = hash(i, 7, 7) * w * 2, y = h * 0.8 + hash(i, 8, 8) * 10, s = 8 + hash(i, 9, 9) * 16;
        if (theme === 'moss' || theme === 'cliff' || theme === 'snow') { q.beginPath(); q.moveTo(x, y - s * 2.2); q.lineTo(x - s * 0.6, y); q.lineTo(x + s * 0.6, y); q.fill(); q.fillRect(x - 1, y, 2, 6); }
        else { q.fillRect(x - 2, y - s * 1.6, 4, s * 1.6 + 10); q.fillRect(x - 5, y - s * 1.6, 10, 2); }
      }
      L.push(nr);
    }
    return L;
  }

  /* ---------- 장치 그리기 ---------- */
  function spikes(g, W, theme) {
    const P = PAL[theme] || PAL.moss;
    for (const s of W.spikes) {
      const X = s.tx * TS, Y = s.ty * TS;
      g.fillStyle = P.spikeD;
      for (let i = 0; i < 2; i++) {
        const o = i * 4;
        g.beginPath();
        if (s.dir === 'u') { g.moveTo(X + o, Y + 8); g.lineTo(X + o + 2, Y + 2); g.lineTo(X + o + 4, Y + 8); }
        else if (s.dir === 'd') { g.moveTo(X + o, Y); g.lineTo(X + o + 2, Y + 6); g.lineTo(X + o + 4, Y); }
        else if (s.dir === 'l') { g.moveTo(X + 8, Y + o); g.lineTo(X + 2, Y + o + 2); g.lineTo(X + 8, Y + o + 4); }
        else { g.moveTo(X, Y + o); g.lineTo(X + 6, Y + o + 2); g.lineTo(X, Y + o + 4); }
        g.fill();
      }
      g.fillStyle = P.spike;
      for (let i = 0; i < 2; i++) {
        const o = i * 4;
        if (s.dir === 'u') { g.fillRect(X + o + 1, Y + 4, 1, 4); g.fillRect(X + o + 2, Y + 2, 1, 2); }
        else if (s.dir === 'd') { g.fillRect(X + o + 1, Y, 1, 4); g.fillRect(X + o + 2, Y + 4, 1, 2); }
        else if (s.dir === 'l') { g.fillRect(X + 4, Y + o + 1, 4, 1); g.fillRect(X + 2, Y + o + 2, 2, 1); }
        else { g.fillRect(X, Y + o + 1, 4, 1); g.fillRect(X + 4, Y + o + 2, 2, 1); }
      }
    }
  }
  function oneways(g, W, theme) {
    const P = PAL[theme] || PAL.moss;
    for (let y = 0; y < W.h; y++) for (let x = 0; x < W.w; x++) {
      if (W.grid[y * W.w + x] !== 2) continue;
      const X = x * TS, Y = y * TS;
      g.fillStyle = P.line; g.fillRect(X, Y, 8, 4);
      g.fillStyle = P.plat; g.fillRect(X, Y + 1, 8, 2);
      g.fillStyle = P.platL; g.fillRect(X, Y, 8, 1);
      g.fillStyle = P.line; g.fillRect(X + ((x & 1) ? 7 : 3), Y + 1, 1, 2);
      // 받침
      const L = W.grid[y * W.w + x - 1] !== 2, R = W.grid[y * W.w + x + 1] !== 2;
      g.fillStyle = P.plat;
      if (L) { g.fillRect(X + 1, Y + 4, 1, 2); }
      if (R) { g.fillRect(X + 6, Y + 4, 1, 2); }
    }
  }
  function crystal(g, c, t, theme) {
    const bob = Math.sin(t * 3 + c.cx) * 1.5;
    const x = c.cx, y = c.cy + bob;
    const two = c.kind === 2;
    if (!c.on) {
      g.strokeStyle = two ? 'rgba(140,255,170,.35)' : 'rgba(255,200,120,.35)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x + 4, y); g.lineTo(x, y + 5); g.lineTo(x - 4, y); g.closePath(); g.stroke();
      return;
    }
    const col = two ? ['#2fd07a', '#9dffbf', '#e8fff0'] : ['#ff7a2a', '#ffc15a', '#fff2c0'];
    glow(g, x, y, 16, two ? 'rgba(120,255,170,.35)' : 'rgba(255,170,80,.35)');
    g.fillStyle = '#1a0d08';
    g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 5, y); g.lineTo(x, y + 6); g.lineTo(x - 5, y); g.closePath(); g.fill();
    g.fillStyle = col[0]; g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x + 4, y); g.lineTo(x, y + 5); g.lineTo(x - 4, y); g.closePath(); g.fill();
    g.fillStyle = col[1]; g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x + 4, y); g.lineTo(x, y); g.closePath(); g.fill();
    g.fillStyle = col[2]; g.fillRect(x - 1, y - 3, 1, 2);
    if (two) { g.fillStyle = '#e8fff0'; g.fillRect(x - 3, y + 6, 2, 1); g.fillRect(x + 1, y + 6, 2, 1); }
    if ((t * 2 + c.cx) % 3 < 0.15) { g.fillStyle = '#fff'; g.fillRect(x + 2, y - 4, 1, 1); }
  }
  function spring(g, s, theme) {
    const P = PAL[theme] || PAL.moss;
    const pressed = s.t > 0.05;
    g.save();
    if (s.dir === 'u') {
      const X = s.x, Y = s.y + 5;
      g.fillStyle = P.line; g.fillRect(X, Y - 2, 8, 2);
      g.fillStyle = '#8a8f9c'; g.fillRect(X + 1, Y - 2, 6, 1);
      const hgt = pressed ? 2 : 5;
      g.fillStyle = '#c8ccd6';
      for (let i = 0; i < hgt; i += 2) g.fillRect(X + 2, Y - 3 - i, 4, 1);
      g.fillStyle = '#e8463a'; g.fillRect(X, Y - 4 - hgt, 8, 2);
      g.fillStyle = '#ff9a7a'; g.fillRect(X + 1, Y - 4 - hgt, 6, 1);
    } else {
      const d = s.dir === 'r' ? 1 : -1, X = d > 0 ? s.x - 3 : s.x + s.w + 3, Y = s.y;
      const ext = pressed ? 2 : 5;
      g.fillStyle = P.line; g.fillRect(d > 0 ? X : X - 2, Y, 2, 8);
      g.fillStyle = '#c8ccd6'; for (let i = 0; i < ext; i += 2) g.fillRect(d > 0 ? X + 2 + i : X - 3 - i, Y + 2, 1, 4);
      g.fillStyle = '#e8463a'; g.fillRect(d > 0 ? X + 2 + ext : X - 4 - ext, Y, 2, 8);
      g.fillStyle = '#ff9a7a'; g.fillRect(d > 0 ? X + 2 + ext : X - 4 - ext, Y + 1, 1, 6);
    }
    g.restore();
  }
  function crumble(g, c, t, theme) {
    const P = PAL[theme] || PAL.moss;
    if (c.st === 2) {
      // 다시 생길 자리 점선
      if (c.t < 0.6) { g.fillStyle = `rgba(255,255,255,${0.3 * (1 - c.t / 0.6)})`; g.fillRect(c.x, c.y, 8, 1); g.fillRect(c.x, c.y + 7, 8, 1); }
      return;
    }
    let ox = 0, oy = 0;
    if (c.st === 1) { ox = (Math.random() - 0.5) * 2; oy = (Math.random() - 0.5) * 1.5; }
    const X = Math.round(c.x + ox), Y = Math.round(c.y + oy);
    g.fillStyle = P.line; g.fillRect(X, Y, 8, 8);
    g.fillStyle = P.plat; g.fillRect(X + 1, Y + 1, 6, 6);
    g.fillStyle = P.platL; g.fillRect(X + 1, Y + 1, 6, 1); g.fillRect(X + 1, Y + 1, 1, 5);
    g.fillStyle = P.line; g.fillRect(X + 3, Y + 2, 1, 2); g.fillRect(X + 4, Y + 4, 1, 2); g.fillRect(X + 5, Y + 3, 1, 1);
    if (c.st === 1) { g.fillStyle = 'rgba(255,240,200,.5)'; g.fillRect(X + 1, Y + 1, 6, 6); }
  }
  function zip(g, z, t, theme) {
    const P = PAL[theme] || PAL.moss;
    // 레일
    const ax = z.x0 + z.w / 2, ay = z.y0 + z.h / 2, bx = z.x1 + z.w / 2, by = z.y1 + z.h / 2;
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
    g.strokeStyle = z.st === 2 ? '#ffd27a' : '#8a7aa8'; g.lineWidth = 1; g.setLineDash([2, 2]); g.lineDashOffset = -t * (z.st === 2 ? 40 : 6);
    g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.setLineDash([]);
    for (const [cx, cy] of [[ax, ay], [bx, by]]) { g.fillStyle = '#2a2236'; g.beginPath(); g.arc(cx, cy, 3, 0, 7); g.fill(); g.fillStyle = '#b5a8d0'; g.fillRect(cx - 0.5, cy - 0.5, 1, 1); }
    let ox = 0, oy = 0;
    if (z.st === 1 || z.st === 3) { ox = (Math.random() - 0.5) * 1.5; oy = (Math.random() - 0.5) * 1.5; }
    const X = Math.round(z.x + ox), Y = Math.round(z.y + oy), w = z.w, h = z.h;
    g.fillStyle = '#0c0a12'; g.fillRect(X, Y, w, h);
    g.fillStyle = '#3d3550'; g.fillRect(X + 1, Y + 1, w - 2, h - 2);
    g.fillStyle = '#5d5378'; g.fillRect(X + 1, Y + 1, w - 2, 1); g.fillRect(X + 1, Y + 1, 1, h - 2);
    g.fillStyle = '#241f30'; g.fillRect(X + 1, Y + h - 2, w - 2, 1);
    // 볼트
    g.fillStyle = '#8f84aa';
    g.fillRect(X + 2, Y + 2, 1, 1); g.fillRect(X + w - 3, Y + 2, 1, 1); g.fillRect(X + 2, Y + h - 3, 1, 1); g.fillRect(X + w - 3, Y + h - 3, 1, 1);
    // 가운데 문양 (불빛)
    const cx = X + w / 2, cy = Y + h / 2;
    const on = z.st === 1 || z.st === 2, back = z.st === 4;
    const col = on ? '#ffd27a' : back ? '#ff6a5a' : '#6fd0ff';
    glow(g, cx, cy, on ? 14 : 8, on ? 'rgba(255,210,120,.35)' : back ? 'rgba(255,100,80,.25)' : 'rgba(110,210,255,.22)');
    g.fillStyle = '#120e1a'; g.fillRect(cx - 3, cy - 3, 6, 6);
    g.fillStyle = col; g.fillRect(cx - 2, cy - 1, 4, 2); g.fillRect(cx - 1, cy - 2, 2, 4);
    // 진행 방향 화살표
    const dx = Math.sign(z.x1 - z.x0), dy = Math.sign(z.y1 - z.y0);
    g.fillStyle = col;
    if (w >= 24 || h >= 24) { const ax2 = cx + dx * (w / 2 - 4), ay2 = cy + dy * (h / 2 - 4); if (dx || dy) g.fillRect(ax2 - 1, ay2 - 1, 2, 2); }
  }
  function ember(g, e, t, x, y) {
    const b = Math.sin(t * 4 + e.id) * 1.2;
    y += b;
    glow(g, x, y, 14, 'rgba(255,140,60,.40)');
    g.fillStyle = '#7a1e10'; g.beginPath(); g.arc(x, y + 1, 4, 0, 7); g.fill();
    g.fillStyle = '#ff5a2a'; g.beginPath(); g.moveTo(x - 3.5, y + 1); g.quadraticCurveTo(x - 3, y - 4, x, y - 6 - Math.sin(t * 9) * 1); g.quadraticCurveTo(x + 3, y - 4, x + 3.5, y + 1); g.arc(x, y + 1, 3.5, 0, Math.PI); g.fill();
    g.fillStyle = '#ffc05a'; g.beginPath(); g.moveTo(x - 2, y + 1); g.quadraticCurveTo(x - 1.5, y - 2, x, y - 3.5 - Math.sin(t * 11) * 0.8); g.quadraticCurveTo(x + 1.5, y - 2, x + 2, y + 1); g.arc(x, y + 1, 2, 0, Math.PI); g.fill();
    g.fillStyle = '#fff6d0'; g.fillRect(x - 1, y, 2, 2);
  }
  function glow(g, x, y, r, col) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /* ---------- 여우불 '루미' ----------
     k 테두리  o 주황  d 진한 주황  w 크림  p 귀 안쪽  e 눈  n 코  b 볼 */
  const FOXPAL = { k: '#2a1610', o: '#f28a3a', d: '#c8602a', w: '#fff1dc', p: '#ffb3a0', e: '#1a0e14', n: '#2a1610', b: '#ff9a8a', s: '#ffffff' };
  const BODY = {
    idle: [
      '.k.....k..',
      'kok...kok.',
      'kpokkkopk.',
      'kooooooook',
      'koooooseok',
      'kowboooewk',
      '.kwwwwwwnk',
      '..kddddk..',
      '.kdwwwdok.',
      '.kowwwook.',
      '..koooook.',
      '..kk...kk.',
    ],
    blink: [
      '.k.....k..',
      'kok...kok.',
      'kpokkkopk.',
      'kooooooook',
      'kooooooook',
      'kowboookwk',
      '.kwwwwwwnk',
      '..kddddk..',
      '.kdwwwdok.',
      '.kowwwook.',
      '..koooook.',
      '..kk...kk.',
    ],
    run1: [
      '.k.....k..',
      'kok...kok.',
      'kpokkkopk.',
      'kooooooook',
      'koooooseok',
      'kowboooewk',
      '.kwwwwwwnk',
      '..kddddk..',
      '.kdwwwdok.',
      '.kowwwook.',
      '.kooookkk.',
      '.kk.......',
    ],
    run2: [
      '.k.....k..',
      'kok...kok.',
      'kpokkkopk.',
      'kooooooook',
      'koooooseok',
      'kowboooewk',
      '.kwwwwwwnk',
      '..kddddk..',
      '.kdwwwdok.',
      '.kowwwook.',
      '..kooookk.',
      '....kk..k.',
    ],
    jump: [
      '.k.....k..',
      'kok...kok.',
      'kpokkkopk.',
      'kooooooook',
      'koooooseok',
      'kowboooewk',
      '.kwwwwwwnk',
      '..kddddk..',
      '.kdwwwdok.',
      'kkowwwookk',
      '..kooook..',
      '..........',
    ],
    fall: [
      'k.......k.',
      'kok...kok.',
      'kpokkkopk.',
      'kooooooook',
      'koooooseok',
      'kowboooewk',
      '.kwwwwwwnk',
      '..kddddk..',
      '.kdwwwdokk',
      '.kowwwook.',
      '.kkoooookk',
      '..........',
    ],
    climb: [
      '.k.....k..',
      'kok...kokk',
      'kpokkkopok',
      'koooooooo.',
      'koooooseok',
      'kowboooewk',
      '.kwwwwwwnk',
      '..kddddkok',
      '.kdwwwdok.',
      '.kowwwook.',
      '..koooookk',
      '..kk......',
    ],
    dash: [
      '..........',
      '.k.....k..',
      'kok...kok.',
      'kpokkkopkk',
      'koooooooook',
      'kowboooeowk',
      '.kwwwwwwwnk',
      '..kddddddk.',
      '.kowwwwwok.',
      '..kooooook.',
      '...kk..kk..',
      '..........',
    ],
  };
  const sprCache = {};
  function sprite(name, tint) {
    const key = name + (tint || '');
    if (sprCache[key]) return sprCache[key];
    const rows = BODY[name], w = 11, h = rows.length;
    const c = mk(w, h), g = c.getContext('2d');
    rows.forEach((r, y) => [...r].forEach((ch, x) => {
      if (ch === '.') return;
      let col = FOXPAL[ch];
      if (tint === 'red' && 'odw'.includes(ch)) col = ch === 'w' ? '#ffd0d0' : '#ff4a4a';
      if (tint === 'white' && ch !== 'k' && ch !== 'e') col = '#ffffff';
      if (tint === 'ghost') col = ch === 'k' ? 'rgba(0,0,0,0)' : 'rgba(255,255,255,1)';
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }));
    sprCache[key] = c;
    return c;
  }
  /** 꼬리 불 색: 대시 수에 따라 */
  function flameCols(dashes, low) {
    if (dashes >= 2) return ['#5ff0ff', '#c8fdff', 'rgba(110,240,255,.45)'];
    if (dashes === 1) return ['#ff6a1e', '#ffd25a', 'rgba(255,140,50,.45)'];
    return ['#5d6a86', '#9aa6c0', 'rgba(0,0,0,0)'];
  }

  window.ART = { PAL, TS, renderRoom, renderBg, spikes, oneways, crystal, spring, crumble, zip, ember, glow, sprite, flameCols, hash, mk };
})();
