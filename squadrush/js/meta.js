/* =====================================================================
   meta.js — 저장 · 성장 · 보상 (트로피, 레벨업, 상자, 퀘스트, 시즌 패스, 상점)
   저장 키: localStorage 'squadrush.v1'
   ===================================================================== */
(function () {
  'use strict';
  const D = DATA, KEY = 'squadrush.v1';
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];

  function fresh() {
    const S = {
      v: 1, name: '플레이어' + ri(100, 999), coins: 100, gems: 30, keys: 0,
      owned: D.HEROES.filter(h => h.unlock === 0).map(h => h.id), tro: {}, best: 0, lv: {}, pts: {}, skins: {}, skinSel: {},
      sel: 'mungchi', mode: 'gem', bossLv: 1, bossMax: 1, road: [], quests: null, pass: { xp: 0, prem: false, f: [], p: [] }, shop: null,
      stats: { games: 0, wins: 0, kills: 0, deaths: 0, dmg: 0, heal: 0, solo1: 0, bossWins: 0, mvp: 0 },
      set: { music: 0.5, sfx: 0.8, aimAssist: 1 }, tut: false, mapIdx: {},
    };
    D.HEROES.forEach(h => { S.tro[h.id] = 0; S.lv[h.id] = 1; S.pts[h.id] = 0; S.skins[h.id] = ['base']; S.skinSel[h.id] = 'base'; });
    return S;
  }
  let S;
  try { const raw = JSON.parse(localStorage.getItem(KEY) || 'null'); S = raw ? Object.assign(fresh(), raw) : fresh(); } catch (e) { S = fresh(); }
  D.HEROES.forEach(h => { if (S.tro[h.id] == null) S.tro[h.id] = 0; if (!S.lv[h.id]) S.lv[h.id] = 1; if (S.pts[h.id] == null) S.pts[h.id] = 0; if (!S.skins[h.id]) S.skins[h.id] = ['base']; if (!S.skinSel[h.id]) S.skinSel[h.id] = 'base'; });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };

  const total = () => S.owned.reduce((s, id) => s + (S.tro[id] || 0), 0);
  const owns = id => S.owned.includes(id);

  /* ---------- 레벨업 ---------- */
  function upCost(id) { const l = S.lv[id]; if (l >= D.MAX_LV) return null; return { coin: D.LV_COIN[l], pt: D.LV_PT[l] }; }
  function canUp(id) { const c = upCost(id); return c && S.coins >= c.coin && S.pts[id] >= c.pt; }
  function levelUp(id) { if (!canUp(id)) return false; const c = upCost(id); S.coins -= c.coin; S.pts[id] -= c.pt; S.lv[id]++; save(); return true; }

  /* ---------- 보상 주기 ---------- */
  function grant(r, out) {
    out = out || [];
    if (r.coin) { S.coins += r.coin; out.push({ k: 'coin', v: r.coin }); }
    if (r.gem) { S.gems += r.gem; out.push({ k: 'gem', v: r.gem }); }
    if (r.keys) { S.keys += r.keys; out.push({ k: 'keys', v: r.keys }); }
    if (r.hero && !owns(r.hero)) { S.owned.push(r.hero); out.push({ k: 'hero', id: r.hero }); }
    if (r.skin) { const [h, s] = r.skin.split(':'); if (!S.skins[h].includes(s)) S.skins[h].push(s); out.push({ k: 'skin', hero: h, skin: s }); }
    if (r.box) out.push({ k: 'box', box: r.box });
    if (r.pts) for (const [h, v] of Object.entries(r.pts)) { S.pts[h] += v; out.push({ k: 'pts', hero: h, v }); }
    save();
    return out;
  }
  /** 상자 열기 → 아이템 목록 */
  function openBox(type) {
    const B = D.BOXES[type], items = [];
    let coin = 0;
    for (let i = 0; i < B.rolls; i++) {
      const r = Math.random();
      const lockedPool = D.HEROES.filter(h => !owns(h.id));
      if (r < B.heroCh && lockedPool.length) {
        // 희귀도 낮은 영웅이 더 잘 나와요
        const w = lockedPool.map(h => [h, [8, 5, 3, 1][h.rarity]]); let s = w.reduce((a, b) => a + b[1], 0) * Math.random();
        let h = w[0][0]; for (const [hh, ww] of w) { s -= ww; if (s <= 0) { h = hh; break; } }
        S.owned.push(h.id); items.push({ k: 'hero', id: h.id });
      } else if (r < B.heroCh + B.gemCh) { const g = ri(2, 8); S.gems += g; items.push({ k: 'gem', v: g }); }
      else if (r < 0.55) { coin += ri(B.coin[0], B.coin[1]); }
      else {
        // 아직 만렙이 아닌 영웅 강화석
        const pool = S.owned.filter(id => S.lv[id] < D.MAX_LV);
        if (!pool.length) { coin += ri(B.coin[0], B.coin[1]); continue; }
        const id = pick(pool), v = ri(B.pt[0], B.pt[1]);
        const ex = items.find(x => x.k === 'pts' && x.hero === id);
        if (ex) ex.v += v; else items.push({ k: 'pts', hero: id, v });
        S.pts[id] += v;
      }
    }
    if (coin) { S.coins += coin; items.unshift({ k: 'coin', v: coin }); }
    save();
    return items;
  }

  /* ---------- 트로피 길 ---------- */
  function roadReady() { const t = Math.max(S.best, total()); return D.ROAD.filter(r => t >= r.t && !S.road.includes(r.t)); }
  function claimRoad(t) { const r = D.ROAD.find(x => x.t === t); if (!r || S.road.includes(t) || Math.max(S.best, total()) < t) return null; S.road.push(t); return grant(r.r); }

  /* ---------- 퀘스트 ---------- */
  function quests() {
    if (!S.quests || S.quests.date !== today()) {
      const pool = D.QUESTS.filter(q => (!q.hero || owns(q.hero)));
      const list = [];
      while (list.length < 3 && pool.length) {
        const q = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
        list.push({ id: q.id, goal: pick(q.n), p: 0, done: false, hero: q.hero || null, mode: q.mode || null, xp: q.xp, coin: q.coin });
      }
      S.quests = { date: today(), list }; save();
    }
    return S.quests.list;
  }
  function questText(q) { const d = D.QUESTS.find(x => x.id === q.id); return (q.hero ? D.HERO[q.hero].name + '(으)로 ' : q.mode && q.id !== 'boss' ? D.MODES[q.mode].name + '에서 ' : '') + d.txt(q.goal); }

  /* ---------- 시즌 패스 ---------- */
  const passTier = () => Math.min(D.PASS.length, Math.floor(S.pass.xp / D.PASS_XP));
  function claimPass(tier, prem) {
    const T = D.PASS[tier - 1]; if (!T || passTier() < tier) return null;
    const arr = prem ? S.pass.p : S.pass.f;
    if (arr.includes(tier) || (prem && !S.pass.prem)) return null;
    arr.push(tier);
    return grant(prem ? T.prem : T.free);
  }
  function buyPass() { if (S.pass.prem || S.gems < D.PASS_PRICE) return false; S.gems -= D.PASS_PRICE; S.pass.prem = true; save(); return true; }

  /* ---------- 상점 ---------- */
  function shop() {
    if (!S.shop || S.shop.date !== today()) {
      const offers = [];
      offers.push({ id: 'free', k: 'free', name: '오늘의 선물', price: 0, cur: 'coin', r: { coin: ri(20, 40) } });
      const pool = S.owned.filter(id => S.lv[id] < D.MAX_LV);
      for (let i = 0; i < 2 && pool.length; i++) { const id = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; const v = pick([20, 40, 80]); offers.push({ id: 'pts' + i, k: 'pts', hero: id, name: `${D.HERO[id].name} 강화석 ${v}`, price: v * 2, cur: 'coin', r: { pts: { [id]: v } } }); }
      offers.push({ id: 'box1', k: 'box', name: '큰 상자', price: 30, cur: 'gem', r: { box: 'big' } });
      offers.push({ id: 'box2', k: 'box', name: '메가 상자', price: 80, cur: 'gem', r: { box: 'mega' } });
      offers.push({ id: 'coin', k: 'coin', name: '코인 300', price: 40, cur: 'gem', r: { coin: 300 } });
      S.shop = { date: today(), offers, bought: [] }; save();
    }
    return S.shop;
  }
  function buy(id) {
    const sh = shop(), o = sh.offers.find(x => x.id === id);
    if (!o || sh.bought.includes(id)) return null;
    if (o.cur === 'coin' ? S.coins < o.price : S.gems < o.price) return null;
    if (o.cur === 'coin') S.coins -= o.price; else S.gems -= o.price;
    sh.bought.push(id);
    return grant(o.r);
  }
  function buySkin(hero, skin) {
    const sk = D.HERO[hero].skins.find(s => s.id === skin);
    if (!sk || S.skins[hero].includes(skin) || S.gems < sk.price) return false;
    S.gems -= sk.price; S.skins[hero].push(skin); S.skinSel[hero] = skin; save(); return true;
  }

  /* ---------- 경기 결과 반영 ---------- */
  function matchEnd(w, me) {
    const mode = w.mode, res = { tro: 0, coin: 0, keys: 0, xp: 0, quests: [], mvp: false, result: 'draw', rank: me.rank || 0, newHero: [] };
    const hid = me.hid, before = S.tro[hid];
    if (mode === 'solo') {
      const rank = me.alive ? 1 : me.rank || 8; res.rank = rank;
      res.result = rank === 1 ? 'win' : rank <= 4 ? 'draw' : 'lose';
      res.tro = D.trophyDelta(before, 'rank', rank);
    } else if (mode === 'boss') {
      res.result = w.result === me.team ? 'win' : 'lose';
    } else {
      res.result = w.result === 'draw' ? 'draw' : w.result === me.team ? 'win' : 'lose';
      res.tro = D.trophyDelta(before, res.result);
    }
    if (mode !== 'boss' && mode !== 'train') { S.tro[hid] = Math.max(0, before + res.tro); S.best = Math.max(S.best, total()); }
    const win = res.result === 'win';
    res.coin = win ? 22 : res.result === 'draw' ? 14 : 8;
    res.keys = win ? 12 : res.result === 'draw' ? 8 : 5;
    res.xp = win ? 120 : res.result === 'draw' ? 80 : 50;
    if (mode === 'boss' && win) { res.coin += 15 * w.bossLv; res.keys += 5; if (w.bossLv >= S.bossMax) S.bossMax = w.bossLv + 1; S.stats.bossWins++; }
    // MVP: 우리 팀에서 피해+회복+처치가 제일 큰 사람
    const mates = w.heroes.filter(h => h.team === me.team);
    const sc = h => h.dmgDealt + h.healDone * 1.2 + h.kills * 1500 + h.gemsPicked * 300;
    res.mvp = mode !== 'solo' && mates.length > 1 && mates.every(h => sc(me) >= sc(h));
    if (res.mvp) { res.coin += 5; S.stats.mvp++; }
    // 오늘 첫 승리 보너스
    const td = today();
    if (win && mode !== 'train' && S.firstWin !== td) { S.firstWin = td; res.coin += 30; res.keys += 20; res.firstWin = true; }
    S.coins += res.coin; S.keys += res.keys; S.pass.xp += res.xp;
    S.stats.games++; if (win) S.stats.wins++; if (mode === 'solo' && res.rank === 1) S.stats.solo1++;
    S.stats.kills += me.kills; S.stats.deaths += me.deaths; S.stats.dmg += me.dmgDealt; S.stats.heal += me.healDone;
    // 퀘스트
    for (const q of quests()) {
      if (q.done) continue;
      if (q.hero && q.hero !== hid) continue;
      if (q.mode && q.mode !== mode) continue;
      const add = { win: win ? 1 : 0, dmg: me.dmgDealt, kill: me.kills, play: 1, super: me.supers, heal: me.healDone, gem: me.gemsPicked, boss: mode === 'boss' && win ? 1 : 0 }[q.id] || 0;
      if (!add) continue;
      q.p = Math.min(q.goal, q.p + Math.round(add));
      if (q.p >= q.goal) { q.done = true; S.pass.xp += q.xp; S.coins += q.coin; res.quests.push(q); }
    }
    save();
    res.before = before; res.after = S.tro[hid];
    return res;
  }

  /* ---------- 업적 ---------- */
  const ACH = [
    { id: 'g1', name: '첫 경기', d: '경기 1판 하기', ok: s => s.stats.games >= 1, r: { gem: 5 } },
    { id: 'w10', name: '승리의 맛', d: '10번 이기기', ok: s => s.stats.wins >= 10, r: { gem: 15 } },
    { id: 'w50', name: '연승 기계', d: '50번 이기기', ok: s => s.stats.wins >= 50, r: { gem: 40 } },
    { id: 'k50', name: '사냥꾼', d: '적 50명 쓰러뜨리기', ok: s => s.stats.kills >= 50, r: { gem: 15 } },
    { id: 'k300', name: '전설의 사냥꾼', d: '적 300명 쓰러뜨리기', ok: s => s.stats.kills >= 300, r: { gem: 50 } },
    { id: 's1', name: '최후의 생존자', d: '생존전 1등 하기', ok: s => s.stats.solo1 >= 1, r: { gem: 15 } },
    { id: 's5', name: '살아남는 법', d: '생존전 1등 5번', ok: s => s.stats.solo1 >= 5, r: { gem: 40 } },
    { id: 'b1', name: '고철 해체', d: '보스 레이드 깨기', ok: s => s.stats.bossWins >= 1, r: { gem: 15 } },
    { id: 'b5', name: '로봇 사냥꾼', d: '보스 레이드 Lv5 이상 깨기', ok: s => s.bossMax >= 6, r: { gem: 50 } },
    { id: 'mvp5', name: '에이스', d: 'MVP 5번', ok: s => s.stats.mvp >= 5, r: { gem: 20 } },
    { id: 't300', name: '트로피 수집가', d: '트로피 300', ok: s => Math.max(s.best, total()) >= 300, r: { gem: 20 } },
    { id: 't1000', name: '트로피 왕', d: '트로피 1000', ok: s => Math.max(s.best, total()) >= 1000, r: { gem: 60 } },
    { id: 'all', name: '도감 완성', d: '영웅 10명 모두 얻기', ok: s => s.owned.length >= D.HEROES.length, r: { gem: 80 } },
    { id: 'lv10', name: '만렙 달성', d: '영웅 하나를 레벨 10으로', ok: s => Object.values(s.lv).some(v => v >= 10), r: { gem: 40 } },
    { id: 'heal', name: '천사의 손길', d: '누적 회복 50,000', ok: s => s.stats.heal >= 50000, r: { gem: 20 } },
  ];
  function achList() { S.ach = S.ach || []; return ACH.map(a => ({ id: a.id, name: a.name, d: a.d, r: a.r, ok: a.ok(S), got: S.ach.includes(a.id) })); }
  function claimAch(id) { const a = ACH.find(x => x.id === id); S.ach = S.ach || []; if (!a || S.ach.includes(id) || !a.ok(S)) return null; S.ach.push(id); return grant(a.r); }

  /* ---------- 백업 코드 ---------- */
  function exportCode() { return 'SQR1-' + btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
  function importCode(c) {
    try { if (!c.startsWith('SQR1-')) return false; const o = JSON.parse(decodeURIComponent(escape(atob(c.slice(5))))); if (!o || !o.tro) return false; S = Object.assign(fresh(), o); save(); META.S = S; return true; } catch (e) { return false; }
  }
  function reset() { S = fresh(); save(); META.S = S; }

  const META = { get S() { return S; }, set S(v) { S = v; }, save, total, owns, upCost, canUp, levelUp, grant, openBox, roadReady, claimRoad, quests, questText, passTier, claimPass, buyPass, shop, buy, buySkin, matchEnd, achList, claimAch, exportCode, importCode, reset };
  window.META = META;
})();
