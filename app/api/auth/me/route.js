import { handler, ok } from '@/lib/server/http';
import { getSession, clearSession } from '@/lib/server/auth';
import { storageMode } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

export const GET = handler(null, async () => {
  const session = await getSession();
  const user = session ? { ...session, exp: undefined } : null;
  return ok({ user, storageMode });
});

// 로그아웃
export const DELETE = handler(null, async () => {
  await clearSession();
  return ok();
});
