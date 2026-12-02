// 입력: 키보드 · 마우스(포인터 잠금) · 터치(조이스틱 + 버튼). 메뉴나 글자 입력 중에는 캐릭터 조작을 막음
export class Input {
  constructor(canvas) {
    this.canvas = canvas; this.keys = new Set(); this.mouse = [false, false, false]; this.dx = 0; this.dy = 0; this.wheel = 0;
    this.locked = false; this.enabled = false; this.onKey = null; this.onClick = null; this.touch = { on: false, jx: 0, jy: 0, L: false, R: false, jump: false, crouch: false };
    this.jumpEdge = false; this.isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    const typing = (e) => { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); };
    addEventListener('keydown', (e) => {
      if (typing(e)) return;
      if (['Space', 'Tab', 'F3', 'ControlLeft', 'ControlRight'].includes(e.code) || (e.ctrlKey && ['KeyS', 'KeyZ', 'KeyD'].includes(e.code))) e.preventDefault();
      if (!e.repeat) { if (e.code === 'Space') this.jumpEdge = true; this.onKey && this.onKey(e.code, e); }
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.mouse = [false, false, false]; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      if (!this.locked && !this.isTouch) { this.requestLock(); return; }
      this.mouse[e.button] = true; this.onClick && this.onClick(e.button);
    });
    addEventListener('mouseup', (e) => { this.mouse[e.button] = false; });
    addEventListener('mousemove', (e) => { if (this.locked) { this.dx += e.movementX; this.dy += e.movementY; } });
    canvas.addEventListener('wheel', (e) => { if (this.enabled) { this.wheel += e.deltaY; e.preventDefault(); } }, { passive: false });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === canvas; if (was && !this.locked) { this.mouse = [false, false, false]; this.onUnlock && this.onUnlock(); } });
    this.setupTouch();
  }
  requestLock() { if (this.isTouch) return; try { const p = this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
  exitLock() { if (document.pointerLockElement) document.exitPointerLock(); }
  down(...codes) { return codes.some(c => this.keys.has(c)); }
  get moveX() { return this.enabled ? (this.down('KeyD', 'ArrowRight') - this.down('KeyA', 'ArrowLeft')) + this.touch.jx : 0; }
  get moveZ() { return this.enabled ? (this.down('KeyW', 'ArrowUp') - this.down('KeyS', 'ArrowDown')) - this.touch.jy : 0; }
  get sprint() { return this.enabled && this.down('ShiftLeft', 'ShiftRight'); }
  get crouch() { return this.enabled && (this.down('ControlLeft', 'ControlRight', 'KeyC') || this.touch.crouch); }
  get reachL() { return this.enabled && (this.mouse[0] || this.touch.L); }
  get reachR() { return this.enabled && (this.mouse[2] || this.touch.R); }
  takeJump() { const j = this.enabled && (this.jumpEdge || this.touch.jump); this.jumpEdge = false; this.touch.jump = false; return j; }
  takeLook() { const r = [this.dx, this.dy]; this.dx = this.dy = 0; return r; }
  takeWheel() { const w = this.wheel; this.wheel = 0; return w; }
  // 터치: 왼쪽 조이스틱, 오른쪽 드래그 = 시점, 버튼 = 왼손 · 오른손 · 점프 · 숙이기
  setupTouch() {
    const ui = document.getElementById('touch'); if (!ui || !this.isTouch) return;
    ui.hidden = false; const stick = ui.querySelector('.stick'), knob = ui.querySelector('.knob');
    let sid = null, sx = 0, sy = 0, lid = null, lx = 0, ly = 0;
    const R = 55;
    ui.addEventListener('touchstart', (e) => { for (const t of e.changedTouches) {
      const b = t.target.closest('[data-t]');
      if (b) { const k = b.dataset.t; if (k === 'jump') this.touch.jump = true; else if (k === 'crouch') this.touch.crouch = !this.touch.crouch, b.classList.toggle('on', this.touch.crouch); else if (k === 'L' || k === 'R') { this.touch[k] = true; b.classList.add('on'); b._tid = t.identifier; } else this.onKey && this.onKey(k); continue; }
      if (t.clientX < innerWidth * .42 && sid === null) { sid = t.identifier; sx = t.clientX; sy = t.clientY; stick.style.left = sx - 60 + 'px'; stick.style.top = sy - 60 + 'px'; stick.classList.add('on'); }
      else if (lid === null) { lid = t.identifier; lx = t.clientX; ly = t.clientY; }
    } e.preventDefault(); }, { passive: false });
    ui.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) {
      if (t.identifier === sid) { let dx = t.clientX - sx, dy = t.clientY - sy; const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; this.touch.jx = dx / R; this.touch.jy = dy / R; }
      else if (t.identifier === lid) { this.dx += (t.clientX - lx) * 1.6; this.dy += (t.clientY - ly) * 1.6; lx = t.clientX; ly = t.clientY; }
    } e.preventDefault(); }, { passive: false });
    const end = (e) => { for (const t of e.changedTouches) {
      if (t.identifier === sid) { sid = null; this.touch.jx = this.touch.jy = 0; knob.style.transform = ''; stick.classList.remove('on'); }
      if (t.identifier === lid) lid = null;
      for (const b of ui.querySelectorAll('[data-t="L"],[data-t="R"]')) if (b._tid === t.identifier) { this.touch[b.dataset.t] = false; b.classList.remove('on'); b._tid = null; }
    } };
    ui.addEventListener('touchend', end); ui.addEventListener('touchcancel', end);
  }
}
