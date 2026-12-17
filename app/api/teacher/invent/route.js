import { handler, ok } from '@/lib/server/http';
import { boardStats, listBoard } from '@/lib/server/invent';
import { listEnvBoard } from '@/lib/server/envBoard';

export const dynamic = 'force-dynamic';

// 선생님: 공유보드 카드(숨긴 카드 포함) + 학생별 칭찬 스티커 + 환경 조사 카드
export const GET = handler('teacher', async (request, session) => {
  const [board, stats, env] = await Promise.all([listBoard(session), boardStats(session.teacherName), listEnvBoard(session)]);
  return ok({ cards: board.cards, stats, envCards: env.cards });
});
