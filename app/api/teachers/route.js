import { handler, ok } from '@/lib/server/http';
import { getTeacherList } from '@/lib/server/service';

export const dynamic = 'force-dynamic';

// 학생 로그인 화면용: 선생님 이름만 공개
export const GET = handler(null, async () => ok({ data: await getTeacherList() }));
