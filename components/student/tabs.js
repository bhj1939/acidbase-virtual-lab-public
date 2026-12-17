// 대시보드 카드 (아이콘·차분한 색) — 개념 학습 안에 생활 속 궁금증(동기유발)이 들어 있음
// tint: 카드 배경, ink: 글자·아이콘 테두리 색
// 진도 별(6개)을 세는 학습 단계 — 퀴즈는 맨 끝 (단원 마무리)
export const TABS = [
  { id: 'concept', iconName: 'book', icon: '📖', key: 'nav_concept', tint: 'bg-sky-50', ink: 'text-sky-800', ring: 'ring-sky-200' },
  { id: 'lab', iconName: 'flask', icon: '🧪', key: 'nav_lab', tint: 'bg-indigo-50', ink: 'text-indigo-800', ring: 'ring-indigo-200' },
  { id: 'report', iconName: 'notebook', icon: '📒', key: 'nav_report', tint: 'bg-emerald-50', ink: 'text-emerald-800', ring: 'ring-emerald-200' },
  { id: 'life', iconName: 'home', icon: '🏠', key: 'nav_life', tint: 'bg-teal-50', ink: 'text-teal-800', ring: 'ring-teal-200' },
  { id: 'env', iconName: 'globe', icon: '🌏', key: 'nav_env', tint: 'bg-lime-50', ink: 'text-lime-800', ring: 'ring-lime-200' },
  { id: 'quiz', iconName: 'quiz', icon: '✅', key: 'nav_quiz', tint: 'bg-rose-50', ink: 'text-rose-800', ring: 'ring-rose-200' },
];

// 대시보드 칸 · 위쪽 메뉴 순서: 학습 단계 사이에 발명연구소 · 공유보드 (별에는 세지 않음)
export const SHOW_ORDER = ['concept', 'lab', 'report', 'life', 'env', 'invent', 'board', 'quiz'];
