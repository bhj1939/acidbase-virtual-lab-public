import { handler, ok, fail, readJson, str } from '@/lib/server/http';
import { setSession } from '@/lib/server/auth';
import { studentLogin } from '@/lib/server/service';

export const dynamic = 'force-dynamic';

export const POST = handler(null, async (request) => {
  const body = await readJson(request);
  const studentId = str(body.studentId, 20);
  const studentName = str(body.studentName, 30);
  const teacherName = str(body.teacherName, 30);

  if (!studentId || !studentName) return fail('학번과 이름을 모두 입력해주세요.');
  if (!teacherName) return fail('담당 선생님을 선택해주세요.');

  const result = await studentLogin(studentId, studentName, teacherName);
  if (!result.success) return fail(result.message);

  const user = { role: 'student', studentId, studentName, teacherName };
  await setSession(user);
  return ok({ message: result.message, user });
});
