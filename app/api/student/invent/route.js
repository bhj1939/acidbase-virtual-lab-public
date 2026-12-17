import { handler, ok, fail, readJson, str } from '@/lib/server/http';
import { loadInvent, saveNote } from '@/lib/server/invent';

export const dynamic = 'force-dynamic';

// 과냥이의 발명연구소: 내 기록 불러오기 / 연구 노트 저장
export const GET = handler('student', async (request, session) => ok({ data: await loadInvent(session.studentId) }));

export const POST = handler('student', async (request, session) => {
  const body = await readJson(request);
  const note = { problem: str(body.problem, 120), find: str(body.find, 120), indicator: str(body.indicator, 120), pick: ['learned', 'imagine'].includes(body.pick) ? body.pick : '' };
  if (!note.problem && !note.find && !note.indicator) return fail('저장할 내용이 없어요.');
  await saveNote(session, note, null);
  return ok({ message: '연구 노트를 저장했어요.' });
});
