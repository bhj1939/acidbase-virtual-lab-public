// 우리 반 공유보드 · 환경 조사 탭
// - 활동지는 지금처럼 '실험보고서' 시트(단원 acidbase-env)에 저장, 공개·숨김·그림 링크만 활동지 내용(JSON)에 함께 적음
// - 칭찬 스티커는 '공유보드_칭찬' 시트를 같이 쓰고 '보드' 칸에 '환경'
// - 카드뉴스 그림은 '환경조사_그림' 시트에 나눠 저장 (발명연구소와 같은 방식)
import { db, nowKST } from './db';
import { ENV_UNIT, getTeacherSettings, isSavedEnvSheet } from './service';
import { CHUNK, ENV_BOARD, MAX_IMAGE_CHARS, STICKERS } from './invent';

const R = { id: 0, name: 1, teacher: 2, unit: 3, json: 4, at: 5, updated: 6 };
const cleanTeacher = (v) => String(v || '').trim();
const parse = (t) => {
  try {
    return t ? JSON.parse(t) : null;
  } catch {
    return null;
  }
};

async function envRow(studentId) {
  const rows = await db.rows('reports');
  return rows.find((r) => r.values[R.id] === studentId && r.values[R.unit] === ENV_UNIT) || null;
}

async function writeJson(row, data) {
  await db.update('reports', row.rowNumber, R.json, [JSON.stringify(data)]);
}

// 활동지를 다시 저장해도 공개·숨김·그림은 그대로 남김
export async function keepBoardFields(studentId, clean) {
  const row = await envRow(studentId);
  const old = row ? parse(row.values[R.json]) || {} : {};
  ['shared', 'hidden', 'image'].forEach((k) => old[k] !== undefined && (clean[k] = old[k]));
  return clean;
}

export async function setEnvShared(student, shared) {
  const row = await envRow(student.studentId);
  const data = row ? parse(row.values[R.json]) : null;
  if (!isSavedEnvSheet(data)) return { error: '조사 활동지를 먼저 저장해야 공유보드에 올릴 수 있어요.' };
  data.shared = Boolean(shared);
  await writeJson(row, data);
  return { shared: data.shared };
}

export async function saveEnvImage(student, dataUrl) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
  if (!m) return { error: 'PNG나 JPG 그림만 올릴 수 있어요.' };
  if (m[2].length > MAX_IMAGE_CHARS) return { error: '그림이 너무 커요. 더 작은 그림을 올려 주세요.' };
  const row = await envRow(student.studentId);
  const data = row ? parse(row.values[R.json]) : null;
  if (!data) return { error: '조사 활동지를 먼저 저장해 주세요.' };
  const chunks = [];
  for (let i = 0; i < m[2].length; i += CHUNK) chunks.push(m[2].slice(i, i + CHUNK));
  while (chunks.length < 8) chunks.push('');
  const now = nowKST();
  const imgs = await db.rows('envImage');
  const img = imgs.find((r) => r.values[0] === student.studentId);
  if (img) await db.update('envImage', img.rowNumber, 1, [now, m[1], ...chunks]);
  else await db.append('envImage', [student.studentId, now, m[1], ...chunks]);
  data.image = `/api/student/env/image?id=${encodeURIComponent(student.studentId)}&v=${Date.now()}`;
  await writeJson(row, data);
  return { link: data.image };
}

export async function loadEnvImage(studentId) {
  const rows = await db.rows('envImage');
  const row = rows.find((r) => r.values[0] === studentId);
  if (!row) return null;
  return { type: row.values[2] || 'image/jpeg', data: Buffer.from(row.values.slice(3).join(''), 'base64') };
}

export async function canSeeEnvImage(session, ownerId) {
  if (session.role === 'student' && session.studentId === ownerId) return true;
  const row = await envRow(ownerId);
  if (!row) return false;
  const teacher = cleanTeacher(row.values[R.teacher]);
  if (session.role === 'teacher') return teacher === session.teacherName;
  const data = parse(row.values[R.json]) || {};
  return teacher === cleanTeacher(session.teacherName) && data.shared === true && !data.hidden;
}

// 카드 목록: 같은 반만. 학생은 공개·숨기지 않은 카드만, 선생님은 숨긴 카드도
export async function listEnvBoard(session) {
  const teacher = cleanTeacher(session.teacherName);
  const settings = await getTeacherSettings(teacher);
  const isTeacher = session.role === 'teacher';
  if (!isTeacher && !settings.boardOpen) return { closed: true, cards: [] };
  const [rows, praise] = await Promise.all([db.rows('reports'), db.rows('inventPraise')]);
  const counts = {};
  const mine = {};
  praise.forEach((p) => {
    const [, owner, by, type, board] = p.values;
    if (board !== ENV_BOARD || !STICKERS.includes(type)) return;
    counts[owner] = counts[owner] || { idea: 0, useful: 0, try: 0 };
    counts[owner][type] += 1;
    if (!isTeacher && by === session.studentId) (mine[owner] = mine[owner] || {})[type] = true;
  });
  const cards = [];
  rows.forEach((r) => {
    if (r.values[R.unit] !== ENV_UNIT || cleanTeacher(r.values[R.teacher]) !== teacher) return;
    const d = parse(r.values[R.json]);
    if (!d || d.shared !== true || (!isTeacher && d.hidden)) return;
    const id = r.values[R.id];
    cards.push({
      owner: id,
      name: isTeacher || settings.boardNames !== 'number' ? r.values[R.name] : id,
      isMine: !isTeacher && id === session.studentId,
      hidden: Boolean(d.hidden),
      savedAt: r.values[R.updated] || r.values[R.at] || '',
      sheet: { card: d.card || '', known: d.known || '', learned: d.learned || '', topic: d.topic, case: d.case, cause: d.cause, property: d.property || '', impact: d.impact, solution: d.solution, source: d.source },
      image: d.image || '',
      stickers: counts[id] || { idea: 0, useful: 0, try: 0 },
      mine: mine[id] || {},
    });
  });
  return { closed: false, cards, names: settings.boardNames };
}

export async function addEnvPraise(session, owner, type) {
  if (!STICKERS.includes(type)) return { error: '없는 스티커예요.' };
  if (owner === session.studentId) return { error: '내 카드에는 스티커를 붙일 수 없어요.' };
  const board = await listEnvBoard(session);
  if (board.closed || !board.cards.some((c) => c.owner === owner)) return { error: '지금은 볼 수 없는 카드예요.' };
  const praise = await db.rows('inventPraise');
  if (praise.some((p) => p.values[1] === owner && p.values[2] === session.studentId && p.values[3] === type && p.values[4] === ENV_BOARD)) return { error: '이미 붙인 스티커예요.' };
  await db.append('inventPraise', [nowKST(), owner, session.studentId, type, ENV_BOARD]);
  return { ok: true };
}

export async function setEnvHidden(teacherName, owner, hidden) {
  const row = await envRow(owner);
  if (!row || cleanTeacher(row.values[R.teacher]) !== cleanTeacher(teacherName)) return { error: '우리 반 카드가 아니에요.' };
  const data = parse(row.values[R.json]) || {};
  data.hidden = Boolean(hidden);
  await writeJson(row, data);
  return { hidden: data.hidden };
}
