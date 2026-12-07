// 온라인: Cat Swing 전용 계정 (아이디 · 비밀번호 · 게스트) · 판마다 랭킹 등록 · 클라우드 저장
// 저장소: Firebase Realtime Database (REST) 의 catswing/ 아래만 씀
(function () {
const FB = 'https://cat-jump-3afbb-default-rtdb.firebaseio.com', ROOT = 'catswing';
const SESS = 'catswing.session', GUEST = 'catswing.guest';
const BAN = ['baka', 'ak47', 'fuck', 'shit', '씨발', '시발', '병신', '좆', '개새'];
const key = (s) => String(s).replace(/[.#$\[\]\/]/g, '_');
function req(path, method = 'GET', body, keep) {
  return fetch(`${FB}/${ROOT}/${path}.json`, { method, body: body === undefined ? undefined : JSON.stringify(body), keepalive: !!keep })
    .then(r => r.ok ? r.json() : Promise.reject(r.status));
}
async function sha(pw, salt) { const d = new TextEncoder().encode(salt + '|catswing|' + pw); const h = await crypto.subtle.digest('SHA-256', d); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join(''); }
const code = (n) => Array.from({ length: n }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.random() * 32 | 0]).join('');
function weekKey(d = new Date()) { // 월요일 시작 주
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = (t.getUTCDay() + 6) % 7; t.setUTCDate(t.getUTCDate() - day);
  return t.getUTCFullYear() + '-' + String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0');
}
let session = null; try { session = JSON.parse(localStorage.getItem(SESS) || 'null'); } catch (e) { }
const D = STORE.data;
if (!D.uid) { D.uid = 'g' + code(14); STORE.save(); }
const N = window.NET = {
  get session() { return session; },
  online: navigator.onLine !== false,
  bad(s) { s = String(s || '').toLowerCase(); return BAN.some(w => s.includes(w)); },
  uid() { return session ? 'u_' + session.id : D.uid; },
  nick() { return (D.name && D.name !== '나' ? D.name : '') || (session ? session.id : '손님냥' + D.uid.slice(-4)); },
  isGuestChosen() { try { return localStorage.getItem(GUEST) === '1'; } catch (e) { return false; } },
  needAccount() { return !session && !N.isGuestChosen(); },
  async signup(id, pw, nick) {
    id = String(id || '').trim().toLowerCase(); nick = String(nick || '').trim().slice(0, 10);
    if (!/^[a-z0-9_]{4,12}$/.test(id)) throw '아이디는 영어 소문자 · 숫자 4~12자';
    if (pw.length < 4) throw '비밀번호는 4자 이상';
    if (!nick) throw '닉네임을 입력하세요';
    if (N.bad(id) || N.bad(nick)) throw '쓸 수 없는 이름이에요';
    const ex = await req('users/' + id).catch(() => { throw '서버에 연결하지 못했어요'; });
    if (ex) throw '이미 있는 아이디예요';
    const salt = code(12), hash = await sha(pw, salt);
    D.name = nick; STORE.save();
    await req('users/' + id, 'PUT', { salt, hash, created: Date.now(), nick, save: D }).catch(() => { throw '서버에 연결하지 못했어요'; });
    N._set(id, hash); N.pushBest(); return nick;
  },
  async login(id, pw) {
    id = String(id || '').trim().toLowerCase();
    if (!id || !pw) throw '아이디와 비밀번호를 입력하세요';
    const u = await req('users/' + key(id)).catch(() => { throw '서버에 연결하지 못했어요'; });
    if (!u || !u.salt) throw '없는 아이디예요';
    const h = await sha(pw, u.salt); if (h !== u.hash) throw '비밀번호가 틀렸어요';
    // 지금 이 기기 기록은 게스트용으로 보관 → 계정 기록 불러오기
    try { localStorage.setItem('catswing.v1.guestbak', JSON.stringify(D)); } catch (e) { }
    if (u.save) N._apply(u.save);
    if (u.nick) D.name = u.nick;
    N._set(key(id), h); STORE.save(); N.pushBest(); return D.name;
  },
  logout() {
    if (session) req('users/' + session.id + '/save', 'PUT', D).catch(() => { });
    session = null; try { localStorage.removeItem(SESS); } catch (e) { }
    let g = null; try { g = JSON.parse(localStorage.getItem('catswing.v1.guestbak') || 'null'); } catch (e) { }
    if (g) N._apply(g); STORE.save();
  },
  guest(nick) { nick = String(nick || '').trim().slice(0, 10); if (nick) { if (N.bad(nick)) throw '쓸 수 없는 이름이에요'; D.name = nick; STORE.save(); } try { localStorage.setItem(GUEST, '1'); } catch (e) { } },
  _set(id, hash) { session = { id, hash }; try { localStorage.setItem(SESS, JSON.stringify(session)); } catch (e) { } },
  _apply(s) { for (const k in s) { if (k === 'set' || k === 'stats') Object.assign(D[k], s[k]); else D[k] = s[k]; } },
  // 로그인 상태 확인 (다른 기기에서 비밀번호 바꿨으면 풀림) + 클라우드 기록이 더 새것이면 받아옴
  async check() {
    if (!session) return;
    try { const u = await req('users/' + session.id); if (!u || u.hash !== session.hash) { session = null; localStorage.removeItem(SESS); return; } if (u.save && (u.save.savedAt || 0) > (D.savedAt || 0)) { N._apply(u.save); STORE.save(true); } } catch (e) { }
  },
  // 저장할 때마다 (조금 모아서) 클라우드에도
  cloud() { if (!session) return; clearTimeout(N._ct); N._ct = setTimeout(() => req('users/' + session.id + '/save', 'PUT', D).catch(() => { }), 1500); },
  // ---- 랭킹: 판이 끝날 때마다 올림 ----
  async submit(run, noPlay) {
    const uid = key(N.uid()), nick = N.nick(), now = Date.now();
    const entry = (old) => ({ nick, skin: D.skin, best: Math.max(run.score, (old && old.best) || 0), dist: Math.max(run.dist, (old && old.dist) || 0), plays: ((old && old.plays) || 0) + (noPlay ? 0 : 1), last: run.score, combo: Math.max(run.maxCombo, (old && old.combo) || 0), t: now, acc: !!session });
    const wk = weekKey();
    try {
      const [a, b] = await Promise.all([req('rank/' + uid).catch(() => null), req('week/' + wk + '/' + uid).catch(() => null)]);
      await Promise.all([req('rank/' + uid, 'PUT', entry(a)), req('week/' + wk + '/' + uid, 'PUT', entry(b)), noPlay ? null : req('recent/' + now + '_' + uid.slice(-6), 'PUT', { nick, score: run.score, dist: run.dist, skin: D.skin, t: now })]);
      return true;
    } catch (e) { return false; }
  },
  pushBest() { if (D.best > 0) N.submit({ score: D.best, dist: D.bestDist, maxCombo: D.stats.maxCombo }, true).catch(() => { }); },
  async board(kind) {
    const path = kind === 'week' ? 'week/' + weekKey() : kind === 'recent' ? 'recent' : 'rank';
    const q = kind === 'recent' ? '?orderBy=%22$key%22&limitToLast=30' : '';
    const r = await fetch(`${FB}/${ROOT}/${path}.json${q}`).then(r => r.ok ? r.json() : Promise.reject(r.status));
    const list = Object.entries(r || {}).map(([id, v]) => Object.assign({ id }, v)).filter(v => !N.bad(v.nick));
    if (kind === 'recent') return list.sort((a, b) => b.t - a.t);
    return list.sort((a, b) => (b.best || 0) - (a.best || 0) || (b.dist || 0) - (a.dist || 0));
  },
  weekKey,
};
// 저장할 때 클라우드도
const _save = STORE.save; STORE.save = function (noCloud) { _save(); if (!noCloud) N.cloud(); };
addEventListener('online', () => N.online = true); addEventListener('offline', () => N.online = false);
N.check();
})();
