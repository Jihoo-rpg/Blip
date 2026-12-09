/* =====================================================================
   input.js — 키보드 · 게임패드 · 터치 (가상 스틱 + 버튼)
   키보드: ← → ↑ ↓ / WASD 이동 · Space, C, J 점프 · X, K 대시 · Z, L, Shift 잡기 · Esc, P 멈춤
   ===================================================================== */
(function () {
  'use strict';
  const keys = new Set();
  const IN = {
    x: 0, y: 0, jump: false, grab: false, jumpP: false, dashP: false, pauseP: false, anyP: false,
    grabToggle: false, touchGrabOn: false, usingTouch: false, onAny: null,
  };
  const JUMP = ['Space', 'KeyC', 'KeyJ'], DASH = ['KeyX', 'KeyK'], GRAB = ['KeyZ', 'KeyL', 'ShiftLeft', 'ShiftRight'];
  const GAMEKEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', ...JUMP, ...DASH, ...GRAB]);
  addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (GAMEKEYS.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    IN.usingTouch = false;
    if (JUMP.includes(e.code)) IN.jumpP = true;
    if (DASH.includes(e.code)) IN.dashP = true;
    if (e.code === 'Escape' || e.code === 'KeyP') IN.pauseP = true;
    IN.anyP = true;
    if (IN.onAny) IN.onAny(e.code);
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  /* ---------- 터치 ---------- */
  const touch = { stick: null, sx: 0, sy: 0, dx: 0, dy: 0, jump: false, grab: false, ids: {} };
  function setupTouch(root) {
    const stickEl = root.querySelector('#tStick'), knob = root.querySelector('#tKnob');
    const zone = root.querySelector('#tZone');
    const btn = id => root.querySelector(id);
    const bJ = btn('#tJump'), bD = btn('#tDash'), bG = btn('#tGrab');
    const DEAD = 12, R = 38;
    zone.addEventListener('touchstart', e => {
      e.preventDefault(); IN.usingTouch = true;
      for (const t of e.changedTouches) {
        if (touch.stick != null) continue;
        touch.stick = t.identifier; touch.sx = t.clientX; touch.sy = t.clientY; touch.dx = touch.dy = 0;
        stickEl.style.left = t.clientX + 'px'; stickEl.style.top = t.clientY + 'px'; stickEl.classList.add('on');
        knob.style.transform = 'translate(-50%,-50%)';
      }
    }, { passive: false });
    const move = e => {
      for (const t of e.changedTouches) {
        if (t.identifier !== touch.stick) continue;
        e.preventDefault();
        let dx = t.clientX - touch.sx, dy = t.clientY - touch.sy;
        const d = Math.hypot(dx, dy);
        // 손가락이 멀리 가면 중심을 따라오게
        if (d > R * 1.4) { const k = (d - R * 1.4) / d; touch.sx += dx * k; touch.sy += dy * k; dx = t.clientX - touch.sx; dy = t.clientY - touch.sy; stickEl.style.left = touch.sx + 'px'; stickEl.style.top = touch.sy + 'px'; }
        touch.dx = dx; touch.dy = dy;
        const m = Math.min(R, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
        knob.style.transform = `translate(calc(-50% + ${Math.cos(a) * m}px), calc(-50% + ${Math.sin(a) * m}px))`;
      }
    };
    const end = e => {
      for (const t of e.changedTouches) if (t.identifier === touch.stick) { touch.stick = null; touch.dx = touch.dy = 0; stickEl.classList.remove('on'); }
    };
    zone.addEventListener('touchmove', move, { passive: false });
    zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
    const hold = (el, on, off) => {
      el.addEventListener('touchstart', e => { e.preventDefault(); IN.usingTouch = true; el.classList.add('on'); on(); }, { passive: false });
      const up = e => { e.preventDefault(); el.classList.remove('on'); off && off(); };
      el.addEventListener('touchend', up); el.addEventListener('touchcancel', up);
    };
    hold(bJ, () => { touch.jump = true; IN.jumpP = true; }, () => { touch.jump = false; });
    hold(bD, () => { IN.dashP = true; }, null);
    hold(bG, () => {
      if (IN.grabToggle) { IN.touchGrabOn = !IN.touchGrabOn; bG.classList.toggle('lock', IN.touchGrabOn); }
      else touch.grab = true;
    }, () => { touch.grab = false; });
    function stickDir() {
      const d = Math.hypot(touch.dx, touch.dy);
      if (touch.stick == null || d < DEAD) return [0, 0];
      // 8방향: 45도씩 나누되 가로/세로를 조금 더 넓게
      const a = Math.atan2(touch.dy, touch.dx) * 180 / Math.PI;
      const sec = Math.round(a / 45);
      const dirs = { 0: [1, 0], 1: [1, 1], 2: [0, 1], 3: [-1, 1], 4: [-1, 0], '-4': [-1, 0], '-3': [-1, -1], '-2': [0, -1], '-1': [1, -1] };
      const dd = dirs[sec];
      // 가로/세로에 가까우면 대각선으로 잘못 가지 않게
      const off = Math.abs(a - sec * 45);
      if (sec % 2 !== 0 && off > 15) {
        const near = Math.abs(a) < 90 ? [1, 0] : [-1, 0];
        void near;
      }
      return dd || [0, 0];
    }
    IN.stickDir = stickDir;
  }

  /* ---------- 게임패드 ---------- */
  const padPrev = {};
  function pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of pads) {
      if (!gp) continue;
      const b = i => gp.buttons[i] && gp.buttons[i].pressed;
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      const st = {
        x: (Math.abs(ax) > 0.35 ? Math.sign(ax) : 0) || (b(15) ? 1 : b(14) ? -1 : 0),
        y: (Math.abs(ay) > 0.45 ? Math.sign(ay) : 0) || (b(13) ? 1 : b(12) ? -1 : 0),
        jump: b(0) || b(3), dash: b(2) || b(1), grab: b(4) || b(5) || b(6) || b(7), pause: b(9),
      };
      const pv = padPrev[gp.index] || {};
      if (st.jump && !pv.jump) IN.jumpP = true;
      if (st.dash && !pv.dash) IN.dashP = true;
      if (st.pause && !pv.pause) IN.pauseP = true;
      if ((st.jump && !pv.jump) || (st.pause && !pv.pause)) IN.anyP = true;
      padPrev[gp.index] = st;
      return st;
    }
    return null;
  }

  /** 프레임마다: 지금 입력 상태 만들기 */
  IN.poll = function () {
    const k = c => keys.has(c);
    let x = (k('ArrowRight') || k('KeyD') ? 1 : 0) - (k('ArrowLeft') || k('KeyA') ? 1 : 0);
    let y = (k('ArrowDown') || k('KeyS') ? 1 : 0) - (k('ArrowUp') || k('KeyW') ? 1 : 0);
    let jump = JUMP.some(k), grab = GRAB.some(k);
    const pad = pollPad();
    if (pad) { x = x || pad.x; y = y || pad.y; jump = jump || pad.jump; grab = grab || pad.grab; }
    if (IN.stickDir) { const [sx, sy] = IN.stickDir(); x = x || sx; y = y || sy; }
    jump = jump || touch.jump;
    grab = grab || touch.grab || (IN.grabToggle && IN.touchGrabOn);
    IN.x = x; IN.y = y; IN.jump = jump; IN.grab = grab;
  };
  /** 물리 한 번에 쓸 입력 (누름은 한 번만) */
  IN.take = function () {
    const r = { x: IN.x, y: IN.y, jump: IN.jump, grab: IN.grab, jumpP: IN.jumpP, dashP: IN.dashP };
    IN.jumpP = false; IN.dashP = false;
    return r;
  };
  IN.clear = function () { IN.jumpP = IN.dashP = IN.pauseP = IN.anyP = false; };
  IN.setupTouch = setupTouch;
  window.IN = IN;
})();
