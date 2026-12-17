import { handler, ok, fail, readJson, str } from '@/lib/server/http';
import { setHidden } from '@/lib/server/invent';
import { setEnvHidden } from '@/lib/server/envBoard';

export const dynamic = 'force-dynamic';

// 선생님: 카드 숨기기 / 다시 보이기 · board: 'env'면 환경 조사 카드
export const POST = handler('teacher', async (request, session) => {
  const body = await readJson(request);
  const hide = body.board === 'env' ? setEnvHidden : setHidden;
  const r = await hide(session.teacherName, str(body.owner, 40), Boolean(body.hidden));
  if (r.error) return fail(r.error);
  return ok(r);
});
