import { handler, ok, fail, readJson, str } from '@/lib/server/http';
import { askScienceHelper, allowRequest, chatEnabled, checkAI, describeAiError } from '@/lib/server/chat';
import { envCard, envCardContext } from '@/lib/envCards';
import { getTeacherSettings } from '@/lib/server/service';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const ACTIVITIES = {
  home: '첫 화면(학습 대시보드)',
  intro: '개념 학습: 생활 속 궁금증 (물때·생선 비린내 이야기)',
  concept: '개념 학습 (산성·염기성 용액, 지시약)',
  'lab-indicator': '가상실험(지시약 실험): 리트머스 종이·페놀프탈레인 용액·양배추 지시약으로 용액 분류하기',
  'lab-property': '가상실험(물질 넣기 실험): 묽은 염산과 묽은 수산화 나트륨 용액에 탄산 칼슘 가루, 달걀 껍데기, 단백질 가루, 삶은 달걀흰자 넣기',
  'lab-mixing': '가상실험(조금씩 섞기 실험): 양배추 지시약을 넣은 용액에 다른 용액을 조금씩 넣으며 색깔 변화 기록하기',
  report: '실험 보고서 작성 (실험명, 탐구 문제, 실험 과정, 관찰 결과, 결과 해석, 결론)',
  quiz: '개념 퀴즈 풀기',
  life: '생활 속 과학: 물때·생선 비린내·단백질 얼룩·배수구 머리카락·산성화된 흙 해결 방법 고르기',
  env: '환경 산성화 조사: 『실험관찰』 산성화 피해 사례 카드를 골라 피해 정도, 피해 원인, 계속되면 예상되는 결과, 해결 방법 조사하기',
};

// AI 연결 여부 (키가 있는지뿐 아니라 실제로 연결되는지 확인해서 화면에 표시)
export const GET = handler('student', async () => {
  const h = await checkAI();
  return ok({ enabled: h.ok, reason: h.reason || '' });
});

export const POST = handler('student', async (request, session) => {
  // 키가 없으면 화면에서 오프라인 답변을 쓰도록 알려 줌
  if (!chatEnabled) return ok({ fallback: true, reason: 'AI 키가 설정되지 않았어요' });

  const body = await readJson(request);
  const message = str(body.message, 500);
  if (!message) return fail('질문을 입력해 주세요.');
  if (!allowRequest(session.studentId)) return ok({ fallback: true, message: '질문이 너무 빨라요. 잠시 후에 다시 물어봐 주세요!' });

  const history = Array.isArray(body.history)
    ? body.history.slice(-10).filter((m) => m.who === 'me' || m.ai).map((m) => ({ role: m.who === 'me' ? 'user' : 'assistant', content: str(m.text, 1200) })).filter((m) => m.content)
    : [];

  try {
    const lang = ['ko', 'en', 'vi', 'zh'].includes(body.lang) ? body.lang : 'ko';
    let activity = ACTIVITIES[str(body.activity, 30)];
    // 환경 조사: 학생이 고른 카드의 자료(지도서·공공기관) + 선생님이 고른 자료 안에서만 답함
    const card = envCard(str(body.envCard, 20));
    if (body.activity === 'env' && card) {
      const { envLinks } = await getTeacherSettings(session.teacherName);
      activity += '\n' + envCardContext(card.id, (envLinks && envLinks[card.topic]) || []);
    }
    const reply = await askScienceHelper(message, history, activity, lang, str(body.records, 800));
    return reply ? ok({ reply, ai: true }) : ok({ fallback: true, reason: '교육과정에 맞는 답을 만들지 못했어요' });
  } catch (error) {
    console.error('AI 도우미 오류:', error.status || '', error.code || '', error.message);
    return ok({ fallback: true, reason: describeAiError(error) });
  }
});
