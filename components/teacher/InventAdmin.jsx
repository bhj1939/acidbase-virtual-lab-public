'use client';

import { ENV_CARDS } from '@/lib/envCards';
import { useCallback, useEffect, useState } from 'react';
import { api, formatDate } from '@/lib/client';
import { Badge, Button, Card, Modal, PageHeader, SectionTitle } from '@/components/ui';
import { DICTS } from '@/lib/i18n';

// 선생님 화면: 과냥이의 발명연구소 · 우리 반 공유보드 관리 (한국어)
const KO = DICTS.ko.inv;
const KIND_TONE = { learned: 'info', real: 'success', imagine: 'neutral' };
const TOPIC_KO = { acidRain: '산성비', ocean: '해양 산성화', soil: '토양 산성화' };
// 실험관찰 16쪽 조사표 (예전 활동지는 카드·알고 있는 것·새롭게 알게 된 것이 비어 있음)
const ENV_FIELD_KO = [['card', '피해 사례 카드'], ['known', '알고 있는 것'], ['case', '피해 정도'], ['cause', '피해 원인'], ['property', '관련된 산·염기의 성질'], ['impact', '계속되면 예상되는 결과'], ['solution', '해결 방법'], ['learned', '새롭게 알게 된 것'], ['source', '출처']];
const CARD_KO = Object.fromEntries(ENV_CARDS.map((c) => [c.id, c.name]));
const th = 'text-left font-bold text-ink-2 px-3 py-2.5 whitespace-nowrap';
const td = 'px-3 py-2.5 align-middle';

function Item({ label, children }) {
  return (
    <div className="bg-paper p-3 rounded-lg">
      <p className="text-xs text-muted font-bold mb-1">{label}</p>
      <div className="text-gray-800 whitespace-pre-line break-words">{children || '-'}</div>
    </div>
  );
}

function RecordModal({ owner, onClose }) {
  const [rec, setRec] = useState(null);
  useEffect(() => {
    api(`/api/teacher/invent/record?id=${encodeURIComponent(owner)}`).then((r) => setRec(r.success ? r.data : false));
  }, [owner]);
  const d = rec ? rec.design : {};
  return (
    <Modal open onClose={onClose} label="발명 기록" wide>
      <div className="p-6 space-y-3">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-bold text-ink">{rec ? `${rec.studentName}의 발명 기록` : '발명 기록'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl" aria-label="닫기">&times;</button>
        </div>
        {rec === null && <p className="text-muted">불러오는 중...</p>}
        {rec === false && <p className="text-muted">아직 기록이 없어요.</p>}
        {rec && (
          <>
            {rec.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={rec.image} alt={d.name || '발명품 그림'} className="max-h-72 mx-auto rounded-lg border border-line bg-white" />
            )}
            {rec.sketch && (
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={rec.sketch} alt="학생 스케치" className="max-h-40 rounded-lg border border-line bg-white" />
                <p className="text-sm text-muted font-bold">학생이 그린 스케치 (공유보드에는 보이지 않아요)</p>
              </div>
            )}
            <div className="grid md:grid-cols-2 gap-3">
              <Item label="문제 상황">{rec.note.problem}</Item>
              <Item label="내 생각 (확인할 것 / 지시약)">{`${rec.note.find}\n${rec.note.indicator}`}</Item>
              <Item label="발명품 이름">{d.name}</Item>
              <Item label="이용할 지시약">{d.indicator ? KO.ind_names[d.indicator] : d.kind ? KO.kinds[d.kind] : ''}</Item>
              <Item label="색 변화 표">{(d.colors || []).filter((r) => r.what || r.color).map((r) => `${r.what} → ${KO.colors[r.color] || ''}`).join('\n')}</Item>
              <Item label="판단 방법">{d.judge}</Item>
              <Item label="쓰는 방법">{(d.how || []).filter(Boolean).map((s, i) => `${i + 1}. ${s}`).join('\n')}</Item>
              <Item label="주의할 점">{d.caution}</Item>
              <Item label="(심화) 생김새">{d.look}</Item>
              <Item label="(심화) 누가, 어디에서">{d.who}</Item>
              <Item label="(심화) 주는 도움">{d.help}</Item>
              <Item label="AI가 만든 캔바 프롬프트">{rec.prompt}</Item>
              <Item label="학생이 고친 최종 프롬프트">{rec.finalPrompt}</Item>
            </div>
            <SectionTitle>생각과 AI 피드백 기록 ({rec.history.length})</SectionTitle>
            <ol className="space-y-2">
              {rec.history.map((h, i) => (
                <li key={i} className="rounded-lg border border-line p-3 text-sm">
                  <p className="text-xs text-muted font-bold mb-1">{h.at} · {h.type === 'design' ? '설계 확인' : h.type === 'prompt' ? '캔바 프롬프트' : h.type === 'sketch' ? '스케치 묘사 도움' : '과냥이 박사에게 물어보기'} {(h.feedback ? h.feedback.ai : h.ai) === false && '· 기본 안내(AI 연결 안 됨)'}</p>
                  {!h.type && (
                    <>
                      <p><b>확인할 것:</b> {h.find} / <b>지시약:</b> {h.indicator}</p>
                      <p className="mt-1 text-ink-2">{h.feedback.find.text} {h.feedback.indicator.text} <Badge tone={KIND_TONE[h.feedback.indicator.kind]}>{KO.kinds[h.feedback.indicator.kind]}</Badge></p>
                    </>
                  )}
                  {h.type === 'design' && <p className="text-ink-2">{h.questions && h.questions.length ? h.questions.join(' / ') : h.praise}</p>}
                  {h.type === 'prompt' && <p className="text-ink-2">{h.prompt}</p>}
                  {h.type === 'sketch' && <p className="text-ink-2">{h.look}</p>}
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </Modal>
  );
}

// 환경 조사 카드 자세히 보기 (활동지 내용 그대로)
function EnvModal({ card, onClose }) {
  return (
    <Modal open onClose={onClose} label="환경 조사 카드" wide>
      <div className="p-6 space-y-3">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-bold text-ink">{card.name}의 환경 조사 · {TOPIC_KO[card.sheet.topic] || ''}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl" aria-label="닫기">&times;</button>
        </div>
        {card.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={card.image} alt="카드뉴스 그림" className="max-h-72 mx-auto rounded-lg border border-line bg-white" />
        )}
        <div className="grid md:grid-cols-2 gap-3">
          {ENV_FIELD_KO.map(([k, label]) => <Item key={k} label={label}>{k === 'card' ? CARD_KO[card.sheet.card] || '' : card.sheet[k]}</Item>)}
        </div>
      </div>
    </Modal>
  );
}

export default function InventAdmin() {
  const [data, setData] = useState(null);
  const [settings, setSettings] = useState(null);
  const [modal, setModal] = useState(null);
  const [envModal, setEnvModal] = useState(null);
  const [msg, setMsg] = useState('');
  const [comments, setComments] = useState(null);

  const load = useCallback(() => {
    api('/api/teacher/invent').then((r) => setData(r.success ? r : { cards: [], stats: [], envCards: [] }));
    api('/api/teacher/invent/comment').then((r) => setComments(r.success ? r.comments : []));
    api('/api/settings').then((r) => r.success && setSettings(r.data));
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  // 공유보드 설정은 기존 설정과 함께 저장 (다른 설정 값은 그대로)
  async function saveSetting(patch) {
    const next = { ...settings, ...patch };
    setSettings(next);
    const r = await api('/api/settings', { method: 'POST', body: { settings: next } });
    setMsg(r.success ? '✅ 공유보드 설정을 저장했어요.' : '❌ ' + r.message);
    if (r.success) setSettings(r.data);
  }

  async function hideComment(id, hidden) {
    const r = await api('/api/teacher/invent/comment', { method: 'POST', body: { id, hidden } });
    if (r.success) setComments((list) => list.map((c) => (c.id === id ? { ...c, hidden } : c)));
    else setMsg('❌ ' + r.message);
  }

  async function hide(owner, hidden, board = 'invent') {
    const r = await api('/api/teacher/invent/hide', { method: 'POST', body: { owner, hidden, board } });
    const key = board === 'env' ? 'envCards' : 'cards';
    if (r.success) setData((d) => ({ ...d, [key]: d[key].map((c) => (c.owner === owner ? { ...c, hidden } : c)) }));
  }

  const cards = data ? data.cards : [];
  const stats = data ? data.stats : [];
  const envCards = data ? data.envCards || [] : [];
  return (
    <>
      <PageHeader eyebrow="과냥이의 발명연구소" title="발명연구소 · 우리 반 공유보드" desc="학생들의 발명 카드·환경 조사 카드와 칭찬 스티커를 확인하고, 공유보드를 관리해요." actions={<Button variant="secondary" size="sm" icon="refresh" onClick={load}>새로고침</Button>} />

      <Card className="p-5 mb-5 space-y-4">
        <SectionTitle>공유보드 설정</SectionTitle>
        {!settings ? <p className="text-muted">불러오는 중...</p> : (
          <div className="flex flex-wrap gap-6">
            <div>
              <p className="font-bold text-ink mb-2">공유보드 전체 공개</p>
              <div className="flex gap-2" role="radiogroup" aria-label="공유보드 전체 공개">
                {[[true, '공개'], [false, '비공개']].map(([v, label]) => (
                  <button key={label} role="radio" aria-checked={settings.boardOpen === v} onClick={() => saveSetting({ boardOpen: v })}
                    className={`min-h-11 px-4 rounded-xl border-2 font-bold ${settings.boardOpen === v ? 'border-accent bg-accent-soft text-[#0062CC]' : 'border-line bg-white text-ink-2'}`}>{label}</button>
                ))}
              </div>
              <p className="text-xs text-muted mt-1">비공개로 하면 학생들은 공유보드를 볼 수 없어요. (학생이 쓴 카드는 그대로 남아요)</p>
            </div>
            <div>
              <p className="font-bold text-ink mb-2">학생 이름 표시</p>
              <div className="flex gap-2" role="radiogroup" aria-label="학생 이름 표시">
                {[['name', '이름'], ['number', '번호(학번)만']].map(([v, label]) => (
                  <button key={v} role="radio" aria-checked={settings.boardNames === v} onClick={() => saveSetting({ boardNames: v })}
                    className={`min-h-11 px-4 rounded-xl border-2 font-bold ${settings.boardNames === v ? 'border-accent bg-accent-soft text-[#0062CC]' : 'border-line bg-white text-ink-2'}`}>{label}</button>
                ))}
              </div>
            </div>
            <div>
              <p className="font-bold text-ink mb-2">댓글</p>
              <div className="flex gap-2" role="radiogroup" aria-label="공유보드 댓글">
                {[[true, '켜기'], [false, '끄기']].map(([v, label]) => (
                  <button key={label} role="radio" aria-checked={settings.boardComments === v} onClick={() => saveSetting({ boardComments: v })}
                    className={`min-h-11 px-4 rounded-xl border-2 font-bold ${settings.boardComments === v ? 'border-accent bg-accent-soft text-[#0062CC]' : 'border-line bg-white text-ink-2'}`}>{label}</button>
                ))}
              </div>
              <p className="text-xs text-muted mt-1">끄면 학생 화면에서 댓글이 보이지 않고 새로 쓸 수도 없어요. (쓴 댓글은 그대로 남아요)</p>
            </div>
          </div>
        )}
        {msg && <p className="text-sm font-bold" role="status">{msg}</p>}
      </Card>

      <Card className="mb-5 overflow-x-auto">
        <div className="p-5 pb-0"><SectionTitle>공유보드 · 발명연구소 카드 ({cards.length})</SectionTitle></div>
        <table className="w-full text-sm">
          <thead className="border-b border-line bg-paper/60"><tr><th className={th}>학생</th><th className={th}>발명품</th><th className={th}>지시약 종류</th><th className={th}>칭찬 스티커</th><th className={th}>상태</th><th className={th}><span className="sr-only">관리</span></th></tr></thead>
          <tbody className="divide-y divide-line">
            {!data && <tr><td className={td} colSpan={6}>불러오는 중...</td></tr>}
            {data && cards.length === 0 && <tr><td className={`${td} text-muted`} colSpan={6}>아직 공유보드에 올라온 카드가 없어요.</td></tr>}
            {cards.map((c) => (
              <tr key={c.owner} className={c.hidden ? 'bg-paper/60' : ''}>
                <td className={`${td} font-bold text-ink`}>{c.name}</td>
                <td className={td}>{c.design.name}</td>
                <td className={td}>{c.design.kind ? <Badge tone={KIND_TONE[c.design.kind]}>{KO.kinds[c.design.kind]}</Badge> : '-'}</td>
                <td className={`${td} whitespace-nowrap`}>{KO.st.idea} {c.stickers.idea} · {KO.st.useful} {c.stickers.useful} · {KO.st.try} {c.stickers.try}</td>
                <td className={td}>{c.hidden ? <Badge tone="warn">숨김</Badge> : <Badge tone="success">보임</Badge>}</td>
                <td className={`${td} text-right whitespace-nowrap`}>
                  <Button variant="secondary" size="sm" onClick={() => setModal(c.owner)}>기록 보기</Button>{' '}
                  <Button variant={c.hidden ? 'primary' : 'ghost'} size="sm" onClick={() => hide(c.owner, !c.hidden)}>{c.hidden ? '다시 보이기' : '숨기기'}</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="mb-5 overflow-x-auto">
        <div className="p-5 pb-0"><SectionTitle>공유보드 · 환경 조사 카드 ({envCards.length})</SectionTitle></div>
        <table className="w-full text-sm">
          <thead className="border-b border-line bg-paper/60"><tr><th className={th}>학생</th><th className={th}>주제</th><th className={th}>피해 사례</th><th className={th}>칭찬 스티커</th><th className={th}>상태</th><th className={th}><span className="sr-only">관리</span></th></tr></thead>
          <tbody className="divide-y divide-line">
            {!data && <tr><td className={td} colSpan={6}>불러오는 중...</td></tr>}
            {data && envCards.length === 0 && <tr><td className={`${td} text-muted`} colSpan={6}>아직 공유보드에 올라온 환경 조사 카드가 없어요.</td></tr>}
            {envCards.map((c) => (
              <tr key={c.owner} className={c.hidden ? 'bg-paper/60' : ''}>
                <td className={`${td} font-bold text-ink`}>{c.name}</td>
                <td className={td}><Badge tone="success">{TOPIC_KO[c.sheet.topic] || '-'}</Badge></td>
                <td className={`${td} max-w-xs truncate`}>{c.sheet.case}</td>
                <td className={`${td} whitespace-nowrap`}>{KO.st.idea} {c.stickers.idea} · {KO.st.useful} {c.stickers.useful} · {KO.st.try} {c.stickers.try}</td>
                <td className={td}>{c.hidden ? <Badge tone="warn">숨김</Badge> : <Badge tone="success">보임</Badge>}</td>
                <td className={`${td} text-right whitespace-nowrap`}>
                  <Button variant="secondary" size="sm" onClick={() => setEnvModal(c)}>내용 보기</Button>{' '}
                  <Button variant={c.hidden ? 'primary' : 'ghost'} size="sm" onClick={() => hide(c.owner, !c.hidden, 'env')}>{c.hidden ? '다시 보이기' : '숨기기'}</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="mb-5 overflow-x-auto">
        <div className="p-5 pb-0">
          <SectionTitle>공유보드 댓글 ({comments ? comments.length : 0})</SectionTitle>
          <p className="text-xs text-muted mt-1">최근 댓글부터 보여요. 숨긴 댓글은 학생에게 보이지 않아요. 욕설·인터넷 주소·전화번호가 들어간 댓글은 처음부터 저장되지 않아요.</p>
        </div>
        <table className="w-full text-sm">
          <thead className="border-b border-line bg-paper/60"><tr><th className={th}>시각</th><th className={th}>쓴 학생</th><th className={th}>카드</th><th className={th}>내용</th><th className={th}>상태</th><th className={th}><span className="sr-only">관리</span></th></tr></thead>
          <tbody className="divide-y divide-line">
            {!comments && <tr><td className={td} colSpan={6}>불러오는 중...</td></tr>}
            {comments && comments.length === 0 && <tr><td className={`${td} text-muted`} colSpan={6}>아직 댓글이 없어요.</td></tr>}
            {(comments || []).map((c) => (
              <tr key={c.id} className={c.hidden || c.deleted ? 'bg-paper/60' : ''}>
                <td className={`${td} text-muted whitespace-nowrap`}>{c.at}</td>
                <td className={`${td} font-bold text-ink whitespace-nowrap`}>{c.name}{c.byOwner && <span className="ml-1"><Badge tone="info">만든 학생</Badge></span>}</td>
                <td className={`${td} whitespace-nowrap`}>{c.ownerName} · {c.board === 'env' ? '환경 조사' : '발명연구소'}</td>
                <td className={`${td} min-w-[14rem] break-words`}>{c.text}</td>
                <td className={td}>{c.deleted ? <Badge tone="neutral">학생이 지움</Badge> : c.hidden ? <Badge tone="warn">숨김</Badge> : <Badge tone="success">보임</Badge>}</td>
                <td className={`${td} text-right whitespace-nowrap`}>
                  {!c.deleted && <Button variant={c.hidden ? 'primary' : 'ghost'} size="sm" onClick={() => hideComment(c.id, !c.hidden)}>{c.hidden ? '다시 보이기' : '숨기기'}</Button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="overflow-x-auto">
        <div className="p-5 pb-0"><SectionTitle>학생별 발명 진행 · 칭찬 스티커</SectionTitle></div>
        <table className="w-full text-sm">
          <thead className="border-b border-line bg-paper/60"><tr><th className={th}>학번</th><th className={th}>이름</th><th className={th}>발명품</th><th className={th}>물어본 횟수</th><th className={th}>받은 스티커</th><th className={th}>붙인 스티커</th><th className={th}>최근 저장</th><th className={th}><span className="sr-only">보기</span></th></tr></thead>
          <tbody className="divide-y divide-line">
            {data && stats.length === 0 && <tr><td className={`${td} text-muted`} colSpan={8}>등록된 학생이 없어요.</td></tr>}
            {stats.map((s) => (
              <tr key={s.studentId}>
                <td className={`${td} text-muted`}>{s.studentId}</td>
                <td className={`${td} font-bold text-ink`}>{s.studentName}</td>
                <td className={td}>{s.card ? (s.card.name || '설계 전') : <span className="text-muted">시작 전</span>}{s.card && s.card.shared && <span className="ml-1"><Badge tone="info">공유함</Badge></span>}</td>
                <td className={td}>{s.card ? s.card.asked : 0}</td>
                <td className={`${td} whitespace-nowrap`}>{KO.st.idea} {s.received.idea} · {KO.st.useful} {s.received.useful} · {KO.st.try} {s.received.try}</td>
                <td className={td}>{s.given}</td>
                <td className={`${td} text-muted`}>{s.card ? formatDate(s.card.savedAt) : '-'}</td>
                <td className={`${td} text-right`}>{s.card && <Button variant="secondary" size="sm" onClick={() => setModal(s.studentId)}>기록 보기</Button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {modal && <RecordModal owner={modal} onClose={() => setModal(null)} />}
      {envModal && <EnvModal card={envModal} onClose={() => setEnvModal(null)} />}
    </>
  );
}
