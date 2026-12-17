'use client';

import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/client';
import { Icon } from '@/components/ui';
import { SpeakButton } from '../common';
import { useStudent } from '../StudentContext';
import IdeaMachine from './IdeaMachine';
import { DocCat, DocFace, InvIcon, KindBadge, NoteField, PrimaryButton } from './parts';

// 3번 칸: 교과서에서 배운 지시약 안내 (설계는 배운 지시약의 산성·염기성 색깔 변화로만 함)
// - 다른 지시약 발명품 사례(고양이 용변 검사 지시약 등)는 과냥이 챗봇에게 물어봄
function IndicatorPick() {
  const { t, openHelper } = useStudent();
  return (
    <div className="mt-3 space-y-3">
      <p className="rounded-xl bg-[#F4F7FB] px-3.5 py-2 text-[0.9375rem] font-bold text-ink-2 break-keep">{t('inv.ind_def')}</p>
      <div className="rounded-2xl border-2 border-[#0066D6] bg-[#EAF3FF] p-4" role="note" aria-labelledby="pick-learned">
        <b id="pick-learned" className="text-[1.0625rem] font-black text-ink">{t('inv.pick_learned')}</b>
        <span className="mt-2 block space-y-1.5">
          {t('inv.pick_learned_items').map(([name, desc]) => (
            <span key={name} className="block text-[0.9375rem] leading-snug text-ink-2 break-keep"><b className="text-ink">{name}</b> · {desc}</span>
          ))}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#F6D7AE] bg-[#FFF8EC] px-3.5 py-2.5">
        <p className="flex-1 min-w-[12rem] text-[0.9375rem] font-bold text-[#7A4A00] break-keep">{t('inv.ask_chat')}</p>
        <button type="button" onClick={openHelper} className="inline-flex items-center gap-2 min-h-11 px-4 rounded-xl bg-white border-2 border-[#F6D7AE] text-[0.9375rem] font-extrabold text-ink">
          <Icon name="chat" size={17} />{t('inv.ask_chat_btn')}
        </button>
      </div>
    </div>
  );
}

// 1~3단계: 왼쪽 '내 연구 노트' + 오른쪽 'AI 연구원(과냥이 박사)'
// - 세 칸을 모두 써야 물어볼 수 있음, 고친 뒤 몇 번이든 다시 물어볼 수 있음
// - 쓰는 내용은 잠시 뒤 자동 저장, 물어볼 때마다 생각과 답변이 기록에 쌓임
export default function NotebookStep({ record, onRecord, onNext }) {
  const { t, lang, goTab, setLabExp, speakIf } = useStudent();
  const [note, setNote] = useState(record.note);
  // 기록에는 설계 확인·프롬프트도 쌓이므로, 연구 노트 답변만 골라 봄
  const onlyNotes = (h) => (h || []).filter((x) => !x.type);
  const [history, setHistory] = useState(() => onlyNotes(record.history));
  const [view, setView] = useState(() => onlyNotes(record.history).length - 1);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const timer = useRef(null);
  const filled = ['problem', 'find', 'indicator'].filter((k) => note[k].trim().length >= 2).length;
  const canAsk = filled === 3;

  // 쓰다가 멈추면 1.2초 뒤 저장
  useEffect(() => {
    if (note === record.note) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      api('/api/student/invent', { method: 'POST', body: note }).then((r) => r.success && onRecord((x) => ({ ...x, note })));
    }, 1200);
    return () => clearTimeout(timer.current);
  }, [note, record.note, onRecord]);

  const set = (k) => (v) => setNote((n) => ({ ...n, [k]: v }));

  async function ask() {
    if (!canAsk || busy) return;
    setBusy(true);
    setError('');
    clearTimeout(timer.current);
    const r = await api('/api/student/invent/ask', { method: 'POST', body: { ...note, pick: 'learned', lang } });
    setBusy(false);
    if (!r.success) return setError(r.message || '');
    const notes = onlyNotes(r.history);
    setHistory(notes);
    setView(notes.length - 1);
    setReason(r.reason || '');
    onRecord((x) => ({ ...x, note: { ...note, pick: 'learned' }, history: r.history }));
    speakIf(`${r.feedback.find.text} ${r.feedback.indicator.text}`);
  }

  const cur = history[view];
  const fb = cur && cur.feedback;
  const mood = busy ? 'think' : fb ? (fb.find.verdict === 'good' ? 'praise' : 'basic') : 'basic';

  return (
    <div>
      <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-6 items-start">
        {/* 내 연구 노트 */}
        <section aria-labelledby="inv-note" className="space-y-6">
          <h2 id="inv-note" className="sr-only">{t('inv.note_title')}</h2>
          <NoteField id="inv-problem" icon="problem" n="1" label={t('inv.f_problem')} help={t('inv.f_problem_help')} placeholder={t('inv.f_problem_ph')} value={note.problem} onChange={set('problem')} extra={<IdeaMachine />} />
          <NoteField id="inv-find" icon="find" n="2" label={t('inv.f_find')} help={t('inv.f_find_help')} placeholder={t('inv.f_find_ph')} value={note.find} onChange={set('find')} />
          <NoteField id="inv-indicator" icon="indicator" n="3" label={t('inv.f_ind')} help={t('inv.f_ind_help')} placeholder={t('inv.f_ind_ph_learned')} value={note.indicator} onChange={set('indicator')}
            before={<IndicatorPick />} />
          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#F4F7FB] px-4 py-3">
            <span className="text-[0.9375rem] font-bold text-muted flex-1 min-w-[8rem]" role="status">{t('inv.count', { n: filled })}</span>
            <PrimaryButton onClick={ask} disabled={!canAsk || busy} className="!text-[1.0625rem] !px-6">
              {busy ? t('inv.asking') : history.length ? t('inv.ask_again') : t('inv.ask')}
            </PrimaryButton>
          </div>
          {error && <p className="rounded-xl bg-red-50 text-red-800 font-bold px-4 py-3" role="alert">{error}</p>}
        </section>

        {/* AI 연구원 */}
        <aside className="rounded-3xl border border-[#D6CBFA] bg-[#FBFAFF] overflow-hidden lg:sticky lg:top-24" aria-labelledby="inv-ai" aria-live="polite">
          <div className="flex items-center gap-3 px-5 py-4 bg-white border-b border-[#E7E0FB]">
            <DocFace mood={mood} className="w-16 h-16" />
            <div className="flex-1 min-w-0">
              <h2 id="inv-ai" className="text-[1.1875rem] font-black text-ink leading-tight">{t('inv.ai_name')}</h2>
              <p className="text-[0.875rem] font-bold text-muted">
                {busy ? t('inv.asking') : cur ? t('inv.ai_nth', { n: view + 1 }) : ''}
                {fb && fb.ai === false && <span className="ml-1.5 text-[#7A5600]">· {t('inv.ai_basic')}</span>}
              </p>
            </div>
            {history.length > 1 && (
              <div className="flex rounded-xl bg-[#F1ECFF] p-1 text-[0.875rem] font-extrabold max-w-[9rem] overflow-x-auto" data-no-tts>
                {history.map((_, i) => (
                  <button key={i} onClick={() => setView(i)} aria-pressed={i === view} aria-label={t('inv.ai_nth', { n: i + 1 })}
                    className={`min-w-9 h-9 px-2 rounded-lg ${i === view ? 'bg-white text-[#5333B5] shadow-sm' : 'text-muted'}`}>{i + 1}</button>
                ))}
              </div>
            )}
          </div>

          {!fb && !busy && (
            <div className="p-6 flex flex-col items-center text-center">
              <DocCat mood="basic" className="w-52 h-auto" />
              <p className="mt-3 text-[1.0625rem] font-bold text-ink-2 leading-relaxed break-keep">{t('inv.ai_empty')}</p>
            </div>
          )}
          {busy && (
            <div className="p-6 flex flex-col items-center text-center">
              <DocCat mood="think" className="w-52 h-auto animate-pulse" />
              <p className="mt-3 text-[1.0625rem] font-bold text-[#5333B5]">{t('inv.asking')}</p>
            </div>
          )}
          {fb && !busy && (
            <div className="p-5 space-y-4">
              {reason && view === history.length - 1 && <p className="rounded-xl bg-[#FFF6DB] px-3.5 py-2 text-[0.875rem] font-bold text-[#7A5600]" role="note">{reason}</p>}
              <div className="flex gap-3">
                <InvIcon name="find" className="w-9 h-9 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[1.0625rem] font-extrabold text-ink flex flex-wrap items-center gap-x-2">
                    {t('inv.find_head')}
                    <span className={`inline-flex items-center gap-1 text-[0.875rem] ${fb.find.verdict === 'good' ? 'text-[#1E6E47]' : 'text-[#B45309]'}`}>
                      <Icon name={fb.find.verdict === 'good' ? 'check' : 'sparkle'} size={15} />{fb.find.verdict === 'good' ? t('inv.find_good') : t('inv.find_add')}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[1.0625rem] leading-[1.7] text-ink-2">{fb.find.text}</p>
                </div>
              </div>
              <div className="h-px bg-[#ECE6FB]" />
              <div className="flex gap-3">
                <InvIcon name="indicator" className="w-9 h-9 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[1.0625rem] font-extrabold text-ink flex flex-wrap items-center gap-2">{t('inv.ind_head')} <KindBadge kind={fb.indicator.kind} /></p>
                  <p className="mt-0.5 text-[1.0625rem] leading-[1.7] text-ink-2">{fb.indicator.text}</p>
                </div>
              </div>
              {fb.health && <p className="flex items-center gap-2 rounded-xl bg-[#FFF6DB] px-3.5 py-2.5 text-[0.9375rem] font-bold text-[#7A5600]"><InvIcon name="caution" className="w-6 h-6" />{t('inv.health_note')}</p>}
              <div className="flex flex-wrap items-center gap-2">
                {fb.indicator.kind === 'learned' && (
                  <button onClick={() => { setLabExp('indicator'); goTab('lab'); }} className="inline-flex items-center gap-2 min-h-12 px-4 rounded-xl bg-white border-2 border-[#B9D7FA] text-[#0062CC] text-[1rem] font-extrabold">
                    <Icon name="flask" size={18} />{t('inv.go_lab')}
                  </button>
                )}
                <SpeakButton text={`${fb.find.text} ${fb.indicator.text}`} className="bg-[#F1ECFF] text-[#5333B5]" />
              </div>
              <p className="text-[0.9375rem] font-bold text-muted break-keep">{t('inv.edit_hint')}</p>
            </div>
          )}
        </aside>
      </div>

      <div className="mt-6 pt-5 border-t border-line flex justify-end">
        <PrimaryButton onClick={onNext} disabled={!history.length}>{t('inv.go_design')} <Icon name="arrow" size={20} /></PrimaryButton>
      </div>
    </div>
  );
}
