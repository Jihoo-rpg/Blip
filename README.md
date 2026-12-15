# Blip
This is blip company.

## blip games
허브 하나에서 모든 게임을 해요: **https://jihoo-rpg.github.io/Blip/hub/**

| 게임 | 주소 | 파일 |
|---|---|---|
| 🐾 냥냥 점프 | /Blip/catjump/ | `catjump/index.html` |
| 🦠 바이러스 시뮬레이터 | /Blip/virus/ | `virus/index.html`, `virus/style.css`, `virus/script.js`, `virus/data/world.js` |
| 🪐 쌍성 궤도 | /Blip/balldance/ | `balldance/index.html` |
| 🐄 머드락 섬 | /Blip/mudlark/ | `mudlark/index.html` (3D 생존 로그라이크) |
| 🏀 하프코트 레전드 | /Blip/hoops/ | `hoops/index.html` (3D 1대1 농구 · 로비 · 뽑기) |
| ⛹️ 스트리트볼 레전드 | /Blip/streetball/ | `streetball/index.html` + `streetball/js/human.js` (사람 캐릭터 1대1 농구) |
| 🧸 흐물 파크 | /Blip/sandbox/ | `sandbox/` (ES 모듈: `src/core` · `physics` · `player` · `world` · `objects` · `camera` · `audio` · `ui` · `save`) — 물리 샌드박스 |
| 🥊 케이지 킹스 | /Blip/cagekings/ | `cagekings/index.html` + `cagekings/js/` (1인칭 복싱 · 킥복싱 · `human.js` 사람 몸 · `arena.js` 옥타곤/관중/조명 · `moves.js` 타격 기술 자세 · `fighter.js` 맞히기/데미지/팔다리 부상/다운 · `gore.js` 피 · 땀 · 상처 · 멍 · `ai.js` 스타일별 AI · `career.js` 커리어/랭킹 · `ui.js` 메뉴 · `touch.js` 터치 조작) |
| 🐱 Cat Swing | /Blip/catswing/ | `catswing/index.html` + `catswing/js/` (원터치 줄타기 · `game.js` 진자 물리/맵 생성/그리기 · `cat.js` 고양이 8스킨 · `bg.js` 배경 테마 6개 · `audio.js` 효과음/배경음악 · `store.js` 저장/업적/오늘의 도전 · `ui.js` 화면) |
| ⚔️ 스쿼드 러시 | /Blip/squadrush/ | `squadrush/index.html` + `squadrush/js/` (3대3 팀 대전 액션 · `data.js` 영웅/모드/맵/보상 수치 · `engine.js` 전투 시뮬레이션(그리기 없이 node 에서도 돌아감) · `ai.js` 봇 · `render.js` 2.5D 그리기와 동물 캐릭터 · `input.js` 마우스/듀얼 스틱 · `meta.js` 트로피·레벨·상자·퀘스트·패스·상점 저장 · `game.js` 한 판 진행 · `ui.js` 로비/메뉴 · `audio.js` 효과음/음악) |
| 🚙 몬스터 힐 | /Blip/monsterhill/ | `monsterhill/index.html` (언덕 드라이빙 · 차체+바퀴 2개 스프링 서스펜션 물리 · 끝없는 언덕 · GAS/BRAKE 페달 · 최고 기록) |
| 🦊 엠버 피크 | /Blip/ember/ | `ember/index.html` + `ember/js/` (2D 정밀 플랫포머 · `physics.js` 달리기/점프/대시/벽 잡기와 장치 물리(그리기 없이 node에서도 돌아감) · `levels.js` 챕터 5개 25개 방(글자 지도) · `art.js` 타일/배경/장치/여우 그림 · `game.js` 진행/카메라/파티클/방 이동 · `audio.js` 효과음/챕터별 배경음악 · `input.js` 키보드/게임패드/터치 · `ui.js` 메뉴/저장/어시스트) |
| 💥 차를 부수세요 | /Blip/carcrash/ | `carcrash/index.html` (3D 자동차 파괴 · cannon-es 물리 · 파괴 기계 10개) |
| 📱 폰 공장 타이쿤 | /Blip/phonetycoon/ | `phonetycoon/index.html` (휴대폰 회사 경영 · 칩 블록 설계 · 3D 시제품 조립 · 광고 영상 만들기) |
| 🎱 당구 마스터 3D | /Blip/billiards/ | `billiards/index.html` (3D 당구 · 포켓볼/4구/3구 · 회전 물리 · AI · 온라인) |
| 🏙️ STA 1 | /Blip/seoul/ | `seoul/index.html` + `seoul/js/` (3D 오픈월드 · 서울 배경 · 차/오토바이 · 총 · 경찰/특공대/헬기 · 휴대폰 · 옷 · 은행 털기 등 작전 · NPC 음성(Kokoro TTS로 미리 만듦) · 유튜브 배경음악) |
| ⚽ 블립 풋볼 11 | /Blip/soccer/ | `soccer/index.html` + `soccer/js/` (3D 11대11 축구 · 국가대표 16팀(가상 선수 이름) · 선수 모델/모션은 `seoul/` 것을 같이 씀 · `teams.js` 팀/포메이션 · `db.js` 실제 선수 카드(능력치 6개) · `club.js` 나만의 구단/뽑기/AI 구단 · `stadium.js` 경기장 · `players.js` 유니폼 셰이더/동작 · `match.js` 공 물리/규칙/AI · `ui.js` 조작/카메라/리플레이/소리/메뉴 · `net.js` 온라인 1:1 (Firebase `hub/soccer` + P2P)) |
| 🌆 STA 2 | /Blip/seoul2/ | `seoul2/index.html` + `seoul2/js/` (STA 1 코드를 복사해 키운 버전 · 모델/음성/라이브러리는 `seoul/` 것을 같이 씀 · `intro.js` 오프닝 · `s2_core.js` 레벨/업적/날씨/치트 · `s2_drive.js` 니트로/스턴트/튜닝 · `s2_weap.js` 새 무기/폭발 · `s2_act.js` 레이스/광란/자경단/청부/꾸러미/수출/거리 사건/부동산 · `s2_phone.js` 새 앱 · `s3_world.js` 강원도 지형/도로/마을/교통 · `s3_cars.js` 새 차 모델/대리점/내 차 · `s3_life.js` 배고픔/피로/날짜/은행/집 · `s3_jobs.js` 직업 7개/면허/시험 · `s3_company.js` 회사 경영/폰 공장 타이쿤 연결 · `s3_phone.js` 생활 앱 · `s4_city.js` 공원 4곳/거리 소품 · `s4_shops.js` 모든 가게 실내 · `start.js` 시작) |
| ⚔️ 잃어버린 왕국 : 천년의 봉인 | /Blip/rpg/ | `rpg/index.html` (정식판 액션 RPG · 한 파일 · 정식판 · v6.0 · 멀티플레이(공개 MQTT 브로커)) |
| 〰️ 웨이브 대시 | /Blip/wavedash/ | `wavedash/index.html` (웨이브만 있는 원버튼 리듬 게임 · 12레벨 Easy~Demon · 무한 모드 · 연습 모드 · 정답 길을 먼저 만들고 벽을 세워 불가능한 구간 없음) |
| 🌋 지구과학 시험 대비 : 판 구조론 · 지진 | /Blip/earthsci/ | `earthsci/index.html` (SIE Earth Science 학습지 3개 해설 · 빈칸 정답 · 시뮬레이터 7개 · 플래시카드 · 103문제 모의고사 · 오답노트, 한 파일) |

- 📮 허브의 「게임 요청」 우편함: 누구나 만들고 싶은 게임을 보내고(24시간 안에 만들어 줌), 받는 계정에는 허브·모든 게임 화면에서 알림이 와요. 받는 계정 등록은 `hub/?owner`에서 로그인 후 한 번 누르면 돼요(Firebase `hub/gamereq`, `hub/gamereqOwner`).
- 모든 게임 화면에 「🏠 허브」 버튼이 있어요.
- 예전 냥냥 점프 주소(`/CatJump/CatJump.html`)는 새 주소로 자동 이동해요.
- 새 게임은 폴더를 하나 만들고 `hub/index.html`의 `GAMES` 목록에 한 줄 추가하면 돼요.
- 바이러스 시뮬레이터 지도: Natural Earth 1:110m(퍼블릭 도메인). 바이러스 특성은 모두 게임용 가상 능력이에요.

## 단독 사이트 (허브에는 없음)
| 게임 | 주소 | 파일 |
|---|---|---|
| ⚔️ Try RPG | https://jihoo-rpg.github.io/Blip/tryrpg/ | `tryrpg/index.html` (「잃어버린 왕국 : 천년의 봉인」 체험판 · 1장(마을 → 초원 → 고블린 숲 → 협곡 → 지역 보스 고르곤 → Lv.10 사당)까지 · 세이브 키 `tryrpg-save-v1`) |
