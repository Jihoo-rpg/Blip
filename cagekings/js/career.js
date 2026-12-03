// 커리어: 내 선수 · 전적 · 체급 랭킹 · 상대 명단 · 대회 번호 (CK 1, CK 2 …) · 저장
(function () {
const KEY = 'cagekings.career.v2';
const TITLE_WINS = 20; // 챔피언 도전 자격: 20승
const WEIGHTS = [
  ['플라이급', 57, .9], ['밴텀급', 61, .94], ['페더급', 66, .97], ['라이트급', 70, 1], ['웰터급', 77, 1.03], ['미들급', 84, 1.06], ['라이트헤비급', 93, 1.09], ['헤비급', 120, 1.12],
];
const FIRST = ['도윤', '민준', '서준', '하준', '지호', '건우', '태현', '우진', '현우', '정훈', '카이', '레오', '마테오', '루카스', '이반', '다니엘', '라파엘', '티아고', '오마르', '아딜', '세르게이', '니코', '마르쿠스', '케빈', '조엘', '빅토르', '하산', '엔조', '타카시', '료', '켄지', '바투', '테무진', '알레한드로', '디에고', '사무엘', '이삭', '말릭', '쿠아메', '토마스', '얀', '미카', '아르템', '카를로스', '줄리안'];
const LAST = ['김', '박', '이', '최', '정', '강', '윤', '한', '오카포', '실바', '페레이라', '산토스', '코스타', '볼코프', '페트로프', '노박', '코발스키', '하디', '브룩스', '레예스', '모랄레스', '나카무라', '오가와', '바야르', '아마디', '디알로', '케슬러', '린드', '에릭손', '마르티네스', '가르시아', '로시', '모레노', '베르그', '칼리프', '압둘라예프', '나자로프', '카이저', '오브라이언', '맥과이어'];
const NICKS = ['해머', '태풍', '독사', '불도저', '아이스', '사이클론', '늑대', '스나이퍼', '장인', '조용한 폭풍', '철벽', '번개', '킬러 비', '마에스트로', '아나콘다', '탱크', '닌자', '라이온', '그림자', '천둥', '미친개', '교수', '바이퍼', '와일드카드', '블랙벨트', '해적', '스팀롤러', '불꽃', '유령', '곰'];
const SKINS = [0xf1c9a5, 0xe0b48e, 0xc99a6e, 0xa8744d, 0x8d5a3b, 0x6b4128, 0x4e2e1c];
const HAIRS = [0x111111, 0x1a1512, 0x3a2717, 0x5a3c22, 0x8a6a40, 0xc9a66b, 0x7a2a12];
const HSTYLES = ['buzz', 'short', 'side', 'bald', 'long', 'pony'];
const BEARDS = [null, null, 'goatee', 'full', 'mustache'];
const SHORTS = [0xb3181f, 0x1f4fb0, 0x111111, 0xf2f0ea, 0x1d7a3a, 0xd4a531, 0x6a2a8a, 0xe86a1a, 0x2a2a2a, 0x0e6b74];
const TRIMS = ['#ffffff', '#d4a531', '#111111', '#d3192b', '#1f5fd1'];
const STYLE_KEYS = ['boxer', 'kick'];
const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// 능력치: 스타일 기본값 × 실력(0.78 신인 ~ 1.02 챔피언)
function statsFor(style, q, r = Math.random) {
  const b = FIGHT.STYLE[style], o = {};
  for (const k in b) if (k !== 'name') o[k] = Math.round(Math.max(25, Math.min(99, b[k] * q + (r() - .5) * 8)));
  return o;
}
function randomLook(r) {
  return { skin: pick(SKINS, r), hair: pick(HAIRS, r), hairStyle: pick(HSTYLES, r), beard: pick(BEARDS, r), shorts: pick(SHORTS, r), trim: pick(TRIMS, r), glove: r() < .8 ? 0x151515 : 0x3a0d10, muscle: .55 + r() * .5, fat: r() < .15 ? r() * .4 : 0, h: .96 + r() * .08 };
}
// 체급별 상대 명단 15명 (랭킹 1~15) + 챔피언
function makeRoster(seed, wIdx, lstyle) {
  const r = rng(seed * 31 + wIdx * 977), list = [], used = new Set();
  for (let i = 0; i <= 15; i++) { // 0 = 챔피언
    let name; do { name = pick(FIRST, r) + ' ' + pick(LAST, r); if (r() < .5) { const l = pick(LAST, r); if (l.length === 1) name = l + pick(FIRST, r); } } while (used.has(name)); used.add(name);
    const style = lstyle || pick(STYLE_KEYS, r), q = 1.02 - i * .014, w = Math.round(8 + (15 - i) * 1.1 + r() * 5), l = Math.round(1 + r() * 4 + i * .15);
    list.push({ id: 'r' + i, name, nick: r() < .7 ? pick(NICKS, r) : '', style, stance: r() < .25 ? 'south' : 'orth', seed: Math.floor(r() * 1e9), look: randomLook(r), stats: statsFor(style, q, r), record: { w, l, d: r() < .2 ? 1 : 0 }, rank: i });
  }
  return list;
}
// 데뷔 전 상대 (랭킹 밖 신인들)
function prospect(c, n) {
  const r = rng(c.seed * 7 + n * 131), style = c.me.style;
  let name = pick(FIRST, r) + ' ' + pick(LAST, r); const l = pick(LAST, r); if (l.length === 1 && r() < .5) name = l + pick(FIRST, r);
  return { id: 'p' + n, name, nick: r() < .4 ? pick(NICKS, r) : '', style, stance: r() < .25 ? 'south' : 'orth', seed: Math.floor(r() * 1e9), look: randomLook(r), stats: statsFor(style, .8 + n * .012, r), record: { w: 3 + Math.floor(r() * 6), l: Math.floor(r() * 3), d: 0 }, rank: 99 };
}
const C = window.CAREER = {
  TITLE_WINS, WEIGHTS, STYLE_KEYS, SKINS, HAIRS, HSTYLES, BEARDS, SHORTS, TRIMS, hex, randomLook, statsFor,
  data: null,
  // ---- 저장: 슬롯 3개 (이 기기에 자동 저장) + 백업 코드 (다른 기기로 옮기기) ----
  slot: (() => { try { return +localStorage.getItem(KEY + '.slot') || 1; } catch (e) { return 1; } })(),
  key(n) { n = n || this.slot; return n === 1 ? KEY : KEY + '.s' + n; },
  setSlot(n) { this.slot = n; try { localStorage.setItem(KEY + '.slot', n); } catch (e) { } this.data = null; return this.load(); },
  peek(n) { try { return JSON.parse(localStorage.getItem(this.key(n)) || 'null'); } catch (e) { return null; } },
  load() { try { this.data = JSON.parse(localStorage.getItem(this.key()) || 'null'); } catch (e) { this.data = null; } return this.data; },
  rules() { return this.data && this.data.me.style === 'boxer' ? 'boxing' : 'kick'; },
  save() { if (!this.data) return false; this.data.savedAt = Date.now(); try { localStorage.setItem(this.key(), JSON.stringify(this.data)); return true; } catch (e) { return false; } },
  wipe(n) { try { localStorage.removeItem(this.key(n)); } catch (e) { } if (!n || n === this.slot) this.data = null; },
  // 경기 도중 상태 (창을 닫아도 이어서)
  saveLive(snap) { if (!this.data) return; this.data.live = snap; this.save(); },
  clearLive() { if (this.data && this.data.live) { delete this.data.live; this.save(); } },
  // 백업 코드: 저장 전체를 글자로
  exportCode(d) { const raw = JSON.stringify(d || this.data); const b = btoa(unescape(encodeURIComponent(raw))); return 'CK1-' + b; },
  importCode(code, n) {
    code = String(code || '').trim().replace(/\s+/g, ''); if (code.startsWith('CK1-')) code = code.slice(4);
    let d; try { d = JSON.parse(decodeURIComponent(escape(atob(code)))); } catch (e) { return '코드가 올바르지 않아요'; }
    if (!d || !d.me || !d.roster || !d.me.record) return '케이지 킹스 저장 코드가 아니에요';
    try { localStorage.setItem(this.key(n), JSON.stringify(d)); } catch (e) { return '저장 공간이 부족해요'; }
    this.setSlot(n || this.slot); return null;
  },
  // 새 선수
  create(o) {
    const seed = Math.floor(Math.random() * 1e9);
    const me = { name: o.name, nick: o.nick, style: o.style, stance: o.stance, weight: o.weight, look: o.look, seed: o.seedLook || 7, stats: statsFor(o.style, .82, () => .5), record: { w: 0, l: 0, d: 0, ko: 0, sub: 0, dec: 0 }, points: 3 };
    this.data = { v: 1, seed, me, event: 1, rank: 99, champ: false, defenses: 0, history: [], roster: makeRoster(seed, o.weight, o.style), next: null, settings: this.data && this.data.settings || { roundLen: 120, diff: 0 } };
    this.pickNext(); this.save(); return this.data;
  },
  // 다음 상대 정하기
  pickNext() {
    const d = this.data, R = d.roster;
    let opp, title = false;
    if (d.champ) { opp = R.filter(x => x.rank >= 1 && x.rank <= 3).sort(() => Math.random() - .5)[0] || R[1]; title = true; }
    else if (d.rank === 99) opp = prospect(d, d.history.length);
    else if (d.me.record.w >= TITLE_WINS && d.rank <= 3) { opp = R.find(x => x.rank === 0); title = true; } // 20승 이상 + 랭킹 3위 안 → 챔피언 도전
    else { const lo = Math.max(1, d.rank - 4), hi = Math.min(15, d.rank + 1); const c = R.filter(x => x.rank >= lo && x.rank <= hi && x.rank !== d.rank); opp = c[Math.floor(Math.random() * c.length)] || R[15]; }
    d.next = { opp: JSON.parse(JSON.stringify(opp)), title, main: title || d.rank <= 8 };
  },
  // 경기 결과 반영
  finish(R) {
    const d = this.data, me = d.me, n = d.next, opp = n.opp, win = R.winner === 'p', draw = R.winner === 'draw';
    const res = win ? 'W' : draw ? 'D' : 'L';
    if (win) { me.record.w++; if (R.method === 'KO' || R.method === 'TKO') me.record.ko++; else if (R.method === 'SUB') me.record.sub++; else me.record.dec++; }
    else if (draw) me.record.d++; else me.record.l++;
    const fin = R.method !== 'DEC';
    const gain = win ? 3 + (fin ? 2 : 0) + (n.title ? 3 : 0) : draw ? 2 : 1;
    me.points += gain;
    d.history.unshift({ ev: 'CK ' + d.event, opp: opp.name, oppRec: `${opp.record.w}-${opp.record.l}`, res, method: R.method === 'DEC' ? R.detail : R.method + (R.detail ? ' (' + R.detail + ')' : ''), round: R.round, time: Math.round(R.time), title: n.title });
    // 랭킹 변화
    const before = d.rank; let msg = '';
    if (n.title && !d.champ && win) { d.champ = true; const old = d.roster.find(x => x.rank === 0); if (old) old.rank = 1; d.rank = 0; msg = '새로운 챔피언!'; }
    else if (d.champ) { if (win) { d.defenses++; msg = `타이틀 방어 ${d.defenses}차 성공`; } else { d.champ = false; const o = d.roster.find(x => x.id === opp.id); if (o) o.rank = 0; d.rank = 2; msg = '타이틀을 잃었다…'; } }
    else if (win) { d.rank = before === 99 ? (d.history.filter(h => h.res === 'W').length >= 5 ? 15 : 99) : Math.max(1, Math.min(before, opp.rank === 99 ? before : opp.rank) - (fin ? 2 : 1)); if (d.rank !== 99 && before === 99) msg = '랭킹 진입! #15'; }
    else if (!draw && before !== 99) d.rank = Math.min(15, before + 2);
    // 상대 전적
    const ro = d.roster.find(x => x.id === opp.id); if (ro) { if (win) ro.record.l++; else if (!draw) ro.record.w++; }
    // 랭킹 번호 정리 (내 자리 비우기)
    if (d.rank >= 1 && d.rank <= 15 && !d.champ) { const occ = d.roster.filter(x => x.rank >= d.rank && x.rank <= 15 && x.rank !== 0).sort((a, b) => a.rank - b.rank); let k = d.rank + 1; for (const x of occ) x.rank = k++; }
    d.event++;
    this.pickNext(); this.save();
    return { res, gain, msg, before, after: d.rank };
  },
  upgrade(stat) { const me = this.data.me; if (me.points <= 0 || me.stats[stat] >= 99) return false; me.points--; me.stats[stat] = Math.min(99, me.stats[stat] + 2); this.save(); return true; },
  info(f) { return { name: f.name, nick: f.nick, style: f.style, stance: f.stance, seed: f.seed, look: f.look, stats: f.stats, record: f.record }; },
  rankName(r) { return r === 0 ? '챔피언' : r === 99 ? '랭킹 밖' : '#' + r; },
};
})();
