import { handler, ok, fail, readJson, str } from '@/lib/server/http';
import { setCommentHidden, teacherComments } from '@/lib/server/boardComments';

export const dynamic = 'force-dynamic';

// 선생님: 우리 반 공유보드 댓글 전체 보기 · 숨기기 / 다시 보이기
export const GET = handler('teacher', async (request, session) => ok({ comments: await teacherComments(session.teacherName) }));

export const POST = handler('teacher', async (request, session) => {
  const body = await readJson(request);
  const r = await setCommentHidden(session.teacherName, str(body.id, 40), Boolean(body.hidden));
  if (r.error) return fail(r.error);
  return ok(r);
});
