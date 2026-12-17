'use client';

import { useEffect, useRef, useState } from 'react';
import { ANSWER_VALUES, CLASSIFY_CARDS, CORRECT_ACIDS, CORRECT_BASES, REPORT_INDICATORS, REPORT_SOLUTIONS, SOLUTIONS, recordLines } from '@/lib/content';
import Mascot, { MascotSays } from '@/components/Mascot';
import { TYPE } from '@/lib/typeStyle';
import { useStudent } from './StudentContext';
import { Confetti } from './common';
import { FIELD_PAGE } from './useNotebook';

const EXPERIMENTS = ['indicator', 'property', 'mixing'];

const CHIP = {
  '붉은색': { bg: '#dc143c', ring: 'ring-red-300', icon: '🔴' },
  '푸른색': { bg: '#4169e1', ring: 'ring-blue-300', icon: '🔵' },
  '변화 없음': { bg: '#e5e7eb', ring: 'ring-gray-300', icon: '⚪' },
};
const IND_COLOR = { 'red-litmus': '#dc143c', 'blue-litmus': '#4169e1', phenol: '#f9a8d4' };

// 한 쪽: 지시약 하나 × 용액 6개
function IndicatorPage({ ind }) {
  const { t, notebook, testResults } = useStudent();
  const { report, setAnswer, checked } = notebook;
  const mine = testResults.filter((r) => r.indId === ind);
  return (
    <div>
      <div className="flex items-center gap-3 mb-3">
        <span className="w-6 h-10 rounded-md shadow border-2 border-white" style={{ background: IND_COLOR[ind] }} aria-hidden />
        <h4 className="text-lg md:text-xl text-ink font-display">{t('report_ind_q', { indicator: t(`ind.${ind}`) })}</h4>
      </div>
      <div className="grid gap-2">
        {REPORT_SOLUTIONS.map((sol) => {
          const k = `${ind}-${sol}`;
          const v = report.answers[k] || '';
          const status = checked && checked.cells[k];
          const emoji = SOLUTIONS.find((s) => s.id === sol).emoji;
          return (
            <div key={k} className={`flex flex-wrap items-center gap-2 rounded-2xl p-2 md:p-3 border-4 ${status === 'ok' ? 'border-green-300 bg-green-50' : status === 'wrong' ? 'border-red-300 bg-red-50' : status === 'empty' ? 'border-orange-300 bg-orange-50' : 'border-transparent bg-white/80'}`}>
              <span className="w-40 md:w-48 font-bold text-gray-700 flex items-center gap-2"><span className="text-2xl" aria-hidden>{emoji}</span>{t(`sol.${sol}`)}</span>
              <div className="flex flex-1 gap-2" role="radiogroup" aria-label={`${t(`ind.${ind}`)} - ${t(`sol.${sol}`)}`}>
                {ANSWER_VALUES.map((val) => (
                  <button
                    key={val}
                    role="radio"
                    aria-checked={v === val}
                    onClick={() => setAnswer(k, v === val ? '' : val)}
                    className={`flex-1 flex items-center justify-center gap-1 px-2 py-2 rounded-xl border-2 text-sm font-bold transition-all ${v === val ? `ring-4 ${CHIP[val].ring} border-white scale-105 shadow` : 'border-gray-200 bg-white hover:border-ink-2'}`}
                    style={v === val ? { background: CHIP[val].bg, color: val === '변화 없음' ? '#374151' : '#fff' } : undefined}
                  >
                    <span aria-hidden>{CHIP[val].icon}</span>{t(`answer.${val}`)}
                  </button>
                ))}
              </div>
              {status === 'ok' && <span className="text-xl" aria-label="ok">✅</span>}
              {status === 'wrong' && <span className="text-xl" aria-label="wrong">❌</span>}
            </div>
          );
        })}
      </div>
      <div className="mt-4 rounded-2xl bg-sky-50 border-2 border-sky-200 p-3">
        <p className="font-bold text-sky-700 mb-1">{t('report_my_records')}</p>
        {mine.length === 0
          ? <p className="text-sm text-gray-500">{t('report_no_records')} {t('report_ind_hint')}</p>
          : <div className="flex flex-wrap gap-2">{mine.map((r, i) => (
              <span key={i} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border-2 text-sm" style={{ borderColor: r.color }}>
                <span className="w-3 h-3 rounded-full" style={{ background: r.color }} />{t(`sol.${r.solId}`)} → {t(`rule.${r.indId}.${r.solutionType}`)}
              </span>
            ))}</div>}
      </div>
    </div>
  );
}

function SortPage() {
  const { t, notebook } = useStudent();
  const { report, place, remove, patch, checked } = notebook;
  const [tapped, setTapped] = useState(null);
  const dragged = useRef(null);
  const placed = new Set([...report.acid, ...report.base]);

  const cardClass = (solution, type) => {
    if (checked) {
      const right = type === 'acid' ? CORRECT_ACIDS.includes(solution) : CORRECT_BASES.includes(solution);
      return right ? 'border-green-500 bg-green-100' : 'border-orange-400 bg-orange-100';
    }
    return `${TYPE[type].border} bg-white`;
  };

  const basket = (type) => (
    <div
      onClick={() => { if (tapped) { place(tapped, type); setTapped(null); } }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); if (dragged.current) place(dragged.current, type); dragged.current = null; }}
      aria-label={t(type === 'acid' ? 'report_basket_acid' : 'report_basket_base')}
      role="button"
      tabIndex={0}
      className={`rounded-[2rem] border-4 border-dashed p-3 min-h-44 cursor-pointer transition-all ${TYPE[type].border} ${TYPE[type].soft} ${tapped ? 'scale-[1.02] shadow-lg' : ''}`}
    >
      <p className={`font-display text-xl text-center mb-2 ${TYPE[type].text}`}>{t(type === 'acid' ? 'report_basket_acid' : 'report_basket_base')}</p>
      <div className="flex flex-wrap gap-2 justify-center">
        {report[type].length === 0 && <p className="text-gray-400 text-sm">{t('report_drop_here')}</p>}
        {report[type].map((s) => {
          const c = CLASSIFY_CARDS.find((x) => x.solution === s);
          return (
            <span key={s} className={`inline-flex items-center gap-1 px-3 py-2 rounded-2xl border-2 text-sm font-bold animate-pop ${cardClass(s, type)}`}>
              {c ? `${c.emoji} ${t(`sol.${c.solId}`)}` : s}
              <button onClick={(e) => { e.stopPropagation(); remove(s); }} className="text-gray-400 hover:text-red-500 ml-1" aria-label="remove">✕</button>
            </span>
          );
        })}
      </div>
    </div>
  );

  return (
    <div>
      <h4 className="text-xl font-display text-ink mt-2">{t('report_sort_q')}</h4>
      <p className="text-sm text-gray-500 mb-3">{t('report_sort_hint')}</p>
      <div className="flex flex-wrap justify-center gap-2 min-h-14 p-3 rounded-3xl bg-white/80 mb-4">
        {CLASSIFY_CARDS.filter((c) => !placed.has(c.solution)).map((c) => (
          <button
            key={c.solution}
            draggable
            onDragStart={(e) => { dragged.current = c.solution; e.dataTransfer.setData('text/plain', c.solution); }}
            onClick={() => setTapped((cur) => (cur === c.solution ? null : c.solution))}
            aria-pressed={tapped === c.solution}
            className={`px-4 py-3 rounded-2xl border-4 bg-white text-base font-bold shadow-sm cursor-grab ${tapped === c.solution ? 'tap-selected border-ink' : 'border-line hover:border-ink-2'}`}
          >
            {c.emoji} {t(`sol.${c.solId}`)}
          </button>
        ))}
        {placed.size === CLASSIFY_CARDS.length && <p className="text-green-600 font-bold">{t('report_sort_done')}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {basket('acid')}
        {basket('base')}
      </div>
      <div className="text-center mt-3">
        <button onClick={() => { patch({ acid: [], base: [] }); setTapped(null); }} className="px-4 py-2 rounded-full bg-gray-100 text-sm">{t('report_sort_reset')}</button>
      </div>
    </div>
  );
}

// 글쓰기 칸 하나 (학생이 쓴 글은 그대로 저장 — 번역하거나 고치지 않음)
function FieldBox({ k, rows = 5, starters = [], children }) {
  const { t, notebook } = useStudent();
  const { report, setField, submitMsg } = notebook;
  const value = report.inquiry[k];
  const missing = submitMsg && submitMsg.missing && submitMsg.missing.includes(k);
  const add = (text) => setField(k, (value ? value.replace(/\s*$/, '') + '\n' : '') + text);
  return (
    <div className="mb-5">
      <label htmlFor={`rf-${k}`} className="block font-display text-xl text-ink">{t(`rf.${k}`)} <span className="text-red-600 text-sm" aria-hidden>*</span></label>
      <p className="text-sm text-gray-600 mb-2">{t(`rf_hint.${k}`)}</p>
      {starters.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2">
          {starters.map((s) => (
            <button key={s} type="button" onClick={() => add(s)} className="px-3 py-1 rounded-full bg-paper text-ink font-bold text-sm hover:bg-paper">+ {s.trim()}</button>
          ))}
        </div>
      )}
      {children}
      <textarea
        id={`rf-${k}`}
        value={value}
        onChange={(e) => setField(k, e.target.value)}
        rows={rows}
        aria-required="true"
        aria-invalid={missing || undefined}
        placeholder={t(`rf_ph.${k}`)}
        className={`w-full p-4 text-lg leading-8 rounded-3xl border-4 focus:outline-none focus:border-accent notebook-paper ${missing ? 'border-red-400' : 'border-line'}`}
      />
      {missing && <p className="text-sm text-red-700 font-bold mt-1">⚠️ {t('rf_required')}</p>}
    </div>
  );
}

function ExpPicker() {
  const { t, notebook } = useStudent();
  const { report, patch } = notebook;
  return (
    <>
      <p className="font-display text-xl text-ink mb-2">{t('rf_pick_exp')}</p>
      <div className="grid sm:grid-cols-3 gap-2 mb-5" role="radiogroup" aria-label={t('rf_pick_exp')}>
        {EXPERIMENTS.map((e) => (
          <button key={e} role="radio" aria-checked={report.experiment === e} onClick={() => patch({ experiment: e })}
            className={`rounded-2xl p-3 border-4 font-bold text-left ${report.experiment === e ? 'border-ink bg-paper' : 'border-gray-100 bg-white'}`}>
            {t(`lab_exp.${e}`)}
          </button>
        ))}
      </div>
    </>
  );
}

function PlanPage() {
  const { t, notebook } = useStudent();
  const { report, setField } = notebook;
  const exp = report.experiment;
  return (
    <div>
      <ExpPicker />
      <FieldBox k="title" rows={2}>
        <button type="button" onClick={() => setField('title', t(`rf_titles.${exp}`))} className="mb-2 px-3 py-1 rounded-full bg-paper text-ink font-bold text-sm">+ {t(`rf_titles.${exp}`)}</button>
      </FieldBox>
      <FieldBox k="purpose" rows={3} starters={t(`rf_purpose_ex.${exp}`)} />
    </div>
  );
}

function ProcedurePage() {
  const { t, notebook } = useStudent();
  const exp = notebook.report.experiment;
  const steps = t(`rf_steps.${exp}`).map((s, i) => `${i + 1}. ${s}`);
  return <FieldBox k="procedure" rows={7} starters={steps} />;
}

function ObservationPage({ short = false }) {
  const { t, notebook, progress } = useStudent();
  const { report, setField } = notebook;
  const exp = report.experiment;
  const lines = recordLines(t, progress.records, exp);
  const [indTab, setIndTab] = useState(0);
  const [noRec, setNoRec] = useState(false);
  function importRecords() {
    if (!lines.length) return setNoRec(true);
    setNoRec(false);
    const v = report.inquiry.observation;
    setField('observation', (v ? v.replace(/\s*$/, '') + '\n' : '') + lines.map((l) => '- ' + l).join('\n'));
  }
  return (
    <div>
      {short && <ExpPicker />}
      <FieldBox k="observation" rows={7}>
        <div className="rounded-2xl bg-sky-50 border-2 border-sky-200 p-3 mb-2">
          <p className="font-bold text-sky-800 mb-1">{t('report_my_records')} ({lines.length})</p>
          {lines.length === 0
            ? <p className="text-sm text-gray-600">{t('rf_no_records')}</p>
            : <ul className="text-sm text-gray-800 max-h-28 overflow-y-auto list-disc pl-5">{lines.map((l) => <li key={l}>{l}</li>)}</ul>}
          <button type="button" onClick={importRecords} className="mt-2 px-4 py-2 rounded-full bg-sky-600 text-white font-bold text-sm">📥 {t('rf_import')}</button>
          {noRec && <p className="text-sm text-orange-700 mt-1" role="status">{t('rf_no_records')}</p>}
        </div>
      </FieldBox>
      {exp === 'indicator' && (
        <details className="rounded-3xl border-4 border-line bg-white/80 p-3" open>
          <summary className="cursor-pointer font-display text-lg text-ink">🎨 {t('rf_color_table')}</summary>
          <div className="flex gap-1 my-3" role="tablist">
            {REPORT_INDICATORS.map((ind, i) => (
              <button key={ind} role="tab" aria-selected={indTab === i} onClick={() => setIndTab(i)} className={`flex-1 px-2 py-2 rounded-xl text-sm font-bold ${indTab === i ? 'bg-ink text-white' : 'bg-paper text-ink'}`}>{t(`ind.${ind}`)}</button>
            ))}
          </div>
          <IndicatorPage ind={REPORT_INDICATORS[indTab]} />
        </details>
      )}
    </div>
  );
}

function InterpretPage() {
  const { t, notebook } = useStudent();
  return (
    <div>
      <FieldBox k="interpretation" rows={5} starters={t('rf_interp_start')} />
      {notebook.report.experiment === 'indicator' && <SortPage />}
    </div>
  );
}

function ConclusionPage() {
  const { t } = useStudent();
  return <FieldBox k="conclusion" rows={6} starters={t('report_starters')} />;
}

function CheckPage({ goPage }) {
  const { t, notebook, testResults, progress } = useStudent();
  const { check, checked, submit, submitMsg, submitting, missing, report } = notebook;
  const isInd = report.experiment === 'indicator';
  const perfect = checked && checked.correct === checked.total && checked.classificationCorrect === checked.classificationTotal;
  const allClear = perfect && checked.classificationWrong === 0;

  return (
    <div className="space-y-4">
      {allClear && <Confetti />}
      <div className="rounded-3xl bg-white border-4 border-line p-4">
        <p className="font-display text-xl text-ink mb-2">📋 {t('rf_checklist')}</p>
        <ul className="grid sm:grid-cols-2 gap-2">
          {Object.keys(FIELD_PAGE).filter((k) => notebook.required.includes(k)).map((k) => {
            const ok = !missing.includes(k);
            return (
              <li key={k}>
                <button onClick={() => goPage(FIELD_PAGE[k])} className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border-2 font-bold text-sm ${ok ? 'border-green-300 bg-green-50 text-green-800' : 'border-orange-300 bg-orange-50 text-orange-800'}`}>
                  <span>{ok ? '✅' : '⬜'} {t(`rf.${k}`)}</span>
                  <span className="text-xs">{ok ? t('rf_done') : t('rf_todo')} →</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {isInd && (
        <>
          <button onClick={check} className="btn-candy w-full py-3 text-lg text-white bg-ink">{t('report_check')}</button>
          {checked && (
            <div role="status" className={`rounded-3xl p-4 text-center border-4 animate-pop ${perfect ? 'bg-green-50 border-green-300' : 'bg-yellow-50 border-yellow-300'}`}>
              <p className="font-display text-2xl mb-2">{allClear ? t('report_perfect') : perfect ? t('report_good') : t('report_result')}</p>
              <div className="grid grid-cols-2 gap-3 my-2">
                <div className="rounded-2xl bg-white p-3"><p className="text-sm text-gray-600">{t('report_score_color')}</p><p className="font-display text-3xl text-ink">{checked.correct} / {checked.total}</p></div>
                <div className="rounded-2xl bg-white p-3"><p className="text-sm text-gray-600">{t('report_score_sort')}</p><p className="font-display text-3xl text-ink">{checked.classificationCorrect} / {checked.classificationTotal}</p>{checked.classificationWrong > 0 && <p className="text-xs text-orange-700">{t('report_recheck', { n: checked.classificationWrong })}</p>}</div>
              </div>
              {!allClear && <p className="text-sm text-gray-700">{perfect ? t('report_orange_hint') : t('report_wrong_hint')}</p>}
              {!allClear && (
                <div className="flex flex-wrap gap-2 justify-center mt-2">
                  <button onClick={() => goPage(3)} className="px-3 py-1 rounded-full bg-white border-2 border-orange-300 text-orange-800 text-sm font-bold">📄 {t('report_pages')[3]} →</button>
                  <button onClick={() => goPage(4)} className="px-3 py-1 rounded-full bg-white border-2 border-orange-300 text-orange-800 text-sm font-bold">📄 {t('report_pages')[4]} →</button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      <div className="grid sm:grid-cols-2 gap-3">
        <button
          onClick={() => submit(testResults.length, progress.records, { submitting: t('report_submitting'), missing: t('rf_missing'), failed: t('rf_failed') })}
          disabled={submitting}
          className="btn-candy py-4 text-lg text-white bg-emerald-700 disabled:opacity-60"
        >
          {submitting ? t('report_submitting') : t('report_submit')}
        </button>
        <button onClick={() => window.print()} className="btn-candy py-4 text-lg bg-white text-gray-800">{t('report_print')}</button>
      </div>
      {submitMsg && (
        <div role="status" className={`text-center font-bold rounded-2xl p-3 ${submitMsg.type === 'error' ? 'bg-red-50 text-red-700' : submitMsg.type === 'ok' ? 'bg-green-50 text-green-700' : 'bg-blue-50 text-blue-700'}`}>
          <p>{submitMsg.text}</p>
          {submitMsg.missing && <p className="text-sm mt-1">{submitMsg.missing.map((k) => t(`rf.${k}`)).join(', ')}</p>}
        </div>
      )}
      <p className="text-xs text-gray-600 text-center">{t('report_autosave')}</p>
    </div>
  );
}

function CoverPage() {
  const { t, notebook } = useStudent();
  const { report, patch } = notebook;
  return (
    <div className="text-center">
      <Mascot size={110} mood="cheer" className="mx-auto animate-float" />
      <h3 className="text-3xl text-ink mt-2">{t('report_title')}</h3>
      <p className="text-gray-700 mb-5">{t('report_cover_desc')}</p>
      <div className="grid sm:grid-cols-2 gap-4 max-w-lg mx-auto text-left">
        <label className="block"><span className="font-bold text-gray-700">{t('report_name')}</span>
          <input value={report.studentName} onChange={(e) => patch({ studentName: e.target.value })} className="mt-1 w-full px-4 py-3 rounded-2xl border-4 border-line text-lg focus:outline-none focus:border-accent" />
        </label>
        <label className="block"><span className="font-bold text-gray-700">{t('report_date')}</span>
          <input type="date" value={report.date} onChange={(e) => patch({ date: e.target.value })} className="mt-1 w-full px-4 py-3 rounded-2xl border-4 border-line text-lg focus:outline-none focus:border-accent" />
        </label>
      </div>
      <ol className="mt-6 inline-grid grid-cols-2 sm:grid-cols-3 gap-2 text-sm text-left">
        {Object.keys(FIELD_PAGE).filter((k) => notebook.required.includes(k)).map((k, i) => <li key={k} className="px-3 py-2 rounded-full bg-yellow-100 text-yellow-900 font-bold">{i + 1}. {t(`rf.${k}`)}</li>)}
      </ol>
    </div>
  );
}

// 간단 보고서에서 보이는 쪽: 표지, 관찰 결과, 결론, 확인·제출
const SHORT_PAGES = [0, 3, 5, 6];

export default function NotebookModal({ startPage = 0, onClose }) {
  const { t, notebook } = useStudent();
  const allPages = t('report_pages');
  const visible = notebook.mode === 'short' ? SHORT_PAGES : allPages.map((_, i) => i);
  const [pos, setPos] = useState(() => Math.max(0, visible.indexOf(startPage)));
  const page = visible[pos];
  const setPage = (p) => setPos(Math.max(0, visible.indexOf(p)));
  const pages = visible.map((i) => allPages[i]);
  const last = pages.length - 1;

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const content = [<CoverPage key="c" />, <PlanPage key="p" />, <ProcedurePage key="pr" />, <ObservationPage key="o" short={notebook.mode === 'short'} />, <InterpretPage key="i" />, <ConclusionPage key="cl" />, <CheckPage key="ck" goPage={setPage} />][page];

  return (
    <div className="no-print fixed inset-0 z-50 bg-ink/45 backdrop-blur-sm flex items-center justify-center p-2 md:p-6" role="dialog" aria-modal="true" aria-label={t('report_title')}>
      <div className="relative w-full max-w-4xl h-full max-h-[94vh] flex rounded-[2rem] overflow-hidden shadow-2xl animate-pop">
        <div className="hidden sm:block w-8 bg-[#e9e6dd] notebook-spiral shrink-0" aria-hidden />
        <div className="flex-1 flex flex-col notebook-paper min-w-0">
          <div className="flex items-center gap-1 px-3 py-2 bg-white/90 border-b-4 border-line overflow-x-auto">
            {pages.map((p, i) => (
              <button key={p} onClick={() => setPos(i)} aria-current={pos === i} className={`shrink-0 px-3 py-1 rounded-full text-xs md:text-sm font-bold ${pos === i ? 'bg-ink text-white' : 'bg-paper text-ink hover:bg-paper'}`}>
                {i + 1}. {p}
              </button>
            ))}
            <button onClick={onClose} className="ml-auto shrink-0 w-10 h-10 rounded-full bg-white border-2 text-2xl leading-none" aria-label={t('close')}>&times;</button>
          </div>
          <div key={page} className="flex-1 overflow-y-auto p-4 md:p-8 animate-slide">{content}</div>
          <div className="flex items-center justify-between px-4 py-3 bg-white/90 border-t-4 border-line">
            <button onClick={() => setPos((p) => Math.max(0, p - 1))} disabled={pos === 0} className="btn-candy px-5 py-3 bg-gray-100 text-gray-700">← {t('prev')}</button>
            <span className="font-display text-ink">{pos + 1} / {pages.length}</span>
            {pos < last
              ? <button onClick={() => setPos((p) => Math.min(last, p + 1))} className="btn-candy px-6 py-3 text-white bg-ink">{t('next')} →</button>
              : <button onClick={onClose} className="btn-candy px-6 py-3 text-white bg-emerald-700">{t('close')}</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
