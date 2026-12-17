// 기존 GAS(Code.gs) 함수들을 그대로 옮긴 업무 로직
import { ENV_CARD_IDS, countSources } from '../envCards';
import { db, nowKST } from './db';

export const UNIT = 'acidbase';
export const ENV_UNIT = 'acidbase-env'; // 환경 산성화 조사 활동지 (같은 시트, 단원 이름만 다름)
export const ENV_TOPICS = ['acidRain', 'ocean', 'soil'];
export const DEFAULT_SETTINGS = {
  passRate: 50,
  videos: { intro: '', concept: '', lab: '', life: '', env: '' },
  padletUrl: '',
  envLinks: { acidRain: [], ocean: [], soil: [] },
  canvaUrl: '', // [추가] 발명연구소: 선생님이 정한 캔바 템플릿 링크
  envCanvaUrl: '', // [추가] 환경 조사: 카드뉴스 캔바 템플릿 링크 (사본을 만들어 내용만 입력)
  boardOpen: true, // 우리 반 공유보드 전체 공개
  boardNames: 'name', // 공유보드 이름 표시: name(이름) / number(번호만)
  boardComments: true, // [추가] 공유보드 댓글 켜기·끄기
  reportMode: 'full', // 실험 보고서: full(6단계) / short(관찰 결과 + 결론)
};

// http(s) 주소만 허용 (선생님이 넣은 주소만 쓰고, 앱이 주소를 만들지 않음)
export function cleanUrl(value) {
  const v = String(value || '').trim();
  if (!/^https?:\/\/[^\s]+$/i.test(v)) return '';
  try {
    return new URL(v).toString().slice(0, 500);
  } catch {
    return '';
  }
}

// 보고서 필수 항목 (실험명·탐구 문제·과정·관찰·해석·결론)
export const INQUIRY_FIELDS = ['title', 'purpose', 'procedure', 'observation', 'interpretation', 'conclusion'];
export const SHORT_FIELDS = ['observation', 'conclusion'];
export function validateInquiry(inquiry, mode = 'full') {
  const fields = mode === 'short' ? SHORT_FIELDS : INQUIRY_FIELDS;
  if (!inquiry || typeof inquiry !== 'object') return fields;
  return fields.filter((k) => typeof inquiry[k] !== 'string' || inquiry[k].trim().length < 2 || inquiry[k].length > 3000);
}

export const ENV_FIELDS = ['topic', 'case', 'cause', 'impact', 'solution', 'source'];
// 실험관찰 16쪽 흐름: 카드 고르기(card) → 알고 있는 것(known) → 조사 5칸 + 출처(자료 2개 이상) → 새롭게 알게 된 것(learned, 선택)
// case: 피해 정도 · cause: 피해 원인 · property: 관련된 산·염기의 성질(1차시와 잇기) · impact: 계속되면 예상되는 결과 · solution: 해결 방법 (기존 열 이름 그대로)
export const ENV_REQUIRED = ['card', 'known', 'case', 'cause', 'property', 'impact', 'solution', 'source'];
export function validateEnvSheet(sheet) {
  if (!sheet || typeof sheet !== 'object') return ENV_REQUIRED;
  return ENV_REQUIRED.filter((k) => {
    const v = sheet[k];
    if (k === 'card') return !ENV_CARD_IDS.includes(v);
    if (typeof v !== 'string' || v.trim().length < 2 || v.length > 2000) return true;
    return k === 'source' && countSources(v) < 1;
  });
}

// 저장된 활동지인지: 새 형식(카드) 또는 예전 형식(주제 + 5칸) — 예전에 저장한 활동지도 공유보드에 그대로 둠
export function isSavedEnvSheet(data) {
  if (!data || typeof data !== 'object') return false;
  if (!validateEnvSheet(data).length) return true;
  return ENV_TOPICS.includes(data.topic) && ['case', 'cause', 'impact', 'solution', 'source'].every((k) => typeof data[k] === 'string' && data[k].trim().length >= 2);
}

function parseJson(text, fallback) {
  try {
    return text ? JSON.parse(text) : fallback;
  } catch {
    return fallback;
  }
}

// ==================== 선생님 ====================
export async function getTeacherList() {
  const rows = await db.rows('teachers');
  return rows.map((r) => r.values[2]).filter(Boolean);
}

export async function teacherLogin(teacherId, password) {
  const rows = await db.rows('teachers');
  const row = rows.find((r) => r.values[0] === teacherId && r.values[1] === password);
  return row ? { teacherId, teacherName: row.values[2] } : null;
}

// ==================== 학생 로그인/등록 ====================
export async function studentLogin(studentId, studentName, teacherName) {
  const rows = await db.rows('students');
  const row = rows.find((r) => r.values[0] === studentId);
  if (row) {
    if (row.values[1] !== studentName) return { success: false, message: '이름이 일치하지 않아요. 다시 확인해주세요.' };
    if (row.values[2] !== teacherName) return { success: false, message: '담당 선생님이 일치하지 않아요. 다시 확인해주세요.' };
    return { success: true, message: '로그인 성공' };
  }
  const teachers = await getTeacherList();
  if (!teachers.includes(teacherName)) return { success: false, message: '담당 선생님을 다시 선택해주세요.' };
  await db.append('students', [studentId, studentName, teacherName, nowKST()]);
  return { success: true, message: '새로 등록되었어요! 환영합니다.' };
}

// ==================== 실험보고서 ====================
export async function saveReport(student, unit, reportData) {
  const rows = await db.rows('reports');
  const now = nowKST();
  const json = JSON.stringify(reportData);
  const row = rows.find((r) => r.values[0] === student.studentId && r.values[3] === unit);
  if (row) {
    await db.update('reports', row.rowNumber, 4, [json]);
    await db.update('reports', row.rowNumber, 6, [now]);
    return '보고서가 수정되었어요!';
  }
  await db.append('reports', [student.studentId, student.studentName, student.teacherName, unit, json, now, now]);
  return '보고서가 저장되었어요!';
}

export async function loadReport(studentId, unit) {
  const rows = await db.rows('reports');
  const row = rows.find((r) => r.values[0] === studentId && r.values[3] === unit);
  return row ? parseJson(row.values[4], null) : null;
}

// ==================== 퀴즈 결과 ====================
export async function saveQuizResult(student, unit, score, totalQuestions, wrongItems) {
  const rows = await db.rows('quiz');
  const now = nowKST();
  const wrongText = Array.isArray(wrongItems) ? wrongItems.join(' / ') : '';
  const row = rows.find((r) => r.values[0] === student.studentId && r.values[3] === unit);

  if (row) {
    const attempts = (Number(row.values[8]) || 1) + 1;
    await db.update('quiz', row.rowNumber, 7, [wrongText, attempts, score, now]);
    const best = Number(row.values[4]) || 0;
    if (score > best) {
      await db.update('quiz', row.rowNumber, 4, [score]);
      await db.update('quiz', row.rowNumber, 6, [now]);
      return { attempts, message: '최고 점수가 갱신되었어요! 🎉' };
    }
    return { attempts, message: `결과가 저장되었어요! (최고 점수: ${best}점)` };
  }

  await db.append('quiz', [student.studentId, student.studentName, student.teacherName, unit, score, totalQuestions, now, wrongText, 1, score, now]);
  return { attempts: 1, message: '퀴즈 결과가 저장되었어요!' };
}

// ==================== 학습 진도 ====================
export async function saveProgress(student, progress) {
  const rows = await db.rows('progress');
  const json = JSON.stringify(progress || {});
  const row = rows.find((r) => r.values[0] === student.studentId);
  if (row) {
    await db.update('progress', row.rowNumber, 3, [json, nowKST()]);
  } else {
    await db.append('progress', [student.studentId, student.studentName, student.teacherName, json, nowKST()]);
  }
}

export async function loadProgress(studentId) {
  const rows = await db.rows('progress');
  const row = rows.find((r) => r.values[0] === studentId);
  return row ? parseJson(row.values[3], null) : null;
}

// ==================== 선생님 설정 ====================
export function normalizeSettings(saved) {
  const videos = {};
  Object.keys(DEFAULT_SETTINGS.videos).forEach((k) => {
    const v = String((saved && saved.videos && saved.videos[k]) || '').trim();
    videos[k] = /^https?:\/\//.test(v) ? v.slice(0, 500) : '';
  });
  let passRate = Math.round(Number(saved && saved.passRate));
  if (isNaN(passRate) || passRate < 0 || passRate > 100) passRate = DEFAULT_SETTINGS.passRate;
  const padletUrl = cleanUrl(saved && saved.padletUrl);
  const envLinks = {};
  ENV_TOPICS.forEach((topic) => {
    const list = (saved && saved.envLinks && Array.isArray(saved.envLinks[topic]) ? saved.envLinks[topic] : []);
    envLinks[topic] = list
      .map((l) => ({ title: String((l && l.title) || '').trim().slice(0, 80), url: cleanUrl(l && l.url) }))
      .filter((l) => l.url)
      .slice(0, 8);
  });
  const canvaUrl = cleanUrl(saved && saved.canvaUrl);
  const envCanvaUrl = cleanUrl(saved && saved.envCanvaUrl);
  const boardOpen = !(saved && saved.boardOpen === false);
  const boardNames = saved && saved.boardNames === 'number' ? 'number' : 'name';
  const reportMode = saved && saved.reportMode === 'short' ? 'short' : 'full';
  const boardComments = !(saved && saved.boardComments === false);
  return { passRate, videos, padletUrl, envLinks, canvaUrl, envCanvaUrl, boardOpen, boardNames, reportMode, boardComments };
}

export async function getTeacherSettings(teacherName) {
  const rows = await db.rows('settings');
  const row = rows.find((r) => r.values[0].trim() === String(teacherName || '').trim());
  return normalizeSettings(row ? parseJson(row.values[1], {}) : {});
}

export async function saveTeacherSettings(teacherName, settings) {
  const clean = normalizeSettings(settings);
  const rows = await db.rows('settings');
  const row = rows.find((r) => r.values[0].trim() === teacherName);
  if (row) await db.update('settings', row.rowNumber, 1, [JSON.stringify(clean), nowKST()]);
  else await db.append('settings', [teacherName, JSON.stringify(clean), nowKST()]);
  return clean;
}

// ==================== 선생님용 조회 ====================
export async function getStudentList(teacherName) {
  const [students, progressRows] = await Promise.all([db.rows('students'), db.rows('progress')]);
  const progressMap = {};
  progressRows.forEach((r) => (progressMap[r.values[0]] = parseJson(r.values[3], null)));
  return students
    .filter((r) => r.values[2].trim() === teacherName)
    .map((r) => ({
      studentId: r.values[0],
      studentName: r.values[1],
      registeredAt: r.values[3],
      progress: progressMap[r.values[0]] || null,
    }));
}

export async function getAllReports(teacherName, unit = UNIT) {
  const rows = await db.rows('reports');
  return rows
    .filter((r) => r.values[2].trim() === teacherName && r.values[3] === unit)
    .map((r) => ({
      studentId: r.values[0],
      studentName: r.values[1],
      unit: r.values[3],
      reportData: parseJson(r.values[4], { 내용: r.values[4] }),
      submittedAt: r.values[5],
      updatedAt: r.values[6],
    }));
}

export async function getAllQuizResults(teacherName) {
  const rows = await db.rows('quiz');
  return rows
    .filter((r) => r.values[2].trim() === teacherName && r.values[3] === UNIT)
    .map((r) => ({
      studentId: r.values[0],
      studentName: r.values[1],
      score: Number(r.values[4]) || 0,
      totalQuestions: Number(r.values[5]) || 0,
      submittedAt: r.values[6],
      wrongItems: r.values[7] || '',
      attempts: Number(r.values[8]) || 1,
      latestScore: r.values[9] === '' || r.values[9] === undefined ? Number(r.values[4]) || 0 : Number(r.values[9]),
      latestAt: r.values[10] || r.values[6],
    }));
}

// ==================== [추가] 선생님 검토·피드백 ====================
// 상태: reviewed(검토 완료). 학생이 검토 뒤에 다시 제출하면 화면에서 "검토 대기"로 보임 (제출 시각 > 검토 시각)
export const REVIEW_STATUS = ['reviewed'];

export async function getReviews(teacherName) {
  const rows = await db.rows('reviews');
  return rows
    .filter((r) => r.values[1].trim() === teacherName)
    .map((r) => ({ studentId: r.values[0], unit: r.values[2], status: r.values[3], feedback: r.values[4] || '', reviewedAt: r.values[5] }));
}

export async function getReviewFor(studentId, teacherName, unit = UNIT) {
  const rows = await db.rows('reviews');
  const row = rows.find((r) => r.values[0] === studentId && r.values[1].trim() === String(teacherName || '').trim() && r.values[2] === unit);
  return row ? { status: row.values[3], feedback: row.values[4] || '', reviewedAt: row.values[5] } : null;
}

export async function saveReview(teacherName, studentId, unit, status, feedback) {
  const rows = await db.rows('reviews');
  const now = nowKST();
  const row = rows.find((r) => r.values[0] === studentId && r.values[1].trim() === teacherName && r.values[2] === unit);
  if (row) await db.update('reviews', row.rowNumber, 3, [status, feedback, now]);
  else await db.append('reviews', [studentId, teacherName, unit, status, feedback, now]);
  return { status, feedback, reviewedAt: now };
}
