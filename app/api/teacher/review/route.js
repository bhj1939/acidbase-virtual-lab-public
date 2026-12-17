import { handler, ok, fail, readJson, str } from '@/lib/server/http';
import { ENV_UNIT, REVIEW_STATUS, UNIT, getReviews, getStudentList, saveReview } from '@/lib/server/service';

export const dynamic = 'force-dynamic';

// [추가] 선생님 검토·피드백 조회
export const GET = handler('teacher', async (request, session) => ok({ data: await getReviews(session.teacherName) }));

// 검토 완료 + 피드백 저장 (내 학생에게만)
export const POST = handler('teacher', async (request, session) => {
  const body = await readJson(request);
  const studentId = str(body.studentId, 30);
  const unit = body.unit === 'env' ? ENV_UNIT : UNIT;
  const status = REVIEW_STATUS.includes(body.status) ? body.status : 'reviewed';
  const feedback = str(body.feedback, 1500);
  if (!studentId) return fail('학생을 선택해 주세요.');
  const mine = await getStudentList(session.teacherName);
  if (!mine.some((s) => s.studentId === studentId)) return fail('담당 학생이 아니에요.', 403);
  const data = await saveReview(session.teacherName, studentId, unit, status, feedback);
  return ok({ message: '검토 결과를 저장했어요.', data });
});
