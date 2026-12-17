// 데이터 저장소: Google Sheets (운영) / 로컬 JSON (개발)
// 시트 이름과 열 순서는 기존 GAS 버전과 똑같이 유지해서, 쓰던 스프레드시트를 그대로 연결할 수 있다.
import fs from 'fs';
import path from 'path';

export const SHEETS = {
  teachers: { title: '선생님목록', header: ['아이디', '비밀번호', '이름'] },
  students: { title: '학생목록', header: ['학번', '이름', '담당선생님', '등록일시'] },
  reports: { title: '실험보고서', header: ['학번', '이름', '담당선생님', '단원', '보고서내용', '제출일시', '수정일시'] },
  quiz: {
    title: '퀴즈결과',
    header: ['학번', '이름', '담당선생님', '단원', '점수', '총문제수', '제출일시', '오답문항', '시도횟수', '최근점수', '최근제출일시'],
  },
  progress: { title: '학습진도', header: ['학번', '이름', '담당선생님', '진도내용', '수정일시'] },
  settings: { title: '설정', header: ['담당선생님', '설정내용', '수정일시'] },
  // [추가] 선생님 검토·피드백 (기존 시트는 그대로 두고 새 시트에 따로 저장)
  reviews: { title: '보고서검토', header: ['학번', '담당선생님', '단원', '상태', '피드백', '검토일시'] },
  // [추가] 과냥이의 발명연구소: 학생당 1줄 (학번으로 찾음). 생각·AI 피드백은 물어볼 때마다 기록에 쌓임
  invent: {
    title: '발명연구소',
    header: [
      '학번', '저장 시각', '학생 이름', '담당 교사', '문제 상황', '처음 생각(찾을 것/지시약)', '고친 생각', 'AI 피드백 기록',
      '발명품 이름', '생김새', '누가 어디에서', '쓰는 방법', '색 변화 표', '지시약 종류', '주는 도움', '주의할 점',
      'AI가 만든 캔바 프롬프트', '학생이 고친 최종 프롬프트', '그림 이미지 링크', '공유보드 공개 여부', '교사 숨김 여부',
      '이용할 지시약', '판단 방법',
    ],
  },
  inventPraise: { title: '공유보드_칭찬', header: ['시각', '카드 주인', '누른 학생', '스티커 종류', '보드'] }, // 보드: 빈칸·발명 = 발명연구소, 환경 = 환경 조사
  // [추가] 공유보드 댓글: 한 줄에 댓글 하나. 상태: 빈칸 = 보임, 숨김 = 선생님이 숨김, 삭제 = 쓴 학생이 지움
  boardComment: { title: '공유보드_댓글', header: ['댓글 번호', '시각', '보드', '카드 주인', '쓴 학생', '쓴 학생 이름', '담당 교사', '내용', '상태'] },
  // 발명품 그림: 공유 드라이브가 준비되기 전까지 줄인 그림을 시트 칸 여러 개에 나눠 저장 (칸 하나 최대 5만 자)
  // 가상실험실 '내가 궁금한 용액': 학생 예상 + AI봇 과냥이 답 (질문할 때마다 한 줄)
  curious: { title: '궁금한 용액', header: ['시각', '학번', '이름', '담당 교사', '궁금한 용액', '내 예상', '과냥이 답', '근거', '확실한 정도', '설명'] },
  // 환경 조사 카드뉴스 그림 (발명연구소_그림과 같은 방식)
  envImage: { title: '환경조사_그림', header: ['학번', '저장 시각', '형식', '조각1', '조각2', '조각3', '조각4', '조각5', '조각6', '조각7', '조각8'] },
  // 발명품 스케치 (학생이 그리거나 사진으로 올린 그림, 본인·선생님만 봄)
  inventSketch: { title: '발명연구소_스케치', header: ['학번', '저장 시각', '형식', '조각1', '조각2', '조각3', '조각4', '조각5', '조각6', '조각7', '조각8'] },
  inventImage: { title: '발명연구소_그림', header: ['학번', '저장 시각', '형식', '조각1', '조각2', '조각3', '조각4', '조각5', '조각6', '조각7', '조각8'] },
};

export function nowKST() {
  return new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' });
}

function colLetter(index) {
  let n = index + 1;
  let s = '';
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

const useSheets = Boolean(
  process.env.GOOGLE_SHEETS_SPREADSHEET_ID && process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY
);

export const storageMode = useSheets ? 'google-sheets' : 'local-dev';

// ==================== Google Sheets ====================
let sheetsClientPromise = null;
let ensurePromise = null;

async function getSheetsClient() {
  if (!sheetsClientPromise) {
    sheetsClientPromise = (async () => {
      const { sheets } = await import('@googleapis/sheets');
      const { JWT } = await import('google-auth-library');
      const auth = new JWT({
        email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        scopes: ['https://www.googleapis.com/auth/spreadsheets'],
      });
      return sheets({ version: 'v4', auth });
    })();
  }
  return sheetsClientPromise;
}

function quoted(title) {
  return `'${title.replace(/'/g, "''")}'`;
}

async function ensureSheets() {
  if (!ensurePromise) {
    ensurePromise = (async () => {
      const api = await getSheetsClient();
      const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
      const meta = await api.spreadsheets.get({ spreadsheetId, fields: 'sheets.properties.title' });
      const existing = new Set((meta.data.sheets || []).map((s) => s.properties.title));
      const missing = Object.values(SHEETS).filter((s) => !existing.has(s.title));

      if (missing.length) {
        await api.spreadsheets.batchUpdate({
          spreadsheetId,
          requestBody: { requests: missing.map((s) => ({ addSheet: { properties: { title: s.title } } })) },
        });
      }

      // 머리글 확인 (퀴즈결과처럼 기존 시트에 열이 추가된 경우 머리글만 늘림)
      const headerRanges = Object.values(SHEETS).map((s) => `${quoted(s.title)}!1:1`);
      const headers = await api.spreadsheets.values.batchGet({ spreadsheetId, ranges: headerRanges });
      const updates = [];
      Object.values(SHEETS).forEach((s, i) => {
        const row = (headers.data.valueRanges[i].values || [])[0] || [];
        if (row.length < s.header.length) {
          updates.push({ range: `${quoted(s.title)}!A1:${colLetter(s.header.length - 1)}1`, values: [s.header] });
        }
      });
      if (updates.length) {
        await api.spreadsheets.values.batchUpdate({
          spreadsheetId,
          requestBody: { valueInputOption: 'RAW', data: updates },
        });
      }

      // 선생님 계정이 하나도 없으면 기본 관리자 추가 (GAS 버전과 동일)
      const t = await api.spreadsheets.values.get({ spreadsheetId, range: `${quoted(SHEETS.teachers.title)}!A2:C` });
      if (!(t.data.values || []).length) {
        await api.spreadsheets.values.append({
          spreadsheetId,
          range: `${quoted(SHEETS.teachers.title)}!A1`,
          valueInputOption: 'RAW',
          requestBody: { values: [['admin', '1234', '관리자']] },
        });
      }
    })().catch((e) => {
      ensurePromise = null;
      throw e;
    });
  }
  return ensurePromise;
}

const sheetsStore = {
  async rows(key) {
    await ensureSheets();
    const api = await getSheetsClient();
    const s = SHEETS[key];
    const res = await api.spreadsheets.values.get({
      spreadsheetId: process.env.GOOGLE_SHEETS_SPREADSHEET_ID,
      range: `${quoted(s.title)}!A2:${colLetter(s.header.length - 1)}`,
      valueRenderOption: 'FORMATTED_VALUE',
    });
    return (res.data.values || []).map((values, i) => ({ rowNumber: i + 2, values: values.map((v) => (v == null ? '' : String(v))) }));
  },
  async append(key, values) {
    await ensureSheets();
    const api = await getSheetsClient();
    await api.spreadsheets.values.append({
      spreadsheetId: process.env.GOOGLE_SHEETS_SPREADSHEET_ID,
      range: `${quoted(SHEETS[key].title)}!A1`,
      valueInputOption: 'RAW',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values: [values] },
    });
  },
  async update(key, rowNumber, startCol, values) {
    await ensureSheets();
    const api = await getSheetsClient();
    const range = `${quoted(SHEETS[key].title)}!${colLetter(startCol)}${rowNumber}:${colLetter(startCol + values.length - 1)}${rowNumber}`;
    await api.spreadsheets.values.update({
      spreadsheetId: process.env.GOOGLE_SHEETS_SPREADSHEET_ID,
      range,
      valueInputOption: 'RAW',
      requestBody: { values: [values] },
    });
  },
};

// ==================== 로컬 개발용 저장소 ====================
const DEV_FILE = path.join(process.cwd(), '.data', 'dev-db.json');
let devMemory = null;

function devLoad() {
  if (devMemory) return devMemory;
  try {
    devMemory = JSON.parse(fs.readFileSync(DEV_FILE, 'utf8'));
  } catch {
    devMemory = {};
  }
  Object.keys(SHEETS).forEach((k) => {
    if (!Array.isArray(devMemory[k])) devMemory[k] = [];
  });
  if (!devMemory.teachers.length) devMemory.teachers.push(['admin', '1234', '관리자']);
  return devMemory;
}

function devSave() {
  try {
    fs.mkdirSync(path.dirname(DEV_FILE), { recursive: true });
    fs.writeFileSync(DEV_FILE, JSON.stringify(devMemory, null, 2));
  } catch {
    // 읽기 전용 환경에서는 메모리에만 보관
  }
}

const devStore = {
  async rows(key) {
    return devLoad()[key].map((values, i) => ({ rowNumber: i + 2, values: values.map((v) => (v == null ? '' : String(v))) }));
  },
  async append(key, values) {
    devLoad()[key].push(values.map((v) => (v == null ? '' : String(v))));
    devSave();
  },
  async update(key, rowNumber, startCol, values) {
    const row = devLoad()[key][rowNumber - 2];
    values.forEach((v, i) => (row[startCol + i] = v == null ? '' : String(v)));
    devSave();
  },
};

export const db = useSheets ? sheetsStore : devStore;
