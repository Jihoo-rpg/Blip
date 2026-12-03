# 스냅 풀이 — 캡처 번역 · 풀이 (크롬 확장 프로그램)

화면 영역을 드래그해 캡처하거나 이미지 · PPT(.pptx) · PDF를 넣으면 Claude가 읽고
**번역 · 설명 · 정답 풀이 · 힌트(도우미)** 중 고른 방식으로 옆 패널에 알려 줘요. 이어서 질문도 돼요.

## 설치 (개발자 모드)
1. `snapsolve` 폴더(또는 압축을 푼 폴더)를 준비해요.
2. 크롬 주소창에 `chrome://extensions` → 오른쪽 위 **개발자 모드** 켜기.
3. **압축해제된 확장 프로그램을 로드합니다** → `snapsolve` 폴더 선택.
4. 설정 페이지가 열리면 Anthropic API 키(console.anthropic.com → API Keys)를 넣고 **저장 · 확인**.

## 쓰는 법
- 툴바 아이콘 → 옆 패널. `Alt+Shift+S` 영역 캡처, `Alt+Shift+F` 화면 전체.
- 파일은 패널에 끌어다 놓기 · 「파일 · PPT」 버튼 · `Ctrl+V` 붙여 넣기.
- 페이지 오른쪽 클릭 → 「스냅 풀이」로 이미지 · 선택한 글 보내기.

## 구조
- `manifest.json` MV3 · `background.js` 단축키 · 오른쪽 클릭 메뉴
- `sidepanel.*` 옆 패널 화면 · `options.*` 설정
- `lib/capture.js` 영역 선택 · 캡처 · 자르기, `lib/files.js` 이미지 · PDF · PPTX 읽기(자체 ZIP 해제), `lib/claude.js` 프롬프트 · 스트리밍 API, `lib/md.js` 안전한 마크다운 표시

캡처한 내용은 답을 만들 때만 사용자의 API 키로 Anthropic API에 보내지고, 키와 기록은 브라우저에만 저장돼요.
