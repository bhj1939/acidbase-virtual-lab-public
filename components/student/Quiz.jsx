'use client';

import { useState } from 'react';
import { api, speak } from '@/lib/client';
import { QUIZ, isAnswered, isCorrect, logActivity, quizConceptKo, recommendActivities, stamp } from '@/lib/content';
import Mascot from '@/components/Mascot';
import { TYPE } from '@/lib/typeStyle';
import { useStudent } from './StudentContext';

const CIRCLED = ['①', '②', '③', '④', '⑤'];

// 그림 문항: 시험관 그림 (색 이름도 글로 함께 보여 줌)
function Picture({ picture, small }) {
  const { t } = useStudent();
  return (
    <figure className={`flex flex-col items-center ${small ? 'items-start' : 'mb-4'}`}>
      <svg viewBox="0 0 80 160" className={small ? 'w-10 h-20' : 'w-20 h-40'} role="img" aria-label={t(`quiz_pic.${picture.drop}`)}>
        <path d="M25 10 L25 120 Q25 145 40 145 Q55 145 55 120 L55 10" fill="rgba(255,255,255,0.8)" stroke="#64748b" strokeWidth="4" />
        <path d="M28 50 L28 118 Q28 140 40 140 Q52 140 52 118 L52 50" fill={picture.tube} />
      </svg>
      <figcaption className={small ? 'text-xs text-muted font-bold' : 'text-sm text-gray-700 font-bold'}>{t(`quiz_pic.${picture.drop}`)}</figcaption>
    </figure>
  );
}

// 분류 문항: 카드마다 산성·염기성 고르기
function SortItems({ q, value, onSelect, reveal, disabled }) {
  const { t } = useStudent();
  const v = value || {};
  return (
    <div className="grid gap-2">
      {q.items.map((it) => (
        <div key={it} className={`flex flex-wrap items-center gap-2 rounded-2xl p-2 border-2 ${reveal ? (v[it] === q.answer[it] ? 'border-[#39A672] bg-[#E9F7EF]' : 'border-red-300 bg-red-50') : 'border-line bg-white'}`}>
          <span className="flex-1 font-bold min-w-[8rem]">{t(`opt.${it}`)}</span>
          {['산성', '염기성'].map((type) => (
            <button key={type} role="radio" aria-checked={v[it] === type} aria-label={`${t(`opt.${it}`)}: ${t(`opt.${type}`)}`} disabled={disabled}
              onClick={() => onSelect({ ...v, [it]: type })}
              className={`px-4 py-2 rounded-xl border-2 font-extrabold ${v[it] === type ? TYPE[type === '산성' ? 'acid' : 'base'].solid : 'bg-white border-line'}`}>
              {TYPE[type === '산성' ? 'acid' : 'base'].icon} {t(`opt.${type}`)}
            </button>
          ))}
          {reveal && v[it] !== q.answer[it] && <span className="w-full text-xs text-red-700">→ {t(`opt.${q.answer[it]}`)}</span>}
        </div>
      ))}
    </div>
  );
}

function Options({ q, selected, onSelect, reveal, disabled, big }) {
  const { t } = useStudent();
  if (q.type === 'sort') return <SortItems q={q} value={selected} onSelect={onSelect} reveal={reveal} disabled={disabled} />;
  const values = q.type === 'ox' ? ['O', 'X'] : q.options;
  return (
    <div className={q.type === 'ox' ? 'grid grid-cols-2 gap-3' : 'grid sm:grid-cols-2 gap-3'} role="radiogroup">
      {values.map((v, i) => {
        // O는 옅은 파랑, X는 옅은 살구색 (Canva 시안)
        const ox = q.type === 'ox' ? (v === 'O' ? 'bg-[#EAF3FF] border-[#CFE3FC] text-accent' : 'bg-[#FFEFE6] border-[#F8D9C6] text-[#E8590C]') : 'bg-white border-line text-ink';
        let cls = `${ox} hover:border-accent`;
        if (reveal) {
          if (v === q.answer) cls = 'bg-[#E9F7EF] border-[#39A672] text-[#1E7A4E]';
          else if (v === selected) cls = 'bg-red-50 border-red-400 text-red-700';
          else cls = `${ox} opacity-60`;
        } else if (v === selected) {
          cls = `${ox} !border-accent ring-4 ring-accent/20 scale-[1.02]`;
        }
        const label = q.type === 'ox' ? v : `${CIRCLED[i]} ${t(`opt.${v}`)}`;
        return (
          <button
            key={v}
            role="radio"
            aria-checked={v === selected}
            aria-label={q.type === 'ox' ? v : t(`opt.${v}`)}
            disabled={disabled}
            onClick={() => onSelect(v)}
            className={`rounded-3xl border-2 font-black transition-all ${big ? (q.type === 'ox' ? 'py-8 md:py-12 text-7xl md:text-8xl' : 'py-4 px-4 text-lg') : q.type === 'ox' ? 'py-2 px-3 text-2xl' : 'py-2 px-3 text-sm'} ${cls}`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

// 결과 화면 문구에서 이모지를 빼고 차분하게 보여 줌
const plain = (v) => String(v).replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s{2,}/g, ' ').trim();
const noNumber = (v) => plain(v).replace(/^\d+\.\s*/, '');

function answerText(t, q, v) {
  if (v === undefined || v === null || v === '') return '—';
  if (q.type === 'sort') return q.items.map((it) => `${t(`opt.${it}`)} → ${v[it] ? t(`opt.${v[it]}`) : '—'}`).join(', ');
  return q.type === 'ox' ? v : t(`opt.${v}`);
}

// 과냥이 해설: 전체 한마디 + 다음 활동 (문제별 해설은 각 문제 안에 보여 줌)
function CoachCard({ coach, wrong }) {
  const { t, progress, goTab, goConcept, setLabExp } = useStudent();
  const recs = recommendActivities(wrong.map((x) => x.id), progress);
  function go(rec) {
    if (rec.tab === 'concept') return goConcept(rec.slide || 0);
    if (rec.exp) setLabExp(rec.exp);
    goTab(rec.tab);
  }
  return (
    <section className="rounded-3xl bg-white border border-line p-5 md:p-6 shadow-[var(--shadow-1)]">
      <div className="flex items-center gap-3">
        <Mascot size={44} mood="curious" className="shrink-0" />
        <h3 className="font-black text-lg text-ink">{t('coach_title')}</h3>
        {coach.state === 'done' && <span className="ml-auto text-xs font-bold text-muted">{plain(coach.ai ? t('ai_badge_ai') : t('ai_badge_basic'))}</span>}
      </div>
      {coach.state === 'loading' && <p className="mt-3 text-muted animate-pulse" role="status">{t('coach_loading')}</p>}
      {coach.state === 'done' && (
        <p className="mt-3 text-[1rem] text-ink-2 whitespace-pre-line leading-relaxed" role="status">
          {coach.ai ? coach.text : wrong.length === 0 ? t('coach_basic_perfect') : t('coach_basic', { n: wrong.length, c: wrong.map((x) => t(`q.${x.id}.concept`)).join(', ') })}
        </p>
      )}
      {recs.length > 0 && (
        <div className="mt-4 pt-4 border-t border-line">
          <p className="text-sm font-extrabold text-muted mb-2">{plain(t('coach_next'))}</p>
          <ul className="grid sm:grid-cols-3 gap-2">
            {recs.map((rec) => (
              <li key={rec.key}>
                <button onClick={() => go(rec)} className="w-full h-full text-left rounded-2xl border border-line hover:border-accent bg-[#F8FAFD] px-4 py-3">
                  <span className="block font-bold text-ink">{plain(t(`rec.${rec.key}.title`))}</span>
                  <span className="block text-xs text-muted mt-1">{plain(t(`rec.${rec.key}.why`))}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

// [추가] 틀린 문제와 같은 개념의 유사 문제
function SimilarQuestion({ q }) {
  const { t } = useStudent();
  const [picked, setPicked] = useState(null);
  const s = { ...q.similar, id: q.id + 's' };
  const correct = isCorrect(s, picked);
  return (
    <div className="rounded-2xl border border-line bg-[#F8FAFD] p-4">
      <p className="font-bold text-ink mb-3">{t(`q.${q.id}.s_text`)}</p>
      {s.picture && <Picture picture={s.picture} />}
      <Options q={s} selected={picked} onSelect={setPicked} reveal={correct} disabled={correct} />
      {isAnswered(s, picked) && (
        <p className={`mt-3 text-sm px-3 py-2 rounded-xl ${correct ? 'bg-[#E9F7EF] text-[#1E7A4E]' : 'bg-[#FFF4EE] text-[#C2410C]'}`}>
          {correct ? plain(t('quiz_similar_ok')) + ' ' + t(`q.${q.id}.s_explain`) : plain(t('quiz_similar_no'))}
        </p>
      )}
    </div>
  );
}

// 문제 다시 보기 한 줄: 맞힌 문제는 접고, 틀린 문제는 펼쳐서 내 답·정답·풀이·과냥이 한마디
function ReviewItem({ q, no, value, note }) {
  const { t, goConcept } = useStudent();
  const ok = isCorrect(q, value);
  const [open, setOpen] = useState(!ok);
  const [similar, setSimilar] = useState(false);
  const tone = ok ? 'text-[#1E7A4E]' : 'text-[#C2410C]';
  return (
    <li className="border-t border-line first:border-t-0">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="w-full flex items-start gap-3 py-4 text-left">
        <span className={`shrink-0 w-8 h-8 rounded-full grid place-items-center text-sm font-black ${ok ? 'bg-[#E9F7EF]' : 'bg-[#FFF1EA]'} ${tone}`}>{no}</span>
        <span className="flex-1 pt-1 font-bold text-ink leading-snug break-keep">{noNumber(t(`q.${q.id}.text`))}</span>
        <span className={`shrink-0 pt-1 text-sm font-extrabold ${tone}`}>{ok ? t('quiz_mark_ok') : t('quiz_mark_no')}</span>
        <svg viewBox="0 0 20 20" className={`shrink-0 mt-1.5 w-4 h-4 text-muted transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      </button>
      {open && (
        <div className="pb-5 pl-11 space-y-3">
          {q.picture && <Picture picture={q.picture} small />}
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[0.9375rem]">
            <dt className="font-bold text-muted">{t('quiz_my_answer')}</dt>
            <dd className={`font-bold ${tone}`}>{answerText(t, q, value)}</dd>
            {!ok && (
              <>
                <dt className="font-bold text-muted">{t('quiz_answer_lbl')}</dt>
                <dd className="font-bold text-[#1E7A4E]">{answerText(t, q, q.answer)}</dd>
              </>
            )}
          </dl>
          <div className="rounded-2xl bg-[#F6F8FB] px-4 py-3">
            <p className="text-xs font-extrabold text-muted mb-1">{t('quiz_explain_lbl')}</p>
            <p className="text-[0.9375rem] leading-relaxed text-ink">{t(`q.${q.id}.explain`)}</p>
          </div>
          {note && (
            <div className="rounded-2xl border border-[#E2D9FB] px-4 py-3">
              <p className="text-xs font-extrabold text-[#5E3BC6] mb-1">{t('quiz_note_lbl')}</p>
              <p className="text-[0.9375rem] leading-relaxed text-ink">{note}</p>
            </div>
          )}
          {!ok && (
            <div className="flex flex-wrap gap-2">
              <button onClick={() => goConcept(q.conceptSlide)} className="min-h-11 px-4 rounded-xl border border-line bg-white text-sm font-bold text-ink hover:border-accent">{plain(t('quiz_go_concept', { c: t(`q.${q.id}.concept`) }))}</button>
              <button onClick={() => setSimilar(!similar)} aria-expanded={similar} className="min-h-11 px-4 rounded-xl border border-line bg-white text-sm font-bold text-ink hover:border-accent">{plain(t('quiz_similar'))}</button>
            </div>
          )}
          {similar && <SimilarQuestion q={q} />}
        </div>
      )}
    </li>
  );
}

export default function Quiz() {
  const { t, lang, progress, updateProgress, settings, goConcept, goTab } = useStudent();
  const [coach, setCoach] = useState({ state: 'idle' });
  const [answers, setAnswers] = useState({});
  const [index, setIndex] = useState(0);
  const [submitted, setSubmitted] = useState(null);
  const [needAnswer, setNeedAnswer] = useState(false);
  const [serverMsg, setServerMsg] = useState('');
  const [hints, setHints] = useState({});
  const [only, setOnly] = useState(null); // 틀린 문제만 다시 풀 때: 문제 id 목록
  const passRate = Number(settings.passRate) || 50;
  const list = only ? QUIZ.filter((x) => only.includes(x.id)) : QUIZ;
  const q = list[Math.min(index, list.length - 1)];
  const n = QUIZ.length;

  function select(v) {
    setAnswers((a) => ({ ...a, [q.id]: v }));
    setNeedAnswer(false);
  }

  function next() {
    if (!isAnswered(q, answers[q.id])) return setNeedAnswer(true);
    if (index < list.length - 1) setIndex(index + 1);
  }

  async function check() {
    const missing = list.findIndex((x) => !isAnswered(x, answers[x.id]));
    if (missing >= 0) {
      setIndex(missing);
      setNeedAnswer(true);
      return;
    }
    const wrong = QUIZ.filter((x) => !isCorrect(x, answers[x.id]));
    const correct = n - wrong.length;
    const percentage = Math.round((correct / n) * 100);
    const passed = percentage >= passRate;
    setSubmitted({ correct, percentage, passed, wrong });
    setServerMsg('');
    setCoach({ state: 'loading' });
    api('/api/student/coach', { method: 'POST', body: { answers, lang } }).then((c) => {
      setCoach({ state: 'done', ai: !!(c.success && c.ai && c.text), text: c.text || '', items: c.items || {} });
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const at = stamp();
    updateProgress((p) => {
      logActivity(p, 'quiz', `${correct}/${n}`, at);
      p.quiz.attempts += 1;
      p.quiz.last = correct;
      p.quiz.best = Math.max(p.quiz.best, correct);
      p.quiz.passed = p.quiz.passed || passed;
    });

    // 선생님 화면용 오답 기록은 한국어 개념 이름으로 저장
    const r = await api('/api/student/quiz', {
      method: 'POST',
      body: { score: correct, totalQuestions: n, wrongItems: wrong.map((x) => `${x.id.toUpperCase()}(${quizConceptKo(x.id)})`) },
    });
    if (r.success) {
      setServerMsg(r.message);
      if (r.attempts) updateProgress((p) => (p.quiz.attempts = Math.max(p.quiz.attempts, r.attempts)));
    } else {
      setServerMsg('⚠️ ' + r.message);
    }
  }

  function retry() {
    setAnswers({});
    setSubmitted(null);
    setIndex(0);
    setOnly(null);
    setHints({});
    setNeedAnswer(false);
    setServerMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // 틀린 문제만 다시 풀기 (맞힌 문제의 답은 그대로 둠)
  function retryWrong() {
    const ids = submitted.wrong.map((x) => x.id);
    setAnswers((a) => {
      const next = { ...a };
      ids.forEach((id) => delete next[id]);
      return next;
    });
    setOnly(ids);
    setSubmitted(null);
    setIndex(0);
    setHints({});
    setNeedAnswer(false);
    setServerMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ---------- 결과 화면: 점수 요약 → 과냥이 해설 → 문제별 피드백 ----------
  if (submitted) {
    const { correct, percentage, passed, wrong } = submitted;
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <section className="rounded-3xl bg-white border border-line p-5 md:p-7 shadow-[var(--shadow-1)]">
          <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
            <div role="status">
              <p className="text-sm font-bold text-muted">{t('quiz_score_lbl')}</p>
              <p className="text-5xl font-black text-ink leading-none mt-1">{correct} / {n}</p>
              <p className="text-muted font-bold mt-1">{percentage}%</p>
            </div>
            <ol className="flex flex-wrap gap-1.5" aria-hidden>
              {QUIZ.map((x, i) => {
                const ok = isCorrect(x, answers[x.id]);
                return <li key={x.id} className={`w-8 h-8 rounded-full grid place-items-center text-sm font-black ${ok ? 'bg-[#E9F7EF] text-[#1E7A4E]' : 'bg-[#FFF1EA] text-[#C2410C]'}`}>{i + 1}</li>;
              })}
            </ol>
          </div>
          <div className="mt-5 pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className={`font-extrabold ${passed ? 'text-[#1E7A4E]' : 'text-[#C2410C]'}`}>{plain(passed ? t('quiz_pass_msg') : t('quiz_remedial', { r: passRate }))}</p>
              {!passed && <p className="text-sm text-muted mt-0.5">{plain(t('quiz_remedial_desc'))}</p>}
              {serverMsg && <p className="text-xs text-muted mt-1">{plain(serverMsg)}</p>}
            </div>
            {passed && <button onClick={() => goTab('life')} className="min-h-12 px-5 rounded-xl bg-accent text-white font-extrabold">{plain(t('quiz_go_life'))}</button>}
          </div>
        </section>

        <CoachCard coach={coach} wrong={wrong} />

        <section className="rounded-3xl bg-white border border-line px-5 md:px-7 pt-5 pb-6 shadow-[var(--shadow-1)]">
          <h3 className="text-xl font-black text-ink">{t('quiz_review')}</h3>
          <ol className="mt-2">
            {QUIZ.map((x, i) => <ReviewItem key={x.id} q={x} no={i + 1} value={answers[x.id]} note={coach.ai ? coach.items?.[x.id] : ''} />)}
          </ol>
          <div className="grid sm:grid-cols-2 gap-3 mt-4">
            {wrong.length > 0 && <button onClick={retryWrong} className="min-h-14 rounded-2xl bg-ink text-white text-lg font-extrabold">{plain(t('quiz_retry_wrong', { n: wrong.length }))}</button>}
            <button onClick={retry} className="min-h-14 rounded-2xl bg-white border border-line text-ink text-lg font-extrabold">{plain(t('quiz_retry'))}</button>
          </div>
        </section>
      </div>
    );
  }

  // ---------- 한 문제씩 (Canva 시안 6쪽: 이어진 번호 막대 · 큰 질문 · 큰 O/X · 오른쪽 과냥이 아래 힌트·다음 버튼) ----------
  const nav = (
    <div className="flex flex-col gap-3 w-full">
      {!hints[q.id] && <button onClick={() => setHints((h) => ({ ...h, [q.id]: true }))} className="btn-candy w-full px-5 py-3.5 text-lg bg-white border border-line text-ink">💡 {t('quiz_hint')}</button>}
      {index < list.length - 1
        ? <button onClick={next} className="btn-candy w-full px-6 py-3.5 text-lg text-white bg-accent">{t('quiz_next')} →</button>
        : <button onClick={check} className="btn-candy w-full px-6 py-3.5 text-lg text-white bg-accent">{t('quiz_check')}</button>}
    </div>
  );
  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[36px] md:text-[46px] font-black text-ink leading-tight">{t('nav_quiz')}</h1>
          <p className="text-muted text-base md:text-lg font-medium mt-1">{t('quiz_desc')}</p>
        </div>
        {progress.quiz.attempts > 0 && (
          <span className="px-3 py-1.5 rounded-full bg-white/90 border border-line text-sm font-bold text-accent">{t('quiz_attempts', { a: progress.quiz.attempts, b: progress.quiz.best, n })}{progress.quiz.passed ? ` · ${t('quiz_passed')}` : ''}</span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_250px] gap-5 items-stretch">
        <div className="space-y-4 min-w-0">
          <ol className="flex items-center w-fit max-w-full overflow-x-auto rounded-full bg-white/90 border border-line px-2 py-1.5 shadow-[var(--shadow-1)]">
            {list.map((x, i) => (
              <li key={x.id} className="flex items-center">
                {i > 0 && <span className="w-3 md:w-7 h-0.5 bg-[#CFDDF0]" aria-hidden />}
                <button onClick={() => { setIndex(i); setNeedAnswer(false); }} aria-label={t('quiz_n_of', { i: i + 1, n: list.length })} aria-current={i === index}
                  className={`w-9 h-9 md:w-10 md:h-10 rounded-full font-black transition-all ${i === index ? 'bg-accent text-white shadow-[0_6px_14px_rgba(0,118,242,0.3)]' : isAnswered(x, answers[x.id]) ? 'bg-sky text-accent border border-[#9CC7F7]' : 'bg-white text-ink-2 border border-[#9CC7F7]'}`}>
                  {QUIZ.indexOf(x) + 1}
                </button>
              </li>
            ))}
          </ol>
          <div className="card-pop p-5 md:p-8 !bg-white/95">
            <div key={q.id} className="animate-slide">
              <div className="flex justify-between gap-3 items-start">
                <p className="font-display font-black text-[24px] md:text-[34px] text-ink leading-snug mb-6 break-keep">{t(`q.${q.id}.text`)}</p>
                <button data-no-tts onClick={() => speak(`${t(`q.${q.id}.text`)}. ${q.type === 'ox' ? t('quiz_listen_ox') : (q.options || q.items).map((o) => t(`opt.${o}`)).join(', ')}`)} className="text-2xl w-11 h-11 rounded-full bg-sky shrink-0" aria-label={t('listen')}>🔊</button>
              </div>
              {q.picture && <Picture picture={q.picture} />}
              <Options q={q} selected={answers[q.id]} onSelect={select} big />
              {hints[q.id] && <p className="mt-4 text-base rounded-2xl bg-[#FFF4CC] border border-[#F7E3A1] p-3 text-[#6B4E00] font-medium" role="status">💡 {t(`q.${q.id}.hint`)}</p>}
              {needAnswer && <p className="mt-3 text-center text-[#C2410C] font-bold">{t('quiz_need_all')}</p>}
            </div>
            <div className="flex justify-between items-center gap-2 mt-6">
              <button onClick={() => { setIndex(Math.max(0, index - 1)); setNeedAnswer(false); }} className={`btn-candy px-5 py-3 bg-white border border-line text-ink-2 ${index === 0 ? 'invisible' : ''}`}>← {t('prev')}</button>
              <span className="font-bold text-muted">{t('quiz_n_of', { i: index + 1, n: list.length })}</span>
            </div>
          </div>
          <div className="lg:hidden">{nav}</div>
        </div>
        <div className="hidden lg:flex flex-col justify-end gap-4">
          <Mascot pose="tube" className="w-full h-auto drop-shadow-[0_14px_18px_rgba(11,42,91,0.16)]" />
          {nav}
        </div>
      </div>
    </div>
  );
}
