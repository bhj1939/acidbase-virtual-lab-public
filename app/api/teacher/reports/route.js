import { handler, ok } from '@/lib/server/http';
import { ENV_UNIT, UNIT, getAllReports } from '@/lib/server/service';

export const dynamic = 'force-dynamic';

// ?unit=env → 환경 산성화 조사 활동지
export const GET = handler('teacher', async (request, session) => {
  const unit = new URL(request.url).searchParams.get('unit') === 'env' ? ENV_UNIT : UNIT;
  return ok({ data: await getAllReports(session.teacherName, unit) });
});
