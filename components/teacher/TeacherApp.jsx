'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api, formatDate } from '@/lib/client';
import { Badge, Button, Card, CountUp, Icon, Modal, PageHeader, Progress, SectionTitle, Stat, inputClass } from '@/components/ui';
import { enter, useGSAP } from '@/lib/motion';
import { CORRECT_ANSWERS, QUIZ, REPORT_INDICATORS, REPORT_SOLUTIONS, quizConceptKo } from '@/lib/content';
import { DICTS } from '@/lib/i18n';
import InventAdmin from './InventAdmin';

// 선생님 화면은 한국어로 표시
const IND_LIST = REPORT_INDICATORS.map((id) => ({ id, name: DICTS.ko.ind[id] }));
const SOL_LIST = REPORT_SOLUTIONS.map((id) => ({ id, name: DICTS.ko.sol[id] }));

const INQUIRY_LABELS = [['title', '실험명'], ['purpose', '탐구 문제·실험 목적'], ['procedure', '실험 과정'], ['observation', '관찰 결과'], ['interpretation', '결과 해석'], ['conclusion', '결론']];
const EXP_KO = { indicator: '지시약을 이용해 용액 분류하기', property: '용액의 성질 비교하기', mixing: '산성 용액과 염기성 용액을 섞을 때의 변화 관찰하기', free: '자유 탐구실(이전 기록)' };
const ENV_TOPIC_KO = { acidRain: '산성비', ocean: '바다의 산성화', soil: '토양의 산성화' };
const ENV_FIELD_KO = [['case', '피해 사례'], ['cause', '원인'], ['impact', '영향'], ['solution', '해결 방법'], ['source', '출처']];

const TABS = [
  { id: 'overview', label: '개요', icon: 'chart' },
  { id: 'students', label: '학생·보고서', icon: 'users' },
  { id: 'quiz', label: '퀴즈 결과', icon: 'quiz' },
  { id: 'env', label: '환경 조사', icon: 'globe' },
  { id: 'invent', label: '발명연구소', icon: 'sparkle' },
  { id: 'settings', label: '설정', icon: 'settings' },
];

// 학생 진도 (학생 화면의 6개 활동과 같은 기준)
const ACTIVITIES = [
  ['concept', '개념 학습', (p) => p.concept],
  ['lab', '가상실험', (p) => (p.lab?.indicator || 0) >= 1 && (p.lab?.property || []).length >= 2 && p.lab?.mixing],
  ['report', '실험 보고서', (p) => p.report],
  ['quiz', '퀴즈 통과', (p) => p.quiz?.passed],
  ['life', '생활 속 과학', (p) => p.life?.done],
  ['env', '환경 조사', (p) => p.env?.saved],
];
const doneCount = (p) => (p ? ACTIVITIES.filter(([, , f]) => f(p)).length : 0);

// 보고서 상태: 미제출 / 검토 대기(제출 후 아직 검토 안 함 또는 다시 제출) / 검토 완료
const STATUS = { none: ['미제출', 'neutral'], pending: ['검토 대기', 'warn'], reviewed: ['검토 완료', 'success'] };
function reportStatus(report, review) {
  if (!report) return 'none';
  if (review && review.reviewedAt >= (report.updatedAt || report.submittedAt)) return 'reviewed';
  return 'pending';
}

function useLoad(path, active) {
  const [state, setState] = useState({ loading: true, data: [], error: '' });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: '' }));
    setVersion((v) => v + 1);
  }, []);
  useEffect(() => {
    if (!active) return;
    let alive = true;
    api(path).then((r) => alive && setState({ loading: false, data: r.success ? r.data || [] : [], error: r.success ? '' : r.message }));
    return () => {
      alive = false;
    };
  }, [active, path, version]);
  return [state, reload];
}

function TableState({ state, cols, empty }) {
  if (state.loading) return <tr><td colSpan={cols} className="px-4 py-8 text-center text-muted">불러오는 중…</td></tr>;
  if (state.error) return <tr><td colSpan={cols} className="px-4 py-8 text-center text-red-700">오류: {state.error}</td></tr>;
  if (!state.data.length) return <tr><td colSpan={cols} className="px-4 py-8 text-center text-muted">{empty}</td></tr>;
  return null;
}

function ProgressCell({ p }) {
  if (!p) return <span className="text-muted text-xs">기록 없음</span>;
  const n = doneCount(p);
  return (
    <div className="flex items-center gap-2 min-w-[8rem]" title={ACTIVITIES.map(([, label, f]) => `${label} ${f(p) ? '완료' : '미완료'}`).join(' · ')}>
      <div className="flex-1"><Progress value={n} max={ACTIVITIES.length} tone={n === ACTIVITIES.length ? 'accent' : 'ink'} label="학습 진도" /></div>
      <span className="text-xs font-bold text-ink-2 w-8 text-right">{n}/{ACTIVITIES.length}</span>
    </div>
  );
}

function ReportModal({ report, review, onClose, onReviewed }) {
  const data = report.reportData || {};
  const answers = data.answers || {};
  let correct = 0;
  IND_LIST.forEach((ind) => SOL_LIST.forEach((sol) => {
    if (answers[`${ind.id}-${sol.id}`] === CORRECT_ANSWERS[ind.id][sol.id]) correct++;
  }));
  const isNew = data.answers || data.acidAnswer !== undefined;

  const [feedback, setFeedback] = useState(review ? review.feedback : '');
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);
  const reviewedNow = review && review.reviewedAt >= (report.updatedAt || report.submittedAt);

  async function saveReview() {
    setSaving(true);
    setMsg(null);
    const r = await api('/api/teacher/review', { method: 'POST', body: { studentId: report.studentId, unit: 'report', status: 'reviewed', feedback } });
    setSaving(false);
    setMsg({ ok: r.success, text: r.success ? r.message : r.message || '저장하지 못했어요.' });
    if (r.success) onReviewed(r.data);
  }

  return (
    <Modal open onClose={onClose} label={`${report.studentName}의 실험 보고서`} wide>
        <div className="p-5 md:p-6 space-y-4">
          <div className="flex justify-between items-start gap-3 sticky top-0 bg-white -mx-5 md:-mx-6 -mt-5 md:-mt-6 px-5 md:px-6 py-4 border-b border-line z-10">
            <div>
              <p className="text-xs font-bold text-muted">{report.studentId} · 최종 제출 {formatDate(report.updatedAt || report.submittedAt)}</p>
              <h3 className="text-xl text-ink">{report.studentName}의 실험 보고서</h3>
            </div>
            <div className="flex items-center gap-2">
              {reviewedNow ? <Badge tone="success">검토 완료</Badge> : <Badge tone="warn">검토 대기</Badge>}
              <button onClick={onClose} className="w-10 h-10 rounded-lg text-muted hover:bg-paper flex items-center justify-center" aria-label="닫기"><Icon name="x" /></button>
            </div>
          </div>
          {data.inquiry && (
            <div className="space-y-2">
              <p className="text-sm text-accent font-bold">{EXP_KO[data.experiment] || ''}</p>
              {INQUIRY_LABELS.map(([k, label]) => (
                <div key={k} className="bg-paper p-3 rounded-lg">
                  <p className="text-xs text-muted font-bold mb-1">{label}</p>
                  <p className="text-gray-800 whitespace-pre-line">{data.inquiry[k] || '-'}</p>
                </div>
              ))}
            </div>
          )}
          {isNew ? (
            <>
              <div>
                <p className="font-bold text-ink mb-2">🧪 지시약의 색깔 변화표 <span className="text-sm text-accent">({correct}/18 정답)</span></p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-gray-100"><th className="border p-2 text-xs">구분</th>{SOL_LIST.map((s) => <th key={s.id} className="border p-2 text-xs whitespace-pre-line">{s.name}</th>)}</tr>
                    </thead>
                    <tbody>
                      {IND_LIST.map((ind) => (
                        <tr key={ind.id}>
                          <td className="border p-2 text-xs font-medium bg-gray-50">{ind.name}</td>
                          {SOL_LIST.map((sol) => {
                            const v = answers[`${ind.id}-${sol.id}`] || '';
                            const ok = v && v === CORRECT_ANSWERS[ind.id][sol.id];
                            return <td key={sol.id} className={`border p-2 text-center text-xs ${!v ? 'text-gray-300' : ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>{v || '-'}</td>;
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-amber-50 p-3 rounded-lg"><p className="text-xs text-amber-800 font-bold mb-1">🟧 산성으로 분류</p><p className="text-sm">{data.acidAnswer || '-'}</p></div>
                <div className="bg-paper p-3 rounded-lg"><p className="text-xs text-ink font-bold mb-1">🟪 염기성으로 분류</p><p className="text-sm">{data.baseAnswer || '-'}</p></div>
              </div>
              {!data.inquiry && <div className="bg-paper p-3 rounded-lg"><p className="text-xs text-muted mb-1">알게 된 점</p><p className="text-ink whitespace-pre-line">{data.reflection || '-'}</p></div>}
              <p className="text-xs text-gray-400">가상 실험 횟수: {data.experimentCount != null ? data.experimentCount + '회' : '-'} · 작성일: {data.date || '-'} · 최종 제출: {formatDate(report.updatedAt || report.submittedAt)}</p>
            </>
          ) : (
            <div className="space-y-3">
              {Object.keys(data).filter((k) => data[k]).map((k) => (
                <div key={k} className="bg-paper p-3 rounded-lg">
                  <p className="text-xs text-gray-500 mb-1">{k}</p>
                  <p className="text-gray-700">{typeof data[k] === 'object' ? JSON.stringify(data[k]) : String(data[k])}</p>
                </div>
              ))}
            </div>
          )}
          <section className="rounded-xl border border-line bg-paper p-4 space-y-3" aria-labelledby="fb-title">
            <h4 id="fb-title" className="font-bold text-ink">검토 · 피드백</h4>
            <textarea value={feedback} onChange={(e) => setFeedback(e.target.value.slice(0, 1500))} rows={4} className={inputClass} placeholder="학생에게 보여 줄 피드백을 쓰세요. (예: 관찰 결과를 근거로 잘 정리했어요. 결론에 탐구 문제의 답을 한 문장으로 써 볼까요?)" aria-label="학생에게 보낼 피드백" />
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={saveReview} disabled={saving} icon="check">{saving ? '저장 중…' : '검토 완료로 저장'}</Button>
              {review && <span className="text-xs text-muted">마지막 검토 {formatDate(review.reviewedAt)}</span>}
              {msg && <span role="status" className={`text-sm font-bold ${msg.ok ? 'text-emerald-700' : 'text-red-700'}`}>{msg.text}</span>}
            </div>
          </section>
        </div>
    </Modal>
  );
}

function EnvModal({ item, onClose }) {
  const d = item.reportData || {};
  return (
    <Modal open onClose={onClose} label={`${item.studentName}의 환경 산성화 조사`}>
      <div className="p-6 space-y-3">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-bold text-ink">🌏 {item.studentName}의 환경 산성화 조사 · {ENV_TOPIC_KO[d.topic] || ''}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl" aria-label="닫기">&times;</button>
        </div>
        {ENV_FIELD_KO.map(([k, label]) => (
          <div key={k} className="bg-paper p-3 rounded-lg">
            <p className="text-xs text-muted font-bold mb-1">{label}</p>
            <p className="text-gray-800 whitespace-pre-line break-words">{d[k] || '-'}</p>
          </div>
        ))}
        <p className="text-xs text-muted">최종 저장: {formatDate(item.updatedAt || item.submittedAt)}</p>
      </div>
    </Modal>
  );
}

// "제목 | 주소" 한 줄씩 ↔ [{ title, url }]
const linksToText = (list) => (list || []).map((l) => (l.title ? `${l.title} | ${l.url}` : l.url)).join('\n');
function textToLinks(text) {
  return String(text || '').split('\n').map((line) => {
    const parts = line.split('|');
    const url = parts.pop().trim();
    return { title: parts.join('|').trim(), url };
  }).filter((l) => l.url);
}

function Settings({ onSaved }) {
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    api('/api/settings').then((r) => {
      const d = r.success ? r.data : { passRate: 50, videos: {}, padletUrl: '', envLinks: {} };
      setForm({ ...d, linkText: { acidRain: linksToText(d.envLinks?.acidRain), ocean: linksToText(d.envLinks?.ocean), soil: linksToText(d.envLinks?.soil) } });
    });
  }, []);

  async function save() {
    setMsg({ type: 'info', text: '저장 중...' });
    const envLinks = {};
    Object.keys(ENV_TOPIC_KO).forEach((k) => (envLinks[k] = textToLinks(form.linkText[k])));
    const { linkText, ...rest } = form;
    const r = await api('/api/settings', { method: 'POST', body: { settings: { ...rest, envLinks } } });
    if (r.success) {
      setForm({ ...r.data, linkText: { acidRain: linksToText(r.data.envLinks.acidRain), ocean: linksToText(r.data.envLinks.ocean), soil: linksToText(r.data.envLinks.soil) } });
      onSaved(r.data);
      const dropped = Object.keys(envLinks).reduce((n, k) => n + envLinks[k].length - r.data.envLinks[k].length, 0);
      if (form.envCanvaUrl && !r.data.envCanvaUrl) return setMsg({ type: 'error', text: '⚠️ 설정은 저장했지만 카드뉴스 템플릿 링크가 올바르지 않아 비웠어요. https:// 로 시작하는 주소를 넣어 주세요.' });
      if (form.canvaUrl && !r.data.canvaUrl) return setMsg({ type: 'error', text: '⚠️ 설정은 저장했지만 캔바 링크가 올바르지 않아 비웠어요. https:// 로 시작하는 주소를 넣어 주세요.' });
      if (dropped > 0) return setMsg({ type: 'error', text: `⚠️ 설정은 저장했지만 올바르지 않은 자료 주소 ${dropped}개는 빠졌어요.` });
    }
    setMsg({ type: r.success ? 'ok' : 'error', text: (r.success ? '✅ ' : '❌ ') + r.message });
  }

  if (!form) return <p className="text-gray-400">불러오는 중...</p>;
  const setVideo = (k) => (e) => setForm((f) => ({ ...f, videos: { ...f.videos, [k]: e.target.value } }));

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-line p-4">
        <label htmlFor="pass-rate" className="block font-bold text-ink mb-1">퀴즈 재학습 기준 점수 (%)</label>
        <p className="text-sm text-muted mb-2">이 점수보다 낮으면 학생에게 &quot;개념 다시 보기&quot;와 재도전을 안내해요. (기본 50%)</p>
        <input id="pass-rate" type="number" min="0" max="100" step="10" value={form.passRate} onChange={(e) => setForm((f) => ({ ...f, passRate: e.target.value }))} className={`${inputClass} w-32 inline-block`} /> %
      </div>
      <div className="rounded-xl border border-line p-4">
        <label htmlFor="report-mode" className="block font-bold text-ink mb-1">실험 보고서 형식</label>
        <p className="text-sm text-muted mb-2">간단 보고서는 &quot;관찰 결과&quot;와 &quot;결론&quot;만 쓰고 제출해요. 이미 쓴 다른 단계 내용은 지워지지 않아요.</p>
        <select id="report-mode" value={form.reportMode || 'full'} onChange={(e) => setForm((f) => ({ ...f, reportMode: e.target.value }))} className={`${inputClass} w-auto`}>
          <option value="full">6단계 탐구 보고서</option>
          <option value="short">간단 보고서 (관찰 결과 + 결론)</option>
        </select>
      </div>
      <div className="rounded-xl border border-line p-4 space-y-3">
        <p className="font-bold text-ink">영상 링크 (유튜브 주소를 넣으면 학생 화면에서 바로 재생돼요)</p>
        <p className="text-sm text-muted">비워 두면 학생 화면에 관련 영상 검색 링크가 나와요. 유튜브가 아닌 주소(에듀넷, e학습터 등)는 &quot;영상 열기&quot; 버튼으로 보여요.</p>
        {[['intro', '개념 학습 · 생활 속 궁금증 영상'], ['lab', '가상실험 안내 영상'], ['life', '생활 속 과학 영상'], ['env', '환경 산성화 조사 영상']].map(([k, label]) => (
          <label key={k} className="block text-sm">
            {label}
            <input type="url" value={(form.videos || {})[k] || ''} onChange={setVideo(k)} className={`${inputClass} mt-1`} placeholder="https://www.youtube.com/watch?v=..." />
          </label>
        ))}
      </div>
      <div className="rounded-xl border border-line p-4 space-y-2">
        <label htmlFor="canva-url" className="block font-bold text-ink">캔바 템플릿 링크 (과냥이의 발명연구소 · 그림 만들기)</label>
        <p className="text-sm text-muted">학생 화면의 &quot;캔바 열기&quot; 버튼이 이 주소를 새 창으로 열어요. 비워 두면 버튼 대신 &quot;선생님이 아직 캔바 링크를 넣지 않았어요&quot; 안내가 나와요.</p>
        <input id="canva-url" type="url" value={form.canvaUrl || ''} onChange={(e) => setForm((f) => ({ ...f, canvaUrl: e.target.value }))} className={inputClass} placeholder="https://www.canva.com/design/..." />
      </div>
      <div className="rounded-xl border border-line p-4 space-y-2">
        <label htmlFor="env-canva-url" className="block font-bold text-ink">카드뉴스 캔바 템플릿 링크 (환경 산성화 조사 · 결과물 만들기)</label>
        <p className="text-sm text-muted">캔바에서 카드뉴스 틀을 만든 뒤 [공유] → [템플릿 링크]로 받은 주소를 넣어요. 학생이 누르면 자기 사본이 만들어져 내용만 입력하면 돼요. 비워 두면 캔바 첫 화면으로 연결돼요.</p>
        <input id="env-canva-url" type="url" value={form.envCanvaUrl || ''} onChange={(e) => setForm((f) => ({ ...f, envCanvaUrl: e.target.value }))} className={inputClass} placeholder="https://www.canva.com/design/.../view?mode=preview" />
      </div>
      <div className="rounded-xl border border-line p-4 space-y-3">
        <p className="font-bold text-ink">환경 산성화 조사 자료 링크</p>
        <p className="text-sm text-muted">한 줄에 하나씩 &quot;제목 | 주소&quot; 형식으로 넣어요. (주제마다 최대 8개, https:// 주소만)</p>
        {Object.entries(ENV_TOPIC_KO).map(([k, label]) => (
          <label key={k} className="block text-sm">
            {label}
            <textarea rows={3} value={form.linkText[k]} onChange={(e) => setForm((f) => ({ ...f, linkText: { ...f.linkText, [k]: e.target.value } }))} className={`${inputClass} mt-1 font-mono text-xs`} placeholder="국가기상위성센터 산성비 자료 | https://..." />
          </label>
        ))}
      </div>
      <Button onClick={save} icon="check">설정 저장</Button>
      {msg && <p className={`text-sm ${msg.type === 'error' ? 'text-red-600' : msg.type === 'ok' ? 'text-green-600' : 'text-blue-600'}`} role="status">{msg.text}</p>}
    </div>
  );
}

const th = 'px-3 py-2.5 text-left text-xs font-bold text-muted whitespace-nowrap';
const td = 'px-3 py-3 align-middle';

function SortHeader({ id, label, sort, setSort }) {
  const active = sort.key === id;
  return (
    <th className={th} aria-sort={active ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button onClick={() => setSort({ key: id, dir: active ? -sort.dir : 1 })} className="inline-flex items-center gap-1 hover:text-ink">
        {label}<Icon name="sort" size={13} className={active ? 'text-ink' : 'opacity-40'} />
      </button>
    </th>
  );
}

export default function TeacherApp({ user, onLogout }) {
  const [tab, setTab] = useState('overview');
  const [modal, setModal] = useState(null);
  const [envModal, setEnvModal] = useState(null);
  const [passRate, setPassRate] = useState(50);
  const [students, reloadStudents] = useLoad('/api/teacher/students', true);
  const [reports, reloadReports] = useLoad('/api/teacher/reports', true);
  const [reviews, reloadReviews] = useLoad('/api/teacher/review', true);
  const [quiz, reloadQuiz] = useLoad('/api/teacher/quiz', true);
  const [envs, reloadEnvs] = useLoad('/api/teacher/reports?unit=env', true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState({ key: 'studentId', dir: 1 });
  const mainRef = useRef(null);

  useEffect(() => {
    api('/api/settings').then((r) => r.success && setPassRate(Number(r.data.passRate) || 50));
  }, []);

  // 탭을 바꾸면 내용이 부드럽게 나타남
  useGSAP(() => {
    if (mainRef.current) enter(mainRef.current.querySelectorAll('[data-enter]'));
  }, { dependencies: [tab], scope: mainRef });

  function reloadAll() {
    reloadStudents();
    reloadReports();
    reloadReviews();
    reloadQuiz();
    reloadEnvs();
  }

  // ---------- 실제 데이터 합치기 ----------
  const reportById = Object.fromEntries(reports.data.map((r) => [r.studentId, r]));
  const reviewById = Object.fromEntries(reviews.data.filter((r) => r.unit === 'acidbase').map((r) => [r.studentId, r]));
  const quizById = Object.fromEntries(quiz.data.map((q) => [q.studentId, q]));
  const envById = Object.fromEntries(envs.data.map((e) => [e.studentId, e]));
  const rows = students.data.map((s) => {
    const report = reportById[s.studentId];
    const status = reportStatus(report, reviewById[s.studentId]);
    return { ...s, report, status, done: doneCount(s.progress), quiz: quizById[s.studentId], updatedAt: report ? report.updatedAt || report.submittedAt : '' };
  });
  const loading = students.loading || reports.loading || reviews.loading;

  const total = rows.length;
  const submitted = rows.filter((r) => r.status !== 'none').length;
  const pending = rows.filter((r) => r.status === 'pending').length;
  const reviewed = rows.filter((r) => r.status === 'reviewed').length;
  const passed = quiz.data.filter((q) => q.totalQuestions && (q.score / q.totalQuestions) * 100 >= passRate).length;
  const recent = rows.filter((r) => r.report).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, 5);

  const q = query.trim().toLowerCase();
  const STATUS_ORDER = { none: 0, pending: 1, reviewed: 2 };
  const visible = rows
    .filter((r) => (filter === 'all' || r.status === filter) && (!q || r.studentName.toLowerCase().includes(q) || r.studentId.toLowerCase().includes(q)))
    .sort((a, b) => {
      const k = sort.key;
      const va = k === 'status' ? STATUS_ORDER[a.status] : k === 'quiz' ? (a.quiz ? a.quiz.score : -1) : a[k] ?? '';
      const vb = k === 'status' ? STATUS_ORDER[b.status] : k === 'quiz' ? (b.quiz ? b.quiz.score : -1) : b[k] ?? '';
      return (typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb), 'ko')) * sort.dir;
    });

  // 문항별 오답 학생 수 (최근 시도 기준)
  const wrongCounts = QUIZ.map((qq) => ({
    id: qq.id.toUpperCase(),
    concept: quizConceptKo(qq.id),
    n: quiz.data.filter((r) => (r.wrongItems || '').split(' / ').some((w) => w.startsWith(qq.id.toUpperCase() + '('))).length,
  }));
  const maxWrong = Math.max(1, ...wrongCounts.map((w) => w.n));

  const openReport = (row) => row.report && setModal({ ...row.report, studentName: row.studentName });

  return (
    <div className="min-h-screen">
      <header className="bg-white border-b border-line sticky top-0 z-30">
        <div className="h-[3px] spectrum-bar" aria-hidden />
        <div className="max-w-6xl mx-auto flex flex-wrap items-center gap-3 px-3 md:px-5 py-2">
          <div className="flex items-center gap-2.5 mr-2">
            <span className="w-9 h-9 rounded-[10px] bg-ink text-white flex items-center justify-center"><Icon name="flask" size={20} /></span>
            <span className="leading-tight"><span className="block font-extrabold text-[15px] text-ink">산과 염기 실험실</span><span className="block text-xs text-muted">선생님 대시보드</span></span>
          </div>
          <nav className="order-last md:order-none w-full md:w-auto md:flex-1 flex gap-0.5 overflow-x-auto" role="tablist" aria-label="선생님 메뉴">
            {TABS.map((tb) => (
              <button key={tb.id} role="tab" aria-selected={tab === tb.id} onClick={() => setTab(tb.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 h-10 px-3 rounded-lg text-sm font-bold ${tab === tb.id ? 'bg-ink text-white' : 'text-ink-2 hover:bg-paper'}`}>
                <Icon name={tb.icon} size={17} />{tb.label}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden sm:inline text-sm text-muted">{user.teacherName} 선생님</span>
            <Button variant="ghost" size="sm" icon="logout" onClick={onLogout}>로그아웃</Button>
          </div>
        </div>
      </header>

      <main ref={mainRef} className="max-w-6xl mx-auto px-3 md:px-5 py-6">
        {tab === 'overview' && (
          <>
            <PageHeader eyebrow="개요" title="우리 반 학습 현황" desc="학생 기록, 보고서, 퀴즈 결과로 계산한 실제 수치예요." actions={<Button variant="secondary" size="sm" icon="refresh" onClick={reloadAll}>새로고침</Button>} />
            <div data-enter className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Stat label="등록 학생" value={total} suffix="명" />
              <Stat label="보고서 제출" value={submitted} suffix={`/ ${total}`} hint={`미제출 ${total - submitted}명`} />
              <Stat label="검토 대기" value={pending} suffix="건" hint={`검토 완료 ${reviewed}건`} />
              <Stat label="퀴즈 통과" value={passed} suffix={`/ ${quiz.data.length}`} hint={`응시 ${quiz.data.length}명 · 기준 ${passRate}%`} />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-4 mt-4 items-start">
              <Card data-enter className="p-5">
                <SectionTitle>활동별 완료 학생 수</SectionTitle>
                {total === 0 ? <p className="text-sm text-muted">아직 등록된 학생이 없어요.</p> : (
                  <ul className="space-y-3">
                    {ACTIVITIES.map(([id, label, f]) => {
                      const n = rows.filter((r) => r.progress && f(r.progress)).length;
                      return (
                        <li key={id}>
                          <div className="flex justify-between text-sm mb-1"><span className="font-bold text-ink">{label}</span><span className="text-muted"><CountUp value={n} /> / {total}명</span></div>
                          <Progress value={n} max={total} label={label} />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
              <Card data-enter className="p-5">
                <SectionTitle aside={<Button variant="ghost" size="sm" iconRight="arrow" onClick={() => { setFilter('pending'); setTab('students'); }}>검토하러 가기</Button>}>최근 제출된 보고서</SectionTitle>
                {recent.length === 0 ? <p className="text-sm text-muted">아직 제출된 보고서가 없어요.</p> : (
                  <ul className="divide-y divide-line">
                    {recent.map((r) => (
                      <li key={r.studentId} className="py-2.5 flex items-center gap-2">
                        <span className="flex-1 min-w-0"><span className="font-bold text-ink">{r.studentName}</span> <span className="text-xs text-muted">{r.studentId}</span><span className="block text-xs text-muted">{formatDate(r.updatedAt)}</span></span>
                        <Badge tone={STATUS[r.status][1]}>{STATUS[r.status][0]}</Badge>
                        <Button variant="secondary" size="sm" onClick={() => openReport(r)}>보기</Button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          </>
        )}

        {tab === 'students' && (
          <>
            <PageHeader eyebrow="학생·보고서" title="학생 목록과 보고서 검토" desc="제출 상태를 확인하고, 보고서를 열어 피드백을 남기세요." actions={<Button variant="secondary" size="sm" icon="refresh" onClick={reloadAll}>새로고침</Button>} />
            <Card data-enter className="p-4">
              <div className="flex flex-wrap gap-2 mb-3">
                <label className="relative flex-1 min-w-[12rem]">
                  <span className="sr-only">이름 또는 학번 검색</span>
                  <Icon name="search" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="이름 또는 학번 검색" className={`${inputClass} pl-10`} />
                </label>
                <label className="sr-only" htmlFor="status-filter">보고서 상태</label>
                <select id="status-filter" value={filter} onChange={(e) => setFilter(e.target.value)} className={`${inputClass} w-auto`}>
                  <option value="all">전체 ({total})</option>
                  <option value="none">미제출 ({total - submitted})</option>
                  <option value="pending">검토 대기 ({pending})</option>
                  <option value="reviewed">검토 완료 ({reviewed})</option>
                </select>
              </div>
              <div className="overflow-x-auto -mx-4">
                <table className="w-full text-sm">
                  <thead className="border-y border-line bg-paper/60">
                    <tr>
                      <SortHeader id="studentId" label="학번" sort={sort} setSort={setSort} />
                      <SortHeader id="studentName" label="이름" sort={sort} setSort={setSort} />
                      <SortHeader id="done" label="학습 진도" sort={sort} setSort={setSort} />
                      <SortHeader id="status" label="보고서" sort={sort} setSort={setSort} />
                      <SortHeader id="quiz" label="퀴즈 최고" sort={sort} setSort={setSort} />
                      <SortHeader id="updatedAt" label="최근 제출" sort={sort} setSort={setSort} />
                      <th className={th}><span className="sr-only">보기</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {loading && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted">불러오는 중…</td></tr>}
                    {!loading && students.error && <tr><td colSpan={7} className="px-4 py-8 text-center text-red-700">오류: {students.error}</td></tr>}
                    {!loading && !students.error && visible.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted">{total ? '조건에 맞는 학생이 없어요.' : '등록된 학생이 없습니다.'}</td></tr>}
                    {!loading && visible.map((r) => (
                      <tr key={r.studentId} className="hover:bg-paper/60">
                        <td className={`${td} text-muted`}>{r.studentId}</td>
                        <td className={`${td} font-bold text-ink`}>{r.studentName}</td>
                        <td className={td}><ProgressCell p={r.progress} /></td>
                        <td className={td}><Badge tone={STATUS[r.status][1]}>{STATUS[r.status][0]}</Badge></td>
                        <td className={td}>{r.quiz ? `${r.quiz.score}/${r.quiz.totalQuestions}` : <span className="text-muted">—</span>}</td>
                        <td className={`${td} text-muted whitespace-nowrap`}>{r.updatedAt ? formatDate(r.updatedAt) : '—'}</td>
                        <td className={`${td} text-right`}>{r.report && <Button variant={r.status === 'pending' ? 'primary' : 'secondary'} size="sm" onClick={() => openReport(r)}>{r.status === 'pending' ? '검토하기' : '상세보기'}</Button>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}

        {tab === 'quiz' && (
          <>
            <PageHeader eyebrow="퀴즈" title="퀴즈 결과" desc={`재학습 기준 ${passRate}% 미만은 "보충 필요"로 표시돼요. 기준은 설정에서 바꿀 수 있어요.`} actions={<Button variant="secondary" size="sm" icon="refresh" onClick={reloadQuiz}>새로고침</Button>} />
            {!quiz.loading && quiz.data.length > 0 && (
              <Card data-enter className="p-5 mb-4">
                <SectionTitle>문항별 오답 학생 수 <span className="text-sm font-medium text-muted">(최근 시도 기준, {quiz.data.length}명)</span></SectionTitle>
                <ul className="space-y-2">
                  {wrongCounts.map((w) => (
                    <li key={w.id} className="grid grid-cols-[minmax(0,14rem)_1fr_2.5rem] items-center gap-3 text-sm">
                      <span className="truncate text-ink">{w.id} {w.concept}</span>
                      <Progress value={w.n} max={maxWrong} label={`${w.id} 오답`} />
                      <span className="text-right font-bold text-ink-2">{w.n}명</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            <Card data-enter className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-line bg-paper/60">
                  <tr><th className={th}>학번</th><th className={th}>이름</th><th className={th}>최고 점수</th><th className={th}>최근 점수</th><th className={th}>도전 횟수</th><th className={th}>최근 오답 (개념)</th><th className={th}>최근 제출</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  <TableState state={quiz} cols={7} empty="퀴즈 결과가 없습니다." />
                  {!quiz.loading && quiz.data.map((qq) => {
                    const pct = qq.totalQuestions ? Math.round((qq.latestScore / qq.totalQuestions) * 100) : 0;
                    const needHelp = pct < passRate;
                    return (
                      <tr key={qq.studentId}>
                        <td className={`${td} text-muted`}>{qq.studentId}</td>
                        <td className={`${td} font-bold text-ink`}>{qq.studentName} {needHelp && <Badge tone="danger">보충 필요</Badge>}</td>
                        <td className={td}><Badge tone={qq.score === qq.totalQuestions ? 'success' : 'neutral'}>{qq.score}/{qq.totalQuestions}</Badge></td>
                        <td className={td}>{qq.latestScore}/{qq.totalQuestions}</td>
                        <td className={td}>{qq.attempts}회</td>
                        <td className={`${td} text-xs text-ink-2`}>{qq.wrongItems || '없음'}</td>
                        <td className={`${td} text-muted whitespace-nowrap`}>{formatDate(qq.latestAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          </>
        )}

        {tab === 'env' && (
          <>
            <PageHeader eyebrow="환경 조사" title="환경 산성화 조사 활동지" actions={<Button variant="secondary" size="sm" icon="refresh" onClick={reloadEnvs}>새로고침</Button>} />
            <Card data-enter className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-line bg-paper/60"><tr><th className={th}>학번</th><th className={th}>이름</th><th className={th}>주제</th><th className={th}>저장일</th><th className={th}><span className="sr-only">보기</span></th></tr></thead>
                <tbody className="divide-y divide-line">
                  <TableState state={envs} cols={5} empty="저장된 활동지가 없습니다." />
                  {!envs.loading && envs.data.map((r) => (
                    <tr key={r.studentId}>
                      <td className={`${td} text-muted`}>{r.studentId}</td>
                      <td className={`${td} font-bold text-ink`}>{r.studentName}</td>
                      <td className={td}>{ENV_TOPIC_KO[(r.reportData || {}).topic] || '-'}</td>
                      <td className={`${td} text-muted`}>{formatDate(r.updatedAt || r.submittedAt)}</td>
                      <td className={`${td} text-right`}><Button variant="secondary" size="sm" onClick={() => setEnvModal(r)}>상세보기</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <p className="text-xs text-muted mt-2">환경 조사 제출 {Object.keys(envById).length}명 / 등록 학생 {total}명</p>
          </>
        )}

        {tab === 'invent' && <InventAdmin />}
        {tab === 'settings' && (
          <>
            <PageHeader eyebrow="설정" title="수업 설정" desc="퀴즈 기준, 보고서 형식, 영상, 캔바와 조사 자료 링크를 관리해요." />
            <Card data-enter className="p-5 md:p-6"><Settings onSaved={(st) => setPassRate(Number(st.passRate) || 50)} /></Card>
          </>
        )}
      </main>

      {modal && (
        <ReportModal
          report={modal}
          review={reviewById[modal.studentId]}
          onClose={() => setModal(null)}
          onReviewed={() => reloadReviews()}
        />
      )}
      {envModal && <EnvModal item={envModal} onClose={() => setEnvModal(null)} />}
    </div>
  );
}
