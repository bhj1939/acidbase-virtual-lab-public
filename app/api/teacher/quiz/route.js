import { handler, ok } from '@/lib/server/http';
import { getAllQuizResults } from '@/lib/server/service';

export const dynamic = 'force-dynamic';

export const GET = handler('teacher', async (request, session) => ok({ data: await getAllQuizResults(session.teacherName) }));
