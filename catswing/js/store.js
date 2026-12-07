// 저장 (localStorage): 코인 · 최고 기록 · 산 스킨 · 설정 · 통계 · 업적 · 오늘의 도전 · 내 기록 순위
(function () {
const KEY = 'catswing.v1';
const DEF = () => ({ coins: 0, best: 0, bestDist: 0, owned: ['basic'], skin: 'basic', tutDone: false,
  stats: { games: 0, coins: 0, perfects: 0, grabs: 0, maxCombo: 0, fades: 0, theme: 0, dist: 0 },
  ach: {}, daily: null, board: [], name: '나',
  set: { music: true, sfx: true, vibe: true, quality: 'high', vol: .8 } });
let data;
try { data = Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY) || '{}')); data.set = Object.assign(DEF().set, data.set); data.stats = Object.assign(DEF().stats, data.stats); } catch (e) { data = DEF(); }
function save() { data.savedAt = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { } }

// ---- 업적 ----
const ACH = [
  { id: 'first', name: '첫 비행', desc: '첫 판 플레이', test: (s) => s.games >= 1, reward: 20 },
  { id: 's10', name: '흔들흔들', desc: '한 판에 10점', run: (r) => r.score >= 10, reward: 30 },
  { id: 's50', name: '줄타기 고수', desc: '한 판에 50점', run: (r) => r.score >= 50, reward: 100 },
  { id: 's100', name: '하늘 산책', desc: '한 판에 100점', run: (r) => r.score >= 100, reward: 200 },
  { id: 's200', name: '전설의 고양이', desc: '한 판에 200점', run: (r) => r.score >= 200, reward: 500 },
  { id: 'c5', name: '리듬 타기', desc: '콤보 x5', run: (r) => r.maxCombo >= 5, reward: 40 },
  { id: 'c12', name: '멈출 수 없어', desc: '콤보 x12', run: (r) => r.maxCombo >= 12, reward: 150 },
  { id: 'p10', name: '완벽주의', desc: '한 판에 PERFECT 10번', run: (r) => r.perfects >= 10, reward: 80 },
  { id: 'p100', name: '타이밍 장인', desc: 'PERFECT 누적 100번', test: (s) => s.perfects >= 100, reward: 200 },
  { id: 'coin500', name: '저금통', desc: '코인 누적 500개', test: (s) => s.coins >= 500, reward: 100 },
  { id: 'coin3000', name: '부자 고양이', desc: '코인 누적 3000개', test: (s) => s.coins >= 3000, reward: 300 },
  { id: 'km1', name: '1km 비행', desc: '한 판에 1000m', run: (r) => r.dist >= 1000, reward: 150 },
  { id: 'city', name: '도시 구경', desc: '도시 테마 도착', test: (s) => s.theme >= 1, reward: 40 },
  { id: 'snow', name: '눈 덮인 산', desc: '설산 테마 도착', test: (s) => s.theme >= 3, reward: 120 },
  { id: 'space', name: '우주 고양이', desc: '우주 테마 도착', test: (s) => s.theme >= 5, reward: 400 },
  { id: 'fade20', name: '아슬아슬', desc: '끊어지는 줄 20번 잡기', test: (s) => s.fades >= 20, reward: 80 },
  { id: 'g25', name: '꾸준함', desc: '25판 플레이', test: (s) => s.games >= 25, reward: 100 },
  { id: 'skin3', name: '옷장', desc: '스킨 3개 모으기', own: (n) => n >= 3, reward: 100 },
  { id: 'skinAll', name: '고양이 수집가', desc: '스킨 8개 모두 모으기', own: (n) => n >= 8, reward: 1000 },
];
// ---- 오늘의 도전 (날짜로 정해짐 · 매일 바뀜) ----
const DAILY = [
  { id: 'score', name: (v) => `한 판에 ${v}점`, vals: [15, 25, 40, 60], run: (r) => r.score, best: true },
  { id: 'perfect', name: (v) => `PERFECT ${v}번 (오늘 누적)`, vals: [5, 10, 20], add: (r) => r.perfects },
  { id: 'coins', name: (v) => `코인 ${v}개 모으기 (오늘 누적)`, vals: [30, 60, 100], add: (r) => r.coins },
  { id: 'combo', name: (v) => `콤보 x${v} 달성`, vals: [4, 6, 8], run: (r) => r.maxCombo, best: true },
  { id: 'dist', name: (v) => `한 판에 ${v}m 날기`, vals: [200, 400, 700], run: (r) => r.dist, best: true },
  { id: 'grabs', name: (v) => `줄 ${v}개 잡기 (오늘 누적)`, vals: [40, 80, 150], add: (r) => r.grabs },
  { id: 'games', name: (v) => `${v}판 플레이`, vals: [3, 5, 8], add: () => 1 },
  { id: 'fades', name: (v) => `끊어지는 줄 ${v}번 잡기 (오늘 누적)`, vals: [3, 6], add: (r) => r.fades },
];
function today() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function daily() {
  const t = today();
  if (!data.daily || data.daily.date !== t) {
    let seed = [...t].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0; const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
    const pool = DAILY.slice(), list = [];
    for (let i = 0; i < 3; i++) { const d = pool.splice(Math.floor(rnd() * pool.length), 1)[0], v = d.vals[Math.floor(rnd() * d.vals.length)]; list.push({ id: d.id, goal: v, prog: 0, claimed: false, reward: 40 + i * 30 + Math.round(v / d.vals[d.vals.length - 1] * 40) }); }
    data.daily = { date: t, list }; save();
  }
  return data.daily;
}
function dailyName(q) { const d = DAILY.find(x => x.id === q.id); return d.name(q.goal); }
const ST = window.STORE = {
  data, save, ACH, get set() { return data.set; },
  SKINS: CAT.SKINS,
  skin() { return CAT.SKINS.find(s => s.id === data.skin) || CAT.SKINS[0]; },
  owns(id) { return data.owned.includes(id); },
  buy(id) { const s = CAT.SKINS.find(x => x.id === id); if (!s || ST.owns(id) || data.coins < s.price) return false; data.coins -= s.price; data.owned.push(id); data.skin = id; save(); return true; },
  equip(id) { if (ST.owns(id)) { data.skin = id; save(); } },
  daily, dailyName,
  claim(i) { const q = daily().list[i]; if (!q || q.claimed || q.prog < q.goal) return 0; q.claimed = true; data.coins += q.reward; save(); return q.reward; },
  // 한 판 끝: 기록 · 통계 · 도전 · 업적 처리 → 새로 얻은 것들 반환
  finishRun(r) {
    const out = { newBest: false, ach: [], daily: [] };
    data.coins += r.coins; const S = data.stats;
    S.games++; S.coins += r.coins; S.perfects += r.perfects; S.grabs += r.grabs; S.maxCombo = Math.max(S.maxCombo, r.maxCombo); S.fades += r.fades; S.theme = Math.max(S.theme, r.theme); S.dist += r.dist;
    if (r.score > data.best) { data.best = r.score; out.newBest = r.score > 0; }
    data.bestDist = Math.max(data.bestDist, r.dist);
    data.board.push({ score: r.score, dist: r.dist, date: Date.now(), skin: data.skin, combo: r.maxCombo }); data.board.sort((a, b) => b.score - a.score || b.dist - a.dist); data.board = data.board.slice(0, 20);
    out.rank = data.board.findIndex(b => b.date === data.board.find(x => x.score === r.score && x.dist === r.dist)?.date) + 1;
    const D = daily();
    for (const q of D.list) { if (q.prog >= q.goal) continue; const d = DAILY.find(x => x.id === q.id); if (d.best) q.prog = Math.max(q.prog, d.run(r)); else q.prog += d.add(r); if (q.prog >= q.goal) { q.prog = q.goal; out.daily.push(q); } }
    out.ach = ST.checkAch(r);
    save(); return out;
  },
  checkAch(r) {
    const got = [];
    for (const a of ACH) { if (data.ach[a.id]) continue; let ok = false; if (a.test) ok = a.test(data.stats); if (a.run && r) ok = a.run(r); if (a.own) ok = a.own(data.owned.length); if (ok) { data.ach[a.id] = Date.now(); data.coins += a.reward; got.push(a); } }
    if (got.length) save(); return got;
  },
  reset() { localStorage.removeItem(KEY); location.reload(); },
};
})();
