import { handler, ok, fail, readJson } from '@/lib/server/http';
import { getSession } from '@/lib/server/auth';
import { getTeacherSettings, saveTeacherSettings } from '@/lib/server/service';

export const dynamic = 'force-dynamic';

// 학생: 담당 선생님 설정 / 선생님: 내 설정
export const GET = handler(null, async () => {
  const session = await getSession();
  if (!session) return fail('로그인이 필요해요.', 401);
  return ok({ data: await getTeacherSettings(session.teacherName) });
});

export const POST = handler('teacher', async (request, session) => {
  const body = await readJson(request);
  const data = await saveTeacherSettings(session.teacherName, body.settings || {});
  return ok({ message: '설정이 저장되었어요!', data });
});
