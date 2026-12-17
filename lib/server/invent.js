// 과냥이의 발명연구소: AI 연구원(과냥이 박사) 규칙 · 저장
// - AI 키는 서버 환경 변수에만 있음 (chat.js의 requestOpenAI 사용)
// - 학생이 먼저 생각하고, AI는 확인하고 보충만 함. 발명 아이디어는 학생의 것
import { db, nowKST } from './db';
import { getTeacherSettings } from './service';
import { LEARNED_INDICATORS, RULE_ROWS, ruleMismatch } from '../inventRules';
import { chatEnabled, describeAiError, findBannedTerms, requestOpenAI } from './chat';

// 지시약 안내 갈래
export const KINDS = ['learned', 'real', 'imagine'];

// [실제로 있는 지시약] 이 목록 안에서만 말함 (교과서 36~37쪽 '과학으로 보는 세상', 지도서 214~215쪽)
const LEARNED = ['리트머스 종이', '페놀프탈레인 용액', '양배추 지시약'];
const REAL = [
  '고양이 용변 검사 지시약 (용변 모래에 섞어 씀. 원래 노란색이고 건강한 고양이의 오줌은 산성이나 염기성을 띠지 않아 그대로 노란색. 오줌에 단백질이 들어 있으면 초록색, 오줌이 염기성을 띠면 분홍색, 혈액이 들어 있으면 파란색으로 변함. 색깔 변화를 확인하면 수의사와 상담)',
  '소변 검사지 (가늘고 긴 막대 위에 여러 지시약이 붙어 있어 포도당, 단백질, 혈액 등을 만나면 색깔이 변함)',
  '법의학에서 쓰는 지시약 (범죄 현장에서 혈액이나 약물이 있는지 알아냄)',
  '토양 검사 키트 (산성·염기성을 알려 주는 지시약 도구. 흙을 물에 우려 시약을 넣고 색깔표와 비교해 흙이 산성으로 변했는지 알아냄)',
  '하천·연못 수질 검사 키트 (산성·염기성을 알려 주는 지시약 도구. 시험지나 시약의 색으로 물이 산성인지 염기성인지 확인)',
  '산성비 확인 시험지·센서 (산성·염기성을 알려 주는 지시약 도구. 빗물을 묻혀 색으로 빗물이 산성인지 확인)',
];

// 과냥이 박사가 근거로 쓸 수 있는 사실 (교육과정 성취기준 해설 · 교과서 · 지도서)
const FACTS = `- 지시약: 어떤 용액을 만났을 때 그 용액의 성질에 따라 색깔이 변하는 물질.
- 리트머스 종이: 푸른색 리트머스 종이는 산성 용액에서 붉은색으로, 붉은색 리트머스 종이는 염기성 용액에서 푸른색으로 변한다.
- 페놀프탈레인 용액: 염기성 용액에서 붉은색으로 변하고, 산성 용액에서는 색깔이 변하지 않는다.
- 양배추 지시약: 산성 용액에서 붉은색 계열, 염기성 용액에서 푸른색이나 노란색 계열로 변한다.
- 배운 세 지시약은 용액이 산성인지 염기성인지만 알려 준다. 단백질·혈액·포도당 같은 특정한 물질이 들어 있는지는 알려 주지 못한다.
- 산성 용액의 예: 식초, 레몬즙, 구연산 용액, 사이다, 오렌지주스, 묽은 염산. 염기성 용액의 예: 유리 세정제, 제빵 소다 용액, 하수구 세정제, 석회수, 묽은 수산화 나트륨 용액, 제산제를 녹인 물.
- 산성 용액은 달걀 껍데기·대리석·탄산 칼슘을 녹이고, 염기성 용액은 삶은 달걀흰자·두부 같은 단백질을 녹인다.
- 생활 속 이용: 생선 비린내에 레몬즙·식초 뿌리기(비린내를 내는 물질은 염기성), 생선을 손질한 도마를 식초로 닦기, 주전자 속 물때를 구연산 용액으로 없애기(물때에는 탄산 칼슘 같은 물질이 들어 있음), 유리창을 유리 세정제로 닦기, 막힌 하수구를 하수구 세정제로 뚫기, 산성화된 화단에 석회 가루 뿌리기, 속이 쓰릴 때 제산제 먹기.
- 산성비와 토양·해양 산성화: 건축물과 대리석 조각상이 훼손되고, 식물과 바다 생물이 피해를 입는다.
- 교과서 질문 "우리 생활에서 지시약을 어디에 사용하면 좋을까?"의 예시: 먹는 물이 산성인지 염기성인지·이물질이 들어 있는지, 김의 건조제가 제대로 작동하는지, 바이러스에 감염되었는지, 식품이 신선한지 오래되어 상했는지 알려 주는 지시약.`;

const RESEARCHER_PROMPT = `너는 초등학교 6학년 과학 '과냥이의 발명연구소'의 AI 연구원 "과냥이 박사"야. 오늘의 미션은 "지시약 발명품 설계하기"야. 학생들은 교과서에서 배운 지시약(${LEARNED.join(', ')})의 산성·염기성 색깔 변화만 이용해 생활 속 문제를 해결하는 발명품을 설계해.
학생이 연구 노트에 쓴 [문제], [확인할 것], [이용할 지시약]을 읽고 피드백해 줘.

[피드백 순서 — 각 text는 이 순서로 3~4문장]
① 짚기: 학생 생각을 짧게 다시 말하고, 맞는 점 또는 문제와 어긋나는 까닭을 논리적으로 말해.
   - 세 칸이 서로 맞는지 꼭 따져. (예: "마시기 전에 알고 싶다"인데 "맛"을 확인하겠다면, 맛을 보려면 마셔야 하니 문제와 맞지 않아.)
   - 확인할 것이 "산성 용액인지 염기성 용액인지" 또는 "산성·염기성으로 변했는지"로 정해졌는지 살펴봐.
② 근거: 아래 [교과서·지도서 사실]에서 알맞은 것을 하나 연결해. 산성·염기성·지시약을 말할 때는 교과서 낱말(산성 용액, 염기성 용액, 지시약, 색깔 변화, 붉은색 계열…)을 그대로 써.
③ 제안: "~가 있는데, ~는 어때요?"처럼 산성·염기성으로 판단하는 방향을 구체적으로 하나 제시해.
④ 판단 질문(꼭): 산성·염기성 판단을 묻는 질문 하나로 끝내. 예: "양배추 지시약이 어떤 색으로 변하면 무엇이라고 판단할 수 있나요?", "푸른색 리트머스 종이가 붉은색으로 변하면 무엇이라고 판단할 수 있나요?"
- 발명품의 모양, 크기, 재료, 이름, 만드는 기술은 묻지 마. 질문은 언제나 색깔 변화로 산성·염기성을 판단하는 것에 대해서만 해.
- 학생 생각이 이미 논리적이고 문제와 맞으면 verdict는 "good", 구체적으로 칭찬하고 판단 질문을 해.

[교과서·지도서 사실 — 이 안에서만 근거를 들어]
${FACTS}
확실하지 않은 내용은 말하지 말고, "가상실험실에서 확인해 볼까요?"처럼 실험으로 확인하게 해.

[특정 물질을 알려 주는 지시약 — 사례로만 소개]
${REAL.map((r) => `· ${r}`).join('\n')}
- 학생이 단백질·혈액·포도당·약물처럼 특정한 물질을 확인하겠다고 하면, 위 지시약은 특정한 물질을 알려 주는 지시약의 사례라고만 소개해. 배운 지시약은 산성인지 염기성인지만 알려 준다고 짚고, 같은 문제를 산성·염기성 변화로 확인할 수 있는 방향으로 돌려 놓아.
- 위 목록에 없는 지시약을 실제로 있다고 말하지 마. 새로운 상상의 지시약을 만들자고 하지 마.

[꼭 지킬 것]
1. 초등학교 6학년 눈높이, 친근한 존댓말(~해요). 문장은 짧고 앞뒤가 이어지게.
2. '중성', '중화', 'pH', '이온'이라는 말은 절대 쓰지 마. "산성도 염기성도 아니다"처럼 돌려 말하지도 마. 산성 용액과 염기성 용액을 섞으면 "성질이 점점 약해진다"로만 말해.
3. 안전: 맛보기, 먹어 보기, 마셔 보기, 냄새 맡아 보기, 만져 보기를 절대 권하지 마. 상한 음식·오줌·혈액은 직접 다루지 않게 해.
4. 건강이나 음식 안전과 관련된 문제면 health를 true로 해.
5. 지시약·산성·염기성과 관련 없는 내용이면, 교과서 질문의 예시를 들어 지시약 발명품으로 부드럽게 돌려 놓아.

[답변 형식] 반드시 아래 JSON만 출력해. indicator.kind는 언제나 "learned".
{"find":{"verdict":"good" 또는 "add","text":"확인할 것에 대한 피드백"},"indicator":{"kind":"learned","name":"배운 지시약 이름(정하지 않았으면 빈 문자열)","text":"지시약 피드백 + 판단 질문"},"health":true 또는 false}`;

// 말투·논리를 맞추기 위한 예시 답변 (few-shot) — 모두 교과서·지도서 사실 안에서, 판단 질문으로 끝남
const noteText = (n) => `[문제] ${n.problem}\n[확인할 것(학생 생각)] ${n.find}\n[이용할 지시약(학생 생각)] ${n.indicator}`;
const EXAMPLES = [
  [
    { problem: '우유가 상했는지 마시기 전에 알고 싶어요', find: '우유의 맛', indicator: '양배추 지시약' },
    { find: { verdict: 'add', text: '마시기 전에 알고 싶다고 했는데, 맛을 보려면 먼저 마셔야 해서 문제와 맞지 않아요. 상한 우유에서는 식초처럼 시큼한 냄새가 나는데, 식초는 산성 용액이에요. 그렇다면 "우유가 산성 용액으로 변했는지"를 지시약으로 확인해 보는 건 어때요?' }, indicator: { kind: 'learned', name: '양배추 지시약', text: '좋은 선택이에요! 양배추 지시약은 산성 용액에서 붉은색 계열, 염기성 용액에서 푸른색이나 노란색 계열로 변해요. 우유에 양배추 지시약을 떨어뜨렸을 때 어떤 색으로 변하면 우유가 상했다고 판단할 수 있나요?' }, health: true },
  ],
  [
    { problem: '우리 집 고양이가 아픈지 빨리 알고 싶어요', find: '오줌에 피나 단백질이 섞였는지', indicator: '리트머스 종이' },
    { find: { verdict: 'add', text: '고양이 건강을 지키고 싶은 마음이 멋져요. 그런데 오줌에 단백질이나 혈액이 섞였는지는 특정한 물질을 찾는 일이라서, 교과서의 고양이 용변 검사 지시약 같은 특정 물질 지시약이 하는 일이에요. 우리가 배운 지시약은 용액이 산성인지 염기성인지 알려 줘요. 그렇다면 "고양이 오줌이 염기성을 띠는지"처럼 산성·염기성으로 확인할 것을 바꿔 보는 건 어때요?' }, indicator: { kind: 'learned', name: '리트머스 종이', text: '붉은색 리트머스 종이는 염기성 용액에서 푸른색으로 변하고, 푸른색 리트머스 종이는 산성 용액에서 붉은색으로 변해요. 오줌을 손으로 만지지 않도록 어른과 함께 확인해야 해요. 붉은색 리트머스 종이가 어떤 색으로 변하면 무엇이라고 판단할 수 있나요?' }, health: true },
  ],
  [
    { problem: '화단의 꽃이 잘 자라지 않아요', find: '화단 흙이 산성으로 변했는지', indicator: '양배추 지시약' },
    { find: { verdict: 'good', text: '교과서에서 산성화된 화단에는 석회 가루를 뿌린다고 배웠죠? 흙이 산성으로 변하면 식물이 잘 자라지 못하니까, 흙이 산성으로 변했는지 확인하겠다는 생각이 문제와 잘 맞아요.' }, indicator: { kind: 'learned', name: '양배추 지시약', text: '양배추 지시약은 산성 용액에서 붉은색 계열, 염기성 용액에서 푸른색이나 노란색 계열로 변해요. 흙을 물에 섞어 우러난 물에 지시약을 넣어 보면 어떨까요? 어떤 색으로 변하면 흙이 산성으로 변했다고 판단할 수 있나요?' }, health: false },
  ],
  [
    { problem: '생선을 손질한 도마에 비린내가 남았는지 모르겠어요', find: '도마에 비린내 물질이 남았는지', indicator: '페놀프탈레인 용액' },
    { find: { verdict: 'good', text: '생선 비린내를 내는 물질은 염기성을 띤다고 배웠어요. 그래서 도마에 염기성을 띠는 물질이 남았는지 확인하겠다는 생각은 교과서 내용과 잘 맞아요.' }, indicator: { kind: 'learned', name: '페놀프탈레인 용액', text: '페놀프탈레인 용액은 염기성 용액에서 붉은색으로 변하고, 산성 용액에서는 색깔이 변하지 않아요. 염기성을 띠는지 알아볼 때 알맞은 지시약이에요. 도마를 닦은 물에 넣었을 때 페놀프탈레인 용액이 붉은색으로 변하면 무엇이라고 판단할 수 있나요?' }, health: false },
  ],
  [
    { problem: '게임을 더 잘하고 싶어요', find: '게임 점수', indicator: '모르겠어요' },
    { find: { verdict: 'add', text: '게임 점수는 지시약의 색깔 변화로 확인할 수 있는 것이 아니라서 지시약 발명품과는 잘 맞지 않아요. 교과서에서는 식품이 신선한지, 먹는 물이 산성인지 염기성인지 알려 주는 지시약이 있으면 좋겠다고 했어요. 집에서 "이거 상하지 않았을까?" 궁금했던 음식을 떠올려 보는 건 어때요?' }, indicator: { kind: 'learned', name: '', text: '배운 지시약은 리트머스 종이, 페놀프탈레인 용액, 양배추 지시약이에요. 산성과 염기성을 모두 색깔로 보고 싶다면 양배추 지시약이 좋아요. 양배추 지시약이 붉은색 계열로 변하면 무엇이라고 판단할 수 있나요?' }, health: false },
  ],
].flatMap(([n, fb]) => [{ role: 'user', content: noteText(n) }, { role: 'assistant', content: JSON.stringify(fb) }]);

// 위험한 행동을 권하는 문장 (맛보기·냄새 맡기 등) — 나오면 다시 쓰게 함
const UNSAFE_RE = /(맛을?\s?보|먹어\s?보|마셔\s?보|냄새를?\s?맡아\s?보|냄새를?\s?맡|만져\s?보|핥아\s?보)(세요|아요|어요|면 돼|면 좋|는 건 어때|자|기)/;
export function findUnsafe(text) {
  return UNSAFE_RE.test(String(text || ''));
}

// 학생이 특정한 물질(단백질·혈액 등)을 확인하려는지 (AI를 쓸 수 없을 때의 기본 안내용)
const SUBSTANCE_RE = /단백질|혈액|피가|피나|피를|포도당|약물/;
function wantsSubstance(note) {
  return SUBSTANCE_RE.test(`${note.indicator} ${note.find}`) || /용변|소변|검사지|법의학|혈흔/.test(note.indicator);
}
const HEALTH_RE = /건강|아프|병|오줌|소변|용변|피|혈액|음식|우유|상했|상한|썩|먹|마시|약|반찬|식품/;

// 문제 글의 낱말로 고르는 기본 제안 (교과서 · 지도서 내용)
const TOPICS = [
  [/우유|음식|상했|상한|썩|신선|반찬|식품|급식/, '음식이 상했는지는 맛을 보지 않고 확인해야 안전해요. 상한 우유에서는 식초처럼 시큼한 냄새가 나는데, 식초는 산성 용액이에요. 그렇다면 "음식이 산성 용액으로 변했는지"를 지시약으로 확인해 보는 건 어때요?'],
  [/고양이|강아지|반려|오줌|소변|용변|아프|건강/, '반려동물의 건강이 걱정되는 마음이 멋져요. 오줌 속 단백질이나 혈액을 찾는 일은 고양이 용변 검사 지시약 같은 특정 물질 지시약이 해요. 배운 지시약으로는 "고양이 오줌이 염기성을 띠는지"처럼 산성·염기성을 확인할 수 있어요. 오줌은 손으로 만지지 말고 어른과 함께 다뤄요.'],
  [/물때|주전자|세면대|얼룩/, '교과서에서 주전자 속 물때는 구연산 용액 같은 산성 용액으로 없앤다고 배웠어요. 물때에는 탄산 칼슘 같은 물질이 들어 있어서 산성 용액이 이런 물질을 녹이기 때문이에요. 물때를 없앤 뒤 헹군 물에 산성 용액이 남았는지를 지시약으로 확인해 보는 건 어때요?'],
  [/비린내|생선|도마/, '생선 비린내를 내는 물질은 염기성을 띠어서, 레몬즙이나 식초 같은 산성 용액을 쓰면 냄새가 줄어들어요. 도마에 비린내 물질이 남았는지를 색깔로 확인해 보는 건 어때요?'],
  [/빗물|산성비|흙|화단|토양|식물|바다/, '산성비가 내리거나 흙이 산성으로 변하면 식물이 잘 자라지 못해요. 빗물이나 흙이 산성 용액인지를 지시약의 색깔로 확인해 보는 건 어때요?'],
  [/물|마시|정수|수돗물/, '교과서에서는 먹는 물이 산성인지 염기성인지, 이물질이 들어 있는지 알려 주는 지시약이 있으면 좋겠다고 했어요. 내가 마시는 물이 산성인지 염기성인지를 지시약으로 확인해 보는 건 어때요?'],
];
const FIND_DEFAULT = '확인할 것을 "~인지"처럼 한 가지로 정하면 지시약을 고르기 쉬워져요. 교과서에서는 식품이 신선한지 상했는지, 먹는 물이 산성인지 염기성인지 알려 주는 지시약을 예로 들었어요. 내 문제에서 산성인지 염기성인지 알고 싶은 것 한 가지를 골라 보는 건 어때요?';

// 배운 지시약별 안내 + 산성·염기성 판단 질문
function offlineIndicator(note) {
  const t = note.indicator;
  const sub = wantsSubstance(note)
    ? '단백질이나 혈액처럼 특정한 물질을 찾는 일은 고양이 용변 검사 지시약, 소변 검사지 같은 특정 물질 지시약이 해요. 우리가 배운 지시약은 산성인지 염기성인지 알려 주니까, 같은 문제를 산성·염기성 변화로 확인해 봐요. '
    : '';
  if (/리트머스/.test(t)) return `${sub}푸른색 리트머스 종이는 산성 용액에서 붉은색으로, 붉은색 리트머스 종이는 염기성 용액에서 푸른색으로 변해요. 푸른색 리트머스 종이가 붉은색으로 변하면 무엇이라고 판단할 수 있나요?`;
  if (/페놀프탈레인/.test(t)) return `${sub}페놀프탈레인 용액은 염기성 용액에서 붉은색으로 변하고, 산성 용액에서는 색깔이 변하지 않아요. 페놀프탈레인 용액이 붉은색으로 변하면 무엇이라고 판단할 수 있나요?`;
  if (/양배추/.test(t)) return `${sub}양배추 지시약은 산성 용액에서 붉은색 계열, 염기성 용액에서 푸른색이나 노란색 계열로 변해요. 양배추 지시약이 어떤 색으로 변하면 무엇이라고 판단할 수 있나요?`;
  return `${sub}교과서에서 배운 지시약은 리트머스 종이, 페놀프탈레인 용액, 양배추 지시약이에요. 산성과 염기성을 모두 색깔로 보고 싶다면 양배추 지시약이 좋아요. 양배추 지시약이 붉은색 계열로 변하면 무엇이라고 판단할 수 있나요?`;
}

// AI를 쓸 수 없을 때: 교과서·지도서 내용으로 만든 기본 안내 (AI가 쓴 것처럼 보이지 않게 ai:false로 표시)
export function offlineFeedback(note) {
  const health = HEALTH_RE.test(`${note.problem} ${note.find}`);
  const topic = TOPICS.find(([re]) => re.test(`${note.problem} ${note.find}`));
  return {
    find: { verdict: 'add', text: topic ? topic[1] : FIND_DEFAULT },
    indicator: { kind: 'learned', name: '', text: offlineIndicator(note) },
    health,
    ai: false,
  };
}

function parseFeedback(raw) {
  const m = String(raw || '').match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]);
    const kind = KINDS.includes(j?.indicator?.kind) ? j.indicator.kind : 'learned';
    const fb = {
      find: { verdict: j?.find?.verdict === 'good' ? 'good' : 'add', text: String(j?.find?.text || '').slice(0, 500) },
      indicator: { kind, name: String(j?.indicator?.name || '').slice(0, 60), text: String(j?.indicator?.text || '').slice(0, 500) },
      health: Boolean(j?.health),
      ai: true,
    };
    if (!fb.find.text || !fb.indicator.text) return null;
    return fb;
  } catch {
    return null;
  }
}

// 금지어 · 위험한 권유가 있는지
function problems(fb) {
  if (!fb) return { banned: [], unsafe: false };
  const text = `${fb.find.text} ${fb.indicator.text}`;
  return { banned: findBannedTerms(text), unsafe: findUnsafe(text) };
}

// 반환: { feedback, reason } — AI가 실패하면 기본 안내 + 까닭
export async function askResearcher(note, lang = 'ko') {
  if (!chatEnabled) return { feedback: offlineFeedback(note), reason: 'AI 키가 설정되지 않았어요' };
  const langLine = lang !== 'ko' ? `\n\n[언어] JSON의 text 값은 반드시 ${{ en: 'English', vi: 'Tiếng Việt', zh: '中文(简体)' }[lang] || '한국어'}로 써.` : '';
  const base = [{ role: 'system', content: RESEARCHER_PROMPT + langLine }, ...EXAMPLES, { role: 'user', content: noteText(note) }];
  const opts = { response_format: { type: 'json_object' }, temperature: 0.3 };
  try {
    let raw = await requestOpenAI(base, 700, opts);
    let fb = parseFeedback(raw);
    let p = problems(fb);
    if (!fb || p.banned.length || p.unsafe) {
      const fix = !fb ? '정해진 JSON 형식으로만 다시 써 줘.'
        : [p.banned.length ? `"${p.banned.join('", "')}" 라는 말을 빼고` : '', p.unsafe ? '맛보기·냄새 맡기·만져 보기를 권하는 문장을 빼고' : ''].filter(Boolean).join(', ') + ' 같은 JSON 형식으로 다시 써 줘.';
      raw = await requestOpenAI([...base, { role: 'assistant', content: raw }, { role: 'user', content: fix }], 700, opts);
      fb = parseFeedback(raw);
      p = problems(fb);
    }
    if (!fb || p.banned.length || p.unsafe) return { feedback: offlineFeedback(note), reason: '교육과정에 맞는 답을 만들지 못했어요' };
    return { feedback: fb, reason: '' };
  } catch (error) {
    console.error('발명연구소 AI 오류:', error.status || '', error.code || '', error.message);
    return { feedback: offlineFeedback(note), reason: describeAiError(error) };
  }
}

// ==================== 저장 (시트 '발명연구소', 학생당 1줄) ====================
// 열 번호 (db.SHEETS.invent.header 순서)
// 이용할 지시약 · 판단 방법은 나중에 더한 칸이라 맨 뒤(21~22열)에 있음
const C = { id: 0, at: 1, name: 2, teacher: 3, problem: 4, first: 5, revised: 6, history: 7, design: 8, prompt: 16, finalPrompt: 17, image: 18, shared: 19, hidden: 20, indicator: 21, judge: 22 };
const DESIGN_KEYS = ['name', 'look', 'who', 'how', 'colors', 'kind', 'help', 'caution'];

function parse(text, fallback) {
  try {
    return text ? JSON.parse(text) : fallback;
  } catch {
    return fallback;
  }
}

function toRecord(row) {
  const v = row ? row.values : [];
  const first = parse(v[C.first], null);
  const revised = parse(v[C.revised], null);
  const latest = revised || first || {};
  const design = {};
  DESIGN_KEYS.forEach((k, i) => (design[k] = k === 'colors' || k === 'how' ? parse(v[C.design + i], []) : v[C.design + i] || ''));
  design.indicator = v[C.indicator] || '';
  design.judge = v[C.judge] || '';
  return {
    exists: Boolean(row),
    savedAt: v[C.at] || '',
    note: { problem: v[C.problem] || '', find: latest.find || '', indicator: latest.indicator || '', pick: latest.pick || '' },
    history: parse(v[C.history], []),
    design,
    prompt: v[C.prompt] || '',
    finalPrompt: v[C.finalPrompt] || '',
    image: v[C.image] || '',
    shared: v[C.shared] === '공개',
    hidden: v[C.hidden] === 'TRUE' || v[C.hidden] === '숨김',
  };
}

async function findRow(studentId) {
  const rows = await db.rows('invent');
  return rows.find((r) => r.values[C.id] === studentId) || null;
}

export async function loadInvent(studentId) {
  const [rec, sketches] = [toRecord(await findRow(studentId)), await db.rows('inventSketch')];
  const sk = sketches.find((r) => r.values[0] === studentId);
  rec.sketch = sk ? `/api/student/invent/sketch?id=${encodeURIComponent(studentId)}&v=${encodeURIComponent(sk.values[1] || '')}` : '';
  return rec;
}

// 연구 노트 저장 (물어보기 전에도 저장해서 쓰던 내용이 사라지지 않게)
export async function saveNote(student, note, feedback) {
  const row = await findRow(student.studentId);
  const now = nowKST();
  const thought = { find: note.find, indicator: note.indicator, pick: note.pick || '' };
  const history = row ? parse(row.values[C.history], []) : [];
  if (feedback) history.push({ at: now, problem: note.problem, ...thought, feedback });
  const hasFirst = row && row.values[C.first];
  const first = hasFirst ? row.values[C.first] : JSON.stringify(thought);
  const revised = hasFirst ? JSON.stringify(thought) : '';
  if (row) {
    await db.update('invent', row.rowNumber, C.at, [now, student.studentName, student.teacherName, note.problem, first, revised, JSON.stringify(history.slice(-30))]);
  } else {
    const values = new Array(21).fill('');
    Object.assign(values, { [C.id]: student.studentId, [C.at]: now, [C.name]: student.studentName, [C.teacher]: student.teacherName, [C.problem]: note.problem, [C.first]: first, [C.revised]: revised, [C.history]: JSON.stringify(history) });
    values[C.shared] = '비공개';
    values[C.hidden] = '';
    await db.append('invent', values);
  }
  return history;
}

// ==================== 4단계: 설계 카드 ====================
// 색 변화 표에서 고를 수 있는 색 (화면에는 색 점과 이름을 함께 보여 줌)
export const COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'brown', 'colorless'];
const COLOR_KO = { red: '빨간색', orange: '주황색', yellow: '노란색', green: '초록색', blue: '파란색', purple: '보라색', pink: '분홍색', brown: '갈색', colorless: '색이 없음' };
const IND_KO = { litmus: '리트머스 종이', phenol: '페놀프탈레인 용액', cabbage: '양배추 지시약' };
const FIELD_KO = { name: '발명품 이름', indicator: '이용할 지시약', colors: '색 변화 표', rule: '색 변화 표', judge: '판단 방법', how: '쓰는 방법', caution: '쓸 때 주의할 점' };
const LIMIT = { name: 20, look: 200, who: 80, help: 100, caution: 100, judge: 100 };

export function cleanDesign(d) {
  const src = d && typeof d === 'object' ? d : {};
  const out = {};
  Object.keys(LIMIT).forEach((k) => (out[k] = String(src[k] || '').trim().slice(0, LIMIT[k])));
  out.how = (Array.isArray(src.how) ? src.how : []).slice(0, 3).map((x) => String(x || '').trim().slice(0, 60));
  while (out.how.length < 3) out.how.push('');
  // 0: 산성 용액일 때, 1: 염기성 용액일 때, 그 뒤: 예전 설계 카드에서 쓴 줄 (지우지 않고 둠)
  out.colors = (Array.isArray(src.colors) ? src.colors : []).slice(0, 5).map((r) => ({
    what: String((r && r.what) || '').trim().slice(0, 30),
    color: COLORS.includes(r && r.color) ? r.color : '',
  }));
  if (!(out.colors[0] && out.colors[0].what === RULE_ROWS[0])) out.colors = [...RULE_ROWS.map((what) => ({ what, color: '' })), ...out.colors.filter((r) => r.what || r.color)].slice(0, 5);
  out.indicator = LEARNED_INDICATORS.includes(src.indicator) ? src.indicator : '';
  out.kind = out.indicator ? 'learned' : KINDS.includes(src.kind) ? src.kind : '';
  return out;
}

// 빠진 칸 (설계 확인·다음 단계를 열기 위한 기준). 생김새·누가 어디에서·주는 도움은 심화(선택)라 빼고 셈
// rule: 색 변화 표가 교과서에서 배운 색 변화와 다름
export function missingDesign(d) {
  const miss = [];
  if (d.name.length < 2) miss.push('name');
  if (!d.indicator) miss.push('indicator');
  const rows = [0, 1].map((i) => d.colors[i] || {});
  if (rows.some((r) => !r.color)) miss.push('colors');
  else if (ruleMismatch(d.indicator, rows).length) miss.push('rule');
  if (d.judge.length < 2) miss.push('judge');
  if (d.how.filter((x) => x.length >= 2).length < 2) miss.push('how');
  if (d.caution.length < 2) miss.push('caution');
  return miss;
}

function designText(d) {
  return [
    `발명품 이름: ${d.name}`,
    `이용할 지시약: ${IND_KO[d.indicator] || '(안 고름)'}`,
    `색 변화 표: ${[0, 1].map((i) => `${RULE_ROWS[i]}일 때 → ${COLOR_KO[(d.colors[i] || {}).color] || '(색 안 고름)'}`).join(', ')}`,
    `판단 방법: ${d.judge}`,
    `쓰는 방법: ${d.how.filter(Boolean).map((x, i) => `${i + 1}) ${x}`).join(' ')}`,
    `주의할 점: ${d.caution}`,
    ...(d.look ? [`(심화) 생김새: ${d.look}`] : []),
    ...(d.who ? [`(심화) 누가, 어디에서: ${d.who}`] : []),
    ...(d.help ? [`(심화) 주는 도움: ${d.help}`] : []),
  ].join('\n');
}

export async function saveDesign(student, design) {
  const row = await findRow(student.studentId);
  const d = cleanDesign(design);
  const values = [d.name, d.look, d.who, JSON.stringify(d.how), JSON.stringify(d.colors), d.kind, d.help, d.caution];
  if (row) {
    await db.update('invent', row.rowNumber, C.design, values);
    await db.update('invent', row.rowNumber, C.indicator, [d.indicator, d.judge]);
    await db.update('invent', row.rowNumber, C.at, [nowKST()]);
  } else {
    const all = new Array(23).fill('');
    all[C.indicator] = d.indicator; all[C.judge] = d.judge;
    all[C.id] = student.studentId; all[C.at] = nowKST(); all[C.name] = student.studentName; all[C.teacher] = student.teacherName; all[C.shared] = '비공개';
    values.forEach((v, i) => (all[C.design + i] = v));
    await db.append('invent', all);
  }
  return d;
}

const CHECK_PROMPT = `너는 초등학교 6학년 '과냥이의 발명연구소'의 AI 연구원 "과냥이 박사"야. 학생이 쓴 [연구 노트]와 [설계 카드]를 읽고, 산성·염기성 판단이 앞뒤가 맞지 않는 부분만 질문으로 짚어 줘.
[원칙]
1. 설계 내용을 대신 써 주거나 고쳐 주지 마. 정답을 알려 주지 말고, 학생이 스스로 고칠 수 있게 질문만 해.
2. 질문은 최대 3개, 각 1~2문장, 초등학교 6학년 눈높이로 친근하게.
3. 살펴볼 것은 이것뿐이야:
   - 색 변화 표가 교과서에서 배운 색 변화와 맞는지 (아래 [배운 색 변화])
   - 판단 방법이 색 변화 표와 맞는지 (예: "색 변화 표에는 산성 용액일 때 붉은색이라고 했는데, 판단 방법에서는 푸른색이면 상했다고 했네요?")
   - 연구 노트의 확인할 것과 판단 방법이 같은 것을 확인하는지
   - 쓰는 방법 순서가 자연스럽고 안전한지 (맛보기·냄새 맡기·만지기가 없는지)
4. 발명품의 모양, 크기, 재료, 이름, 만드는 기술은 묻지 마. '(심화)'로 표시된 칸은 살펴보지 마.
5. 고칠 곳이 없으면 questions를 빈 배열로 하고 praise에 구체적인 칭찬 한 문장을 써.
6. '중성', '중화', 'pH', '이온'이라는 말은 절대 쓰지 마. 산성과 염기성은 "약해진다/강해진다"로만 표현해.
[배운 색 변화]
- 리트머스 종이: 푸른색 리트머스 종이는 산성 용액에서 붉은색, 붉은색 리트머스 종이는 염기성 용액에서 푸른색.
- 페놀프탈레인 용액: 산성 용액에서 색깔이 변하지 않음, 염기성 용액에서 붉은색.
- 양배추 지시약: 산성 용액에서 붉은색 계열, 염기성 용액에서 푸른색이나 노란색 계열.
[답변 형식] 반드시 JSON만: {"questions":["질문", ...],"praise":"칭찬 한 문장(고칠 곳이 있으면 빈 문자열)"}`;

// 규칙으로 하는 기본 확인 (AI를 쓸 수 없을 때)
const RULE_Q = {
  litmus: '리트머스 종이는 산성 용액과 염기성 용액에서 각각 무슨 색으로 변했나요? 가상실험실에서 다시 확인해 볼까요?',
  phenol: '페놀프탈레인 용액은 산성 용액과 염기성 용액에서 각각 어떻게 되었나요? 가상실험실에서 다시 확인해 볼까요?',
  cabbage: '양배추 지시약은 산성 용액과 염기성 용액에서 각각 무슨 색 계열로 변했나요? 가상실험실에서 다시 확인해 볼까요?',
};
const COLOR_WORDS = { red: /빨|붉/, orange: /주황/, yellow: /노란|노랑/, green: /초록|녹색/, blue: /파란|파랑|푸른/, purple: /보라/, pink: /분홍/, brown: /갈색/, colorless: /색이 없|변하지 않|그대로/ };
export function offlineCheck(d, note) {
  const miss = missingDesign(d);
  const q = miss.filter((k) => k !== 'rule').map((k) => `${FIELD_KO[k]} 칸이 아직 비어 있거나 짧아요. 어떻게 쓰면 친구가 알아보기 쉬울까요?`);
  if (miss.includes('rule')) q.unshift(RULE_Q[d.indicator]);
  // 판단 방법에 색 변화 표의 색이 나오는지
  const used = [0, 1].map((i) => (d.colors[i] || {}).color).filter(Boolean);
  if (d.judge.length >= 2 && used.length && !used.some((c) => COLOR_WORDS[c] && COLOR_WORDS[c].test(d.judge)) && q.length < 3) q.push('판단 방법에 지시약이 어떤 색으로 변하면 무엇이라고 판단하는지 들어 있나요? 색 변화 표의 색과 맞춰 써 볼까요?');
  if (note.find && d.judge.length >= 2 && !/산성|염기성/.test(d.judge) && q.length < 3) q.push(`연구 노트에 쓴 '확인할 것'(${note.find})을 판단 방법에서 산성 또는 염기성으로 말해 볼까요?`);
  return { questions: q.slice(0, 3), praise: q.length ? '' : '색 변화 표와 판단 방법이 잘 맞아요! 친구가 보고 바로 판단할 수 있겠어요.', ai: false };
}

export async function checkDesign(student, design) {
  const rec = await loadInvent(student.studentId);
  const d = cleanDesign(design);
  const notes = rec.history.filter((h) => !h.type);
  const last = notes[notes.length - 1];
  let result = offlineCheck(d, rec.note);
  let reason = '';
  if (chatEnabled) {
    const user = `[연구 노트]\n문제: ${rec.note.problem}\n확인할 것: ${rec.note.find}\n쓸 지시약: ${rec.note.indicator}\n과냥이 박사 안내: ${last && last.feedback ? last.feedback.indicator.text : '없음'}\n\n[설계 카드]\n${designText(d)}`;
    try {
      const raw = await requestOpenAI([{ role: 'system', content: CHECK_PROMPT }, { role: 'user', content: user }], 500, { response_format: { type: 'json_object' } });
      const j = JSON.parse(String(raw).match(/\{[\s\S]*\}/)[0]);
      const questions = (Array.isArray(j.questions) ? j.questions : []).map((x) => String(x).slice(0, 200)).filter(Boolean).slice(0, 3);
      const praise = String(j.praise || '').slice(0, 200);
      if (!findBannedTerms(questions.join(' ') + praise).length && (questions.length || praise)) result = { questions, praise, ai: true };
      else reason = '교육과정에 맞는 답을 만들지 못했어요';
    } catch (error) {
      reason = error && error.status ? describeAiError(error) : '교육과정에 맞는 답을 만들지 못했어요';
    }
  } else reason = 'AI 키가 설정되지 않았어요';
  await saveDesign(student, d);
  await appendHistory(student, { type: 'design', ...result });
  return { result, reason };
}

// 생각·피드백 기록에 한 줄 더하기 (설계 확인, 캔바 프롬프트)
async function appendHistory(student, item) {
  const row = await findRow(student.studentId);
  if (!row) return;
  const history = parse(row.values[C.history], []);
  history.push({ at: nowKST(), ...item });
  await db.update('invent', row.rowNumber, C.history, [JSON.stringify(history.slice(-40))]);
}

// ==================== 5단계: 캔바 AI 프롬프트 ====================
const PROMPT_RULES = `너는 초등학생의 발명품 설계 카드를 캔바(Canva) AI 이미지 생성용 그림 설명(프롬프트)으로 바꿔 주는 도우미야.
[규칙]
1. 설계 카드에 있는 내용만 쓰고, 새로운 기능이나 모양을 덧붙이지 마.
2. 실제 제품 사진처럼 사실적인 스타일로 그려 달라고 해.
3. '검사 전'과 '검사 후' 두 장면이 나란히 보이고, 지시약 색이 설계 카드의 색 변화 표대로 바뀌게 해.
4. 그림 안에 글자는 넣지 말라고 꼭 적어 (글자는 학생이 캔바에서 직접 넣음).
5. 혈액, 소변, 대변 같은 것은 직접 보이지 않게 하고 발명품 자체만 보여 줘. 실제 인물, 상표는 넣지 마.
6. 한국어로, 학생이 읽고 고칠 수 있게 2~3문장으로만 써. 다른 설명 없이 프롬프트 문장만 출력해.
7. '중성', '중화', 'pH', '이온'이라는 말은 쓰지 마.`;

export function offlinePrompt(d) {
  const rows = d.colors.slice(0, 2).filter((r) => r.what && r.color);
  const change = rows.map((r) => `${r.what}을(를) 만나 ${COLOR_KO[r.color]}으로 변한 모습`).join(', ');
  return `${d.name}을(를) 실제 제품 사진처럼 사실적으로 그려 주세요. ${d.look ? `생김새는 ${d.look}이에요. ` : ''}왼쪽에는 검사 전 모습, 오른쪽에는 검사 후 지시약이 ${change || '색이 변한 모습'}을 나란히 보여 주고, 그림 안에 글자·사람·상표는 넣지 말고 발명품만 그려 주세요.`;
}

export async function makePrompt(student, design) {
  const d = cleanDesign(design);
  if (missingDesign(d).length) return { error: '설계 카드를 모두 채워야 프롬프트를 만들 수 있어요.' };
  const hasSketch = (await db.rows('inventSketch')).some((r) => r.values[0] === student.studentId);
  let prompt = offlinePrompt(d) + (hasSketch ? ' 참고 이미지로 올린 내 스케치의 모양을 살려서 그려 주세요.' : '');
  let ai = false;
  let reason = '';
  if (chatEnabled) {
    try {
      const raw = String(await requestOpenAI([{ role: 'system', content: PROMPT_RULES }, { role: 'user', content: `[설계 카드]\n${designText(d)}${hasSketch ? '\n[참고] 학생이 직접 그린 스케치를 캔바에 참고 이미지로 함께 올려요. 스케치의 모양을 살려 달라는 말을 한 문장 넣어 줘.' : ''}` }], 300)).trim();
      if (raw && !findBannedTerms(raw).length && raw.length <= 600) {
        prompt = raw.replace(/^["'“]|["'”]$/g, '');
        ai = true;
      } else reason = '교육과정에 맞는 답을 만들지 못했어요';
    } catch (error) {
      reason = describeAiError(error);
    }
  } else reason = 'AI 키가 설정되지 않았어요';
  await saveDesign(student, d);
  const row = await findRow(student.studentId);
  await db.update('invent', row.rowNumber, C.prompt, [prompt, prompt]);
  await appendHistory(student, { type: 'prompt', prompt, ai });
  return { prompt, ai, reason };
}

export async function saveFinalPrompt(student, text) {
  const row = await findRow(student.studentId);
  if (!row) return;
  await db.update('invent', row.rowNumber, C.finalPrompt, [String(text || '').trim().slice(0, 800)]);
}

// ==================== 그림 (시트에 나눠 저장) ====================
export const CHUNK = 45000;
export const MAX_IMAGE_CHARS = CHUNK * 8;

export async function saveImage(student, dataUrl) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
  if (!m) return { error: 'PNG나 JPG 그림만 올릴 수 있어요.' };
  if (m[2].length > MAX_IMAGE_CHARS) return { error: '그림이 너무 커요. 더 작은 그림을 올려 주세요.' };
  const chunks = [];
  for (let i = 0; i < m[2].length; i += CHUNK) chunks.push(m[2].slice(i, i + CHUNK));
  while (chunks.length < 8) chunks.push('');
  const now = nowKST();
  const rows = await db.rows('inventImage');
  const row = rows.find((r) => r.values[0] === student.studentId);
  if (row) await db.update('inventImage', row.rowNumber, 1, [now, m[1], ...chunks]);
  else await db.append('inventImage', [student.studentId, now, m[1], ...chunks]);
  const link = `/api/student/invent/image?id=${encodeURIComponent(student.studentId)}&v=${Date.now()}`;
  let rec = await findRow(student.studentId);
  if (!rec) {
    await saveDesign(student, {});
    rec = await findRow(student.studentId);
  }
  await db.update('invent', rec.rowNumber, C.image, [link]);
  return { link };
}

export async function loadImage(studentId) {
  const rows = await db.rows('inventImage');
  const row = rows.find((r) => r.values[0] === studentId);
  if (!row) return null;
  return { type: row.values[2] || 'image/jpeg', data: Buffer.from(row.values.slice(3).join(''), 'base64') };
}

// ==================== 스케치 (설계 단계, 본인·선생님만) ====================
function splitImage(dataUrl) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
  if (!m) return { error: 'PNG나 JPG 그림만 올릴 수 있어요.' };
  if (m[2].length > MAX_IMAGE_CHARS) return { error: '그림이 너무 커요. 더 작은 그림을 올려 주세요.' };
  const chunks = [];
  for (let i = 0; i < m[2].length; i += CHUNK) chunks.push(m[2].slice(i, i + CHUNK));
  while (chunks.length < 8) chunks.push('');
  return { type: m[1], chunks };
}

export async function saveSketch(student, dataUrl) {
  const img = splitImage(dataUrl);
  if (img.error) return img;
  const now = nowKST();
  const rows = await db.rows('inventSketch');
  const row = rows.find((r) => r.values[0] === student.studentId);
  if (row) await db.update('inventSketch', row.rowNumber, 1, [now, img.type, ...img.chunks]);
  else await db.append('inventSketch', [student.studentId, now, img.type, ...img.chunks]);
  return { link: `/api/student/invent/sketch?id=${encodeURIComponent(student.studentId)}&v=${encodeURIComponent(now)}` };
}

export async function loadSketch(studentId) {
  const rows = await db.rows('inventSketch');
  const row = rows.find((r) => r.values[0] === studentId);
  if (!row) return null;
  return { type: row.values[2] || 'image/jpeg', data: Buffer.from(row.values.slice(3).join(''), 'base64') };
}

export async function canSeeSketch(session, ownerId) {
  if (session.role === 'student') return session.studentId === ownerId;
  const row = await findRow(ownerId);
  return Boolean(row) && cleanTeacher(row.values[C.teacher]) === cleanTeacher(session.teacherName);
}

// 과냥이 박사가 스케치를 보고 '생김새' 묘사 후보를 제안 (학생이 골라서 고쳐 씀)
const SKETCH_PROMPT = `너는 초등학교 6학년 '과냥이의 발명연구소'의 AI 연구원 "과냥이 박사"야. 학생이 손으로 그린 발명품 스케치를 보고, '발명품의 생김새' 칸에 쓸 수 있는 묘사 후보를 만들어 줘.
[알아 둘 것]
- 초등학생이 손이나 마우스로 대충 그린 그림이야. 선이 삐뚤고 단순해도 정상이야. [발명품 정보]를 참고해서 그림 속 모양이 무엇인지 해석해.
  (예: 발명품이 '땀 패치'이고 네모 안에 작은 네모 세 개가 있으면 → "네모난 패치 안에 작은 네모 칸 세 개가 나란히 있어요")
[규칙]
1. 그림에서 보이는 모양, 개수, 배치(위·아래·나란히·가운데), 색깔을 구체적으로 2~3문장, 초등학생 말투(~예요)로 써.
2. 칠한 색이 있으면 그 색을 말하고, 지시약이 있어 보이는 곳(칸, 점, 줄 등)을 짚어 줘.
3. 그림만으로 알 수 없는 것(실제 크기, 재료·재질)은 지어내지 말고 missing에 넣어.
4. 그림이 거의 비어 있을 때만 look을 빈 문자열로 하고 tip에 무엇을 더 그리면 좋을지 한 가지만 말해. 그 밖에는 "더 자세히 그려 달라"는 말을 하지 마.
5. tip에는 학생 그림에서 좋은 점이나 생김새 칸에 더 쓰면 좋을 것 한 가지를 써.
6. 사람 얼굴, 이름 같은 개인 정보는 말하지 마. '중성', '중화', 'pH', '이온'이라는 말은 쓰지 마.
[답변 형식] JSON만: {"look":"묘사 후보","missing":["size","material"] 중 그림으로 알 수 없는 것,"tip":"한 문장"}`;

export async function describeSketch(student, lang = 'ko') {
  const rows = await db.rows('inventSketch');
  const row = rows.find((r) => r.values[0] === student.studentId);
  if (!row) return { error: '먼저 스케치를 올려 주세요.' };
  if (!chatEnabled) return { error: 'AI가 연결되지 않아 지금은 도와줄 수 없어요. 그림을 보며 직접 써 봐요.' };
  const url = `data:${row.values[2] || 'image/jpeg'};base64,${row.values.slice(3).join('')}`;
  const rec = await loadInvent(student.studentId);
  const d = cleanDesign(rec.design);
  const langLine = lang !== 'ko' ? `\n[언어] look과 tip은 ${{ en: 'English', vi: 'Tiếng Việt', zh: '中文(简体)' }[lang] || '한국어'}로 써.` : '';
  try {
    const msgs = [
      { role: 'system', content: SKETCH_PROMPT + langLine },
      { role: 'user', content: [{ type: 'text', text: `[발명품 정보]\n이름: ${d.name || '(아직 안 정함)'}\n해결하고 싶은 문제: ${rec.note.problem}\n확인할 것: ${rec.note.find}\n지금 쓴 생김새: ${d.look || '(아직 안 씀)'}\n색 변화 표: ${d.colors.filter((r) => r.what).map((r) => `${r.what}→${COLOR_KO[r.color] || ''}`).join(', ') || '(없음)'}\n\n아래가 학생이 그린 스케치예요.` }, { type: 'image_url', image_url: { url, detail: 'high' } }] },
    ];
    const opts = { response_format: { type: 'json_object' }, temperature: 0.2 };
    let raw;
    try {
      // 그림을 더 잘 읽는 모델 (없으면 기본 모델로 다시)
      raw = await requestOpenAI(msgs, 350, { ...opts, model: process.env.OPENAI_VISION_MODEL || 'gpt-4o' });
    } catch (e) {
      if (!(e.status === 404 || /model/i.test(String(e.code || '')))) throw e;
      raw = await requestOpenAI(msgs, 350, opts);
    }
    const j = JSON.parse(String(raw).match(/\{[\s\S]*\}/)[0]);
    const out = { look: String(j.look || '').slice(0, 200), missing: (Array.isArray(j.missing) ? j.missing : []).filter((x) => ['size', 'material'].includes(x)), tip: String(j.tip || '').slice(0, 150) };
    if (findBannedTerms(`${out.look} ${out.tip}`).length) return { error: '교육과정에 맞는 답을 만들지 못했어요. 다시 눌러 볼까요?' };
    await appendHistory(student, { type: 'sketch', look: out.look });
    return out;
  } catch (error) {
    console.error('스케치 묘사 AI 오류:', error.status || '', error.code || '', error.message);
    return { error: describeAiError(error) };
  }
}

// 그림을 볼 수 있는 사람: 본인, 담당 선생님, (공유보드에 공개되고 숨기지 않은 카드는) 같은 반 학생
export async function canSeeImage(session, ownerId) {
  if (session.role === 'student' && session.studentId === ownerId) return true;
  const row = await findRow(ownerId);
  if (!row) return false;
  const teacher = String(row.values[C.teacher] || '').trim();
  if (session.role === 'teacher') return teacher === session.teacherName;
  return teacher === String(session.teacherName || '').trim() && row.values[C.shared] === '공개' && row.values[C.hidden] !== '숨김';
}

// ==================== 6단계: 공유보드에 올리기 ====================
export async function setShared(student, shared) {
  const rec = await loadInvent(student.studentId);
  // 그림(캔바)은 심화(선택)라, 설계 카드만 완성하면 올릴 수 있음
  if (shared && missingDesign(cleanDesign(rec.design)).length) return { error: '설계 카드를 모두 완성해야 공유보드에 올릴 수 있어요.' };
  const row = await findRow(student.studentId);
  await db.update('invent', row.rowNumber, C.shared, [shared ? '공개' : '비공개']);
  return { shared: Boolean(shared) };
}

// ==================== 우리 반 공유보드 ====================
export const STICKERS = ['idea', 'useful', 'try']; // 기발해요 · 쓸모 있어요 · 나도 써 보고 싶어요
export const ENV_BOARD = '환경'; // 공유보드_칭찬 '보드' 칸: 환경 조사 칭찬
const cleanTeacher = (v) => String(v || '').trim();

// 이름 표시: 이름 / 번호만 (번호는 학번)
function shownName(row, mode) {
  return mode === 'number' ? row.values[C.id] : row.values[C.name];
}

// 카드 목록: 같은 반(담당 교사 기준)만. 학생은 공개·숨기지 않은 카드만, 선생님은 숨긴 카드도 표시
export async function listBoard(session) {
  const teacher = cleanTeacher(session.teacherName);
  const settings = await getTeacherSettings(teacher);
  const isTeacher = session.role === 'teacher';
  if (!isTeacher && !settings.boardOpen) return { closed: true, cards: [] };
  const [rows, praise] = await Promise.all([db.rows('invent'), db.rows('inventPraise')]);
  const counts = {};
  const mine = {};
  praise.forEach((p) => {
    const [, owner, by, type, board] = p.values;
    if (!STICKERS.includes(type) || board === ENV_BOARD) return;
    counts[owner] = counts[owner] || { idea: 0, useful: 0, try: 0 };
    counts[owner][type] += 1;
    if (!isTeacher && by === session.studentId) (mine[owner] = mine[owner] || {})[type] = true;
  });
  const cards = rows
    .filter((r) => cleanTeacher(r.values[C.teacher]) === teacher && r.values[C.shared] === '공개' && (isTeacher || r.values[C.hidden] !== '숨김'))
    .map((r) => {
      const rec = toRecord(r);
      return {
        owner: r.values[C.id],
        name: isTeacher ? r.values[C.name] : shownName(r, settings.boardNames), // 선생님은 언제나 이름으로
        isMine: !isTeacher && r.values[C.id] === session.studentId,
        hidden: r.values[C.hidden] === '숨김',
        savedAt: rec.savedAt,
        note: rec.note,
        design: rec.design,
        image: rec.image,
        stickers: counts[r.values[C.id]] || { idea: 0, useful: 0, try: 0 },
        mine: mine[r.values[C.id]] || {},
        // AI 피드백 기록은 공유보드에 보내지 않음 (본인·선생님 화면에서만)
      };
    });
  return { closed: false, cards, names: settings.boardNames };
}

// 칭찬 스티커: 한 학생은 한 카드에 종류별로 한 번만, 자기 카드에는 못 누름
export async function addPraise(session, owner, type) {
  if (!STICKERS.includes(type)) return { error: '없는 스티커예요.' };
  if (owner === session.studentId) return { error: '내 카드에는 스티커를 붙일 수 없어요.' };
  const board = await listBoard(session);
  if (board.closed || !board.cards.some((c) => c.owner === owner)) return { error: '지금은 볼 수 없는 카드예요.' };
  const praise = await db.rows('inventPraise');
  if (praise.some((p) => p.values[1] === owner && p.values[2] === session.studentId && p.values[3] === type && p.values[4] !== ENV_BOARD)) return { error: '이미 붙인 스티커예요.' };
  await db.append('inventPraise', [nowKST(), owner, session.studentId, type, '발명']);
  return { ok: true };
}

// 선생님: 카드 숨기기 / 다시 보이기
export async function setHidden(teacherName, owner, hidden) {
  const row = await findRow(owner);
  if (!row || cleanTeacher(row.values[C.teacher]) !== cleanTeacher(teacherName)) return { error: '우리 반 카드가 아니에요.' };
  await db.update('invent', row.rowNumber, C.hidden, [hidden ? '숨김' : '']);
  return { hidden: Boolean(hidden) };
}

// 선생님: 학생별 칭찬 스티커 (받은 수 · 붙인 수) + 발명 카드 진행 상태
export async function boardStats(teacherName) {
  const teacher = cleanTeacher(teacherName);
  const [rows, praise, students] = await Promise.all([db.rows('invent'), db.rows('inventPraise'), db.rows('students')]);
  const mine = students.filter((s) => cleanTeacher(s.values[2]) === teacher);
  const ids = new Set(mine.map((s) => s.values[0]));
  const stat = {};
  mine.forEach((s) => (stat[s.values[0]] = { studentId: s.values[0], studentName: s.values[1], received: { idea: 0, useful: 0, try: 0 }, given: 0, card: null }));
  praise.forEach((p) => {
    const [, owner, by, type, board] = p.values;
    if (board === ENV_BOARD) return; // 환경 조사 칭찬은 따로 셈
    if (stat[owner] && STICKERS.includes(type)) stat[owner].received[type] += 1;
    if (stat[by]) stat[by].given += 1;
  });
  rows.forEach((r) => {
    const id = r.values[C.id];
    if (!ids.has(id)) return;
    const rec = toRecord(r);
    stat[id].card = { name: rec.design.name || '', shared: rec.shared, hidden: rec.hidden, hasImage: Boolean(rec.image), asked: rec.history.filter((h) => !h.type).length, savedAt: rec.savedAt };
  });
  return Object.values(stat);
}

// 선생님: 한 학생의 발명 기록 전체 (AI 피드백 포함)
export async function teacherRecord(teacherName, owner) {
  const row = await findRow(owner);
  if (!row || cleanTeacher(row.values[C.teacher]) !== cleanTeacher(teacherName)) return null;
  const sk = (await db.rows('inventSketch')).find((r) => r.values[0] === owner);
  return { ...toRecord(row), studentName: row.values[C.name], owner, sketch: sk ? `/api/student/invent/sketch?id=${encodeURIComponent(owner)}&v=${encodeURIComponent(sk.values[1] || '')}` : '' };
}
