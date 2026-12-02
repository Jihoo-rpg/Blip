// 저장: IndexedDB에 월드 여러 개 (버전 포함). 실패하면 기존 저장을 덮어쓰지 않음
export const SAVE_VERSION = 1;
const DB = 'physbox', STORE = 'worlds';
let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('IndexedDB 없음'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return dbp;
}
function tx(mode, fn) { return db().then(d => new Promise((res, rej) => { const t = d.transaction(STORE, mode), s = t.objectStore(STORE); const out = fn(s); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); })); }

export const Saves = {
  async list() { try { const all = await tx('readonly', s => s.getAll()); return (all || []).sort((a, b) => b.savedAt - a.savedAt); } catch (e) { return []; } },
  async get(id) { try { return await tx('readonly', s => s.get(id)); } catch (e) { return null; } },
  // 저장: 먼저 임시 키에 쓰고 성공하면 본 키로 (중간에 실패해도 기존 저장은 그대로)
  async put(world) {
    const data = JSON.parse(JSON.stringify(Object.assign({}, world, { version: SAVE_VERSION, savedAt: Date.now() })));
    await tx('readwrite', s => s.put(Object.assign({}, data, { id: data.id + '~tmp' })));
    await tx('readwrite', s => { s.put(data); s.delete(data.id + '~tmp'); });
    localStorage.setItem('physbox_last', data.id); return data;
  },
  async remove(id) { await tx('readwrite', s => s.delete(id)); },
  async duplicate(id) { const w = await this.get(id); if (!w) return null; const n = Object.assign({}, w, { id: newId(), name: w.name + ' 복사본' }); return this.put(n); },
  async rename(id, name) { const w = await this.get(id); if (!w) return; w.name = name; return this.put(w); },
  lastId() { return localStorage.getItem('physbox_last'); },
  exportFile(w) { const blob = new Blob([JSON.stringify(w)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (w.name || 'world') + '.physbox.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); },
  async importFile(file) { const txt = await file.text(); const w = JSON.parse(txt); if (!w || !Array.isArray(w.props)) throw new Error('월드 파일이 아니에요'); w.id = newId(); return this.put(migrate(w)); },
};
export function newId() { return 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
export function migrate(w) { if (!w.version) w.version = 1; return w; }

// 설정 · 캐릭터 외형 (localStorage)
const SKEY = 'physbox_settings';
export const DEFAULT_SETTINGS = { quality: 'high', resScale: 1, shadows: 'high', renderDist: 160, aa: true, particles: 'high', fpsCap: 0, bright: 1,
  sens: 1, camDist: 4.2, invertY: false, shake: 1, vMaster: .8, vMusic: .5, vAmb: .6, vSfx: 1, vUi: .8, autosave: true, showFps: false, showHelp: true, look: null };
export function loadSettings() { try { return Object.assign({}, DEFAULT_SETTINGS, JSON.parse(localStorage.getItem(SKEY) || '{}')); } catch (e) { return Object.assign({}, DEFAULT_SETTINGS); } }
export function saveSettings(s) { try { localStorage.setItem(SKEY, JSON.stringify(s)); } catch (e) {} }
