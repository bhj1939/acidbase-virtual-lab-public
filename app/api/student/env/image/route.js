import { NextResponse } from 'next/server';
import { getSession } from '@/lib/server/auth';
import { handler, ok, fail, readJson } from '@/lib/server/http';
import { canSeeEnvImage, loadEnvImage, saveEnvImage } from '@/lib/server/envBoard';

export const dynamic = 'force-dynamic';

// 환경 조사 카드뉴스 그림 올리기 (화면에서 줄인 그림을 data URL로 보냄)
export const POST = handler('student', async (request, session) => {
  const body = await readJson(request);
  const r = await saveEnvImage(session, body.image);
  if (r.error) return fail(r.error);
  return ok({ link: r.link, message: '그림을 올렸어요.' });
});

// 그림 보기: 본인 · 담당 선생님 · (공개된 카드는) 같은 반 학생만
export async function GET(request) {
  const session = await getSession();
  if (!session) return fail('로그인이 필요해요.', 401);
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!id || !(await canSeeEnvImage(session, id))) return fail('볼 수 없는 그림이에요.', 403);
  const img = await loadEnvImage(id);
  if (!img) return fail('그림이 없어요.', 404);
  return new NextResponse(img.data, { headers: { 'Content-Type': img.type, 'Cache-Control': 'private, max-age=300' } });
}
