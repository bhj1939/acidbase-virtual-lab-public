import { handler, ok, fail, readJson, str } from '@/lib/server/http';
import { saveQuizResult, UNIT } from '@/lib/server/service';

export const dynamic = 'force-dynamic';

export const POST = handler('student', async (request, session) => {
  const body = await readJson(request);
  const total = Math.round(Number(body.totalQuestions));
  const score = Math.round(Number(body.score));
  if (!(total > 0 && total <= 50) || !(score >= 0 && score <= total)) return fail('점수 형식이 올바르지 않아요.');
  const wrongItems = Array.isArray(body.wrongItems) ? body.wrongItems.slice(0, 50).map((w) => str(w, 60)) : [];
  const result = await saveQuizResult(session, UNIT, score, total, wrongItems);
  return ok(result);
});
