import { handler, ok, fail, readJson } from '@/lib/server/http';
import { allowRequest } from '@/lib/server/chat';
import { checkDesign } from '@/lib/server/invent';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

// 설계 확인받기: 빠졌거나 앞뒤가 맞지 않는 부분만 질문으로 (설계를 대신 쓰지 않음)
export const POST = handler('student', async (request, session) => {
  const body = await readJson(request);
  if (!allowRequest(session.studentId)) return fail('조금 천천히 물어봐 주세요. 잠시 후 다시 해 봐요!', 429);
  const { result, reason } = await checkDesign(session, body.design);
  return ok({ result, reason });
});
