import { handler, ok, fail, readJson, str } from '@/lib/server/http';
import { setSession } from '@/lib/server/auth';
import { teacherLogin } from '@/lib/server/service';

export const dynamic = 'force-dynamic';

export const POST = handler(null, async (request) => {
  const body = await readJson(request);
  const teacherId = str(body.teacherId, 50);
  const password = String(body.password || '').slice(0, 100);
  if (!teacherId || !password) return fail('아이디와 비밀번호를 모두 입력해주세요.');

  const teacher = await teacherLogin(teacherId, password);
  if (!teacher) return fail('아이디 또는 비밀번호가 틀렸어요.', 401);

  const user = { role: 'teacher', teacherId: teacher.teacherId, teacherName: teacher.teacherName };
  await setSession(user);
  return ok({ message: '선생님 로그인 성공', user });
});
