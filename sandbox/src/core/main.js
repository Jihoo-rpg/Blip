// 게임 실행 · 업데이트: 렌더러, 물리 고정 걸음, 상태(메뉴 · 플레이 · 일시정지), 저장 연결
import { CANNON, createWorld, setupContacts, Stepper, G, FIXED_DT } from '../physics/physics.js';
import { Ragdoll } from '../player/ragdoll.js';
import { CharacterModel, DEFAULT_LOOK } from '../player/model.js';
import { Env, initMaterials, M } from '../world/env.js';
import { setAniso } from '../world/textures.js';
import { buildPlaza, spawnDefaultProps, SPAWN } from '../world/plaza.js';
import { Sky } from '../world/sky.js';
import { Props, CATALOG } from '../objects/props.js';
import { Tools } from '../objects/tools.js';
import { CameraRig, CAM_NAMES } from '../camera/camera.js';
import { Audio3D } from '../audio/sfx.js';
import { Input } from './input.js';
import { Saves, newId, loadSettings, saveSettings } from '../save/save.js';
import { setupMenus } from '../ui/menus.js';
import { setupSpawnMenu } from '../ui/spawnmenu.js';

const T = window.THREE;
const $ = (s) => document.querySelector(s);
const loadbar = (p, t) => { $('#loadbar').style.width = (p * 100) + '%'; if (t) $('#loadtxt').textContent = t; };
const tick = () => new Promise(r => setTimeout(r, 0));

const QUALITY = { low: { pr: .7, shadow: 0, dist: 110 }, medium: { pr: 1, shadow: 1024, dist: 150 }, high: { pr: 1.5, shadow: 2048, dist: 200 }, ultra: { pr: 2, shadow: 4096, dist: 260 } };

class Game {
  async init() {
    this.settings = loadSettings();
    loadbar(.05, '그래픽 준비 중…');
    const canvas = $('#c');
    this.renderer = new T.WebGLRenderer({ canvas, antialias: this.settings.aa, powerPreference: 'high-performance' });
    this.renderer.outputEncoding = T.sRGBEncoding; this.renderer.toneMapping = T.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05 * this.settings.bright;
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    setAniso(Math.min(8, this.renderer.capabilities.getMaxAnisotropy()));
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(65, innerWidth / innerHeight, .05, 600);
    addEventListener('resize', () => this.resize()); this.resize();
    loadbar(.15, '물리 엔진 준비 중…'); await tick();
    this.world = createWorld(); setupContacts(this.world);
    this.stepper = new Stepper(this.world);
    this.sfx = new Audio3D(); this.input = new Input(canvas);
    initMaterials();
    this.sky = new Sky(this.scene, this.renderer);
    loadbar(.35, '광장 짓는 중…'); await tick();
    this.env = new Env(this.scene, this.world); this.env.sfx = (k, x, y, z) => this.sfx.tone(k === 'button' ? 660 : 330, .15, x, y, z, 'square', .15);
    this.rag = null; this.props = new Props(this.scene, this.world, null);
    this.props.onSpawn = (p) => this.hookSound(p.body);
    const built = buildPlaza(this.env, this.props); this.dyn = built.dyn; this.defaultProps = true;
    loadbar(.6, '캐릭터 만드는 중…'); await tick();
    this.spawnPlayer(SPAWN.x, SPAWN.z, SPAWN.yaw, this.settings.look);
    this.cam = new CameraRig(this.camera, this.world); this.cam.mode = 'orbit'; this.cam.dist = this.settings.camDist;
    this.tools = new Tools(this);
    for (const d of this.dyn) if (d.pre) this.stepper.before.push(d.pre);
    this.stepper.before.push((dt) => this.rag && this.rag.step(dt));
    this.applySettings();
    loadbar(.8, '메뉴 준비 중…'); await tick();
    this.state = 'menu'; this.worldData = null; this.playTime = 0; this.recentList = JSON.parse(localStorage.getItem('physbox_recent') || '[]'); this.favs = new Set(JSON.parse(localStorage.getItem('physbox_favs') || '[]'));
    this.menus = setupMenus(this); this.spawnMenu = setupSpawnMenu(this);
    this.bindKeys();
    loadbar(1, '준비 완료'); await tick();
    $('#load').classList.add('fade'); setTimeout(() => $('#load').remove(), 600);
    this.menus.showMain();
    this.last = performance.now(); this.fpsT = 0; this.fpsN = 0; this.fps = 0; this.autoT = 0;
    requestAnimationFrame((t) => this.loop(t));
    window.GAME = this;
  }
  resize() { const pr = Math.min(devicePixelRatio, (QUALITY[this.settings.quality] || QUALITY.high).pr) * this.settings.resScale; this.renderer.setPixelRatio(pr); this.renderer.setSize(innerWidth, innerHeight, false); this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix(); }
  applySettings() {
    const S = this.settings, Q = QUALITY[S.quality] || QUALITY.high;
    this.resize(); this.renderer.toneMappingExposure = 1.05 * S.bright;
    const sh = S.shadows === 'off' ? 0 : S.shadows === 'low' ? 1024 : S.shadows === 'ultra' ? 4096 : Math.max(Q.shadow, S.shadows === 'high' ? 2048 : 1024);
    this.sky.setShadow(S.quality === 'low' && S.shadows !== 'off' ? 1024 : sh); this.renderer.shadowMap.enabled = sh > 0;
    this.sky.setRenderDist(S.renderDist); this.camera.far = S.renderDist + 160; this.camera.updateProjectionMatrix();
    this.cam && (this.cam.sens = S.sens, this.cam.invertY = S.invertY, this.cam.shakeAmt = S.shake, this.cam.dist = S.camDist);
    this.sfx.setVolume('master', S.vMaster); this.sfx.setVolume('amb', S.vAmb); this.sfx.setVolume('sfx', S.vSfx); this.sfx.setVolume('ui', S.vUi);
    $('#fps').hidden = !S.showFps; $('#help').hidden = !S.showHelp;
    saveSettings(S);
  }
  spawnPlayer(x, z, yaw, look) {
    if (this.rag) { this.rag.remove(); this.model.dispose(); }
    this.rag = new Ragdoll(this.world, x, 0, z, yaw); this.props.rag = this.rag;
    this.model = new CharacterModel(this.scene, this.rag, look || DEFAULT_LOOK);
    const R = this.rag;
    R.onGrab = (S, b) => { const h = R.b['hand' + S].position; this.sfx.impact(b.soundKind || 'stone', h.x, h.y, h.z, .35); };
    R.onRelease = () => {};
    R.onJump = () => { const p = R.b.pelvis.position; this.sfx.impact('body', p.x, p.y, p.z, .3); };
    for (const S of ['L', 'R']) { const f = R.b['ft' + S]; f.addEventListener('collide', (e) => { const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (v > .7) this.sfx.impact(e.body.soundKind || 'stone', f.position.x, f.position.y, f.position.z, Math.min(.6, v * .12), f); }); }
    for (const k of ['head', 'chest', 'pelvis']) { const b = R.b[k]; b.addEventListener('collide', (e) => { const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (v > 2.5) { this.sfx.impact('body', b.position.x, b.position.y, b.position.z, Math.min(1, v * .15), b); if (v > 6) this.cam && (this.cam.shake = .25); } }); }
  }
  hookSound(body) { body.addEventListener('collide', (e) => { const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (v > 1.1) this.sfx.impact(body.soundKind || 'wood', body.position.x, body.position.y, body.position.z, Math.min(1, (v - 1) * .18), body); }); }
  recent(type) { this.recentList = [type, ...this.recentList.filter(t => t !== type)].slice(0, 8); localStorage.setItem('physbox_recent', JSON.stringify(this.recentList)); }

  // ---- 월드 시작 · 불러오기 · 저장 ----
  newWorld(name) {
    this.worldData = { id: newId(), name: name || '나의 월드', created: Date.now(), playTime: 0, settings: { gravity: 1, physSpeed: 1, limit: 200, autoClean: true }, challenges: [] };
    this.resetProps(true); this.spawnPlayer(SPAWN.x, SPAWN.z, SPAWN.yaw, this.settings.look); this.playTime = 0; this.applyWorld(); this.enterPlay(); this.saveNow(true);
  }
  async loadWorld(w) {
    this.worldData = w; this.resetProps(false);
    for (const d of w.props || []) { const p = this.props.spawn(d.type, d.p[0], d.p[1], d.p[2], new CANNON.Quaternion(...d.q), { id: d.id, frozen: !!d.f }); if (p) p.body.sleep(); }
    const pl = w.player || {}; this.spawnPlayer(pl.p ? pl.p[0] : SPAWN.x, pl.p ? pl.p[2] : SPAWN.z, pl.yaw ?? SPAWN.yaw, w.look || this.settings.look);
    if (pl.p) for (const b of this.rag.bodies) b.position.y += Math.max(0, pl.p[1] - .92);
    this.playTime = w.playTime || 0; this.applyWorld(); this.enterPlay(); this.toast(`「${w.name}」 불러옴`);
  }
  resetProps(defaults) { this.props.clear(); this.tools.undoStack.length = this.tools.redoStack.length = 0; if (defaults) spawnDefaultProps(this.props); }
  applyWorld() { const s = this.worldData.settings || {}; this.world.gravity.set(0, -9.81 * (s.gravity ?? 1), 0); this.stepper.speed = s.physSpeed ?? 1; this.tools.limit = s.limit ?? 200; }
  async saveNow(quiet) {
    if (!this.worldData) return;
    const p = this.rag.b.pelvis.position;
    const w = Object.assign(this.worldData, { playTime: this.playTime, player: { p: [p.x, p.y, p.z], yaw: this.rag.yaw }, look: this.model.look, props: this.props.serialize() });
    try { await Saves.put(w); if (!quiet) this.toast('저장했어요'); $('#saveInfo') && ($('#saveInfo').textContent = '방금 저장'); }
    catch (e) { this.toast('저장 실패 — 이전 저장은 그대로예요'); console.warn(e); }
  }
  enterPlay() { this.state = 'play'; this.cam.mode = 'third'; this.cam.yaw = this.rag.yaw + Math.PI; this.input.enabled = true; this.menus.hideAll(); $('#hud').hidden = false; this.sfx.start(); this.updateHelp(); if (!this.input.isTouch) { $('#hint').hidden = false; this.input.requestLock(); } }
  pause() { if (this.state !== 'play') return; this.state = 'paused'; this.input.enabled = false; this.input.exitLock(); this.tools.cancelPlace(); this.menus.showPause(); }
  resume() { this.state = 'play'; this.input.enabled = true; this.menus.hideAll(); if (!this.input.isTouch) this.input.requestLock(); }
  async toMenu() { await this.saveNow(true); this.state = 'menu'; this.input.enabled = false; this.input.exitLock(); this.cam.mode = 'orbit'; $('#hud').hidden = true; this.menus.showMain(); }

  bindKeys() {
    const I = this.input;
    I.onUnlock = () => { if (this.suppressPause) { this.suppressPause = false; return; } if (this.state === 'play' && !this.spawnMenu.open) this.pause(); };
    I.onClick = (btn) => { if (this.tools.place) { if (btn === 0) this.tools.confirmPlace(); if (btn === 2) this.tools.cancelPlace(); } };
    I.onKey = (code, e) => {
      if (this.state !== 'play') { if (code === 'Escape' && this.state === 'paused') this.resume(); return; }
      const ctrl = e && (e.ctrlKey || e.metaKey);
      if (ctrl && code === 'KeyZ') { const ok = e.shiftKey ? this.tools.redo() : this.tools.undo(); this.toast(ok ? (e.shiftKey ? '다시 실행' : '실행 취소') : '되돌릴 작업이 없어요'); return; }
      switch (code) {
        case 'Escape': if (this.tools.place) this.tools.cancelPlace(); else if (this.spawnMenu.open) this.spawnMenu.close(); else this.pause(); break;
        case 'KeyR': this.rag.toggleRagdoll(); this.toast(this.rag.state === 'ragdoll' ? '래그돌 모드 — R로 일어나기' : '일어나는 중'); break;
        case 'KeyV': this.toast('카메라: ' + CAM_NAMES[this.cam.next()]); break;
        case 'KeyQ': this.spawnMenu.toggle(); break;
        case 'KeyG': { const p = this.tools.freezeAimed(); this.toast(p ? (p.frozen ? `${p.def.name} 고정` : `${p.def.name} 고정 풀림`) : '고정할 물체를 바라보세요'); break; }
        case 'KeyX': case 'Delete': { const d = this.tools.deleteAimed(); this.toast(d ? `${CATALOG[d.type].name} 삭제 (Ctrl+Z로 되돌리기)` : '삭제할 물체를 바라보세요'); break; }
        case 'KeyH': this.settings.showHelp = !this.settings.showHelp; this.applySettings(); break;
        case 'F3': $('#debug').hidden = !$('#debug').hidden; break;
      }
    };
  }
  updateHelp() {
    $('#help').innerHTML = this.input.isTouch ? '왼쪽: 이동 · 오른쪽 드래그: 시점<br>왼손 · 오른손 버튼을 누르고 있으면 잡기' :
      '<kbd>WASD</kbd> 이동 · <kbd>Space</kbd> 점프 · <kbd>Shift</kbd> 달리기<br><kbd>왼쪽 · 오른쪽 클릭</kbd> 손 뻗기 · 잡기<br>벽을 양손으로 잡고 <b>아래를 보면</b> 올라가요<br><kbd>Q</kbd> 물체 생성 · <kbd>G</kbd> 고정 · <kbd>X</kbd> 삭제<br><kbd>R</kbd> 래그돌 · <kbd>V</kbd> 카메라 · <kbd>H</kbd> 숨기기';
  }
  toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => el.classList.remove('on'), 1800); }

  // ---- 매 프레임 ----
  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    const cap = this.settings.fpsCap; if (cap && now - this.last < 1000 / cap - 1) return;
    let dt = (now - this.last) / 1000; this.last = now; if (!(dt > 0)) dt = 1 / 60; dt = Math.min(dt, .1);
    const I = this.input, R = this.rag, playing = this.state === 'play';
    // 시점
    const [lx, ly] = I.takeLook(); if (playing) this.cam.look(lx, ly);
    const wh = I.takeWheel(); if (wh) { if (this.tools.place) this.tools.rotate(wh); else this.cam.zoom(wh); }
    // 캐릭터 입력 (메뉴 · 자유 카메라 · 물체 놓는 중에는 막음)
    const ctl = playing && this.cam.mode !== 'free' && this.cam.mode !== 'orbit';
    const ri = R.input;
    ri.x = ctl ? I.moveX : 0; ri.z = ctl ? I.moveZ : 0; ri.sprint = ctl && I.sprint; ri.crouch = ctl && I.crouch;
    if (ctl && I.takeJump()) ri.jump = true; else if (!ctl) I.takeJump();
    ri.reachL = ctl && !this.tools.place && I.reachL; ri.reachR = ctl && !this.tools.place && I.reachR;
    if (this.tools.place && I.touch.L) { I.touch.L = false; this.tools.confirmPlace(); }
    ri.camYaw = this.cam.dirYaw; ri.camPitch = -this.cam.pitch;
    // 물리 (고정 걸음) — 메뉴에서도 월드는 살아 움직임
    const paused = this.state === 'paused' || (this.spawnMenu.open && !this.tools.place);
    const alpha = paused ? 1 : this.stepper.update(dt);
    if (playing) this.playTime += dt;
    // 그리기
    this.model.sync(alpha); this.props.sync(alpha);
    const t = this.stepper.t;
    for (const d of this.dyn) { if (d.body && d.mesh) { d.mesh.position.copy(d.body.position); d.mesh.quaternion.copy(d.body.quaternion); } if (d.update) d.update(t); }
    this.cam.update(dt, R, this.model, { x: I.moveX, z: I.moveZ, sprint: I.sprint, up: I.down('Space', 'KeyE'), down: I.down('ControlLeft', 'KeyC') });
    this.tools.update();
    const cp = R.b.chest.position; this.sky.follow(cp.x, cp.z, t);
    this.sfx.setListener(this.camera);
    if (this.input.isTouch) { const th = !(playing && !this.spawnMenu.open); if (this._touchHidden !== th) { this._touchHidden = th; document.getElementById('touch').hidden = th; } }
    if (playing) this.hud(dt);
    // 자동 저장
    if (playing && this.settings.autosave) { this.autoT += dt; if (this.autoT > 60) { this.autoT = 0; this.saveNow(true); } }
    // 월드 밖 물체 정리
    if (this.worldData && (this.worldData.settings || {}).autoClean !== false) for (const p of this.props.list) if (p.body.position.y < -25) { this.props.remove(p); break; }
    this.renderer.render(this.scene, this.camera);
    this.fpsN++; this.fpsT += dt; if (this.fpsT > .5) { this.fps = Math.round(this.fpsN / this.fpsT); this.fpsN = 0; this.fpsT = 0; if (!$('#fps').hidden) $('#fps').textContent = this.fps + ' FPS'; }
  }
  hud(dt) {
    $('#hint').hidden = this.input.locked || this.input.isTouch || !!this.spawnMenu.open;
    // 바라보는 물체 이름
    let tip = '';
    if (this.tools.place) tip = this.tools.okNow ? '왼쪽 클릭: 놓기 · 휠: 돌리기 · 오른쪽 클릭: 취소' : '여기는 놓을 수 없어요';
    else { const p = this.tools.aimedProp(); if (p) tip = `${p.def.name}${p.frozen ? ' (고정됨)' : ''} · ${Math.round(p.body._mass0 || p.body.mass)}kg`; }
    const tipEl = $('#tip'); tipEl.hidden = !tip; if (tip) tipEl.textContent = tip;
    if (!$('#debug').hidden) {
      const W = this.world, R = this.rag, v = R.b.pelvis.velocity;
      const sleeping = W.bodies.filter(b => b.sleepState === CANNON.Body.SLEEPING).length;
      $('#debug').textContent = `FPS ${this.fps}\n물리 몸 ${W.bodies.length} (잠든 것 ${sleeping})\n관절 · 연결 ${W.constraints.length}\n접촉 ${W.contacts.length}\n물체 ${this.props.list.length}\n캐릭터 ${R.state} 근력 ${R.str.toFixed(2)}\n속도 ${Math.hypot(v.x, v.z).toFixed(2)} m/s  땅 ${R.grounded ? '예' : '아니오'}\n잡기 L:${R.grab.L ? 'O' : '-'} R:${R.grab.R ? 'O' : '-'}\n카메라 ${CAM_NAMES[this.cam.mode]}`;
    }
  }
}
const game = new Game();
game.init().catch(e => { console.error(e); $('#loadtxt').textContent = '시작하지 못했어요: ' + e.message; });
