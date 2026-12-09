/* =====================================================================
   game.js — 게임 진행 · 그리기 · 카메라 · 파티클 · 방 이동 · 죽음/부활
   화면은 320×180 픽셀 캔버스에 그린 뒤 크게 늘려서 보여줘요.
   ===================================================================== */
(function () {
  'use strict';
  const VW = 320, VH = 180, TS = 8;
  const { DT } = PHYS;
  const view = document.getElementById('view');
  const vg = view.getContext('2d');
  const buf = ART.mk(VW, VH), g = buf.getContext('2d');
  const light = ART.mk(VW, VH), lg = light.getContext('2d');

  const G = {
    mode: 'menu', ci: 0, ri: 0, W: null, p: null, roomCv: null, bg: null, theme: 'moss',
    cam: { x: 0, y: 0 }, shake: 0, flash: 0, t: 0, parts: [], trail: [], tail: [],
    deathT: 0, spawnT: 0, wipe: null, deaths: 0, time: 0, emb: [], newEmb: [],
    anim: { sx: 1, sy: 1, run: 0, blinkT: 2, lowT: 0 }, hintShown: {}, demo: null, paused: false,
    speed: 1, settings: { shake: 1 }, onChapterEnd: null, onRoom: null, onEmber: null, onDeath: null,
    ambient: [], noRender: false,
  };
  window.GAME = G;

  /* ---------- 화면 크기 ---------- */
  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = innerWidth, h = innerHeight;
    view.width = Math.round(w * dpr); view.height = Math.round(h * dpr);
    view.style.width = w + 'px'; view.style.height = h + 'px';
    G.dpr = dpr;
  }
  addEventListener('resize', fit); fit();

  /* ---------- 방 불러오기 ---------- */
  function chap() { return LEVELS.CHAPTERS[G.ci]; }
  function loadRoom(ci, ri, keepStats) {
    G.ci = ci; G.ri = ri;
    const C = chap(), R = C.rooms[ri];
    G.theme = C.tile;
    G.W = PHYS.build(R);
    G.W.ci = ci; G.W.ri = ri;
    // 이미 모은 불씨는 흐리게
    for (const e of G.W.embers) if (G.owned && G.owned(ci, ri, e.id)) e.st = 3;
    for (const e of G.W.embers) if (G.emb.includes(`${ci}-${ri}-${e.id}`)) e.st = 3;
    G.p = PHYS.newPlayer(G.W, G.assist);
    G.roomCv = ART.renderRoom(G.W, G.theme);
    if (!G.bg || G.bgTheme !== G.theme) { G.bg = ART.renderBg(G.theme, VW, VH); G.bgTheme = G.theme; initAmbient(); }
    G.parts.length = 0; G.trail.length = 0; G.beacon = null;
    resetTail();
    snapCam();
    if (!keepStats) { G.deaths = 0; G.time = 0; G.emb = []; }
    AUD.setWind(!!G.W.wind, Math.abs(G.W.wind) / 50);
    if (G.onRoom) G.onRoom(ci, ri, R);
  }
  function respawn() {
    const ci = G.ci, ri = G.ri;
    const R = chap().rooms[ri];
    G.W = PHYS.build(R); G.W.ci = ci; G.W.ri = ri;
    for (const e of G.W.embers) if ((G.owned && G.owned(ci, ri, e.id)) || G.emb.includes(`${ci}-${ri}-${e.id}`)) e.st = 3;
    G.p = PHYS.newPlayer(G.W, G.assist);
    G.spawnT = 0.35; resetTail(); G.trail.length = 0;
    AUD.play('respawn');
  }
  function resetTail() {
    G.tail = [];
    const p = G.p; if (!p) return;
    for (let i = 0; i < 6; i++) G.tail.push({ x: p.x + 4 - p.facing * (3 + i * 1.5), y: p.y + 7 - i * 0.6 });
  }
  function snapCam() {
    const W = G.W, p = G.p;
    G.cam.x = clamp(p.x + 4 - VW / 2, 0, Math.max(0, W.pw - VW));
    G.cam.y = clamp(p.y + 6 - VH / 2, 0, Math.max(0, W.ph - VH));
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- 파티클 ---------- */
  function part(o) { G.parts.push(Object.assign({ vx: 0, vy: 0, life: 0.5, max: 0.5, s: 1, g: 0, col: '#fff', drag: 0, glow: 0 }, o)); if (G.parts.length > 600) G.parts.shift(); }
  function burst(x, y, n, col, spd, life, opt) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = spd * (0.4 + Math.random() * 0.6);
      part(Object.assign({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * (0.6 + Math.random() * 0.4), max: life, col: col[(Math.random() * col.length) | 0], s: Math.random() < 0.3 ? 2 : 1, drag: 3 }, opt || {}));
    }
  }
  function dust(x, y, n, dir) {
    for (let i = 0; i < n; i++) part({ x: x + (Math.random() - 0.5) * 6, y: y - 1, vx: (dir || (Math.random() - 0.5) * 2) * (20 + Math.random() * 30), vy: -Math.random() * 20, life: 0.35, max: 0.35, col: 'rgba(255,255,255,.75)', s: Math.random() < 0.5 ? 2 : 1, drag: 4, g: -10 });
  }
  function shake(a) { G.shake = Math.max(G.shake, a * (G.settings.shake == null ? 1 : G.settings.shake)); }

  /* ---------- 배경의 떠다니는 것들 ---------- */
  function initAmbient() {
    G.ambient = [];
    const n = { moss: 28, stone: 26, crystal: 34, cliff: 40, snow: 70 }[G.theme] || 20;
    for (let i = 0; i < n; i++) G.ambient.push({ x: Math.random() * VW, y: Math.random() * VH, s: Math.random(), ph: Math.random() * 7 });
  }
  function drawAmbient(dt) {
    const th = G.theme, wind = G.W ? G.W.wind : 0;
    for (const a of G.ambient) {
      if (th === 'moss') { // 반딧불
        a.x += Math.sin(G.t * 0.7 + a.ph) * 6 * dt; a.y += Math.cos(G.t * 0.5 + a.ph * 2) * 5 * dt;
        const on = 0.5 + 0.5 * Math.sin(G.t * 2 + a.ph * 5);
        g.fillStyle = `rgba(220,255,140,${0.25 + on * 0.6})`; g.fillRect(a.x | 0, a.y | 0, 1, 1);
        if (on > 0.8) { g.fillStyle = 'rgba(220,255,140,.15)'; g.fillRect((a.x | 0) - 1, (a.y | 0) - 1, 3, 3); }
      } else if (th === 'stone') { // 먼지
        a.x += (8 + a.s * 10) * dt; a.y += Math.sin(G.t + a.ph) * 3 * dt;
        g.fillStyle = `rgba(255,220,170,${0.2 + a.s * 0.3})`; g.fillRect(a.x | 0, a.y | 0, 1, 1);
      } else if (th === 'crystal') { // 반짝이
        a.y -= (3 + a.s * 5) * dt;
        const on = Math.max(0, Math.sin(G.t * 3 + a.ph * 9));
        g.fillStyle = a.s > 0.5 ? `rgba(140,245,255,${on * 0.8})` : `rgba(255,150,230,${on * 0.7})`;
        g.fillRect(a.x | 0, a.y | 0, 1, 1);
        if (on > 0.9) { g.fillRect((a.x | 0) - 1, a.y | 0, 3, 1); g.fillRect(a.x | 0, (a.y | 0) - 1, 1, 3); }
      } else if (th === 'cliff') { // 바람 줄기
        const sp = (wind || 30) * (2.5 + a.s * 2);
        a.x += sp * dt; a.y += Math.sin(G.t * 2 + a.ph) * 4 * dt;
        const len = 6 + a.s * 14;
        g.fillStyle = `rgba(255,255,255,${0.15 + a.s * 0.35})`;
        g.fillRect(a.x | 0, a.y | 0, len | 0, 1);
      } else if (th === 'snow') { // 눈
        a.x += (Math.sin(G.t + a.ph) * 8 + (wind || 0) * 1.5) * dt; a.y += (10 + a.s * 18) * dt;
        g.fillStyle = `rgba(255,255,255,${0.4 + a.s * 0.5})`; g.fillRect(a.x | 0, a.y | 0, a.s > 0.7 ? 2 : 1, a.s > 0.7 ? 2 : 1);
      }
      if (a.x > VW + 20) a.x -= VW + 40; if (a.x < -20) a.x += VW + 40;
      if (a.y > VH + 4) a.y -= VH + 8; if (a.y < -4) a.y += VH + 8;
    }
  }

  /* ---------- 사건 처리 (소리·파티클·흔들림) ---------- */
  function handle(ev) {
    const p = G.p;
    for (const e of ev) {
      switch (e[0]) {
        case 'jump': AUD.play('jump'); dust(e[1], e[2], 4); G.anim.sx = 0.7; G.anim.sy = 1.35; break;
        case 'super': case 'hyper': AUD.play('super'); dust(e[1], e[2], 8, -p.facing); G.anim.sx = 1.4; G.anim.sy = 0.7; break;
        case 'walljump': AUD.play('walljump'); for (let i = 0; i < 5; i++) part({ x: e[1], y: e[2] + (Math.random() - 0.5) * 8, vx: e[3] * (20 + Math.random() * 30), vy: (Math.random() - 0.5) * 20, life: 0.3, max: 0.3, col: 'rgba(255,255,255,.8)', drag: 4 }); G.anim.sx = 0.75; G.anim.sy = 1.3; break;
        case 'climbjump': AUD.play('climbjump'); G.anim.sx = 0.75; G.anim.sy = 1.3; break;
        case 'land': { const v = e[3] || 0; AUD.play('land', v); dust(e[1], e[2], v > 150 ? 7 : 3); G.anim.sx = 1.1 + Math.min(0.4, v / 400); G.anim.sy = 1 - Math.min(0.35, v / 450); break; }
        case 'dash': {
          AUD.play('dash'); shake(2.5);
          G.anim.sx = 1 + Math.abs(e[3]) * 0.45 - Math.abs(e[4]) * 0.3; G.anim.sy = 1 + Math.abs(e[4]) * 0.45 - Math.abs(e[3]) * 0.3;
          G.dashFx = { x: e[1], y: e[2], dx: e[3], dy: e[4], t: 0.25 };
          const col = p.dashes >= 1 ? ['#8ff7ff', '#e6ffff'] : ['#ffb35a', '#ffe7a0', '#ff6a2a'];
          for (let i = 0; i < 10; i++) part({ x: e[1], y: e[2], vx: -e[3] * (40 + Math.random() * 60) + (Math.random() - 0.5) * 40, vy: -e[4] * (40 + Math.random() * 60) + (Math.random() - 0.5) * 40, life: 0.4, max: 0.4, col: col[i % col.length], drag: 5, glow: 1 });
          break;
        }
        case 'refill': AUD.play('refill'); break;
        case 'grab': AUD.play('grab'); break;
        case 'hop': AUD.play('hop'); break;
        case 'slide': if (Math.random() < 0.6) part({ x: e[1], y: e[2], vx: 0, vy: -10, life: 0.25, max: 0.25, col: 'rgba(255,255,255,.6)' }); break;
        case 'crystal': { const c = e[1]; AUD.play('crystal', c.kind === 2); shake(1.5); burst(c.cx, c.cy, 16, c.kind === 2 ? ['#9dffbf', '#e8fff0', '#2fd07a'] : ['#ffc15a', '#fff2c0', '#ff7a2a'], 90, 0.5, { glow: 1 }); G.flash = 0.08; break; }
        case 'crystalBack': AUD.play('crystalBack'); burst(e[1].cx, e[1].cy, 6, ['#ffffff'], 30, 0.3); break;
        case 'spring': AUD.play('spring'); { const s = e[1]; dust(s.x + 4, s.y + 4, 5); } G.anim.sx = 0.6; G.anim.sy = 1.5; break;
        case 'crumble': AUD.play('crumble'); break;
        case 'crumbleBreak': { const c = e[1]; AUD.play('crumbleBreak'); const P = ART.PAL[G.theme]; for (let i = 0; i < 6; i++) part({ x: c.x + Math.random() * 8, y: c.y + Math.random() * 8, vx: (Math.random() - 0.5) * 40, vy: -Math.random() * 30, g: 400, life: 0.7, max: 0.7, col: i % 2 ? P.plat : P.platL, s: 2 }); break; }
        case 'crumbleBack': burst(e[1].x + 4, e[1].y + 4, 4, ['rgba(255,255,255,.6)'], 20, 0.3); break;
        case 'zipStart': AUD.play('zipStart'); break;
        case 'zipHit': { AUD.play('zipHit'); shake(4); const z = e[1]; for (let i = 0; i < 12; i++) part({ x: z.x + Math.random() * z.w, y: z.y + Math.random() * z.h, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120, life: 0.4, max: 0.4, col: i % 2 ? '#ffd27a' : '#ffffff', drag: 4, glow: 1 }); break; }
        case 'emberTouch': AUD.play('emberTouch'); burst(e[1].sx, e[1].sy, 10, ['#ffc05a', '#ff5a2a', '#fff6d0'], 60, 0.5, { glow: 1 }); break;
        case 'emberGet': {
          const em = e[1]; AUD.play('emberGet');
          const key = `${G.ci}-${G.ri}-${em.id}`;
          if (!G.emb.includes(key)) G.emb.push(key);
          burst(p.x + 4, p.y - 6, 24, ['#ffc05a', '#ff5a2a', '#fff6d0', '#ffffff'], 110, 0.8, { glow: 1 });
          G.emberPop = { x: p.x + 4, y: p.y - 10, t: 1.6 };
          if (G.onEmber) G.onEmber(key);
          break;
        }
        case 'die': {
          AUD.play('die'); shake(6); G.flash = 0.12;
          G.deathT = 0.75; G.deaths++; G.deathAt = { x: e[1], y: e[2] };
          const col = ['#ff6a1e', '#ffd25a', '#ffffff', '#f28a3a'];
          for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; part({ x: e[1], y: e[2], vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, life: 0.55, max: 0.55, col: col[i % 4], s: 2, drag: 3.5, glow: 1 }); }
          if (G.onDeath) G.onDeath();
          break;
        }
        case 'exit': break;
      }
    }
  }

  /* ---------- 진행 ---------- */
  function stepGame() {
    const p = G.p, W = G.W;
    if (G.deathT > 0) {
      G.deathT -= DT;
      if (G.deathT <= 0) respawn();
      return;
    }
    if (G.wipe) return;
    const R = chap().rooms[G.ri];
    if (G.beacon) {
      G.beacon.t += DT;
      PHYS.step(W, p, { x: 0, y: 0, jump: false, jumpP: false, dashP: false, grab: false }, []);
      if (G.beacon.t > 2.6 && !G.beacon.done) { G.beacon.done = true; p.exited = 'r'; nextRoom(); }
      return;
    }
    if (R.final && !p.dead && p.x > W.pw - 64 && p.onGround) {
      G.beacon = { t: 0 }; AUD.play('chapter'); AUD.play('emberGet'); shake(3); G.flash = 0.15;
      const bx = W.pw - 36, by = R.map.length * 0 + G.beaconY - 10;
      burst(bx, by, 40, ['#ffc05a', '#ff5a2a', '#fff6d0', '#ffffff'], 140, 1.2, { glow: 1 });
      IN.clear();
      return;
    }
    const inp = G.demo ? G.demo() : IN.take();
    const ev = PHYS.step(W, p, inp, []);
    handle(ev);
    if (!p.dead) G.time += DT;
    if (p.exited) nextRoom();
    // 대시 잔상
    if (p.st === 'dash' && ((G.t * 60) | 0) % 2 === 0) G.trail.push({ x: p.x, y: p.y, f: p.facing, life: 0.3, spr: 'dash' });
  }
  function nextRoom() {
    const C = chap();
    const last = G.ri >= C.rooms.length - 1;
    AUD.play('wipe');
    G.wipe = {
      t: 0, dur: 0.6, swap: false, dir: G.p.exited,
      done: () => {
        if (last) { G.mode = 'end'; G.beacon = null; if (G.onChapterEnd) G.onChapterEnd(); }
        else { loadRoom(G.ci, G.ri + 1, true); }
      },
    };
  }

  /* ---------- 그리기 ---------- */
  function updateAnim(dt) {
    const p = G.p, A = G.anim;
    A.sx += (1 - A.sx) * Math.min(1, dt * 12); A.sy += (1 - A.sy) * Math.min(1, dt * 12);
    if (p.onGround && Math.abs(p.vx) > 10) A.run += dt * Math.abs(p.vx) / 9; else A.run = 0;
    A.blinkT -= dt; if (A.blinkT < -0.12) A.blinkT = 2 + Math.random() * 3;
    // 꼬리: 몸 뒤쪽에서 출발, 불꽃처럼 위로 살짝
    const f = p.facing;
    const bx = p.x + 4 - f * 4, by = p.y + 8;
    const T = G.tail;
    if (!T.length) resetTail();
    T[0].x = bx; T[0].y = by;
    for (let i = 1; i < T.length; i++) {
      const a = T[i], b = T[i - 1];
      // 뿌리 쪽은 뒤로, 끝으로 갈수록 위로 말려 올라가요
      const k = i / (T.length - 1);
      a.x += (-f * (0.9 - k * 0.7)) * dt * 30; a.y += (-(0.05 + k * 0.9) - Math.sin(G.t * 7 + i * 0.8) * 0.12) * dt * 30;
      const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1, L = i === 1 ? 1.6 : 2;
      if (d > L) { a.x = b.x + dx / d * L; a.y = b.y + dy / d * L; }
    }
    // 힘 없음 경고
    if (p.st === 'climb' && p.stamina < 20 && !p.infStamina) { A.lowT -= dt; if (A.lowT <= 0) { A.lowT = 0.18; AUD.play('lowStam'); } }
    for (const tr of G.trail) tr.life -= dt;
    while (G.trail.length && G.trail[0].life <= 0) G.trail.shift();
  }

  function drawPlayer(cx, cy) {
    const p = G.p, A = G.anim;
    if (p.dead) return;
    const low = p.st === 'climb' ? p.stamina < 20 : p.stamina < 20 && !p.onGround;
    const flashRed = low && !p.infStamina && Math.floor(G.t * 10) % 2 === 0;
    const [c1, c2, gl] = ART.flameCols(p.dashes, low);
    const T = G.tail;
    // 꼬리 불꽃 빛
    if (p.dashes > 0) ART.glow(g, T[T.length - 1].x - cx, T[T.length - 1].y - cy, 22, gl);
    const RAD = [1.8, 2.5, 2.9, 2.8, 2.4, 1.9];
    for (let i = T.length - 1; i >= 0; i--) {
      const n = T[i], r = RAD[i] + (i === T.length - 1 ? Math.sin(G.t * 20) * 0.3 : 0);
      g.fillStyle = '#2a1610'; g.beginPath(); g.arc(n.x - cx, n.y - cy, r + 0.9, 0, 7); g.fill();
    }
    for (let i = T.length - 1; i >= 0; i--) {
      const n = T[i], r = RAD[i];
      g.fillStyle = i < 3 ? (flashRed ? '#ff4a4a' : i === 2 ? '#f6a04e' : '#f28a3a') : i === 3 ? c1 : c2;
      g.beginPath(); g.arc(n.x - cx, n.y - cy, r, 0, 7); g.fill();
      if (i < 3) { g.fillStyle = flashRed ? '#ff8a8a' : '#ffc27a'; g.fillRect(Math.round(n.x - cx - 1), Math.round(n.y - cy - r + 0.5), 2, 1); }
    }
    // 불꽃 끝
    const tip = T[T.length - 1];
    if (p.dashes > 0) {
      const fl = 2 + Math.sin(G.t * 24) * 0.8;
      g.fillStyle = c1; g.beginPath(); g.moveTo(tip.x - cx - 1.6, tip.y - cy); g.lineTo(tip.x - cx, tip.y - cy - 2 - fl * 0.6); g.lineTo(tip.x - cx + 1.6, tip.y - cy); g.fill();
      g.fillStyle = p.dashes >= 2 ? '#ffffff' : '#fff2b0'; g.fillRect(Math.round(tip.x - cx - 0.5), Math.round(tip.y - cy - 1), 1, 2);
      if (Math.random() < 0.25 && !G.paused) part({ x: tip.x, y: tip.y - 3, vx: (Math.random() - 0.5) * 10, vy: -15 - Math.random() * 20, life: 0.45, max: 0.45, col: p.dashes >= 2 ? '#c8fdff' : '#ffd25a', glow: 1 });
    } else if (Math.random() < 0.08 && !G.paused) part({ x: tip.x, y: tip.y - 2, vx: (Math.random() - 0.5) * 6, vy: -10, life: 0.6, max: 0.6, col: 'rgba(160,170,190,.6)' });
    // 몸
    let name = 'idle';
    if (p.st === 'dash') name = 'dash';
    else if (p.st === 'climb') name = 'climb';
    else if (!p.onGround) name = p.vy < 0 ? 'jump' : 'fall';
    else if (Math.abs(p.vx) > 10) name = (Math.floor(A.run) % 2) ? 'run1' : 'run2';
    else if (A.blinkT < 0) name = 'blink';
    const spr = ART.sprite(name, flashRed ? 'red' : (G.spawnT > 0 ? 'white' : null));
    const sw = spr.width * A.sx, sh = spr.height * A.sy;
    const bob = name === 'idle' || name === 'blink' ? (Math.sin(G.t * 3) > 0.6 ? 1 : 0) : 0;
    const x = Math.round(p.x + 4 - cx), y = Math.round(p.y + p.h - cy);
    g.save(); g.translate(x, y);
    if (p.facing < 0) g.scale(-1, 1);
    g.drawImage(spr, Math.round(-sw / 2 + 0.5), Math.round(-sh + bob), Math.round(sw), Math.round(sh));
    g.restore();
  }

  function render(dt) {
    const W = G.W, p = G.p;
    // 카메라
    const tx = clamp(p.x + 4 - VW / 2, 0, Math.max(0, W.pw - VW)), ty = clamp(p.y + 6 - VH / 2, 0, Math.max(0, W.ph - VH));
    G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 8); G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 8);
    let sx = 0, sy = 0;
    if (G.shake > 0) { sx = (Math.random() - 0.5) * G.shake * 2; sy = (Math.random() - 0.5) * G.shake * 2; G.shake = Math.max(0, G.shake - dt * 30); }
    const cx = Math.round(G.cam.x + sx), cy = Math.round(G.cam.y + sy);

    // 배경
    for (const L of G.bg) {
      if (!L.k) { g.drawImage(L.c, 0, 0); continue; }
      const off = (((G.cam.x * L.k + G.t * (G.theme === 'cliff' ? L.k * 20 : 2) * L.k) % L.c.width) + L.c.width) % L.c.width;
      g.drawImage(L.c, -off, 0); g.drawImage(L.c, -off + L.c.width, 0);
    }
    if (G.theme === 'snow') drawAurora();
    drawAmbient(dt);
    g.fillStyle = ART.PAL[G.theme].fog; g.fillRect(0, 0, VW, VH);

    g.save(); g.translate(-cx, -cy);
    // 기계 레일 먼저
    for (const z of W.zips) ART.zip(g, z, G.t, G.theme);
    g.drawImage(G.roomCv, 0, 0);
    ART.oneways(g, W, G.theme);
    ART.spikes(g, W, G.theme);
    for (const c of W.crumbles) ART.crumble(g, c, G.t, G.theme);
    for (const s of W.springs) ART.spring(g, s, G.theme);
    for (const c of W.crystals) ART.crystal(g, c, G.t, G.theme);
    if (chap().rooms[G.ri].final) drawBeacon();
    // 불씨
    for (const e of W.embers) {
      if (e.st === 0) ART.ember(g, e, G.t, e.sx, e.sy);
      else if (e.st === 3) { g.globalAlpha = 0.3; ART.ember(g, e, G.t, e.sx, e.sy); g.globalAlpha = 1; }
    }
    g.restore();

    // 따라오는 불씨
    if (p.ember) {
      const em = p.ember;
      em.fx = em.fx == null ? em.sx : em.fx; em.fy = em.fy == null ? em.sy : em.fy;
      const tx2 = p.x + 4 - p.facing * 12, ty2 = p.y - 6;
      em.fx += (tx2 - em.fx) * Math.min(1, dt * 6); em.fy += (ty2 - em.fy) * Math.min(1, dt * 6);
      ART.ember(g, em, G.t, em.fx - cx, em.fy - cy);
    }
    // 잔상
    for (const tr of G.trail) {
      const spr = ART.sprite(tr.spr, 'ghost');
      g.globalAlpha = tr.life / 0.3 * 0.7;
      g.save(); g.translate(Math.round(tr.x + 4 - cx), Math.round(tr.y + 11 - cy)); if (tr.f < 0) g.scale(-1, 1);
      g.globalCompositeOperation = 'source-over';
      g.filter = 'none';
      g.globalCompositeOperation = 'lighter'; g.drawImage(tintGhost(spr, p.dashes > 0 ? '#5fd8ff' : '#ff8a3a'), -5, -spr.height); g.globalCompositeOperation = 'source-over';
      g.restore(); g.globalAlpha = 1;
    }
    drawPlayer(cx, cy);
    if (G.spawnT > 0) {
      G.spawnT -= dt;
      const k = G.spawnT / 0.35;
      g.strokeStyle = `rgba(255,210,120,${k})`; g.lineWidth = 1;
      g.beginPath(); g.arc(p.x + 4 - cx, p.y + 6 - cy, 4 + k * 24, 0, 7); g.stroke();
    }

    // 파티클
    for (let i = G.parts.length - 1; i >= 0; i--) {
      const q = G.parts[i];
      q.life -= dt; if (q.life <= 0) { G.parts.splice(i, 1); continue; }
      q.vx -= q.vx * q.drag * dt; q.vy -= q.vy * q.drag * dt; q.vy += q.g * dt;
      q.x += q.vx * dt; q.y += q.vy * dt;
      const a = Math.min(1, q.life / q.max * 1.5);
      g.globalAlpha = a; g.fillStyle = q.col;
      const s = q.s * (q.life / q.max > 0.5 ? 1 : 0.5) + 0.5;
      g.fillRect(Math.round(q.x - cx - s / 2), Math.round(q.y - cy - s / 2), Math.ceil(s), Math.ceil(s));
      if (q.glow) { g.globalAlpha = a * 0.25; g.fillRect(Math.round(q.x - cx) - 1, Math.round(q.y - cy) - 1, 3, 3); }
    }
    g.globalAlpha = 1;
    // 대시 충격파
    if (G.dashFx) {
      const d = G.dashFx; d.t -= dt;
      if (d.t <= 0) G.dashFx = null;
      else { const k = 1 - d.t / 0.25; g.strokeStyle = `rgba(255,255,255,${(1 - k) * 0.8})`; g.lineWidth = 1; g.beginPath(); g.arc(d.x - cx, d.y - cy, 3 + k * 16, 0, 7); g.stroke(); }
    }

    // 동굴은 어둡게, 빛만 보이게
    if (G.theme === 'crystal') drawDark(cx, cy);
    // 불씨 획득 글자
    if (G.emberPop) {
      const e = G.emberPop; e.t -= dt;
      if (e.t <= 0) G.emberPop = null;
      else { g.globalAlpha = Math.min(1, e.t * 2); drawText('+1', Math.round(e.x - cx), Math.round(e.y - cy - (1.6 - e.t) * 10), '#ffd27a'); g.globalAlpha = 1; }
    }
    if (G.flash > 0) { g.fillStyle = `rgba(255,255,255,${G.flash * 3})`; g.fillRect(0, 0, VW, VH); G.flash -= dt; }
    // 죽음: 어두운 테두리
    if (G.deathT > 0) { g.fillStyle = `rgba(20,5,10,${0.35 * Math.min(1, (0.75 - G.deathT) * 4)})`; g.fillRect(0, 0, VW, VH); }
    drawWipe(dt);
  }
  // 정상의 큰 화로: 루미가 닿으면 불이 붙어요
  function drawBeacon() {
    const W = G.W;
    const bx = W.pw - 36;
    let fy = 0; for (let y = 0; y < W.h; y++) if (W.grid[y * W.w + W.w - 5] === 1 && y > 3 && !W.grid[(y - 1) * W.w + W.w - 5]) { fy = y * TS; break; }
    G.beaconY = fy;
    const P = ART.PAL[G.theme];
    g.fillStyle = P.line; g.fillRect(bx - 9, fy - 14, 18, 14);
    g.fillStyle = '#6e76a0'; g.fillRect(bx - 8, fy - 13, 16, 12);
    g.fillStyle = '#8f98c4'; g.fillRect(bx - 8, fy - 13, 16, 2);
    g.fillStyle = P.line; g.fillRect(bx - 11, fy - 16, 22, 3);
    g.fillStyle = '#a8b0d8'; g.fillRect(bx - 10, fy - 16, 20, 1);
    for (let i = -6; i <= 6; i += 4) { g.fillStyle = '#3a2a20'; g.fillRect(bx + i - 1, fy - 18, 3, 2); }
    const on = G.beacon ? Math.min(1, G.beacon.t * 1.5) : 0;
    if (on > 0) {
      ART.glow(g, bx, fy - 26, 70 * on, 'rgba(255,150,60,.45)');
      for (let k = 0; k < 3; k++) {
        const hgt = (18 + k * -5 + Math.sin(G.t * 12 + k) * 3) * on, wd = 9 - k * 2.5;
        g.fillStyle = ['#ff5a1e', '#ffb03a', '#fff2c0'][k];
        g.beginPath(); g.moveTo(bx - wd, fy - 17); g.quadraticCurveTo(bx - wd * 0.8, fy - 17 - hgt * 0.6, bx + Math.sin(G.t * 9 + k) * 2, fy - 17 - hgt); g.quadraticCurveTo(bx + wd * 0.8, fy - 17 - hgt * 0.6, bx + wd, fy - 17); g.fill();
      }
      if (Math.random() < 0.5) part({ x: bx + (Math.random() - 0.5) * 10, y: fy - 24, vx: (Math.random() - 0.5) * 20, vy: -40 - Math.random() * 40, life: 1, max: 1, col: Math.random() < 0.5 ? '#ffd25a' : '#ff7a2a', glow: 1 });
    } else {
      // 꺼진 화로: 작은 연기
      if (Math.random() < 0.05) part({ x: bx, y: fy - 20, vx: 0, vy: -12, life: 1, max: 1, col: 'rgba(200,210,230,.4)' });
    }
  }
  const ghostCache = new Map();
  function tintGhost(spr, col) {
    const k = spr.width + 'x' + spr.height + col + spr.__id;
    if (!spr.__id) spr.__id = Math.random().toString(36).slice(2);
    const key = spr.__id + col;
    if (ghostCache.has(key)) return ghostCache.get(key);
    const c = ART.mk(spr.width, spr.height), q = c.getContext('2d');
    q.drawImage(spr, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, c.width, c.height);
    ghostCache.set(key, c); void k;
    return c;
  }
  // 아주 작은 숫자 글꼴(3×5)
  const FONT = { '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111', '+': '000010111010000' };
  function drawText(s, x, y, col) {
    x -= s.length * 2;
    for (const ch of s) {
      const f = FONT[ch]; if (!f) { x += 4; continue; }
      for (let i = 0; i < 15; i++) if (f[i] === '1') { g.fillStyle = '#1a0e08'; g.fillRect(x + (i % 3) + 1, y + ((i / 3) | 0) + 1, 1, 1); }
      for (let i = 0; i < 15; i++) if (f[i] === '1') { g.fillStyle = col; g.fillRect(x + (i % 3), y + ((i / 3) | 0), 1, 1); }
      x += 4;
    }
  }
  function drawAurora() {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      const base = 30 + k * 12;
      g.moveTo(0, base);
      for (let x = 0; x <= VW; x += 8) g.lineTo(x, base + Math.sin(x * 0.02 + G.t * 0.4 + k) * 10 + Math.sin(x * 0.05 - G.t * 0.3) * 4);
      for (let x = VW; x >= 0; x -= 8) g.lineTo(x, base + 26 + Math.sin(x * 0.018 + G.t * 0.35 + k * 2) * 8);
      g.closePath();
      g.fillStyle = k === 1 ? 'rgba(160,90,255,.08)' : 'rgba(80,255,190,.09)';
      g.fill();
    }
    g.restore();
  }
  function drawDark(cx, cy) {
    const W = G.W, p = G.p;
    lg.globalCompositeOperation = 'source-over';
    lg.clearRect(0, 0, VW, VH);
    lg.fillStyle = 'rgba(4,2,12,.72)'; lg.fillRect(0, 0, VW, VH);
    lg.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r) => { const gr = lg.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.6, 'rgba(0,0,0,.7)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); lg.fillStyle = gr; lg.fillRect(x - r, y - r, r * 2, r * 2); };
    if (!p.dead) hole(p.x + 4 - cx, p.y + 6 - cy, p.dashes > 0 ? 78 : 52);
    for (const c of W.crystals) if (c.on) hole(c.cx - cx, c.cy - cy, 34);
    for (const z of W.zips) hole(z.x + z.w / 2 - cx, z.y + z.h / 2 - cy, 30);
    for (const e of W.embers) if (e.st === 0) hole(e.sx - cx, e.sy - cy, 26);
    for (const q of G.parts) if (q.glow) hole(q.x - cx, q.y - cy, 8);
    g.drawImage(light, 0, 0);
  }
  function drawWipe(dt) {
    const w = G.wipe; if (!w) return;
    w.t += dt;
    const half = w.dur / 2;
    let k;
    if (w.t < half) k = w.t / half; // 덮기
    else { if (!w.swap) { w.swap = true; w.done(); } k = 1 - (w.t - half) / half; }
    k = Math.max(0, Math.min(1, k));
    const e = k * k * (3 - 2 * k);
    // 비스듬한 불꽃 띠
    g.fillStyle = '#120a10';
    const bands = 9;
    for (let i = 0; i < bands; i++) {
      const y0 = i * VH / bands, y1 = (i + 1) * VH / bands;
      const lag = i * 0.06;
      const kk = Math.max(0, Math.min(1, e * 1.5 - lag * (w.t < half ? 1 : -1) - (w.t < half ? 0 : -0.5)));
      const ww = (VW + 40) * Math.min(1, Math.max(0, kk));
      const dirR = w.t < half;
      const x0 = dirR ? -20 : VW + 20 - ww;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + ww, y0); g.lineTo(x0 + ww - 12, y1 + 1); g.lineTo(x0 - 12, y1 + 1); g.closePath(); g.fill();
      if (ww > 0 && ww < VW + 40) { g.fillStyle = '#ff7a2a'; g.fillRect(x0 + ww - 6, y0, 2, y1 - y0); g.fillStyle = '#120a10'; }
    }
    if (w.t >= w.dur) G.wipe = null;
  }

  /* ---------- 메인 루프 ---------- */
  let last = performance.now(), acc = 0;
  function frame(now) {
    const real = Math.min(0.1, (now - last) / 1000); last = now;
    IN.poll();
    if (IN.pauseP) { IN.pauseP = false; if (G.onPause) G.onPause(); }
    if (G.mode === 'play' && !G.paused) {
      acc += real * (G.assist && G.assist.speed ? G.assist.speed : 1);
      let n = 0;
      while (acc >= DT && n < 5) { stepGame(); acc -= DT; n++; }
      if (n === 5) acc = 0;
    }
    const dt = G.paused ? 0 : real;
    G.t += dt;
    if (G.W && !G.noRender && (G.mode === 'play' || G.mode === 'end' || G.mode === 'menu')) {
      if (G.mode === 'menu' && G.demo) { acc += real; let n = 0; while (acc >= DT && n < 4) { stepGame(); acc -= DT; n++; } }
      if (!G.paused) updateAnim(dt);
      render(dt);
      blit();
    }
    if (G.onFrame) G.onFrame(dt);
    requestAnimationFrame(frame);
  }
  function blit() {
    const W = view.width, H = view.height;
    const s = Math.min(W / VW, H / VH);
    const si = s >= 2 ? Math.floor(s * 4) / 4 : s;
    const dw = Math.round(VW * si), dh = Math.round(VH * si);
    vg.fillStyle = '#05030a'; vg.fillRect(0, 0, W, H);
    vg.imageSmoothingEnabled = false;
    // 세로 화면이면 게임을 위쪽에 두고 아래는 터치 버튼 자리
    const oy = H > W * 1.1 ? Math.round(H * 0.16) : Math.round((H - dh) / 2);
    vg.drawImage(buf, Math.round((W - dw) / 2), oy, dw, dh);
    G.screenRect = { x: (W - dw) / 2 / G.dpr, y: oy / G.dpr, w: dw / G.dpr, h: dh / G.dpr };
  }
  requestAnimationFrame(frame);

  /* ---------- 바깥에서 쓰는 것 ---------- */
  G.start = function (ci, ri, resume) {
    G.mode = 'play'; G.paused = false; G.demo = null;
    if (resume) { G.deaths = resume.deaths || 0; G.time = resume.time || 0; G.emb = (resume.emb || []).slice(); loadRoom(ci, ri, true); }
    else loadRoom(ci, ri, false);
    G.wipe = { t: 0.3, dur: 0.6, swap: true, done() { } };
    AUD.startMusic(LEVELS.CHAPTERS[ci].song);
  };
  G.menuScene = function (ci) {
    G.mode = 'menu'; G.paused = false;
    loadRoom(ci, 0, false);
    // 메뉴 뒤 화면: 루미가 가만히 서서 꼬리불을 흔들어요
    G.demo = () => ({ x: 0, y: 0, jump: false, jumpP: false, dashP: false, grab: false });
  };
  G.retryRoom = function () { if (G.p && !G.p.dead) { G.p.dead = true; handle([['die', G.p.x + 4, G.p.y + 6, 0, 0]]); } };
  G.stepNoDraw = function (n) { for (let i = 0; i < n; i++) stepGame(); };
  G.handle = handle;
  G.renderOnce = function () { updateAnim(1 / 60); render(1 / 60); blit(); };
})();
