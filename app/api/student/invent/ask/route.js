import { handler, ok, fail, readJson, str } from '@/lib/server/http';
import { allowRequest } from '@/lib/server/chat';
import { askResearcher, saveNote } from '@/lib/server/invent';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

// 과냥이 박사에게 물어보기: 세 칸을 모두 쓴 뒤에만. 생각과 피드백은 기록에 순서대로 쌓임
export const POST = handler('student', async (request, session) => {
  const body = await readJson(request);
  const note = { problem: str(body.problem, 120), find: str(body.find, 120), indicator: str(body.indicator, 120), pick: ['learned', 'imagine'].includes(body.pick) ? body.pick : '' };
  if (note.problem.length < 2 || note.find.length < 2 || note.indicator.length < 2) return fail('세 칸을 모두 써야 물어볼 수 있어요.');
  if (!allowRequest(session.studentId)) return fail('조금 천천히 물어봐 주세요. 잠시 후 다시 해 봐요!', 429);
  const lang = ['ko', 'en', 'vi', 'zh'].includes(body.lang) ? body.lang : 'ko';
  const { feedback, reason } = await askResearcher(note, lang);
  const history = await saveNote(session, note, feedback);
  return ok({ feedback, reason, history });
});
