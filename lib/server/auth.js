// 서명된 쿠키 세션 (서버리스라 서버 메모리에 세션을 둘 수 없어서 HMAC 서명 토큰을 씀)
import crypto from 'crypto';
import { cookies } from 'next/headers';

const COOKIE = 'abl_session';
const MAX_AGE_SEC = 12 * 60 * 60;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET 환경 변수가 설정되지 않았어요.');
  }
  return 'dev-only-secret';
}

function sign(payload) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + MAX_AGE_SEC * 1000 })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verify(token) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig) return null;
  const expected = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    return payload.exp > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

export async function getSession() {
  const store = await cookies();
  return verify(store.get(COOKIE)?.value);
}

export async function setSession(payload) {
  const store = await cookies();
  store.set(COOKIE, sign(payload), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE_SEC,
  });
}

export async function clearSession() {
  const store = await cookies();
  store.delete(COOKIE);
}
