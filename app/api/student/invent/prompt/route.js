import { handler, ok, fail, readJson } from '@/lib/server/http';
import { allowRequest } from '@/lib/server/chat';
import { makePrompt, saveFinalPrompt } from '@/lib/server/invent';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

// 캔바 AI 프롬프트 만들기 (설계 카드 내용만 사용)
export const POST = handler('student', async (request, session) => {
  const body = await readJson(request);
  if (!allowRequest(session.studentId)) return fail('조금 천천히 해 봐요. 잠시 후 다시 눌러 주세요!', 429);
  const r = await makePrompt(session, body.design);
  if (r.error) return fail(r.error);
  return ok(r);
});

// 학생이 고친 최종 프롬프트 저장
export const PUT = handler('student', async (request, session) => {
  const body = await readJson(request);
  await saveFinalPrompt(session, body.prompt);
  return ok({});
});
