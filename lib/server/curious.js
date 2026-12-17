// 가상실험실 '내가 궁금한 용액은?' — 학생이 먼저 예상하고, AI봇 과냥이가 산성/염기성을 알려 줌
// - 교과서·지도서에 나온 용액은 교과서 결과로 고정 (AI 판단보다 우선)
// - 그 밖의 용액은 AI가 판단하고 'AI 예상'으로 표시, 확실하지 않으면 그렇게 알림
// - 지시약 색 변화는 AI가 정하지 않고 교과서 규칙으로 계산 (화면에서)
// - 위험한 물질은 판단하지 않고 안전 안내만
import { db, nowKST } from './db';
import { chatEnabled, describeAiError, findBannedTerms, requestOpenAI } from './chat';

export const TYPES = ['acid', 'base', 'none']; // none: 지시약 색깔이 거의 변하지 않음 ('중성'이라는 말은 쓰지 않음)

// 교과서(지도서)에 나온 용액만: [이름, 성질, 찾는 말] — 그 밖의 용액은 AI가 판단
const KNOWN = [
  ['식초', 'acid', /식초/],
  ['레몬즙', 'acid', /레몬/],
  ['구연산 용액', 'acid', /구연산/],
  ['오렌지주스', 'acid', /오렌지|귤\s*주스/],
  ['사이다·탄산수', 'acid', /사이다|탄산수/],
  ['묽은 염산', 'acid', /묽은\s*염산/],
  ['유리 세정제', 'base', /유리\s*세정제/],
  ['제빵 소다 용액', 'base', /제빵\s*소다|베이킹\s*소다|소다\s*용액/],
  ['하수구 세정제', 'base', /하수구\s*세정제|배수구\s*세정제/],
  ['제산제를 녹인 물', 'base', /제산제/],
  ['묽은 수산화 나트륨 용액', 'base', /수산화\s*나트륨/],
  ['석회수', 'base', /석회수/],
  ['비눗물', 'base', /비눗물|비누\s*물/],
  ['제산제를 녹인 물', 'base', /제산제/],
  ['물', 'none', /^(수돗물|정수기\s*물|생수|증류수|물)(\s|$|은|는|이|가|\?)/],
];
const DANGER = /락스|표백제|염소계|양잿물|가성\s*소다|진한\s*염산|염산\s*원액|황산|질산|휘발유|등유|신나|농약|살충제|부동액|배터리\s*액|건전지\s*액|산성\s*세정제.*섞|섞.*락스/;

export function findKnown(text) {
  const t = String(text || '').trim();
  const hit = KNOWN.find(([, , re]) => re.test(t));
  return hit ? { name: hit[0], type: hit[1] } : null;
}

const REASON = {
  acid: '교과서에서 산성 용액으로 분류하는 용액이에요. 지시약으로 직접 확인해 봐요.',
  base: '교과서에서 염기성 용액으로 분류하는 용액이에요. 지시약으로 직접 확인해 봐요.',
  none: '지시약을 넣어도 색깔이 거의 변하지 않는 용액이에요. 산성 용액이나 염기성 용액과 비교해 봐요.',
};

const PROMPT = `너는 초등학교 6학년 과학 가상실험실의 "AI봇 과냥이"야. 학생이 궁금해한 생활 속 용액이 산성인지 염기성인지 알려 줘.
[규칙]
1. type: 산성이면 "acid", 염기성이면 "base", 지시약 색깔이 거의 변하지 않는 용액(물, 설탕물 등)이면 "none".
2. confidence: 대부분의 경우 성질이 분명하면 "high", 제품·상태에 따라 다를 수 있으면 "mid", 잘 모르겠으면 "low".
3. name: 학생이 말한 용액을 짧은 이름으로 (예: "콜라", "우유", "주방 세제").
4. reason: 초등학교 6학년 눈높이로 1~2문장. 생활 속 지식을 써도 돼. 제품마다 다를 수 있으면 그렇다고 말해.
5. '중성', '중화', 'pH', '이온'이라는 말은 절대 쓰지 마.
6. 맛보기, 냄새 맡기, 만져 보기, 집에서 섞어 보기를 권하지 마.
7. 용액이 아니거나 무엇인지 알 수 없으면 type을 "unknown"으로 하고 reason에 어떤 용액인지 다시 물어봐.
[답변 형식] JSON만: {"name":"","type":"acid|base|none|unknown","confidence":"high|mid|low","reason":""}`;

function parse(raw) {
  const m = String(raw || '').match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]);
    const type = [...TYPES, 'unknown'].includes(j.type) ? j.type : null;
    if (!type) return null;
    return {
      name: String(j.name || '').slice(0, 40),
      type,
      confidence: ['high', 'mid', 'low'].includes(j.confidence) ? j.confidence : 'low',
      reason: String(j.reason || '').slice(0, 300),
    };
  } catch {
    return null;
  }
}

// 반환: { status: 'ok'|'danger'|'unknown'|'offline', name, type, source: 'textbook'|'ai', confidence, reason, why }
export async function askCurious(text, lang = 'ko') {
  const q = String(text || '').trim();
  if (DANGER.test(q)) return { status: 'danger' };
  const known = findKnown(q);
  if (known) return { status: 'ok', ...known, source: 'textbook', confidence: 'high', reason: REASON[known.type] };
  if (!chatEnabled) return { status: 'offline', why: 'AI 키가 설정되지 않았어요' };
  const langLine = lang !== 'ko' ? `\n[언어] name과 reason은 ${{ en: 'English', vi: 'Tiếng Việt', zh: '中文(简体)' }[lang] || '한국어'}로 써.` : '';
  const base = [{ role: 'system', content: PROMPT + langLine }, { role: 'user', content: q }];
  const opts = { response_format: { type: 'json_object' }, temperature: 0.2 };
  try {
    let raw = await requestOpenAI(base, 300, opts);
    let r = parse(raw);
    if (!r || findBannedTerms(r.reason).length) {
      raw = await requestOpenAI([...base, { role: 'assistant', content: raw }, { role: 'user', content: '정해진 JSON 형식으로, \'중성\'·\'중화\'·\'pH\'·\'이온\'이라는 말 없이 다시 써 줘.' }], 300, opts);
      r = parse(raw);
    }
    if (!r || findBannedTerms(r.reason).length) return { status: 'offline', why: '교육과정에 맞는 답을 만들지 못했어요' };
    if (r.type === 'unknown') return { status: 'unknown', reason: r.reason };
    return { status: 'ok', ...r, source: 'ai' };
  } catch (error) {
    console.error('궁금한 용액 AI 오류:', error.status || '', error.code || '', error.message);
    return { status: 'offline', why: describeAiError(error) };
  }
}

const KO = { acid: '산성', base: '염기성', none: '색깔 변화 거의 없음', '': '잘 모르겠어요' };
export async function saveCurious(student, question, guess, r) {
  const answer = r.status === 'ok' ? KO[r.type] : { danger: '위험 물질(안내만)', unknown: '다시 물어봄', offline: 'AI 연결 안 됨' }[r.status];
  await db.append('curious', [nowKST(), student.studentId, student.studentName, student.teacherName, question, KO[guess] || KO[''], answer, r.source === 'textbook' ? '교과서' : r.source === 'ai' ? 'AI 예상' : '', r.confidence || '', r.reason || r.why || '']);
}
