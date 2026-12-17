'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { CLASSIFY_CARDS, CORRECT_ANSWERS, REPORT_INDICATORS, REPORT_SOLUTIONS } from '@/lib/content';
import { Badge, Button, Card, Icon, PageHeader, SectionTitle } from '@/components/ui';
import { useStudent } from './StudentContext';

// 실험 보고서 탭: 작성 단계 · 제출 상태 · 선생님 피드백
export default function Report() {
  const { t, notebook, openNote, progress } = useStudent();
  const { report, missing, reset, required } = notebook;
  const pages = t('report_pages');
  const [review, setReview] = useState(null);
  const total = required.length;
  const written = total - missing.length;

  // 선생님 검토·피드백 (있을 때만)
  useEffect(() => {
    api('/api/student/report').then((r) => r.success && setReview(r.review || null));
  }, [progress.report]);

  const stepPage = { title: 1, purpose: 1, procedure: 2, observation: 3, interpretation: 4, conclusion: 5 };

  const pct = Math.round((written / total) * 100);
  return (
    <div className="max-w-6xl mx-auto">
      <PageHeader
        pose="write"
        title={t('nav_report')}
        desc={t('rp_page_desc')}
        actions={<>
          <Button variant="secondary" size="sm" onClick={() => window.print()}>{t('report_print')}</Button>
          <Button variant="ghost" size="sm" onClick={() => confirm(t('report_reset_confirm')) && reset()}>{t('report_reset')}</Button>
        </>}
      />
      <div className="no-print grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-5 items-start">
        <Card className="p-5 md:p-7 !bg-white/95">
          <SectionTitle aside={<Badge tone={written === total ? 'success' : 'info'}>{t(total === 6 ? 'rf_status' : 'rf_status_short', { n: written, total })}</Badge>}>{t('rp_steps_title')}</SectionTitle>
          <ol className="mt-2 space-y-2.5">
            {Object.keys(stepPage).filter((k) => required.includes(k)).map((k, i) => {
              const ok = !missing.includes(k);
              const now = !ok && k === missing[0]; // 아직 안 쓴 것 중 첫 번째 = 지금 쓸 차례
              return (
                <li key={k} className="flex items-center gap-3 rounded-2xl bg-[#F7FAFF] border border-line px-3 py-2.5">
                  <span className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center font-black ${ok ? 'bg-accent text-white' : 'bg-white text-accent border-2 border-[#CFE3FC]'}`}>{i + 1}</span>
                  <span className="flex-1 font-extrabold text-ink">{t(`rf.${k}`)}</span>
                  <span className={`inline-flex items-center gap-1 text-sm font-black ${ok ? 'text-[#2E9B67]' : now ? 'text-accent' : 'text-[#8A93A3]'}`}>{ok && <Icon name="check" size={16} />}{ok ? t('rp_done') : now ? t('rp_now') : t('rp_todo')}</span>
                  <Button variant="ghost" size="sm" onClick={() => openNote(stepPage[k])}>{ok ? t('dash_open') : t('rf_todo')}</Button>
                </li>
              );
            })}
          </ol>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button size="lg" icon="edit" onClick={() => openNote(0)}>{t('report_open')}</Button>
            <Button variant="secondary" size="lg" onClick={() => openNote(pages.length - 1)}>{pages[pages.length - 1]}</Button>
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="p-5 md:p-6">
            <SectionTitle>{t('rp_status_title')}</SectionTitle>
            <div className="flex items-center gap-5">
              {/* 작성한 항목 비율 (실제 작성 여부로 계산) */}
              <div className="relative w-28 h-28 shrink-0" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={t('rp_steps_title')}>
                <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90" aria-hidden>
                  <circle cx="18" cy="18" r="15.5" fill="none" stroke="#E3EDFB" strokeWidth="4" />
                  {pct > 0 && <circle cx="18" cy="18" r="15.5" fill="none" stroke={written === total ? '#39A672' : '#0076F2'} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(pct / 100) * 97.4} 97.4`} />}
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-2xl font-black text-ink">{pct}%</span>
              </div>
              <div className="flex-1 min-w-0">
              <p className="text-lg font-black text-ink">{progress.report ? t('rp_submitted_title') : written > 0 ? t('rp_saved_title') : t('rp_empty_title')}</p>
              <p className="text-sm text-muted font-medium mb-2">{progress.report ? t('rp_submitted_sub') : written === total ? t('rp_ready_sub') : t('rp_saved_sub')}</p>
              <dl className="space-y-2 text-sm">
                <div><dt className="text-muted font-bold">{t('rp_experiment')}</dt><dd className="font-extrabold text-ink break-keep">{t(`lab_exp.${report.experiment}`)}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-muted font-bold">{t('rp_submit')}</dt><dd>{progress.report ? <Badge tone="success">{t('dash_submitted')}</Badge> : <Badge>{t('dash_not_yet')}</Badge>}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-muted font-bold">{t('rp_review')}</dt><dd>{review ? <Badge tone="info">{t('rp_reviewed')}</Badge> : <Badge>{t('rp_waiting')}</Badge>}</dd></div>
              </dl>
              </div>
            </div>
          </Card>
          <Card className="p-5 md:p-6 !bg-[#F4F0FF] !border-[#DDD3FB]">
            <SectionTitle>{t('rp_feedback_title')}</SectionTitle>
            {review && review.feedback ? (
              <blockquote className="text-ink font-medium whitespace-pre-line border-l-4 border-[#5E3BC6] pl-3">{review.feedback}</blockquote>
            ) : (
              <p className="text-sm text-[#5E3BC6] font-bold">{t('rp_feedback_empty')}</p>
            )}
            {review && <p className="mt-3 text-xs text-muted">{review.reviewedAt}</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}

// 인쇄용 전체 보고서 (어느 화면에서 인쇄해도 이 내용만 나옴)
export function PrintReport() {
  const { t, notebook, testResults } = useStudent();
  const { report } = notebook;
  const label = (s) => {
    const c = CLASSIFY_CARDS.find((x) => x.solution === s);
    return c ? t(`sol.${c.solId}`) : s;
  };
  return (
      <div className="print-only">
      <h1 style={{ fontSize: 24, marginBottom: 8 }}>{t('report_title')}</h1>
      <p>{t('report_name')}: {report.studentName} · {t('report_date')}: {report.date}</p>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 12, fontSize: 12 }}>
        <thead>
          <tr>
            <th style={{ border: '1px solid #999', padding: 4 }} />
            {REPORT_SOLUTIONS.map((s) => <th key={s} style={{ border: '1px solid #999', padding: 4 }}>{t(`sol.${s}`)}</th>)}
          </tr>
        </thead>
        <tbody>
          {REPORT_INDICATORS.map((ind) => (
            <tr key={ind}>
              <td style={{ border: '1px solid #999', padding: 4 }}>{t(`ind.${ind}`)}</td>
              {REPORT_SOLUTIONS.map((s) => {
                const v = report.answers[`${ind}-${s}`];
                return <td key={s} style={{ border: '1px solid #999', padding: 4, textAlign: 'center' }}>{v ? t(`answer.${v}`) : ''}{v && v !== CORRECT_ANSWERS[ind][s] ? ' (✗)' : ''}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p style={{ marginTop: 12 }}>{t('report_basket_acid')}: {report.acid.map(label).join(', ')}</p>
      <p>{t('report_basket_base')}: {report.base.map(label).join(', ')}</p>
      <p style={{ marginTop: 12 }}>{t('ind_records')}: {testResults.length}</p>
    </div>
  );
}
