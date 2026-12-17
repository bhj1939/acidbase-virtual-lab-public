import { handler, ok, fail, readJson } from '@/lib/server/http';
import { setEnvShared } from '@/lib/server/envBoard';

export const dynamic = 'force-dynamic';

// 환경 조사 활동지를 우리 반 공유보드에 올리기 / 내리기
export const POST = handler('student', async (request, session) => {
  const body = await readJson(request);
  const r = await setEnvShared(session, Boolean(body.shared));
  if (r.error) return fail(r.error);
  return ok({ shared: r.shared, message: r.shared ? '공유보드에 올렸어요!' : '공유보드에서 내렸어요.' });
});
