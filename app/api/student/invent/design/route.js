import { handler, ok, readJson } from '@/lib/server/http';
import { saveDesign } from '@/lib/server/invent';

export const dynamic = 'force-dynamic';

// 4단계 설계 카드 저장 (쓰다가 멈추면 화면에서 자동으로 보냄)
export const POST = handler('student', async (request, session) => {
  const body = await readJson(request);
  const design = await saveDesign(session, body.design);
  return ok({ design });
});
