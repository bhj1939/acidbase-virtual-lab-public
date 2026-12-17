import { handler, ok, fail, readJson } from '@/lib/server/http';
import { setShared } from '@/lib/server/invent';

export const dynamic = 'force-dynamic';

// 공유보드에 올리기 / 내리기
export const POST = handler('student', async (request, session) => {
  const body = await readJson(request);
  const r = await setShared(session, Boolean(body.shared));
  if (r.error) return fail(r.error);
  return ok(r);
});
