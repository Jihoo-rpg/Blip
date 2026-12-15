/* =====================================================================
   input.js — 조작
   PC : WASD/방향키 이동 · 마우스로 조준 · 왼쪽 클릭 공격(누르고 있으면 연사)
        오른쪽 클릭/E 필살기 · Q 가젯 · Space 자동 조준 공격 · Esc 메뉴
   폰 : 왼쪽 아무 데나 끌어서 이동
        오른쪽 아래 공격 스틱: 톡 = 자동 조준 / 끌어서 조준 후 떼면 발사
        노란 필살기 스틱(찼을 때) · 초록 가젯 버튼
   ===================================================================== */
(function () {
  'use strict';
  const T = DATA.TILE;
  const C = {
    keys: new Set(), mouse: { x: 0, y: 0, in: false, l: false, r: false, moved: 0 }, touch: false,
    q: { fire: null, sfire: null, gad: false, autoFire: false, autoSup: false },
    aim: null, move: { x: 0, y: 0 }, stick: null, atk: null, sup: null, enabled: false, lastFire: 0,
  };
  const KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyE', 'KeyQ', 'KeyF', 'ShiftLeft']);
  addEventListener('keydown', e => {
    if (!C.enabled) return;
    if (e.target && e.target.tagName === 'INPUT') return;
    if (KEYS.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    C.keys.add(e.code); C.touch = false;
    if (e.code === 'Space') C.q.autoFire = true;
    if (e.code === 'KeyE' || e.code === 'ShiftLeft') C.supKey = true;
    if (e.code === 'KeyQ' || e.code === 'KeyF') C.q.gad = true;
  });
  addEventListener('keyup', e => {
    C.keys.delete(e.code);
    if ((e.code === 'KeyE' || e.code === 'ShiftLeft') && C.supKey) { C.supKey = false; C.q.supMouse = true; }
  });
  addEventListener('blur', () => { C.keys.clear(); C.mouse.l = C.mouse.r = false; });

  function attach(cv) {
    C.cv = cv;
    cv.addEventListener('mousemove', e => { C.mouse.x = e.clientX; C.mouse.y = e.clientY; C.mouse.in = true; C.mouse.moved = performance.now(); C.touch = false; });
    cv.addEventListener('mouseleave', () => { C.mouse.in = false; });
    cv.addEventListener('mousedown', e => {
      if (!C.enabled) return;
      C.mouse.x = e.clientX; C.mouse.y = e.clientY; C.touch = false;
      if (e.button === 0) { C.mouse.l = true; C.q.mouseFire = true; }
      if (e.button === 2) { C.mouse.r = true; }
    });
    addEventListener('mouseup', e => {
      if (e.button === 0) C.mouse.l = false;
      if (e.button === 2 && C.mouse.r) { C.mouse.r = false; C.q.supMouse = true; }
    });
    cv.addEventListener('contextmenu', e => e.preventDefault());
  }

  /* ---------- 터치 스틱 ---------- */
  function setupTouch(root) {
    const zone = root.querySelector('#tMove'), stick = root.querySelector('#tStick'), knob = root.querySelector('#tKnob');
    const bA = root.querySelector('#tAtk'), bS = root.querySelector('#tSup'), bG = root.querySelector('#tGad');
    const R = 46;
    zone.addEventListener('touchstart', e => {
      e.preventDefault(); C.touch = true;
      for (const t of e.changedTouches) {
        if (C.stick) continue;
        C.stick = { id: t.identifier, sx: t.clientX, sy: t.clientY, dx: 0, dy: 0 };
        stick.style.left = t.clientX + 'px'; stick.style.top = t.clientY + 'px'; stick.classList.add('on');
        knob.style.transform = 'translate(-50%,-50%)';
      }
    }, { passive: false });
    zone.addEventListener('touchmove', e => {
      for (const t of e.changedTouches) {
        if (!C.stick || t.identifier !== C.stick.id) continue;
        e.preventDefault();
        let dx = t.clientX - C.stick.sx, dy = t.clientY - C.stick.sy;
        const d = Math.hypot(dx, dy);
        if (d > R * 1.5) { const k = (d - R * 1.5) / d; C.stick.sx += dx * k; C.stick.sy += dy * k; dx = t.clientX - C.stick.sx; dy = t.clientY - C.stick.sy; stick.style.left = C.stick.sx + 'px'; stick.style.top = C.stick.sy + 'px'; }
        C.stick.dx = dx; C.stick.dy = dy;
        const m = Math.min(R, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
        knob.style.transform = `translate(calc(-50% + ${Math.cos(a) * m}px), calc(-50% + ${Math.sin(a) * m}px))`;
      }
    }, { passive: false });
    const endMove = e => { for (const t of e.changedTouches) if (C.stick && t.identifier === C.stick.id) { C.stick = null; stick.classList.remove('on'); } };
    zone.addEventListener('touchend', endMove); zone.addEventListener('touchcancel', endMove);
    // 공격/필살기 스틱
    const aimStick = (btn, kind) => {
      const kn = btn.querySelector('.kn');
      btn.addEventListener('touchstart', e => {
        e.preventDefault(); C.touch = true;
        if (kind === 'sup' && !btn.classList.contains('ready')) return;
        const t = e.changedTouches[0], r = btn.getBoundingClientRect();
        C[kind] = { id: t.identifier, cx: r.left + r.width / 2, cy: r.top + r.height / 2, dx: 0, dy: 0, drag: false };
        btn.classList.add('hold');
      }, { passive: false });
      btn.addEventListener('touchmove', e => {
        const s = C[kind]; if (!s) return;
        for (const t of e.changedTouches) {
          if (t.identifier !== s.id) continue;
          e.preventDefault();
          s.dx = t.clientX - s.cx; s.dy = t.clientY - s.cy;
          if (Math.hypot(s.dx, s.dy) > 16) s.drag = true;
          const m = Math.min(46, Math.hypot(s.dx, s.dy)), a = Math.atan2(s.dy, s.dx);
          kn.style.transform = `translate(calc(-50% + ${Math.cos(a) * m}px), calc(-50% + ${Math.sin(a) * m}px))`;
        }
      }, { passive: false });
      const end = e => {
        const s = C[kind]; if (!s) return;
        for (const t of e.changedTouches) {
          if (t.identifier !== s.id) continue;
          if (s.drag) { const k = Math.min(1, Math.hypot(s.dx, s.dy) / 70); C.q[kind === 'atk' ? 'stickFire' : 'stickSup'] = { ang: Math.atan2(s.dy, s.dx), k }; }
          else C.q[kind === 'atk' ? 'autoFire' : 'autoSup'] = true;
          C[kind] = null; btn.classList.remove('hold'); kn.style.transform = 'translate(-50%,-50%)';
        }
      };
      btn.addEventListener('touchend', end); btn.addEventListener('touchcancel', end);
    };
    aimStick(bA, 'atk'); aimStick(bS, 'sup');
    bG.addEventListener('touchstart', e => { e.preventDefault(); C.q.gad = true; }, { passive: false });
    bG.addEventListener('mousedown', e => { e.preventDefault(); C.q.gad = true; });
    bS.addEventListener('mousedown', e => { e.preventDefault(); C.q.autoSup = true; });
  }

  /* ---------- 자동 조준 ---------- */
  function autoTarget(w, me, range) {
    let best = null, bd = range + T * 0.6;
    for (const u of w.units) {
      if (!u.alive || !ENG.enemy(u, me) || !ENG.visibleTo(w, me, u)) continue;
      const d = Math.hypot(u.x - me.x, u.y - me.y);
      if (d < bd) { bd = d; best = u; }
    }
    return best;
  }
  function autoAim(w, me, A) {
    const range = (A.range || A.rad || 6) * T;
    const t = autoTarget(w, me, range);
    if (!t) return { ang: me.aim, dist: range };
    const sp = (A.speed || 14) * T, d = Math.hypot(t.x - me.x, t.y - me.y);
    const tt = A.type === 'lob' ? A.flight || 0.75 : A.type === 'bigLob' ? 1 : d / sp;
    const vx = t.mv ? t.mv.x * (t.spd || 0) : 0, vy = t.mv ? t.mv.y * (t.spd || 0) : 0;
    const ax = t.x + vx * tt * 0.8, ay = t.y + vy * tt * 0.8;
    return { ang: Math.atan2(ay - me.y, ax - me.x), dist: Math.hypot(ax - me.x, ay - me.y) };
  }
  function mouseWorld() { const c = RND.R.cam, dpr = C.dpr || 1; return { x: c.x + C.mouse.x * dpr / c.k, y: c.y + C.mouse.y * dpr / c.k }; }

  /** 매 틱: 내 영웅 입력 채우기 + 조준 미리보기 */
  function apply(w, me) {
    if (!me) return;
    const I = me.in;
    let mx = 0, my = 0;
    const k = c => C.keys.has(c);
    if (k('KeyA') || k('ArrowLeft')) mx -= 1; if (k('KeyD') || k('ArrowRight')) mx += 1;
    if (k('KeyW') || k('ArrowUp')) my -= 1; if (k('KeyS') || k('ArrowDown')) my += 1;
    if (C.stick) { const d = Math.hypot(C.stick.dx, C.stick.dy); if (d > 8) { const m = Math.min(1, d / 40); mx = C.stick.dx / d * m; my = C.stick.dy / d * m; } }
    I.mx = mx; I.my = my;
    C.aim = null;
    if (!me.alive) { C.q = { fire: null, sfire: null, gad: false }; return; }
    const H = me.hero, q = C.q;
    // 마우스 조준
    if (!C.touch && C.mouse.in) {
      const p = mouseWorld(), ang = Math.atan2(p.y - me.y, p.x - me.x), dist = Math.hypot(p.x - me.x, p.y - me.y);
      if (performance.now() - C.mouse.moved < 4000 || C.mouse.l || C.mouse.r) C.aim = { kind: (C.mouse.r || C.supKey) && me.superC >= 1 ? 'sup' : 'atk', ang, dist };
      if (q.mouseFire || (C.mouse.l && performance.now() - C.lastFire > 120)) { if (me.ammo >= 1) { I.fire = { ang, dist }; C.lastFire = performance.now(); } q.mouseFire = false; }
      if (q.supMouse) { if (me.superC >= 1) I.sfire = { ang, dist }; q.supMouse = false; }
    }
    // 터치 조준 미리보기
    if (C.atk && C.atk.drag) { const k2 = Math.min(1, Math.hypot(C.atk.dx, C.atk.dy) / 70); C.aim = { kind: 'atk', ang: Math.atan2(C.atk.dy, C.atk.dx), dist: k2 * H.atk.range * T }; }
    if (C.sup && C.sup.drag) { const S = H.sup, k2 = Math.min(1, Math.hypot(C.sup.dx, C.sup.dy) / 70); C.aim = { kind: 'sup', ang: Math.atan2(C.sup.dy, C.sup.dx), dist: k2 * (S.range || S.rad || 5) * T }; }
    if (q.stickFire) { const A = H.atk; I.fire = { ang: q.stickFire.ang, dist: q.stickFire.k * A.range * T }; q.stickFire = null; }
    if (q.stickSup) { const S = H.sup; I.sfire = { ang: q.stickSup.ang, dist: q.stickSup.k * (S.range || S.rad || 5) * T }; q.stickSup = null; }
    if (q.autoFire) { I.fire = autoAim(w, me, H.atk); q.autoFire = false; }
    if (q.autoSup) { if (me.superC >= 1) I.sfire = autoAim(w, me, H.sup.type === 'healZone' ? { range: 0.01 } : H.sup); q.autoSup = false; }
    if (q.gad) { I.gad = true; q.gad = false; }
    // 조준 방향으로 얼굴 돌리기 (마우스)
    if (C.aim && !C.touch) me.aim = C.aim.ang;
  }
  C.attach = attach; C.setupTouch = setupTouch; C.apply = apply; C.autoAim = autoAim;
  window.CTRL = C;
})();
