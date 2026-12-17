import { handler, ok, fail, readJson } from '@/lib/server/http';
import { ENV_UNIT, loadReport, saveReport, validateEnvSheet } from '@/lib/server/service';
import { keepBoardFields } from '@/lib/server/envBoard';
import { envCard } from '@/lib/envCards';

export const dynamic = 'force-dynamic';

// 환경 산성화 조사 활동지 (실험보고서 시트에 단원 'acidbase-env'로 저장, 학생당 1줄)
export const GET = handler('student', async (request, session) => ok({ data: await loadReport(session.studentId, ENV_UNIT) }));

const FIELD_KO = { card: '피해 사례 카드', known: '알고 있는 것', case: '피해 정도', cause: '피해 원인', property: '관련된 산·염기의 성질', impact: '계속되면 예상되는 결과', solution: '해결 방법', source: '출처(자료 2개 이상)' };

export const POST = handler('student', async (request, session) => {
  const body = await readJson(request);
  const sheet = body.sheet;
  const missing = validateEnvSheet(sheet);
  if (missing.length) return fail(`아직 비어 있는 칸이 있어요: ${missing.map((k) => FIELD_KO[k]).join(', ')}`);
  const clean = { card: sheet.card, topic: envCard(sheet.card).topic };
  ['known', 'case', 'cause', 'property', 'impact', 'solution', 'source'].forEach((k) => (clean[k] = String(sheet[k]).trim()));
  clean.learned = String(sheet.learned || '').trim().slice(0, 2000); // 생각 나누기 (선택)
  clean.savedAt = new Date().toISOString();
  await keepBoardFields(session.studentId, clean); // 공유보드 공개·숨김·그림은 그대로
  const message = await saveReport(session, ENV_UNIT, clean);
  return ok({ message: message.replace('보고서', '조사 활동지') });
});
