import { handler, ok, fail, readJson } from '@/lib/server/http';
import { loadProgress, saveProgress } from '@/lib/server/service';

export const dynamic = 'force-dynamic';

export const GET = handler('student', async (request, session) => ok({ data: await loadProgress(session.studentId) }));

export const POST = handler('student', async (request, session) => {
  const body = await readJson(request);
  if (!body.progress || typeof body.progress !== 'object') return fail('진도 내용이 없어요.');
  if (JSON.stringify(body.progress).length > 20000) return fail('진도 내용이 너무 길어요.');
  await saveProgress(session, body.progress);
  return ok();
});
