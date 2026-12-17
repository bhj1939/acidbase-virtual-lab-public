import { NextResponse } from 'next/server';
import { getSession } from '@/lib/server/auth';
import { handler, ok, fail, readJson } from '@/lib/server/http';
import { canSeeSketch, loadSketch, saveSketch } from '@/lib/server/invent';

export const dynamic = 'force-dynamic';

// 발명품 스케치 올리기 (사진 또는 화면에 그린 그림을 줄여서 data URL로 보냄)
export const POST = handler('student', async (request, session) => {
  const body = await readJson(request);
  const r = await saveSketch(session, body.image);
  if (r.error) return fail(r.error);
  return ok({ link: r.link, message: '스케치를 저장했어요.' });
});

// 스케치 보기: 본인 · 담당 선생님만 (공유보드에는 보이지 않음)
export async function GET(request) {
  const session = await getSession();
  if (!session) return fail('로그인이 필요해요.', 401);
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!id || !(await canSeeSketch(session, id))) return fail('볼 수 없는 그림이에요.', 403);
  const img = await loadSketch(id);
  if (!img) return fail('그림이 없어요.', 404);
  return new NextResponse(img.data, { headers: { 'Content-Type': img.type, 'Cache-Control': 'private, max-age=300' } });
}
