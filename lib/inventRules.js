// 발명연구소 공통 규칙 (화면 · 서버에서 같이 씀)
// 근거: 교과서 36~37쪽 '과학으로 보는 세상', 지도서 214~215쪽, 성취기준 [6과09-02]

// 설계에 쓸 수 있는 배운 지시약 (리트머스 종이는 푸른색·붉은색 두 가지를 함께 씀)
export const LEARNED_INDICATORS = ['litmus', 'phenol', 'cabbage'];

// 색 변화 표의 두 줄: 산성 용액일 때 / 염기성 용액일 때 (저장되는 글자)
export const RULE_ROWS = ['산성 용액', '염기성 용액'];

// 교과서에서 배운 색 변화 (색 이름은 설계 카드 팔레트 이름)
// - 리트머스 종이: 푸른색 종이가 산성 용액에서 붉은색, 붉은색 종이가 염기성 용액에서 푸른색
// - 페놀프탈레인 용액: 산성 용액에서 변하지 않음(색이 없음), 염기성 용액에서 붉은색
// - 양배추 지시약: 산성 용액에서 붉은색 계열, 염기성 용액에서 푸른색이나 노란색 계열
export const COLOR_RULES = {
  litmus: [['red', 'pink'], ['blue']],
  phenol: [['colorless'], ['red', 'pink']],
  cabbage: [['red', 'pink'], ['blue', 'green', 'yellow']],
};

// 색 변화 표에서 교과서와 다른 줄 번호 (0: 산성, 1: 염기성). 색을 안 고른 줄은 빼고 셈
export function ruleMismatch(indicator, colors) {
  const rule = COLOR_RULES[indicator];
  if (!rule) return [];
  return [0, 1].filter((i) => {
    const c = colors && colors[i] && colors[i].color;
    return c && !rule[i].includes(c);
  });
}

// 사례 분석: 교과서 지시약 카드 6장을 두 무리로 나누기
export const CASE_CARDS = [
  { id: 'litmus', bin: 'acidbase' },
  { id: 'phenol', bin: 'acidbase' },
  { id: 'cabbage', bin: 'acidbase' },
  { id: 'cat', bin: 'substance' },
  { id: 'urine', bin: 'substance' },
  { id: 'forensic', bin: 'substance' },
];
export const CASE_BINS = ['acidbase', 'substance'];
