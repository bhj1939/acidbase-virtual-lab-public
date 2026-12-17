// 산성·염기성 "분류 표시" 색 (화면 꾸밈용)
// 리트머스(붉은색·푸른색)와 겹치지 않게 주황 / 보라를 씀. 실제 지시약 색은 바꾸지 않음.
export const TYPE = {
  acid: { icon: '🟧', chip: 'bg-amber-100 text-amber-900 border-amber-300', solid: 'bg-amber-600 text-white border-amber-600', soft: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-800', hex: '#b45309' },
  base: { icon: '🟪', chip: 'bg-violet-100 text-violet-900 border-violet-300', solid: 'bg-violet-600 text-white border-violet-600', soft: 'bg-violet-50', border: 'border-violet-200', text: 'text-violet-800', hex: '#6d28d9' },
};
