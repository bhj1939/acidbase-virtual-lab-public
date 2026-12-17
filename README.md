# 🧪 산과 염기 가상 실험실 (Next.js + Google Sheets)

초등학교 6학년 과학 **산과 염기** 단원 가상 실험실입니다.
기존 GAS(Apps Script) 버전의 내용을 그대로 옮기고, 수업 피드백을 반영해 Vercel에서 돌아가도록 다시 만들었습니다.

> 이 앱을 바탕으로 다른 단원 앱을 만들 때 쓰는 프롬프트는 [프롬프트_모음.md](프롬프트_모음.md)에 있습니다. 프롬프트 1부터 차례로 Claude Code에 넣고, [ ] 안만 내 단원에 맞게 바꿔 쓰세요.

## 화면 구성 (차시 흐름)

| 단계 | 내용 |
|---|---|
| 1. 🎬 동기유발 | 생활 속 문제 상황(물때·생선 비린내) → 영상 → 탐구 문제·내 생각 열기 |
| 2. 📖 개념 탐색 | 산성 / 염기성 / 지시약 / 성질을 한 화면에 하나씩 (슬라이드) |
| 3. 🧪 가상 실험 | 안전 약속 체크 → 지시약 실험 · 산·염기 성질 실험 · 섞기 실험 |
| 4. 📝 결과 정리 | 지시약 색깔 변화표, 용액 분류, 알게 된 점, 제출 |
| 5. ✅ 평가 | 퀴즈 5문항 + 오답 설명 + 유사 문제 + 기준 미달 시 보충 학습·재도전 |
| 6. 🏠 생활 적용 | 얼룩·냄새 해결 가상 실험, 생활 속 산과 염기 카드 |

선생님 대시보드: 학생별 진도 · 보고서 상세 · 퀴즈(최고/최근 점수, 도전 횟수, 오답 개념, 문항별 오답 수) · 재학습 기준 점수 · 영상 링크 설정

## 1. 로컬에서 실행

```bash
npm install
npm run dev        # http://localhost:3000
```

`.env.local`이 없으면 **개발용 임시 저장소**(`.data/dev-db.json`)를 씁니다. 기본 선생님 계정은 `admin / 1234`입니다.

## 2. Google Sheets 연결

1. [Google Cloud 콘솔](https://console.cloud.google.com/)에서 프로젝트를 만들고 **Google Sheets API**를 사용 설정합니다.
2. **IAM 및 관리자 → 서비스 계정**에서 서비스 계정을 만들고, **키 → JSON** 키를 내려받습니다.
3. 쓰던 스프레드시트를 열고 **공유**에서 서비스 계정 이메일(`...@...iam.gserviceaccount.com`)을 **편집자**로 추가합니다.
4. `.env.example`을 `.env.local`로 복사하고 값을 채웁니다.

| 변수 | 값 |
|---|---|
| `GOOGLE_SHEETS_SPREADSHEET_ID` | 스프레드시트 주소의 `/d/` 와 `/edit` 사이 문자열 |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | JSON 키의 `client_email` |
| `GOOGLE_PRIVATE_KEY` | JSON 키의 `private_key` (따옴표로 감싸서 그대로) |
| `AUTH_SECRET` | 긴 무작위 문자열 (`openssl rand -base64 32`) |
| `OPENAI_API_KEY` | (선택) AI 과학 도우미용. 서버에서만 쓰이고 학생 화면에는 보이지 않음 |

시트(선생님목록·학생목록·실험보고서·퀴즈결과·학습진도·설정)가 없으면 처음 접속할 때 자동으로 만들어집니다.
**기존 GAS 버전과 시트 이름·열 순서가 같아서** 쓰던 데이터를 그대로 이어 쓸 수 있습니다. 퀴즈결과 시트는 8~11열(오답문항·시도횟수·최근점수·최근제출일시)만 뒤에 추가됩니다.

## 3. Vercel 배포

1. 이 폴더를 GitHub 저장소에 올립니다.
2. [Vercel](https://vercel.com/new)에서 저장소를 가져옵니다(Framework: Next.js 자동 인식).
3. **Settings → Environment Variables**에 위 변수들을 넣고 배포합니다.

> `AUTH_SECRET`이 없으면 운영 환경에서 로그인이 막힙니다(의도된 안전장치).

## 폴더 구조

```
app/
  page.js                 로그인 → 학생/선생님 화면 분기
  api/                    서버 API (Google Sheets 읽기·쓰기)
components/
  Login.jsx
  student/                학생 화면 (차시별 컴포넌트, lab/ 실험 3종)
  teacher/TeacherApp.jsx  선생님 대시보드
lib/
  content.js              학습 내용 데이터 (용액·지시약·정답·퀴즈·생활 적용)
  i18n.js                 다국어 문구
  server/                 Sheets 저장소, 세션, 업무 로직
```

학습 내용은 거의 모두 `lib/content.js`에 모여 있어서, 문항이나 설명을 고칠 때 그 파일만 보면 됩니다.
