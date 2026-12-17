import { NextResponse } from 'next/server';
import { getSession } from './auth';

export function ok(data = {}) {
  return NextResponse.json({ success: true, ...data });
}

export function fail(message, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

export function str(value, max = 100) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

// 라우트 처리기 감싸기: 로그인 역할 확인 + 오류를 한국어 메시지로
export function handler(role, fn) {
  return async (request, ctx) => {
    try {
      let session = null;
      if (role) {
        session = await getSession();
        if (!session || session.role !== role) {
          return fail(role === 'teacher' ? '선생님 로그인이 필요해요.' : '학생 로그인이 필요해요.', 401);
        }
      }
      return await fn(request, session, ctx);
    } catch (error) {
      console.error(error);
      return fail('서버 오류가 발생했어요: ' + (error && error.message ? error.message : '알 수 없는 오류'), 500);
    }
  };
}
