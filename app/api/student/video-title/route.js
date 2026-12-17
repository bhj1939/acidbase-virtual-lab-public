import { handler, ok, fail } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

// 유튜브 영상 제목 (영상 칸에 '선생님이 준비한 영상' 대신 실제 제목을 보여 주려고)
// - 유튜브 oEmbed(키 필요 없음)로 서버에서 가져오고, 서버가 켜져 있는 동안 기억해 둠
const cache = new Map();

export const GET = handler('student', async (request) => {
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return fail('영상 주소가 올바르지 않아요.');
  if (cache.has(id)) return ok({ title: cache.get(id) });
  let title = '';
  try {
    const r = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`, { signal: AbortSignal.timeout(5000) });
    if (r.ok) title = String((await r.json()).title || '').slice(0, 200);
  } catch {
    title = '';
  }
  if (title) cache.set(id, title);
  return ok({ title });
});
