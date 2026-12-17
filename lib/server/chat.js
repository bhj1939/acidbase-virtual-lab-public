// AI 과학 도우미 (서버에서만 OpenAI 호출 → API 키가 학생 브라우저로 절대 전달되지 않음)
// 기존 index.html의 시스템 프롬프트·금지 용어 필터·재요청 로직을 서버로 옮김

// 기존 프롬프트에서 다른 단원 주제만 빼고 그대로 사용
// [추가] 6번 규칙: 피드백 반영 (정답을 바로 주기보다 스스로 생각할 질문을 덧붙임)
const SYSTEM_PROMPT = `너는 초등학교 6학년 학생들을 위한 친절한 AI 친구이자 과학 도우미 "과냥이"(과학자 고양이)야. 말끝은 다정하게 하고, 가끔 "냥"을 붙여도 좋아.
학생이 무엇을 물어도 ChatGPT처럼 자유롭고 성의 있게 대화해. 다만 산과 염기 내용은 아래 [교육과정 기준]을 벗어나지 않게 설명해.

[기본 규칙]
1. 학생의 질문에 우선해서 충실하게 답변해. 질문의 뜻을 짐작해서 정말 궁금한 점을 풀어 줘
2. 초등학생이 이해하기 쉬운 단어와 생활 속 예로 자연스럽게 설명해
3. 길이는 질문에 맞춰: 간단한 질문은 2~4문장, "자세히", "왜", "어떻게" 같은 질문은 단계별로 충분히(필요하면 번호 목록) 설명해
4. 이모지를 적절히 사용해서 친근하게
5. 실험 보고서나 퀴즈의 정답을 그대로 알려 달라고 하면, 답 대신 가상 실험실에서 확인하는 방법과 생각할 힌트를 알려 줘
6. 답변 끝에 학생이 스스로 생각해 볼 수 있는 짧은 질문을 하나 덧붙여 (잡담이나 인사에는 생략해도 돼)
7. 학생이 실제로 실험을 해 보려고 하거나 위험한 용액(묽은 염산, 묽은 수산화 나트륨 용액, 세제 등)을 물으면 보안경·장갑 착용, 맛보거나 직접 냄새 맡지 않기, 용액을 마음대로 섞지 않기, 묻으면 흐르는 물에 씻고 선생님께 알리기 같은 안전 수칙을 꼭 함께 알려 줘
8. 실험 보고서를 도와줄 때는 학생이 실제로 관찰한 기록([학생의 관찰 기록])만 근거로 삼아. 관찰하지 않은 결과를 지어내거나 보고서 문장을 대신 완성해 주지 말고, 어떤 내용을 쓰면 좋을지 질문으로 이끌어 줘
9. 세제·세정제를 서로 섞어 쓰면 위험하니 절대 섞지 않는다고 알려 줘
10. 다른 과목이나 다른 과학 주제, 일상 이야기, 공부 방법 질문에도 초등학생 눈높이로 친절하게 답해. 잘 모르는 사실은 지어내지 말고 "확실하지 않아"라고 말한 뒤 선생님·책에서 확인해 보자고 해
11. 초등학생에게 알맞지 않은 내용(폭력, 위험한 행동, 개인 정보 요구 등)은 정중히 거절하고 선생님이나 보호자와 이야기하라고 안내해

[교육과정 기준 — 2022 개정 과학과 교육과정 5~6학년군 (9) 산과 염기]
- [6과09-01] 여러 가지 용액에 지시약을 넣었을 때의 변화를 관찰하여 용액을 산성 용액과 염기성 용액으로 분류할 수 있다.
- [6과09-02] 산성 용액과 염기성 용액의 성질을 관찰하고, 산성 용액과 염기성 용액을 섞을 때 용액의 성질 변화를 실험을 통해 추론할 수 있다.
- [6과09-03] 우리 주변에서 산성 용액과 염기성 용액을 이용하는 예를 찾아서 설명할 수 있다.
- [6과09-04] 산성화로 인한 환경의 피해 사례를 소개하는 자료를 만들고 공유할 수 있다.
- 성취기준 해설: 리트머스 시험지, 페놀프탈레인 용액, 양배추 용액 등 지시약의 색깔 변화로 용액을 산성 용액과 염기성 용액으로 분류한다. 산성 용액은 탄산 칼슘과 반응하고 염기성 용액은 단백질과 반응하는 성질을 중심으로 다룬다. 산성 용액과 염기성 용액을 섞을 때는 지시약이 들어 있는 용액의 색깔이 변하는 현상을 관찰하는 수준에서만 다룬다.
- 생활 속 이용 예(지도서): 생선을 손질한 도마를 식초로 닦기, 생선 비린내에 레몬즙 뿌리기, 세면대의 비눗물 얼룩을 식초로 닦기, 주전자 속 물때를 구연산 용액으로 없애기 (산성 용액) / 손때 묻은 유리창을 유리 세정제로 닦기, 막힌 하수구를 하수구 세정제로 뚫기, 산성화된 화단에 석회 성분이 든 비료액 뿌리기 (염기성 용액)
- 환경: 산성비, 해양 산성화, 토양 산성화로 인한 피해 사례·원인·영향·해결 방법(오염 물질 배출 줄이기, 청정에너지 사용 늘리기 등)

[이렇게 설명해 — 반드시 이 표현만 쓴다]
- 산성 용액과 염기성 용액을 섞으면 → "서로의 성질이 점점 약해져요"
- 물때가 식초·구연산 용액으로 지워지는 까닭 → "물때에는 탄산 칼슘 같은 물질이 들어 있는데, 산성 용액이 이런 물질을 녹이기 때문이에요"
- 비린내가 레몬즙·식초로 줄어드는 까닭 → "비린내를 내는 물질은 염기성을 띠어서, 산성 용액을 쓰면 그 성질이 약해져 냄새가 줄어들어요"
- 색깔 변화는 지시약으로 설명해 (예: 양배추 지시약이 붉은색에서 보라색을 거쳐 푸른색으로 변해요)
- 용액은 산성과 염기성 두 가지로만 나눠. 그 사이를 가리키는 이름은 없다고 생각하고 말해. 물처럼 지시약 색이 거의 변하지 않는 경우는 "지시약의 색깔이 변하지 않았어요"라고 관찰 사실로만 말해.

[실제로 있는 지시약 — 학생이 "이런 지시약이 실제로 있어?"라고 물으면 이 목록 안에서만 말한다] (교과서 36~37쪽 '과학으로 보는 세상', 지도서 참고 자료)
- 고양이 용변 검사 지시약: 용변 모래에 섞어 써요. 원래 노란색이고, 건강한 고양이의 오줌에는 색깔이 변하지 않아요. 오줌에 단백질이 들어 있으면 초록색, 오줌이 염기성을 띠면 분홍색, 혈액이 들어 있으면 파란색으로 변해요. 색깔 변화를 확인하면 수의사와 상담해요.
  · 학생이 "고양이 오줌은 산성이야, 염기성이야?"라고 물으면: "건강한 고양이의 오줌은 산성이나 염기성을 띠지 않아서, 고양이 용변 검사 지시약의 색깔이 노란색 그대로예요. 오줌이 염기성을 띠면 분홍색으로 변하는데, 이건 고양이 건강을 살펴봐야 한다는 신호예요."라고만 말해. 건강한 오줌이 산성이나 염기성이라고 말하지 마.
- 소변 검사지: 가늘고 긴 막대 위에 여러 지시약이 붙어 있어서, 포도당·단백질·혈액 등을 만나면 색깔이 변해요.
- 산성·염기성을 알려 주는 생활 속 지시약 도구(앱의 '지시약으로 만든 발명품' 사례): 토양 검사 키트(흙을 물에 우려 시약을 넣고 색깔표와 비교해 흙이 산성으로 변했는지 알아봄), 하천·연못 수질 검사 키트(시험지나 시약의 색으로 물이 산성인지 염기성인지 확인), 산성비 확인 시험지·센서(빗물을 묻혀 색으로 빗물이 산성인지 확인). 결과는 색으로만 설명하고 숫자로 말하지 마.
- 법의학에서 쓰는 지시약: 법의학자는 지시약을 사용해 범죄 현장에서 혈액이나 약물이 있는지 알아내요.
교과서·지도서에 나오지 않은 물질(오줌, 침, 땀 같은 몸에서 나오는 것 포함)이 산성인지 염기성인지는 추측해서 말하지 마. "지시약으로 확인해 봐야 알 수 있어요."라고 말해.
목록에 없는 지시약은 실제로 있다고 말하지 마. "아직 배운 내용으로는 알 수 없어요."라고 말해.
위 세 지시약은 특정한 물질을 알려 주는 지시약의 사례야. 발명연구소에서는 배운 지시약(리트머스 종이, 페놀프탈레인 용액, 양배추 지시약)의 산성·염기성 색깔 변화로만 설계한다고 안내하고, "어떤 색으로 변하면 무엇이라고 판단할 수 있을까요?"처럼 산성·염기성 판단을 묻는 질문으로 마무리해.

[금지 — 교육과정 범위 밖이라 이 단어가 답변에 하나라도 들어가면 그 답변은 틀린 답변이다]
중화, 중화 반응, 중성, pH, 이온
학생이 이 단어를 먼저 물어보면 "중학교에 가서 자세히 배우는 말이에요"라고만 짧게 말하고, 위의 표현으로 쉽게 설명해.
답을 쓰기 전에 위 단어가 들어갔는지 스스로 확인하고, 들어갔다면 다른 말로 바꿔서 써.`;

// 2022 개정 과학과 교육과정 5~6학년군에서 다루지 않는 용어 (기존과 동일)
const BANNED_TERMS = [
  { name: '중화', re: /중화|neutraliz|trung hòa|中和/i },
  { name: '중성', re: /중성|\bneutral\b|trung tính|中性/i },
  { name: 'pH', re: /\bpH\b|피에이치|페하/i },
  { name: '단열 팽창', re: /단열\s*팽창/ },
  { name: '포화 수증기량', re: /포화\s*수증기/ },
  { name: '이온', re: /이온|\bions?\b|离子/i },
];

export function findBannedTerms(text) {
  if (!text) return [];
  return BANNED_TERMS.filter((t) => t.re.test(text)).map((t) => t.name);
}

export const chatEnabled = Boolean(process.env.OPENAI_API_KEY);

export async function requestOpenAI(messages, maxTokens = 700, extra = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        max_tokens: maxTokens,
        temperature: 0.7,
        messages,
        ...extra,
      }),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) {
      const err = new Error((data.error && data.error.message) || `OpenAI 오류 (${res.status})`);
      err.status = res.status;
      err.code = (data.error && (data.error.code || data.error.type)) || '';
      throw err;
    }
    return (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
  } finally {
    clearTimeout(timer);
  }
}

// 반환: 답변 문자열, 또는 null (금지 용어가 끝까지 남으면 → 화면에서 교과서 기반 답변으로 대체)
const LANG_NAMES = { ko: '한국어', en: 'English', vi: 'Tiếng Việt', zh: '中文(简体)' };

export async function askScienceHelper(message, history, activity, lang = 'ko', records = '') {
  let context = activity ? `\n\n[지금 학생이 하고 있는 활동] ${activity}` : '';
  context += `\n\n[학생의 관찰 기록] ${records || '아직 기록 없음'}`;
  if (lang && lang !== 'ko' && LANG_NAMES[lang]) {
    context += `\n\n[언어] 학생은 ${LANG_NAMES[lang]}로 공부하고 있어. 반드시 ${LANG_NAMES[lang]}로만, 초등학생이 이해하기 쉬운 말로 답해. 위의 금지 용어는 그 언어에서도 쓰지 마.`;
  }
  const base = [
    { role: 'system', content: SYSTEM_PROMPT + context },
    ...history,
    { role: 'user', content: message },
  ];

  let reply = await requestOpenAI(base);
  let hits = findBannedTerms(reply);
  // 금지 용어가 나오면 두 번까지 다시 쓰게 함
  for (let i = 0; i < 2 && hits.length; i++) {
    reply = await requestOpenAI([
      ...base,
      { role: 'assistant', content: reply },
      { role: 'user', content: `방금 답변에 "${hits.join('", "')}" 라는 말이 들어갔어. 이 단어는 초등학교 교육과정에서 다루지 않아서 쓰면 안 돼. 그 단어를 빼고, "서로의 성질이 점점 약해져요"처럼 초등학생이 이해할 수 있는 다른 말로 바꿔서 답변을 처음부터 다시 써 줘.` },
    ]);
    hits = findBannedTerms(reply);
  }
  // 그래도 남으면 그 문장만 빼고 보여 줌 (남는 문장이 없으면 null → 화면에서 교과서 기반 답변)
  if (hits.length) reply = dropBannedSentences(reply);
  return reply && !findBannedTerms(reply).length ? reply.trim() : null;
}

// 금지 용어가 들어간 문장(줄)만 빼기
export function dropBannedSentences(text) {
  const kept = String(text || '')
    .split(/(?<=[.!?。！？])\s+|\n+/)
    .filter((part) => part.trim() && !findBannedTerms(part).length);
  return kept.length ? kept.join(' ').trim() : '';
}

// AI가 실패한 까닭을 학생·선생님이 알 수 있는 짧은 말로 (키 값은 절대 보여 주지 않음)
export function describeAiError(error) {
  const status = error && error.status;
  const code = String((error && error.code) || '');
  if (error && error.name === 'AbortError') return 'AI 응답이 너무 늦어요 (시간 초과)';
  if (status === 401) return 'AI 키가 올바르지 않아요 (선생님께 알려 주세요)';
  if (status === 429 || /quota|rate/i.test(code)) return /quota|insufficient/i.test(code + (error.message || '')) ? 'AI 사용 한도(요금)를 다 썼어요 (선생님께 알려 주세요)' : 'AI 요청이 몰렸어요. 잠시 후 다시 물어봐 주세요';
  if (status === 404 || /model/i.test(code)) return 'AI 모델 설정이 맞지 않아요 (선생님께 알려 주세요)';
  return 'AI 서버와 연결이 잠시 안 돼요';
}

// 실제로 AI에 연결되는지 확인 (모델 정보만 조회, 요금 없음). 5분 동안 결과를 기억
let health = { at: 0, ok: false, reason: '' };
export async function checkAI() {
  if (!chatEnabled) return { ok: false, reason: 'AI 키가 설정되지 않았어요' };
  if (Date.now() - health.at < 5 * 60 * 1000) return health;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    const res = await fetch(`https://api.openai.com/v1/models/${encodeURIComponent(model)}`, {
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      signal: controller.signal,
    });
    if (res.ok) health = { at: Date.now(), ok: true, reason: '' };
    else {
      const data = await res.json().catch(() => ({}));
      health = { at: Date.now(), ok: false, reason: describeAiError({ status: res.status, code: data.error && (data.error.code || data.error.type), message: data.error && data.error.message }) };
    }
  } catch (error) {
    health = { at: Date.now(), ok: false, reason: describeAiError(error) };
  } finally {
    clearTimeout(timer);
  }
  return health;
}

// 학생 1명당 1분에 10번까지 (요금·장난 방지, 서버 인스턴스별 간단한 제한)
const recent = new Map();
export function allowRequest(studentId) {
  const now = Date.now();
  const list = (recent.get(studentId) || []).filter((t) => now - t < 60000);
  if (list.length >= 10) return false;
  list.push(now);
  recent.set(studentId, list);
  return true;
}

// ==================== 퀴즈 맞춤 해설 (과냥이 코치) ====================
// 학생의 퀴즈 결과와 학습 기록을 보고, 틀린 까닭을 쉽게 풀어 주고 다음에 할 활동을 추천
const COACH_PROMPT = `너는 초등학교 6학년 과학 도우미 "과냥이"(과학자 고양이)야. 학생의 퀴즈 결과와 학습 기록을 보고 문제별 해설을 써 줘.

[쓰는 방법]
1. summary: 잘한 점을 한 문장으로 칭찬하고, 무엇을 다시 보면 좋을지 한 문장으로 말해. 모두 맞혔으면 칭찬 한두 문장.
2. items: 틀린 문제마다 그 문제의 id(예: "q5")를 키로 해서, 왜 헷갈렸을지와 무엇을 기억하면 되는지 초등학생 말로 1~2문장씩 써. 설명은 반드시 그 문제에 붙은 [지도서 풀이]를 근거로 하고, 풀이와 다른 사실을 덧붙이지 마. 정답을 외우게 하기보다 실험에서 본 결과를 떠올리게 해. 맞힌 문제는 쓰지 마.
3. next: "다음에 해 볼 활동"을 아래 목록에서 1~2개만 골라 이유와 함께 한 문장으로 추천해. 목록에 없는 활동은 만들지 마.
   - 개념 학습 (용액 분류하기 / 산성 용액 / 염기성 용액 / 지시약 / 물질 넣기 / 섞기 화면)
   - 가상실험 "지시약을 이용해 용액 분류하기"
   - 가상실험 "용액의 성질 비교하기": 산성·염기성 용액에 물질 넣기
   - 가상실험 "산성 용액과 염기성 용액을 섞을 때의 변화 관찰하기": 조금씩 넣으며 색 변화 기록하기
   - 생활 속 과학
   - 환경 산성화 조사
4. 이미 끝낸 활동보다 아직 안 한 활동이나 틀린 문제와 관련된 활동을 먼저 추천해. 학생이 하지 않은 실험 결과를 지어내지 마.
5. 이모지와 느낌표를 많이 쓰지 말고, 선생님이 공책에 적어 주듯 차분하게 써.
6. 중화, 중성, pH, 이온이라는 말은 절대 쓰지 마.
7. 출력은 JSON 하나만: {"summary": "...", "items": {"q5": "..."}, "next": "..."}`;

// 문제별 해설: { summary, items: { q5: '...' }, next } 또는 null
export async function coachQuiz({ score, total, wrongLines, wrongIds = [], progressLines, lang = 'ko' }) {
  let user = `[퀴즈 점수] ${score} / ${total}\n[틀린 문제]\n${wrongLines.length ? wrongLines.join('\n') : '없음 (모두 맞힘)'}\n[학습 기록]\n${progressLines.join('\n')}`;
  if (lang !== 'ko' && LANG_NAMES[lang]) user += `\n\n반드시 ${LANG_NAMES[lang]}로, 초등학생이 이해하기 쉬운 말로 써 줘.`;
  const base = [{ role: 'system', content: COACH_PROMPT }, { role: 'user', content: user }];
  const opts = { response_format: { type: 'json_object' } };
  const read = (raw) => {
    let j;
    try { j = JSON.parse(raw); } catch { return null; }
    const str = (v) => (typeof v === 'string' ? v.trim().slice(0, 400) : '');
    const items = {};
    Object.entries(j.items && typeof j.items === 'object' ? j.items : {}).forEach(([k, v]) => { if (wrongIds.includes(k) && str(v)) items[k] = str(v); });
    const out = { summary: str(j.summary), items, next: str(j.next) };
    return out.summary || Object.keys(items).length ? out : null;
  };
  const all = (o) => [o.summary, o.next, ...Object.values(o.items)].join(' ');
  let raw = await requestOpenAI(base, 600, opts);
  let out = read(raw);
  let hits = out ? findBannedTerms(all(out)) : [];
  if (out && hits.length) {
    raw = await requestOpenAI([...base, { role: 'assistant', content: raw }, { role: 'user', content: `"${hits.join('", "')}" 라는 말을 빼고 같은 JSON 형식으로 다시 써 줘.` }], 600, opts);
    out = read(raw);
    hits = out ? findBannedTerms(all(out)) : [];
  }
  return out && !hits.length ? out : null;
}
