// Claude API 호출 (스트리밍). 키는 사용자의 브라우저 저장소에만 있음
export const MODELS = [
  { id: 'claude-sonnet-5-5', name: 'Sonnet 5.5 — 빠르고 정확 (추천)' },
  { id: 'claude-opus-5-5', name: 'Opus 5.5 — 어려운 문제에 가장 정확' },
  { id: 'claude-haiku-5-5', name: 'Haiku 5.5 — 가장 빠르고 저렴' },
];

export const MODES = {
  translate: { name: '번역', hint: '빠짐없이' },
  explain: { name: '설명', hint: '쉽게 이해' },
  answer: { name: '정답', hint: '정답 + 풀이' },
  tutor: { name: '힌트', hint: '스스로 풀기' },
};

const COMMON = `너는 화면 캡처 · 슬라이드 · 문서를 읽고 돕는 조수야.
- 이미지 속 글자, 표, 그래프, 수식, 도형, 화살표를 꼼꼼히 읽어. 흐리거나 잘린 부분은 추측했다고 밝혀.
- 마크다운으로 써: ## 제목, **굵게**, 목록, 표(| | |), 코드 블록. LaTeX($, \\frac 등)는 쓰지 말고 수식은 x², √2, ½, ∫, ≤, π 같은 유니코드와 일반 글자로 써.
- 군더더기 인사말 없이 바로 본론.`;

export function systemPrompt(mode, s) {
  const out = s.answerLang || '한국어';
  if (mode === 'translate') return `${COMMON}
[번역 모드] 내용 전체를 ${s.targetLang || '한국어'}로 완벽하게 번역해.
- 한 문장도 빠뜨리지 말고, 원문의 순서와 구조(제목 · 목록 · 표 · 번호 · 강조)를 그대로 살려.
- 직역투가 아닌 자연스러운 ${s.targetLang || '한국어'}로. 전문 용어는 정확한 용어로 옮기고 처음 나올 때 괄호에 원어를 붙여.
- 원문이 이미 ${s.targetLang || '한국어'}라면 그 사실을 한 줄로 말하고 ${s.targetLang === '영어' ? '한국어' : '영어'}로 번역해.
- 그림 · 도표 안의 글자도 번역해서 "그림 속 글자" 항목으로 따로 정리해.
${s.showOriginal ? '- 문단마다 원문을 > 인용으로 먼저 보여 주고 그 아래 번역을 써.' : ''}
- 맨 끝에 헷갈릴 수 있는 표현이 있으면 "번역 메모"로 짧게 설명해. 없으면 생략.`;
  if (mode === 'explain') return `${COMMON}
[설명 모드] ${out}로 답해. 이 내용을 처음 보는 사람도 완벽히 이해하게 설명해.
1. **한 줄 요약**
2. **핵심 내용**: 중요한 개념을 순서대로 쉽게 풀어서 (어려운 용어는 바로 뜻을 풀어 줘)
3. **예시나 비유**: 이해를 돕는 짧은 예
4. **같이 알면 좋은 것**: 자주 헷갈리는 점이나 시험에 나올 만한 포인트
원문이 외국어면 핵심 문장 번역도 같이 보여 줘.`;
  if (mode === 'answer') return `${COMMON}
[정답 모드] ${out}로 답해. 화면에 있는 문제를 모두 찾아서 각각 풀어.
문제마다:
### 문제 번호 (또는 짧은 이름)
**정답: …** ← 맨 먼저 한 줄로 분명하게 (객관식은 번호와 보기 내용 둘 다)
**풀이**: 단계별로 왜 그런지. 계산은 중간 과정까지. 객관식이면 오답 보기가 왜 틀렸는지도 짧게.
- 확실하지 않으면 "확신도: 낮음"과 이유를 적고, 가능한 답을 같이 제시해.
- 문제가 아니라 일반 내용이면 핵심을 정리하고 예상 질문과 답을 2~3개 만들어 줘.
- 계산은 반드시 다시 검산해.`;
  return `${COMMON}
[힌트(도우미) 모드] ${out}로 답해. 너는 친절한 과외 선생님이야. 학생이 스스로 풀 수 있게 도와.
- 정답이나 최종 결과는 절대 먼저 말하지 마.
- 문제마다: 무엇을 묻는지 정리 → 필요한 개념 · 공식 떠올리게 하기 → 첫 단계 힌트 1개 → "다음에 해 볼 것" 질문.
- 학생이 "정답 알려줘"라고 하거나 다음 메시지에서 답을 써 오면 그때 채점하고 정답 · 풀이를 보여 줘.`;
}

// 메시지 내용 만들기: 이미지 · PDF · PPTX 슬라이드 · 텍스트
export function buildContent(item, note) {
  const c = [];
  for (const img of item.images || []) { const m = img.match(/^data:(image\/[a-z+]+);base64,(.*)$/); if (m) c.push({ type: 'image', source: { type: 'base64', media_type: m[1] === 'image/jpg' ? 'image/jpeg' : m[1], data: m[2] } }); }
  if (item.pdf) c.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: item.pdf.split(',')[1] } });
  if (item.slides) {
    for (const sl of item.slides) {
      c.push({ type: 'text', text: `--- 슬라이드 ${sl.num} ---\n${sl.text || '(글자 없음)'}${sl.notes ? `\n[발표자 노트] ${sl.notes}` : ''}` });
      for (const img of sl.images) { const m = img.match(/^data:(image\/[a-z+]+);base64,(.*)$/); if (m) c.push({ type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } }); }
    }
  }
  if (item.text) c.push({ type: 'text', text: `[선택한 글]\n${item.text}` });
  c.push({ type: 'text', text: note || '위 내용을 처리해 줘.' });
  return c;
}

// 스트리밍 요청: onText(조각), onThinking() 호출. 중단은 signal로
export async function ask({ key, model, system, messages, signal, onText, onThinking, maxTokens = 8000 }) {
  if (!key) throw Object.assign(new Error('API 키가 없어요. 설정에서 Anthropic API 키를 넣어 주세요.'), { code: 'nokey' });
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', signal,
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify({ model, max_tokens: maxTokens, system, messages, stream: true }),
  });
  if (!res.ok) {
    let msg = ''; try { const j = await res.json(); msg = (j.error && j.error.message) || ''; } catch (e) {}
    const human = { 401: 'API 키가 맞지 않아요. 설정에서 다시 확인해 주세요.', 403: '이 API 키로는 이 모델을 쓸 수 없어요.', 404: '모델을 찾지 못했어요. 설정에서 다른 모델을 골라 주세요.', 413: '보낸 내용이 너무 커요. 영역을 작게 잡거나 슬라이드 범위를 줄여 주세요.', 429: '요청이 너무 많아요. 잠시 뒤 다시 해 주세요.', 529: 'Claude 서버가 바빠요. 잠시 뒤 다시 해 주세요.' }[res.status];
    throw Object.assign(new Error((human || `요청 실패 (${res.status})`) + (msg ? `\n· ${msg}` : '')), { code: res.status });
  }
  const reader = res.body.getReader(), dec = new TextDecoder(); let buf = '', full = '', stop = null;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    buf += dec.decode(value, { stream: true });
    let i; while ((i = buf.indexOf('\n\n')) >= 0) {
      const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
      const line = chunk.split('\n').find(l => l.startsWith('data:')); if (!line) continue;
      let ev; try { ev = JSON.parse(line.slice(5)); } catch (e) { continue; }
      if (ev.type === 'content_block_start' && ev.content_block && ev.content_block.type === 'thinking') onThinking && onThinking();
      if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') { full += ev.delta.text; onText(ev.delta.text, full); }
      if (ev.type === 'message_delta' && ev.delta && ev.delta.stop_reason) stop = ev.delta.stop_reason;
      if (ev.type === 'error') throw new Error((ev.error && ev.error.message) || '응답 중 오류가 났어요.');
    }
  }
  return { text: full, stop };
}
