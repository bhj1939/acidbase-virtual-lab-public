// 우리 반 공유보드 댓글 (발명연구소 카드 · 환경 조사 카드)
// - '공유보드_댓글' 시트에 한 줄씩 쌓음 (기존 시트는 건드리지 않음)
// - 같은 반만 보고 씀. 카드를 만든 학생도 자기 카드에 댓글을 달 수 있음
// - 쓴 학생은 자기 댓글을 지울 수 있고, 선생님은 숨기거나 다시 보이게 할 수 있음
// - AI는 쓰지 않음. 욕설·주소·전화번호는 저장하지 않음
import { db, nowKST } from './db';
import { getTeacherSettings } from './service';
import { ENV_BOARD } from './invent';

const C = { id: 0, at: 1, board: 2, owner: 3, by: 4, byName: 5, teacher: 6, text: 7, state: 8 };
export const COMMENT_MAX = 100;
const PER_CARD_MAX = 10; // 한 학생이 카드 하나에 남길 수 있는 댓글 수
const GAP_MS = 5000; // 연달아 쓰기 막기
const cleanTeacher = (v) => String(v || '').trim();
export const boardKey = (board) => (board === 'env' ? ENV_BOARD : '발명');

// 초등학생 공유보드에서 막을 말 (낱말 사이 숫자·기호는 빼고 찾음. 띄어쓰기는 남겨서 '도시 발전' 같은 말은 걸리지 않게)
// 과학 문장에 흔한 말(죽어 가는 산호, 물고기 새끼, 불이 꺼져요)은 넣지 않음
const BAD = ['씨발', '시발', '씨바', 'ㅅㅂ', 'ㅆㅂ', '병신', 'ㅂㅅ', '븅신', '개새', 'ㅅㄲ', '존나', '졸라', 'ㅈㄴ', '지랄', 'ㅈㄹ', '미친', 'ㅁㅊ', '닥쳐', '죽을래', '바보', '멍청', '찐따', '좆', 'fuck', 'shit', 'bitch'];
export function commentProblem(text) {
  const v = String(text || '').trim();
  if (v.length < 2) return '댓글을 두 글자 이상 써 주세요.';
  if (v.length > COMMENT_MAX) return `댓글은 ${COMMENT_MAX}자까지 쓸 수 있어요.`;
  const flat = v.toLowerCase().replace(/[\p{P}\p{S}0-9]/gu, '');
  if (BAD.some((w) => flat.includes(w))) return '친구가 상처받을 수 있는 말은 쓸 수 없어요. 고운 말로 다시 써 주세요.';
  if (/https?:\/\/|www\.|\.(com|kr|net)\b/i.test(v)) return '댓글에는 인터넷 주소를 쓸 수 없어요.';
  if (/\d{2,4}[-\s.]?\d{3,4}[-\s.]?\d{4}/.test(v) || /\S+@\S+\.\S+/.test(v)) return '전화번호나 이메일 같은 개인 정보는 쓸 수 없어요.';
  return '';
}

function toComment(r, session, names) {
  const v = r.values;
  const isTeacher = session.role === 'teacher';
  return {
    id: v[C.id],
    at: v[C.at],
    name: isTeacher || names !== 'number' ? v[C.byName] : v[C.by],
    byOwner: v[C.by] === v[C.owner],
    isMine: !isTeacher && v[C.by] === session.studentId,
    hidden: v[C.state] === '숨김',
    deleted: v[C.state] === '삭제',
    text: v[C.text],
  };
}

// 카드 하나의 댓글: 학생은 보이는 것만, 선생님은 숨김·삭제도 표시
export async function listComments(session, board, owner) {
  const teacher = cleanTeacher(session.teacherName);
  const settings = await getTeacherSettings(teacher);
  const isTeacher = session.role === 'teacher';
  if (!isTeacher && !settings.boardComments) return { off: true, comments: [] };
  const key = boardKey(board);
  const rows = await db.rows('boardComment');
  const comments = rows
    .filter((r) => r.values[C.board] === key && r.values[C.owner] === owner && cleanTeacher(r.values[C.teacher]) === teacher)
    .filter((r) => isTeacher || !r.values[C.state])
    .map((r) => toComment(r, session, settings.boardNames));
  return { off: !settings.boardComments, comments };
}

// 카드별 보이는 댓글 수 (공유보드 목록에 표시)
export async function commentCounts(teacherName, board) {
  const teacher = cleanTeacher(teacherName);
  const key = boardKey(board);
  const counts = {};
  (await db.rows('boardComment')).forEach((r) => {
    if (r.values[C.board] !== key || r.values[C.state] || cleanTeacher(r.values[C.teacher]) !== teacher) return;
    counts[r.values[C.owner]] = (counts[r.values[C.owner]] || 0) + 1;
  });
  return counts;
}

// 댓글 쓰기: canSee는 그 카드가 지금 이 학생에게 보이는지 (공유보드 목록 기준)
export async function addComment(session, board, owner, text, canSee) {
  const settings = await getTeacherSettings(session.teacherName);
  if (!settings.boardComments) return { error: '지금은 댓글을 쓸 수 없어요.' };
  const problem = commentProblem(text);
  if (problem) return { error: problem };
  if (!canSee) return { error: '지금은 볼 수 없는 카드예요.' };
  const key = boardKey(board);
  const rows = await db.rows('boardComment');
  const mine = rows.filter((r) => r.values[C.by] === session.studentId);
  if (mine.filter((r) => r.values[C.board] === key && r.values[C.owner] === owner && r.values[C.state] !== '삭제').length >= PER_CARD_MAX) {
    return { error: `카드 하나에는 댓글을 ${PER_CARD_MAX}개까지 쓸 수 있어요.` };
  }
  const last = mine.reduce((m, r) => Math.max(m, parseInt(String(r.values[C.id]).split('-')[0], 36) || 0), 0);
  if (Date.now() - last < GAP_MS) return { error: '조금 있다가 다시 써 주세요.' };
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const values = [id, nowKST(), key, owner, session.studentId, session.studentName || '', cleanTeacher(session.teacherName), String(text).trim(), ''];
  await db.append('boardComment', values);
  return { comment: toComment({ values }, session, settings.boardNames) };
}

// 쓴 학생: 내 댓글 지우기
export async function deleteComment(session, id) {
  const row = (await db.rows('boardComment')).find((r) => r.values[C.id] === id);
  if (!row || row.values[C.by] !== session.studentId) return { error: '내가 쓴 댓글만 지울 수 있어요.' };
  await db.update('boardComment', row.rowNumber, C.state, ['삭제']);
  return { ok: true };
}

// 선생님: 댓글 숨기기 / 다시 보이기 (학생이 지운 댓글은 그대로)
export async function setCommentHidden(teacherName, id, hidden) {
  const row = (await db.rows('boardComment')).find((r) => r.values[C.id] === id);
  if (!row || cleanTeacher(row.values[C.teacher]) !== cleanTeacher(teacherName)) return { error: '우리 반 댓글이 아니에요.' };
  if (row.values[C.state] === '삭제') return { error: '학생이 지운 댓글이에요.' };
  await db.update('boardComment', row.rowNumber, C.state, [hidden ? '숨김' : '']);
  return { hidden: Boolean(hidden) };
}

// 선생님: 우리 반 댓글 전체 (최근 것부터)
export async function teacherComments(teacherName) {
  const teacher = cleanTeacher(teacherName);
  const [rows, students] = await Promise.all([db.rows('boardComment'), db.rows('students')]);
  const nameOf = Object.fromEntries(students.map((s) => [s.values[0], s.values[1]]));
  return rows
    .filter((r) => cleanTeacher(r.values[C.teacher]) === teacher)
    .map((r) => ({
      ...toComment(r, { role: 'teacher' }, 'name'),
      board: r.values[C.board] === ENV_BOARD ? 'env' : 'invent',
      owner: r.values[C.owner],
      ownerName: nameOf[r.values[C.owner]] || r.values[C.owner],
      by: r.values[C.by],
    }))
    .reverse();
}
