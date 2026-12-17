import { handler, ok, fail, readJson } from '@/lib/server/http';
import { allowRequest } from '@/lib/server/chat';
import { describeSketch } from '@/lib/server/invent';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

// 과냥이 박사: 스케치를 보고 '생김새' 묘사 후보 제안 (학생이 고르고 고쳐 씀)
export const POST = handler('student', async (request, session) => {
  const body = await readJson(request);
  if (!allowRequest(session.studentId)) return fail('조금 천천히 물어봐 주세요. 잠시 후 다시 해 봐요!', 429);
  const lang = ['ko', 'en', 'vi', 'zh'].includes(body.lang) ? body.lang : 'ko';
  const r = await describeSketch(session, lang);
  if (r.error) return fail(r.error);
  return ok({ suggestion: r });
});
