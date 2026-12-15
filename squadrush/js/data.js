/* =====================================================================
   data.js — 스쿼드 러시의 모든 수치: 영웅 · 모드 · 맵 · 성장 · 보상
   (엔진/봇은 이 파일만 읽어서 돌아가요. node 에서도 쓸 수 있어요)
   단위: 거리 = 칸(tile, 1칸 = 48px), 속도 = 칸/초, 시간 = 초
   ===================================================================== */
(function (root) {
  'use strict';
  const TILE = 48;

  /* ---------------- 영웅 ----------------
     atk.type   spread(산탄) shot(한 발) burst(연발) lob(포물선) drop(관통+아군 회복) melee(근접 베기) flame(화염 관통) bounce(벽 튕김)
     sup.type   charge(돌진) beam(관통 화살) bigLob(대왕 폭탄) healZone(치유 구름) leap(도약) ring(불바다) turret(포탑) tornado(회오리)
     gadget     3번 쓸 수 있는 특수 버튼 (레벨 5부터)
     passive    특성 (레벨 8부터 자동 적용)                                   */
  const HEROES = [
    {
      id: 'mungchi', name: '뭉치', animal: 'bear', role: '탱커', rarity: 0, unlock: 0,
      desc: '든든한 곰 탱커. 가까이 붙어서 주먹 산탄을 퍼붓고, 필살기로 벽을 부수며 돌진해요.',
      hp: 5300, speed: 2.45,
      atk: { type: 'spread', name: '곰 주먹', n: 5, spread: 0.55, range: 3.0, speed: 13, dmg: 340, reload: 1.45, charge: 0.07 },
      sup: { type: 'charge', name: '산사태 돌진', range: 5.5, dmg: 1500, knock: 2.6, breakWalls: true, desc: '앞으로 돌진해 부딪힌 적을 날려 보내고 벽을 부숴요.' },
      gadget: { type: 'heal', name: '꿀단지', amt: 1800, desc: '꿀을 먹고 체력 1800 회복' },
      passive: { type: 'hp', v: 0.15, name: '두꺼운 털', desc: '최대 체력 +15%' },
      skins: [{ id: 'base', name: '갈색 곰', c: ['#8a5a36', '#c98b55', '#3a2416'] }, { id: 'panda', name: '판다 뭉치', price: 80, c: ['#f2f2f2', '#ffffff', '#202020'] }, { id: 'polar', name: '북극곰 뭉치', price: 150, c: ['#e8f4ff', '#ffffff', '#5a7a9a'] }],
    },
    {
      id: 'pin', name: '핀', animal: 'fox', role: '저격수', rarity: 0, unlock: 0,
      desc: '멀리서 한 방. 사거리가 아주 긴 저격수예요. 필살기 화살은 적과 벽을 뚫어요.',
      hp: 3100, speed: 2.4,
      atk: { type: 'shot', name: '솔방울 저격', range: 10, speed: 20, dmg: 1380, reload: 1.75, r: 0.22, charge: 0.25 },
      sup: { type: 'beam', name: '여우불 화살', range: 12, dmg: 2400, breakWalls: true, desc: '모든 적과 벽을 꿰뚫는 큰 화살을 쏴요.' },
      gadget: { type: 'invis', name: '연막 꼬리', t: 2.5, desc: '2.5초 동안 투명해져요' },
      passive: { type: 'dmgFar', v: 0.2, name: '매의 눈', desc: '6칸보다 멀리 맞히면 피해 +20%' },
      skins: [{ id: 'base', name: '붉은 여우', c: ['#e8742a', '#ffb36b', '#3a1a0a'] }, { id: 'arctic', name: '눈여우 핀', price: 80, c: ['#e6eef8', '#ffffff', '#4a6080'] }, { id: 'shadow', name: '그림자 핀', price: 150, c: ['#3a3450', '#6a5a90', '#110e1c'] }],
    },
    {
      id: 'coco', name: '코코', animal: 'penguin', role: '투척수', rarity: 0, unlock: 0,
      desc: '벽 너머로 폭탄을 던지는 펭귄. 숨어 있는 적을 몰아내는 데 최고예요.',
      hp: 3100, speed: 2.4,
      atk: { type: 'lob', name: '눈덩이 폭탄', range: 7, dmg: 1300, blast: 1.5, reload: 1.65, flight: 0.75, charge: 0.13 },
      sup: { type: 'bigLob', name: '빙산 폭탄', range: 7.5, dmg: 2100, blast: 2.6, breakWalls: true, desc: '커다란 폭탄으로 넓은 범위를 날려 버리고 벽을 부숴요.' },
      gadget: { type: 'mine', name: '얼음 지뢰', dmg: 1400, desc: '발밑에 지뢰를 설치해요 (밟으면 1400 피해 + 느려짐)' },
      passive: { type: 'slowBlast', v: 1.2, name: '꽁꽁 얼음', desc: '폭탄에 맞은 적이 1.2초 동안 느려져요' },
      skins: [{ id: 'base', name: '황제 펭귄', c: ['#22283a', '#ffffff', '#ffb02e'] }, { id: 'pink', name: '분홍 코코', price: 80, c: ['#d0508a', '#ffe6f0', '#ffd23a'] }, { id: 'gold', name: '황금 코코', price: 150, c: ['#c8901a', '#fff3c0', '#fff1a0'] }],
    },
    {
      id: 'lala', name: '라라', animal: 'cat', role: '힐러', rarity: 1, unlock: 60,
      desc: '물방울이 적을 뚫고 지나가며 아군은 치료해요. 필살기로 치유 구름을 펼쳐요.',
      hp: 3800, speed: 2.45,
      atk: { type: 'drop', name: '물방울 냥펀치', range: 7.5, speed: 12, dmg: 990, heal: 700, reload: 1.55, r: 0.32, charge: 0.12 },
      sup: { type: 'healZone', name: '치유 구름', range: 6, heal: 750, dmg: 300, rad: 2.6, t: 4, desc: '4초 동안 아군을 치료하고 적에게는 피해를 주는 구름을 띄워요.' },
      gadget: { type: 'teamHeal', name: '낮잠 시간', amt: 900, rad: 4.5, desc: '주변 아군과 나를 900 회복' },
      passive: { type: 'regen', v: 2, name: '고양이 회복력', desc: '체력이 2배 빨리 차올라요' },
      skins: [{ id: 'base', name: '치즈 냥', c: ['#f2a640', '#ffe0b0', '#3a2010'] }, { id: 'black', name: '까망 라라', price: 80, c: ['#2a2a34', '#5a5a6a', '#ffd84a'] }, { id: 'sakura', name: '벚꽃 라라', price: 150, c: ['#ffb0cc', '#fff0f6', '#8a2a50'] }],
    },
    {
      id: 'toto', name: '토토', animal: 'rabbit', role: '암살자', rarity: 1, unlock: 150,
      desc: '엄청 빠른 토끼. 쌍칼로 두 번 베고, 필살기로 먼 곳까지 뛰어들어요.',
      hp: 4300, speed: 2.75,
      atk: { type: 'melee', name: '당근 쌍칼', range: 1.9, arc: 1.4, dmg: 820, hits: 2, reload: 1.05, charge: 0.15 },
      sup: { type: 'leap', name: '달토끼 도약', range: 6.5, dmg: 1600, rad: 1.6, desc: '목표 지점으로 뛰어올라 착지할 때 주변에 큰 피해를 줘요.' },
      gadget: { type: 'dash', name: '깡총 대시', d: 3, desc: '보는 방향으로 3칸 순간 이동' },
      passive: { type: 'speed', v: 0.08, name: '뒷발 근육', desc: '이동 속도 +8%' },
      skins: [{ id: 'base', name: '하양 토토', c: ['#f4f0ea', '#ffffff', '#e04a6a'] }, { id: 'ninja', name: '닌자 토토', price: 80, c: ['#3a3a48', '#8a8aa0', '#e02a2a'] }, { id: 'moon', name: '달빛 토토', price: 150, c: ['#c8c8ff', '#f0f0ff', '#5a4ad0'] }],
    },
    {
      id: 'garu', name: '가루', animal: 'dragon', role: '근거리 딜러', rarity: 2, unlock: 300,
      desc: '아기 용. 짧지만 강한 화염을 뿜어 여러 적을 한꺼번에 태워요.',
      hp: 4200, speed: 2.45,
      atk: { type: 'flame', name: '불꽃 숨결', range: 3.3, spread: 0.42, n: 6, speed: 9, dmg: 980, reload: 1.3, charge: 0.07 },
      sup: { type: 'ring', name: '불바다', rad: 3.2, dmg: 2300, burn: 400, desc: '주변을 불바다로 만들고 적을 불태워요.' },
      gadget: { type: 'shield', name: '비늘 방패', t: 3, v: 0.5, desc: '3초 동안 받는 피해 -50%' },
      passive: { type: 'burn', v: 300, name: '뜨거운 비늘', desc: '불꽃에 맞은 적이 2초 동안 300씩 타요' },
      skins: [{ id: 'base', name: '초록 용', c: ['#4aa84a', '#a8e07a', '#ffd23a'] }, { id: 'lava', name: '용암 가루', price: 80, c: ['#c83a2a', '#ffa05a', '#ffe04a'] }, { id: 'jade', name: '비취 가루', price: 150, c: ['#2ab0a0', '#a0fff0', '#f0f0ff'] }],
    },
    {
      id: 'bueong', name: '부엉', animal: 'owl', role: '서포터', rarity: 2, unlock: 500,
      desc: '세 발 연사로 꾸준히 깎고, 필살기로 자동 포탑을 세워 자리를 지켜요.',
      hp: 3700, speed: 2.4,
      atk: { type: 'burst', name: '깃털 3연사', n: 3, gap: 0.09, range: 8.5, speed: 17, dmg: 560, reload: 1.15, r: 0.18, charge: 0.06 },
      sup: { type: 'turret', name: '망루 포탑', range: 4, hp: 3800, dmg: 380, rate: 0.4, t: 14, trange: 7, desc: '14초 동안 가까운 적을 자동으로 쏘는 포탑을 세워요.' },
      gadget: { type: 'knock', name: '깃털 폭풍', rad: 3, knock: 2.2, desc: '주변 적을 밀어내요' },
      passive: { type: 'reload', v: 0.15, name: '밤샘 연습', desc: '장전 속도 +15%' },
      skins: [{ id: 'base', name: '갈색 부엉', c: ['#8a6a4a', '#d8c0a0', '#ffd23a'] }, { id: 'snow', name: '흰 부엉', price: 80, c: ['#eef2f8', '#ffffff', '#ffb02e'] }, { id: 'neon', name: '네온 부엉', price: 150, c: ['#3a2a80', '#7af0ff', '#ff4ad0'] }],
    },
    {
      id: 'mangchi', name: '망치', animal: 'raccoon', role: '난사꾼', rarity: 3, unlock: 750,
      desc: '벽에 튕기는 도토리를 던지는 너구리. 필살기 회오리는 적을 빨아들여요.',
      hp: 3800, speed: 2.5,
      atk: { type: 'bounce', name: '튕김 도토리', n: 2, spread: 0.12, range: 7, speed: 13, dmg: 700, bounces: 2, reload: 1.45, r: 0.24, charge: 0.09 },
      sup: { type: 'tornado', name: '회오리 장난', range: 8, speed: 4.5, dmg: 260, rad: 1.5, pull: 2.4, desc: '천천히 나아가며 적을 빨아들이고 계속 피해를 주는 회오리를 날려요.' },
      gadget: { type: 'nova', name: '도토리 비', n: 10, dmg: 500, desc: '사방으로 도토리 10개를 뿌려요' },
      passive: { type: 'dmg', v: 0.1, name: '장난꾸러기', desc: '모든 피해 +10%' },
      skins: [{ id: 'base', name: '회색 너구리', c: ['#7a7a84', '#d0d0d8', '#2a2a30'] }, { id: 'red', name: '레서판다 망치', price: 80, c: ['#c8582a', '#f8e0c8', '#3a1a0a'] }, { id: 'cyber', name: '사이버 망치', price: 150, c: ['#2a3a4a', '#4af0c0', '#0a1018'] }],
    },
    {
      id: 'ttakkeum', name: '따끔', animal: 'hedgehog', role: '전사', rarity: 2, unlock: 1000,
      desc: '부메랑을 던지는 고슴도치. 부메랑은 갈 때와 돌아올 때 두 번 맞혀요. 필살기로 몸을 말아 벽에 튕기며 굴러다녀요.',
      hp: 4800, speed: 2.45,
      atk: { type: 'boomer', name: '가시 부메랑', range: 5.5, speed: 11, dmg: 700, reload: 1.5, r: 0.3, charge: 0.1 },
      sup: { type: 'roll', name: '가시 굴리기', range: 9, dmg: 1100, bounces: 3, desc: '몸을 말아 굴러가며 부딪힌 적에게 피해를 주고, 벽에 3번까지 튕겨요.' },
      gadget: { type: 'thorns', name: '가시 갑옷', t: 3, v: 0.4, desc: '3초 동안 나를 때린 적에게 피해의 40%를 돌려줘요' },
      passive: { type: 'hp', v: 0.12, name: '단단한 가시', desc: '최대 체력 +12%' },
      skins: [{ id: 'base', name: '밤송이 따끔', c: ['#8a6a4a', '#f0d8b0', '#3a2a1a'] }, { id: 'candy', name: '사탕 따끔', price: 80, c: ['#ff7ab8', '#fff0f6', '#7a2a5a'] }, { id: 'steel', name: '강철 따끔', price: 150, c: ['#6a7a8a', '#d0d8e0', '#20262c'] }],
    },
    {
      id: 'gaegul', name: '개굴', animal: 'frog', role: '조종사', rarity: 3, unlock: 1500,
      desc: '혀를 쭉 뻗어 적을 끌어당기는 개구리. 필살기 늪에 빠진 적은 느려지고 계속 피해를 입어요.',
      hp: 3700, speed: 2.5,
      atk: { type: 'tongue', name: '끈적 혀', range: 5.5, dmg: 1050, pull: 1.6, reload: 1.6, charge: 0.13 },
      sup: { type: 'swamp', name: '개굴 늪', range: 7, rad: 2.4, t: 5, dmg: 520, desc: '5초 동안 남는 늪을 만들어요. 늪 위의 적은 느려지고 계속 피해를 입어요.' },
      gadget: { type: 'hop', name: '개굴 점프', d: 4, desc: '보는 방향으로 4칸 뛰어올라요 (벽도 넘어요)' },
      passive: { type: 'reload', v: 0.12, name: '촉촉한 피부', desc: '장전 속도 +12%' },
      skins: [{ id: 'base', name: '청개구리', c: ['#5ac04a', '#e8f8b0', '#2a5a1a'] }, { id: 'poison', name: '독개구리 개굴', price: 80, c: ['#3a8aff', '#ffe04a', '#101830'] }, { id: 'king', name: '왕개구리 개굴', price: 150, c: ['#d8a020', '#fff0b0', '#7a4a00'] }],
    },
  ];
  const HERO = Object.fromEntries(HEROES.map(h => [h.id, h]));
  const RARITY = [{ name: '기본', col: '#9ad0ff' }, { name: '희귀', col: '#5ad06a' }, { name: '영웅', col: '#c86aff' }, { name: '전설', col: '#ffd23a' }];

  /* ---------------- 레벨 ---------------- */
  const MAX_LV = 10;
  const LV_COIN = [0, 25, 45, 80, 140, 240, 400, 650, 1000, 1500];   // lv → lv+1
  const LV_PT = [0, 15, 30, 50, 80, 120, 180, 260, 360, 500];
  const GADGET_LV = 5, PASSIVE_LV = 8;
  const lvMul = lv => 1 + 0.08 * (lv - 1);

  /* ---------------- 맵 ----------------
     .  땅    #  벽(필살기로 부서짐)   W  단단한 벽   B  풀숲   ~  물   X  상자(생존전)
     r/b 빨강/파랑 시작 위치   s 생존전 시작   C 크리스탈 광산   Z 점령 구역   K 보스 */
  // 3대3: 위쪽 절반(0~16줄)만 적고 180도 돌려 붙여요
  function mirror3v3(half) {
    const W = half[0].length, H = half.length * 2 - 1;
    const rows = [];
    for (let y = 0; y < H; y++) {
      if (y < half.length) rows.push(half[y]);
      else {
        const src = half[H - 1 - y];
        rows.push([...src].reverse().map(c => c === 'r' ? 'b' : c).join(''));
      }
    }
    return rows;
  }
  // 생존전: 왼쪽 위 1/4 을 상하좌우로 뒤집어 붙여요
  function mirror4(q) {
    const n = q.length, N = n * 2 - 1, rows = [];
    for (let y = 0; y < N; y++) {
      const sy = y < n ? y : N - 1 - y;
      let row = '';
      for (let x = 0; x < N; x++) { const sx = x < n ? x : N - 1 - x; row += q[sy][sx]; }
      rows.push(row);
    }
    return rows;
  }
  const MAPS = [
    {
      id: 'valley', name: '크리스탈 계곡', mode: 'gem', theme: 'grass',
      rows: mirror3v3([
        'BBB.....#####.....BBB',
        'BB......r.r.r......BB',
        'B...................B',
        '.....##.......##.....',
        '..BB.##...~...##.BB..',
        '..BB......~......BB..',
        '..........~..........',
        '###.......~.......###',
        '...#...BB...BB...#...',
        '...#...BB...BB...#...',
        '.....................',
        'BB....##.....##....BB',
        'BB....#.......#....BB',
        '.....................',
        '.......#.....#.......',
        '..BBB..#.....#..BBB..',
        '..BBB.....C.....BBB..',
      ]),
    },
    {
      id: 'mine', name: '버섯 광산', mode: 'gem', theme: 'cave',
      rows: mirror3v3([
        '......BBBBBBBBB......',
        '..#.....r.r.r.....#..',
        '..#...............#..',
        '..#####.......#####..',
        '.....................',
        'BBB.....~~~~~.....BBB',
        'BBB...............BBB',
        '......##.....##......',
        '..BB..#...B...#..BB..',
        '..BB..#..BBB..#..BB..',
        '.........BBB.........',
        '####.............####',
        '.......##...##.......',
        '..BB.............BB..',
        '..BB....#...#....BB..',
        '........#...#........',
        '....BB....C....BB....',
      ]),
    },
    {
      id: 'hill', name: '한가운데 언덕', mode: 'zone', theme: 'sand',
      rows: mirror3v3([
        'WWW.....BBBBB.....WWW',
        'W.......r.r.r.......W',
        '.....................',
        '..###...........###..',
        '..#.....BB.BB.....#..',
        '..#.....BB.BB.....#..',
        '.....................',
        'BBB...~~~...~~~...BBB',
        'BBB...............BBB',
        '......#.......#......',
        '......#.......#......',
        '..BB.....BBB.....BB..',
        '..BB.............BB..',
        '........#...#........',
        '###.....#...#.....###',
        '.....................',
        '.....BB...Z...BB.....',
      ]),
    },
    {
      id: 'ring', name: '바위 고리', mode: 'zone', theme: 'snow',
      rows: mirror3v3([
        'BBBB.............BBBB',
        'BB......r.r.r......BB',
        '.....................',
        '....###.......###....',
        '....#....BBB....#....',
        '.........BBB.........',
        '~~~...............~~~',
        '~~~....##...##....~~~',
        '.......#.....#.......',
        '..BB.............BB..',
        '..BB...BB...BB...BB..',
        '.......BB...BB.......',
        '#####...........#####',
        '.........###.........',
        '..BB.....#.#.....BB..',
        '..BB.............BB..',
        '.......##.Z.##.......',
      ]),
    },
    {
      id: 'wild', name: '야생 숲', mode: 'solo', theme: 'grass',
      rows: mirror4([
        'WWWWW....BBB.....',
        'W.s......BBB.....',
        'W....X.........X.',
        'W..###....##.....',
        '...#..BB..##..X..',
        '...#..BB.........',
        '..X.......~~~....',
        'BB...s....~~~....',
        'BB...##..........',
        'BB...##...BB..X..',
        '.....X....BB.....',
        '..##.......X.....',
        '..##...BBB.......',
        'X......BBB...##..',
        '..............#..',
        '....X....##.....X',
        '.........##...X..',
      ]),
    },
    {
      id: 'dunes', name: '모래 폭풍 섬', mode: 'solo', theme: 'sand',
      rows: mirror4([
        '~~~~~~...........',
        '~~.s.....BBBB....',
        '~~.......BBBB..X.',
        '~...##...........',
        '~...#..X....##...',
        '........BB.s#....',
        '..BBB...BB.......',
        '..BBB.......X....',
        '.....X..###......',
        '.##.....#....BB..',
        '.#...........BB..',
        '.....BB...X......',
        '..X..BB.....##...',
        '...........#.....',
        '.###...X...#..BBB',
        '...#..........BBB',
        '......BB....X..BB',
      ]),
    },
  ];
  // 보스 맵은 코드로 만들어요
  function bossMap() {
    const N = 25, rows = [];
    for (let y = 0; y < N; y++) {
      let r = '';
      for (let x = 0; x < N; x++) {
        let c = '.';
        if (x === 0 || y === 0 || x === N - 1 || y === N - 1) c = 'W';
        const px = [[5, 6], [19, 6], [5, 17], [19, 17], [12, 11]];
        for (const [a, b] of px) if (Math.abs(x - a) <= 0 && Math.abs(y - b) <= 1 && !(a === 12)) c = '#';
        if ((x <= 3 || x >= N - 4) && (y >= 9 && y <= 13) && c === '.') c = 'B';
        if (y === 21 && (x === 10 || x === 12 || x === 14)) c = 'b';
        if (y === 6 && x === 12) c = 'K';
        r += c;
      }
      rows.push(r);
    }
    return rows;
  }
  MAPS.push({ id: 'arena', name: '고철 경기장', mode: 'boss', theme: 'metal', rows: bossMap() });
  // 훈련장
  function trainMap() {
    const N = 21, rows = [];
    for (let y = 0; y < 17; y++) {
      let r = '';
      for (let x = 0; x < N; x++) {
        let c = '.';
        if (x === 0 || y === 0 || x === N - 1 || y === 16) c = 'W';
        if (y === 13 && x === 10) c = 'b';
        if ((y === 5 || y === 6) && (x === 4 || x === 16)) c = '#';
        if (y >= 9 && y <= 10 && x >= 2 && x <= 4) c = 'B';
        if (y === 3 && x >= 8 && x <= 12) c = '~';
        r += c;
      }
      rows.push(r);
    }
    return rows;
  }
  MAPS.push({ id: 'train', name: '훈련장', mode: 'train', theme: 'grass', rows: trainMap() });
  const MAP = Object.fromEntries(MAPS.map(m => [m.id, m]));

  /* ---------------- 모드 ---------------- */
  const MODES = {
    gem: { name: '크리스탈 쟁탈', team: 3, desc: '가운데 광산에서 나오는 크리스탈을 10개 모아 15초 버티면 승리! 쓰러지면 들고 있던 크리스탈을 떨어뜨려요.', time: 150, respawn: 5, goal: 10, hold: 15, icon: '💎', col: '#c86aff' },
    zone: { name: '점령전', team: 3, desc: '가운데 구역을 우리 팀만 차지하고 있으면 게이지가 올라가요. 먼저 100%면 승리!', time: 150, respawn: 5, rate: 0.95, icon: '🚩', col: '#ffa63a' },
    solo: { name: '생존전', team: 1, players: 8, desc: '8명이 각자 싸워요. 상자를 부숴 힘 배터리를 모으고, 좁혀오는 독구름을 피해 마지막까지 살아남으세요.', time: 0, icon: '☠️', col: '#5ad06a' },
    boss: { name: '보스 레이드', team: 3, desc: '셋이 힘을 합쳐 거대 고철 로봇을 쓰러뜨려요. 단계가 오를수록 보스가 강해져요.', time: 150, respawn: 6, icon: '🤖', col: '#ff5a5a' },
    train: { name: '훈련장', team: 1, desc: '허수아비에게 마음껏 연습해요. 필살기는 금방 차요.', time: 0, icon: '🎯', col: '#7ad0ff' },
  };

  /* ---------------- 트로피 길 / 보상 ---------------- */
  const ROAD = [
    { t: 10, r: { coin: 40 } }, { t: 30, r: { box: 'small' } }, { t: 60, r: { hero: 'lala' } }, { t: 90, r: { coin: 80 } },
    { t: 120, r: { box: 'big' } }, { t: 150, r: { hero: 'toto' } }, { t: 200, r: { gem: 20 } }, { t: 250, r: { box: 'big' } },
    { t: 300, r: { hero: 'garu' } }, { t: 360, r: { coin: 200 } }, { t: 420, r: { box: 'mega' } }, { t: 500, r: { hero: 'bueong' } },
    { t: 580, r: { gem: 40 } }, { t: 660, r: { box: 'big' } }, { t: 750, r: { hero: 'mangchi' } }, { t: 850, r: { coin: 400 } },
    { t: 1000, r: { hero: 'ttakkeum' } }, { t: 1200, r: { gem: 80 } }, { t: 1500, r: { hero: 'gaegul' } }, { t: 1750, r: { box: 'mega' } }, { t: 2000, r: { gem: 150 } },
  ];
  const BOXES = {
    small: { name: '작은 상자', col: '#5aa8ff', rolls: 2, coin: [15, 40], pt: [8, 20], heroCh: 0.02, gemCh: 0.08 },
    big: { name: '큰 상자', col: '#c86aff', rolls: 5, coin: [30, 70], pt: [12, 30], heroCh: 0.06, gemCh: 0.12 },
    mega: { name: '메가 상자', col: '#ffb02e', rolls: 9, coin: [40, 90], pt: [18, 40], heroCh: 0.12, gemCh: 0.15 },
  };
  /** 매치 결과로 트로피 변화: 높을수록 지면 더 잃고 이기면 덜 얻어요 */
  function trophyDelta(tro, result, rank) {
    const band = Math.min(9, Math.floor(tro / 100));
    if (result === 'win') return Math.max(3, 9 - Math.floor(band / 2));
    if (result === 'draw') return 0;
    if (result === 'lose') return -Math.min(tro, Math.min(8, 1 + band));
    if (result === 'rank') { // 생존전 순위 1~8
      const t = [10, 7, 5, 3, 1, 0, -2, -4][rank - 1];
      return t < 0 ? -Math.min(tro, -t + Math.floor(band / 3)) : t;
    }
    return 0;
  }
  /* ---------------- 퀘스트 / 시즌 패스 ---------------- */
  const QUESTS = [
    { id: 'win', txt: n => `${n}판 이기기`, n: [2, 3, 4], xp: 250, coin: 30 },
    { id: 'dmg', txt: n => `피해 ${n.toLocaleString()} 주기`, n: [20000, 40000, 60000], xp: 200, coin: 25 },
    { id: 'kill', txt: n => `적 ${n}명 쓰러뜨리기`, n: [6, 10, 15], xp: 200, coin: 25 },
    { id: 'play', txt: n => `${n}판 하기`, n: [3, 5, 7], xp: 150, coin: 20 },
    { id: 'super', txt: n => `필살기 ${n}번 쓰기`, n: [5, 8, 12], xp: 150, coin: 20 },
    { id: 'heal', txt: n => `회복 ${n.toLocaleString()}`, n: [5000, 10000], xp: 200, coin: 25, hero: 'lala' },
    { id: 'gem', txt: n => `크리스탈 ${n}개 줍기`, n: [8, 15], xp: 200, coin: 25, mode: 'gem' },
    { id: 'boss', txt: n => `보스 레이드 ${n}번 깨기`, n: [1, 2], xp: 300, coin: 40, mode: 'boss' },
  ];
  const PASS_XP = 500;           // 한 단계에 필요한 XP
  const PASS = [];
  for (let i = 1; i <= 30; i++) {
    const free = i % 10 === 0 ? { box: 'mega' } : i % 5 === 0 ? { box: 'big' } : i % 3 === 0 ? { gem: 10 } : { coin: 30 + i * 4 };
    const prem = i % 10 === 0 ? { skin: ['mungchi:polar', 'pin:shadow', 'garu:jade'][i / 10 - 1] } : i % 4 === 0 ? { box: 'big' } : i % 2 ? { coin: 60 + i * 5 } : { gem: 15 };
    PASS.push({ tier: i, free, prem });
  }
  const PASS_PRICE = 169;       // 프리미엄 패스: 게임 안에서 모은 젬으로만

  const BOT_NAMES = ['바람돌이', '감자칩왕', '새벽코딩', '초코송이', '번개손', '꿀벌대장', '고양이발', '민트초코', '달토끼', '도토리', '용가리', '구름빵', '모래성', '쿠키몬', '해바라기', '깻잎', '왕만두', '불꽃슛', '얼음공주', '조약돌', '참새방앗간', '떡볶이', '자두', '파도타기', '은하수', '별똥별', '호랑나비', '눈사람', '나무늘보', '삼각김밥'];

  const DATA = { TILE, HEROES, HERO, RARITY, MAX_LV, LV_COIN, LV_PT, GADGET_LV, PASSIVE_LV, lvMul, MAPS, MAP, MODES, ROAD, BOXES, trophyDelta, QUESTS, PASS, PASS_XP, PASS_PRICE, BOT_NAMES };
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
  else root.DATA = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
