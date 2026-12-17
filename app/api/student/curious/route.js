import { handler, ok, fail, readJson, str } from '@/lib/server/http';
import { allowRequest } from '@/lib/server/chat';
import { askCurious, saveCurious } from '@/lib/server/curious';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

// 가상실험실 '내가 궁금한 용액은?': 학생 예상 → AI봇 과냥이 답 (질문은 '궁금한 용액' 시트에 기록)
export const POST = handler('student', async (request, session) => {
  const body = await readJson(request);
  const question = str(body.question, 60);
  if (question.length < 1) return fail('궁금한 용액을 먼저 써 주세요.');
  if (!allowRequest(session.studentId)) return fail('조금 천천히 물어봐 주세요. 잠시 후 다시 해 봐요!', 429);
  const guess = ['acid', 'base'].includes(body.guess) ? body.guess : '';
  const lang = ['ko', 'en', 'vi', 'zh'].includes(body.lang) ? body.lang : 'ko';
  const result = await askCurious(question, lang);
  await saveCurious(session, question, guess, result);
  return ok({ result });
});
