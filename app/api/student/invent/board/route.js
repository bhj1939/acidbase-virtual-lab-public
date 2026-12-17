import { handler, ok } from '@/lib/server/http';
import { listBoard } from '@/lib/server/invent';
import { listEnvBoard } from '@/lib/server/envBoard';
import { commentCounts } from '@/lib/server/boardComments';
import { getTeacherSettings } from '@/lib/server/service';

export const dynamic = 'force-dynamic';

// 우리 반 공유보드 (같은 담당 선생님 반만, AI 피드백은 빼고) · ?board=env 이면 환경 조사 탭
export const GET = handler('student', async (request, session) => {
  const env = new URL(request.url).searchParams.get('board') === 'env';
  const list = await (env ? listEnvBoard(session) : listBoard(session));
  // 카드별 댓글 수 (선생님이 댓글을 끄면 보내지 않음)
  const { boardComments } = await getTeacherSettings(session.teacherName);
  if (!list.closed && boardComments) {
    const counts = await commentCounts(session.teacherName, env ? 'env' : 'invent');
    list.cards = list.cards.map((c) => ({ ...c, comments: counts[c.owner] || 0 }));
  }
  return ok({ ...list, comments: boardComments });
});
