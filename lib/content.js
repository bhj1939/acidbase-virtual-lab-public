// 학습 데이터 (글자는 lib/i18n/*.js 에 언어별로 있음)
// ※ 교수·학습 내용(결과 규칙, 정답, 퀴즈 1~5번)은 기존 GAS 버전과 같음
import { DICTS } from './i18n';

// 지도서 『과학』 6-1 1단원 실험 용액 (산성 4가지, 염기성 4가지)
export const SOLUTIONS = [
  { id: 'citric', type: 'acid', color: '#fbfbf5', emoji: '🧂' },
  { id: 'lemon', type: 'acid', color: '#fff6b3', emoji: '🍋' },
  { id: 'orange', type: 'acid', color: '#ffc46b', emoji: '🍊' },
  { id: 'hcl', type: 'acid', color: '#fafafa', emoji: '⚗️' },
  { id: 'cleaner', type: 'base', color: '#bfe6ff', emoji: '🧴' },
  { id: 'soda', type: 'base', color: '#fbfbfb', emoji: '🧁' },
  { id: 'antacid', type: 'base', color: '#f1f0ea', emoji: '💊' }, // 지도서: 제산제 녹인 물(염기성)
  { id: 'drain', type: 'base', color: '#f4f4f4', emoji: '🚿' },
  { id: 'naoh', type: 'base', color: '#fafafa', emoji: '🧫' },
];

export const INDICATORS = [
  { id: 'red-litmus', color: '#dc143c', type: 'paper' },
  { id: 'blue-litmus', color: '#4169e1', type: 'paper' },
  { id: 'phenol', color: 'transparent', dropletColor: 'rgba(200,200,200,0.4)', type: 'liquid', isColorless: true },
  { id: 'cabbage', color: '#9370db', dropletColor: '#9370db', type: 'liquid', isColorless: false },
];

// 지시약 결과 색 (문구는 i18n rule.*)
export const INDICATOR_RULES = {
  'red-litmus': { acid: { paperColor: '#dc143c', resultColor: '#dc143c' }, base: { paperColor: '#4169e1', resultColor: '#4169e1' } },
  'blue-litmus': { acid: { paperColor: '#dc143c', resultColor: '#dc143c' }, base: { paperColor: '#4169e1', resultColor: '#4169e1' } },
  phenol: { acid: { solutionColor: 'rgba(250,250,250,0.5)', resultColor: '#888888' }, base: { solutionColor: '#ff69b4', resultColor: '#ff69b4' } },
  cabbage: { acid: { solutionColor: '#dc143c', resultColor: '#dc143c' }, base: { solutionColor: '#32cd32', resultColor: '#32cd32' } },
};

// 활동 B 물질 (지도서: 탄산 칼슘 가루, 달걀 껍데기 / 단백질 가루, 삶은 달걀흰자)
export const MATERIALS = [
  { id: 'caco3', emoji: '🧂', type: 'calcium', look: 'powder', color: '#f8fafc' },
  { id: 'eggshell', emoji: '🥚', type: 'calcium', look: 'shell', color: '#c98a52' },
  { id: 'protein', emoji: '🥛', type: 'protein', look: 'powder', color: '#fef3c7' },
  { id: 'eggwhite', emoji: '⚪', type: 'protein', look: 'chunk', color: '#fbfaf6' },
];
// 결과: bubble = 기포가 생기며 녹음 / slow = 천천히 녹아 흐물흐물해짐 / none = 뚜렷한 변화 없음
export function propertyResult(materialType, solution) {
  if (solution === 'acid') return materialType === 'calcium' ? 'bubble' : 'none';
  return materialType === 'protein' ? 'slow' : 'none';
}

// 활동 C: 양배추 지시약 색 단계 (색 이름도 함께 보여 줌 — 색만으로 구분하지 않게)
export const CABBAGE_STEPS = [
  { id: 'red', color: '#dc143c' },
  { id: 'pink', color: '#e75480' },
  { id: 'purple', color: '#9370db' },
  { id: 'blue', color: '#4169e1' },
  { id: 'teal', color: '#20b2aa' },
  { id: 'green', color: '#3cb371' },
  { id: 'yellow', color: '#d4c21a' },
];
export const MIX_MAX = CABBAGE_STEPS.length - 1;
// acidFirst: 묽은 염산 + 지시약에 묽은 수산화 나트륨 용액을 조금씩 / baseFirst: 그 반대
export const MIX_CONDITIONS = ['acidFirst', 'baseFirst'];
export function mixStep(condition, added) {
  const n = Math.max(0, Math.min(MIX_MAX, added));
  return CABBAGE_STEPS[condition === 'acidFirst' ? n : MIX_MAX - n];
}

// 색이 변하지 않은 결과인지 (분류 근거로는 색이 변한 결과가 더 확실함)
export function isNoChange(indId, type) {
  return (indId === 'red-litmus' && type === 'acid') || (indId === 'blue-litmus' && type === 'base') || (indId === 'phenol' && type === 'acid');
}

export const CABBAGE_COLORS = ['#dc143c', '#c71585', '#9370db', '#6a5acd', '#4169e1', '#20b2aa', '#3cb371', '#9acd32', '#ffd700'];
export const CABBAGE_DEFAULT = '#9370db'; // 양배추 지시약 본래 색(보라색)

// 슬라이더 값 → 양배추 지시약 색 (아무것도 안 넣었거나 양이 같으면 보라색)
export function mixColor(acid, base) {
  const total = acid + base;
  if (total === 0 || acid === base) return CABBAGE_DEFAULT;
  const index = Math.floor((base / total) * (CABBAGE_COLORS.length - 1));
  return CABBAGE_COLORS[Math.min(index, CABBAGE_COLORS.length - 1)];
}

// 보고서 색깔 변화표 정답 (값은 저장용 한국어, 화면에는 answer.* 로 번역)
// 색이 변하지 않는 칸은 교과서 표현에 맞춰 "변화 없음" (선생님 결정으로 수정)
export const ANSWER_VALUES = ['붉은색', '푸른색', '변화 없음'];
// 지도서: 산성 용액은 푸른색 리트머스 → 붉은색, 염기성 용액은 붉은색 리트머스 → 푸른색·페놀프탈레인 → 붉은색
const ACID_ROW = { 'red-litmus': '변화 없음', 'blue-litmus': '붉은색', phenol: '변화 없음' };
const BASE_ROW = { 'red-litmus': '푸른색', 'blue-litmus': '변화 없음', phenol: '붉은색' };
export const REPORT_INDICATORS = ['red-litmus', 'blue-litmus', 'phenol'];
export const REPORT_SOLUTIONS = ['citric', 'lemon', 'orange', 'cleaner', 'soda', 'drain'];
export const CORRECT_ANSWERS = Object.fromEntries(
  REPORT_INDICATORS.map((ind) => [ind, Object.fromEntries(REPORT_SOLUTIONS.map((id) => [id, (SOLUTIONS.find((x) => x.id === id).type === 'acid' ? ACID_ROW : BASE_ROW)[ind]]))])
);

// 용액 분류 카드 (solution 값은 저장용 한국어 이름)
export const CLASSIFY_CARDS = [
  { solution: '구연산 용액', solId: 'citric', emoji: '🧂' },
  { solution: '레몬즙', solId: 'lemon', emoji: '🍋' },
  { solution: '오렌지주스', solId: 'orange', emoji: '🍊' },
  { solution: '유리 세정제', solId: 'cleaner', emoji: '🧴' },
  { solution: '제빵 소다 용액', solId: 'soda', emoji: '🧁' },
  { solution: '하수구 세정제', solId: 'drain', emoji: '🚿' },
];
export const CORRECT_ACIDS = ['구연산 용액', '레몬즙', '오렌지주스'];
export const CORRECT_BASES = ['유리 세정제', '제빵 소다 용액', '하수구 세정제'];

// 퀴즈 (문구는 i18n q.*, 보기는 opt.*)
// 지도서 단원 총괄 평가(선택형 1~7번)를 바탕으로 핵심 개념만 간단히 진단 (서술형은 뺌)
export const QUIZ = [
  // 분류 기준 (지도서 1·2번)
  { id: 'q1', type: 'choice', options: ['투명한가?', '냄새가 나는가?', '색깔이 예쁜가?', '흔들었을 때 거품이 5초 이상 유지되는가?'], answer: '색깔이 예쁜가?', conceptSlide: 2, similar: { type: 'choice', options: ['색깔이 예쁜가?', '냄새가 나는가?', '맛있어 보이는가?'], answer: '냄새가 나는가?' } },
  // 리트머스 종이 (지도서 3번)
  { id: 'q2', type: 'choice', options: ['식초', '레몬즙', '묽은 염산', '묽은 수산화 나트륨 용액'], answer: '묽은 수산화 나트륨 용액', conceptSlide: 4, similar: { type: 'choice', options: ['제빵 소다 용액', '유리 세정제', '식초', '묽은 수산화 나트륨 용액'], answer: '식초' } },
  // 양배추 지시약 (지도서 4·6번)
  { id: 'q3', type: 'picture', picture: { tube: '#E3C33A', drop: 'cabbageYellow' }, options: ['산성', '염기성'], answer: '염기성', conceptSlide: 5, similar: { type: 'picture', picture: { tube: '#dc143c', drop: 'cabbage' }, options: ['산성', '염기성'], answer: '산성' } },
  // 염기성 용액의 성질 (지도서 5번)
  { id: 'q4', type: 'choice', options: ['붉은색 리트머스 종이를 푸른색으로 변하게 한다', '페놀프탈레인 용액을 넣어도 색깔이 변하지 않는다', '탄산 칼슘 가루를 넣으면 기포가 생긴다'], answer: '붉은색 리트머스 종이를 푸른색으로 변하게 한다', conceptSlide: 6, similar: { type: 'choice', options: ['산성', '염기성'], answer: '산성' } },
  // 섞을 때의 변화 (지도서 6번)
  { id: 'q5', type: 'picture', picture: { tube: '#dc143c', drop: 'cabbageMix' }, options: ['색깔이 변하지 않는다', '점점 푸른색이나 노란색 계열로 변한다', '더 진한 붉은색으로 변한다'], answer: '점점 푸른색이나 노란색 계열로 변한다', conceptSlide: 7, similar: { type: 'choice', options: ['색깔이 변하지 않는다', '점점 붉은색 계열로 변한다', '더 진한 노란색으로 변한다'], answer: '점점 붉은색 계열로 변한다' } },
  // 생활 속 이용 (지도서 7번)
  { id: 'q6', type: 'choice', options: ['속이 쓰릴 때 제산제를 먹는다', '생선회에 레몬즙을 뿌려 먹는다', '막힌 하수구를 하수구 세정제로 뚫는다', '산성화된 화단에 석회 가루를 뿌린다'], answer: '생선회에 레몬즙을 뿌려 먹는다', conceptSlide: 7, similar: { type: 'choice', options: ['생선회에 레몬즙을 뿌려 먹는다', '손때 묻은 유리창을 유리 세정제로 닦는다', '막힌 하수구를 하수구 세정제로 뚫는다'], answer: '생선회에 레몬즙을 뿌려 먹는다' } },
  // 분류하기 (지도서 1·3번 용액)
  { id: 'q7', type: 'sort', items: ['식초', '묽은 염산', '유리 세정제', '석회수'], answer: { '식초': '산성', '묽은 염산': '산성', '유리 세정제': '염기성', '석회수': '염기성' }, conceptSlide: 2, similar: { type: 'sort', items: ['구연산 용액', '제빵 소다 용액'], answer: { '구연산 용액': '산성', '제빵 소다 용액': '염기성' } } },
];

// 문항 채점 (분류 문항은 모든 카드가 맞아야 정답)
export function isCorrect(q, value) {
  if (q.type === 'sort') return !!value && q.items.every((it) => value[it] === q.answer[it]);
  return value === q.answer;
}
export function isAnswered(q, value) {
  if (q.type === 'sort') return !!value && q.items.every((it) => value[it]);
  return !!value;
}

// 선생님 화면용 개념 이름 (한국어)
export function quizConceptKo(id) {
  return DICTS.ko.q[id].concept;
}

// 활동 D: 생활 속 문제 → 방법과 이유 고르기 (문구는 i18n lifep.*, life_method.*, life_reason.*)
export const LIFE_PROBLEMS = [
  { id: 'scale', emoji: '🫖', action: 'scrub', methods: ['vinegar', 'glass', 'water'], answer: 'vinegar', reason: 'acidScale', cap: { vinegar: 1, glass: 0.1, water: 0.12 } },
  { id: 'fish', emoji: '🐟', action: 'scrub', methods: ['lemon', 'drain', 'water'], answer: 'lemon', reason: 'acidFish', cap: { lemon: 1, water: 0.3 } },
  { id: 'protein', emoji: '🪟', action: 'scrub', methods: ['glass', 'vinegar', 'water'], answer: 'glass', reason: 'baseProtein', cap: { glass: 1, vinegar: 0.15, water: 0.2 } },
  { id: 'hair', emoji: '🚿', action: 'pour', methods: ['drain', 'lemon', 'water'], answer: 'drain', reason: 'baseProtein', cap: { drain: 1, lemon: 0.05, water: 0.05 } },
  { id: 'soil', emoji: '🌱', action: 'sprinkle', methods: ['lime', 'vinegar', 'water'], answer: 'lime', reason: 'baseSoil', cap: { lime: 1, vinegar: 0, water: 0.05 } },
];
export const LIFE_METHOD_TYPE = { vinegar: 'acid', lemon: 'acid', glass: 'base', drain: 'base', lime: 'base', water: 'water' };
export const LIFE_REASONS = ['acidScale', 'acidFish', 'baseProtein', 'baseSoil'];
// 음식이 닿는 곳에 쓰면 안 되는 조합
export const LIFE_FORBIDDEN = { fish: ['drain'] };

export const LIFE_CASES = [
  { emoji: '🐟🍋', type: 'acid' },
  { emoji: '💊', type: 'base' },
  { emoji: '🚽', type: 'acid' },
  { emoji: '🪥', type: 'base' },
  { emoji: '🌾', type: 'base' },
];

// 활동 F: 환경 산성화 조사 주제
export const ENV_TOPICS = [
  { id: 'acidRain', emoji: '🌧️', tint: 'bg-slate-50' },
  { id: 'ocean', emoji: '🌊', tint: 'bg-cyan-50' },
  { id: 'soil', emoji: '🌱', tint: 'bg-lime-50' },
];
export const ENV_FIELDS = ['case', 'cause', 'impact', 'solution', 'source'];

export const VIDEO_SEARCH = {
  intro: '생활 속 산성 염기성 용액 초등 과학',
  concept: '산성 용액 염기성 용액 지시약 초등 과학',
  lab: '리트머스 종이 페놀프탈레인 실험 초등',
  life: '생활 속 산과 염기 이용 초등 과학',
  env: '산성비 바다 산성화 토양 산성화 초등',
};

// 오프라인 도우미 답변 (선택한 언어 → 없으면 한국어 키워드로도 찾기)
export function helperReply(lang, message) {
  const lower = String(message).toLowerCase();
  for (const l of [lang, 'ko']) {
    const dict = DICTS[l] || DICTS.ko;
    for (const r of [...(dict.ai_offline_more || []), ...dict.ai_offline]) {
      if (r.keys.some((k) => lower.includes(k.toLowerCase()))) {
        const d = DICTS[lang] || DICTS.ko;
        return `${r.text}\n\n${d.ai_think_more}: ${r.ask}`;
      }
    }
  }
  return (DICTS[lang] || DICTS.ko).ai_default;
}

// records: 실험에서 실제로 관찰한 기록 (보고서·AI 도우미가 이 기록만 사용)
//  ind: [{ solId, indId, solutionType, color }]  prop: { 'caco3-acid': 'bubble' }
//  mix: { acidFirst: ['red', 'pink', ...] }       classify: { vinegar: { type, reason } }
// 퀴즈 결과 + 학습 기록 → 다음에 할 활동 추천 (AI가 없어도 쓰는 규칙)
const QUIZ_GOAL = {
  q1: { tab: 'concept', slide: 2, key: 'sortBasis' },
  q2: { tab: 'concept', slide: 4, key: 'litmusBase' },
  q3: { tab: 'lab', exp: 'indicator', key: 'phenol' },
  q4: { tab: 'lab', exp: 'property', key: 'property' },
  q5: { tab: 'lab', exp: 'mixing', key: 'mixing' },
  q6: { tab: 'life', key: 'life' },
  q7: { tab: 'lab', exp: 'indicator', key: 'classify' },
};
export function recommendActivities(wrongIds, p) {
  const list = [];
  const add = (r) => { if (!list.some((x) => x.key === r.key)) list.push(r); };
  wrongIds.forEach((id) => QUIZ_GOAL[id] && add(QUIZ_GOAL[id]));
  const r = p.records || defaultRecords();
  if (Object.keys(r.prop).length < 4) add({ tab: 'lab', exp: 'property', key: 'property' });
  if (!(r.mix.acidFirst || []).length) add({ tab: 'lab', exp: 'mixing', key: 'mixing' });
  if (!p.life.done) add({ tab: 'life', key: 'life' });
  if (!p.env.saved) add({ tab: 'env', key: 'env' });
  return list.slice(0, 3);
}

export function defaultRecords() {
  return { ind: [], prop: {}, mix: { acidFirst: [], baseFirst: [] }, classify: {} };
}

export function defaultProgress() {
  return {
    intro: false, introThought: '', concept: false, safety: false,
    lab: { indicator: 0, property: [], mixing: false },
    records: defaultRecords(),
    report: false,
    quiz: { best: 0, last: null, passed: false, attempts: 0 },
    life: { tested: 0, done: false, choices: {} },
    env: { saved: false },
    activity: [], // 최근 활동 (실제로 한 일만 기록)
  };
}

// 최근 활동 기록: k 종류, d 세부 내용, at 시각(ms). 최근 12개만 보관
export const stamp = () => Date.now();
export function logActivity(p, k, d = '', at = stamp()) {
  const list = Array.isArray(p.activity) ? p.activity : [];
  const last = list[0];
  if (last && last.k === k && last.d === d && at - last.at < 60000) return; // 같은 일을 바로 반복하면 한 번만
  p.activity = [{ k, d, at }, ...list].slice(0, 12);
}

export function isLabDone(p) {
  return p.lab.indicator >= 1 && p.lab.property.length >= 2 && p.lab.mixing;
}

// 관찰 기록을 글로 (보고서 "기록 가져오기"와 AI 도우미에 사용) — 번역 함수 t 사용
export function recordLines(t, records, which = 'all') {
  const r = records || defaultRecords();
  const lines = [];
  if (which === 'all' || which === 'indicator') {
    r.ind.forEach((x) => lines.push(`${t(`sol.${x.solId}`)} + ${t(`ind.${x.indId}`)} → ${t(`rule.${x.indId}.${x.solutionType}`)}`));
  }
  if (which === 'all' || which === 'property') {
    Object.entries(r.prop).forEach(([k, v]) => {
      const [mat, sol] = k.split('-');
      lines.push(`${t(`mat.${mat}`)} + ${t(sol === 'acid' ? 'sol.hcl' : 'sol.naoh')} → ${t(`prop_res.${v}`)}`);
    });
  }
  if (which === 'all' || which === 'mixing') {
    MIX_CONDITIONS.forEach((c) => {
      const list = r.mix[c] || [];
      if (list.length) lines.push(`${t(`mix_cond.${c}`)}: ${list.map((id) => t(`cabbage.${id}`)).join(' → ')}`);
    });
  }
  return lines;
}
