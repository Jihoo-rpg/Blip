/* =====================================================================
   net.js — 온라인 트로피 랭킹 (Firebase Realtime Database REST, squadrush/ 아래만 써요)
   - 계정 없이 이 기기 고유 번호 + 닉네임으로 등록돼요 (진짜 사람 기록만, 가짜 유저 없음)
   - 연결이 안 되면 조용히 넘어가고 랭킹 화면에 '연결 안 됨'이라고 보여 줘요
   ===================================================================== */
(function () {
  'use strict';
  const FB = 'https://cat-jump-3afbb-default-rtdb.firebaseio.com', ROOT = 'squadrush';
  const BAN = ['fuck', 'shit', '씨발', '시발', '병신', '좆', '개새', 'ㅅㅂ'];
  const code = n => Array.from({ length: n }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.random() * 32 | 0]).join('');
  function req(path, method, body) {
    return fetch(`${FB}/${ROOT}/${path}.json`, { method: method || 'GET', body: body === undefined ? undefined : JSON.stringify(body) })
      .then(r => r.ok ? r.json() : Promise.reject(r.status));
  }
  const S = () => META.S;
  function uid() { if (!S().uid) { S().uid = 'd' + code(12); META.save(); } return S().uid; }
  const bad = s => { s = String(s || '').toLowerCase(); return BAN.some(w => s.includes(w)); };
  let pushT = null;
  const NET = {
    bad,
    /** 내 기록 올리기 (경기 끝날 때마다, 1초 모았다가) */
    push() {
      clearTimeout(pushT);
      pushT = setTimeout(() => {
        const s = S(), tot = META.total();
        if (tot <= 0 || bad(s.name)) return;
        const top = s.owned.slice().sort((a, b) => (s.tro[b] || 0) - (s.tro[a] || 0))[0];
        req('rank/' + uid(), 'PUT', { n: s.name.slice(0, 10), t: tot, best: Math.max(s.best, tot), h: top, w: s.stats.wins, ts: Date.now() }).catch(() => { });
      }, 1000);
    },
    async board() {
      const r = await req('rank');
      const me = uid();
      const list = Object.entries(r || {}).map(([id, v]) => Object.assign({ id, me: id === me }, v)).filter(v => v && typeof v.t === 'number' && !bad(v.n));
      list.sort((a, b) => b.t - a.t || (a.ts || 0) - (b.ts || 0));
      return list;
    },
    uid,
  };
  window.NET = NET;
})();
