import { handler, ok, readJson } from '@/lib/server/http';
import { allowRequest, chatEnabled, coachQuiz } from '@/lib/server/chat';
import { loadProgress } from '@/lib/server/service';
import { QUIZ, defaultProgress } from '@/lib/content';
import { DICTS } from '@/lib/i18n';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const ko = DICTS.ko;

// 서버에 저장된 학습 기록을 AI가 읽기 쉬운 문장으로
function progressLines(p) {
  const r = p.records || defaultProgress().records;
  const prop = Object.keys(r.prop || {}).length / 2;
  const mix = ['acidFirst', 'baseFirst'].filter((c) => (r.mix?.[c] || []).length > 1).length;
  return [
    `개념 학습: ${p.concept ? '끝냄' : '아직'}`,
    `지시약 실험: 관찰 기록 ${(r.ind || []).length}개, 이유를 들어 분류한 용액 ${Object.keys(r.classify || {}).length}개`,
    `물질 넣기 실험: 물질 ${prop}가지 관찰`,
    `조금씩 섞기 실험: 조건 ${mix}가지 기록`,
    `실험 보고서: ${p.report ? '제출함' : '아직'}`,
    `생활 속 과학: ${p.life?.done ? '끝냄' : '아직'}`,
    `환경 산성화 조사: ${p.env?.saved ? '저장함' : '아직'}`,
  ];
}

const optKo = (v) => (v && typeof v === 'object' ? Object.entries(v).map(([k, x]) => `${k}→${x}`).join(', ') : ko.opt[v] || v || '(안 고름)');

export const POST = handler('student', async (request, session) => {
  if (!chatEnabled) return ok({ ai: false });
  if (!allowRequest(session.studentId)) return ok({ ai: false });
  const body = await readJson(request);
  const answers = body.answers && typeof body.answers === 'object' ? body.answers : {};
  const lang = ['ko', 'en', 'vi', 'zh'].includes(body.lang) ? body.lang : 'ko';
  const wrong = QUIZ.filter((q) => (q.type === 'sort' ? !q.items.every((it) => answers[q.id]?.[it] === q.answer[it]) : answers[q.id] !== q.answer));
  const wrongLines = wrong.map((q) => `- [${q.id}] ${ko.q[q.id].text} / 학생의 답: ${optKo(answers[q.id])} / 정답: ${optKo(q.answer)} / 개념: ${ko.q[q.id].concept} / 지도서 풀이: ${ko.q[q.id].explain}`);
  const progress = (await loadProgress(session.studentId)) || defaultProgress();
  try {
    const out = await coachQuiz({ score: QUIZ.length - wrong.length, total: QUIZ.length, wrongLines, wrongIds: wrong.map((q) => q.id), progressLines: progressLines(progress), lang });
    return out ? ok({ ai: true, text: [out.summary, out.next].filter(Boolean).join('\n'), items: out.items }) : ok({ ai: false });
  } catch (error) {
    console.error('AI 코치 오류:', error.message);
    return ok({ ai: false });
  }
});
