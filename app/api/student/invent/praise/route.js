import { handler, ok, fail, readJson, str } from '@/lib/server/http';
import { addPraise } from '@/lib/server/invent';
import { addEnvPraise } from '@/lib/server/envBoard';

export const dynamic = 'force-dynamic';

// 칭찬 스티커 붙이기 (카드마다 종류별로 한 번, 내 카드에는 안 됨) · board: 'env'면 환경 조사 카드
export const POST = handler('student', async (request, session) => {
  const body = await readJson(request);
  const add = body.board === 'env' ? addEnvPraise : addPraise;
  const r = await add(session, str(body.owner, 40), str(body.type, 10));
  if (r.error) return fail(r.error);
  return ok({});
});
