import { handler, ok, fail, readJson } from '@/lib/server/http';
import { getReviewFor, getTeacherSettings, loadReport, saveReport, validateInquiry, UNIT } from '@/lib/server/service';

export const dynamic = 'force-dynamic';

// 보고서 + (있으면) 선생님 검토·피드백
export const GET = handler('student', async (request, session) => {
  const [data, review] = await Promise.all([loadReport(session.studentId, UNIT), getReviewFor(session.studentId, session.teacherName, UNIT)]);
  return ok({ data, review });
});

const FIELD_KO = { title: '실험명', purpose: '탐구 문제', procedure: '실험 과정', observation: '관찰 결과', interpretation: '결과 해석', conclusion: '결론' };

export const POST = handler('student', async (request, session) => {
  const body = await readJson(request);
  const reportData = body.reportData;
  if (!reportData || typeof reportData !== 'object') return fail('보고서 내용이 없어요.');
  if (JSON.stringify(reportData).length > 40000) return fail('보고서 내용이 너무 길어요.');
  const { reportMode } = await getTeacherSettings(session.teacherName);
  const missing = validateInquiry(reportData.inquiry, reportMode);
  if (missing.length) {
    return missingResponse(missing);
  }
  const message = await saveReport(session, UNIT, reportData);
  return ok({ message });
});

function missingResponse(missing) {
  const res = fail(`아직 비어 있는 칸이 있어요: ${missing.map((k) => FIELD_KO[k]).join(', ')}`);
  res.headers.set('x-missing', missing.join(','));
  return res;
}
