import { handler, ok, fail } from '@/lib/server/http';
import { teacherRecord } from '@/lib/server/invent';

export const dynamic = 'force-dynamic';

// 선생님: 한 학생의 발명 기록 (생각·AI 피드백 기록 포함)
export const GET = handler('teacher', async (request, session) => {
  const id = new URL(request.url).searchParams.get('id') || '';
  const data = await teacherRecord(session.teacherName, id);
  if (!data) return fail('기록이 없어요.', 404);
  return ok({ data });
});
