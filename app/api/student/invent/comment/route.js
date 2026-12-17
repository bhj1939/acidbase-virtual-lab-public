import { handler, ok, fail, readJson, str } from '@/lib/server/http';
import { listBoard } from '@/lib/server/invent';
import { listEnvBoard } from '@/lib/server/envBoard';
import { addComment, deleteComment, listComments, COMMENT_MAX } from '@/lib/server/boardComments';

export const dynamic = 'force-dynamic';

// 공유보드 댓글 · board: 'env'면 환경 조사 카드, 아니면 발명연구소 카드
async function canSee(session, board, owner) {
  const list = await (board === 'env' ? listEnvBoard(session) : listBoard(session));
  return !list.closed && list.cards.some((c) => c.owner === owner);
}

export const GET = handler('student', async (request, session) => {
  const q = new URL(request.url).searchParams;
  const board = q.get('board') === 'env' ? 'env' : 'invent';
  const owner = str(q.get('owner'), 40);
  if (!(await canSee(session, board, owner))) return fail('지금은 볼 수 없는 카드예요.');
  return ok(await listComments(session, board, owner));
});

export const POST = handler('student', async (request, session) => {
  const body = await readJson(request);
  const board = body.board === 'env' ? 'env' : 'invent';
  const owner = str(body.owner, 40);
  const r = await addComment(session, board, owner, str(body.text, COMMENT_MAX + 50), await canSee(session, board, owner));
  if (r.error) return fail(r.error);
  return ok(r);
});

export const DELETE = handler('student', async (request, session) => {
  const body = await readJson(request);
  const r = await deleteComment(session, str(body.id, 40));
  if (r.error) return fail(r.error);
  return ok({});
});
