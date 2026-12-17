'use client';

import { useState } from 'react';
import { Icon } from '@/components/ui';
import { storageGet, storageSet } from '@/lib/client';
import { CASE_BINS, CASE_CARDS } from '@/lib/inventRules';
import { useStudent } from '../StudentContext';
import { DocFace } from './parts';

// 지시약 사례 분석: 교과서 지시약 6장을 '산성·염기성을 알려 주는 지시약' / '특정 물질을 알려 주는 지시약'으로 나눔
// - 카드를 누르고 상자를 누름 (끌어 놓기 없이 키보드·터치로 똑같이 할 수 있게)
// - 나눈 결과는 이 기기에만 기억 (다시 들어와도 처음부터 하지 않게)
export default function CaseSort({ onDone }) {
  const { t, user } = useStudent();
  const key = `abl_invent_cases_${user.studentId}`;
  const [placed, setPlaced] = useState(() => {
    try {
      return JSON.parse(storageGet(key) || '{}') || {};
    } catch {
      return {};
    }
  });
  const [pick, setPick] = useState('');
  const [wrong, setWrong] = useState('');
  const left = CASE_CARDS.filter((c) => !placed[c.id]);
  const done = left.length === 0;

  function drop(bin) {
    if (!pick) return;
    const card = CASE_CARDS.find((c) => c.id === pick);
    if (card.bin !== bin) {
      setWrong(pick);
      return;
    }
    const next = { ...placed, [pick]: bin };
    setPlaced(next);
    setPick('');
    setWrong('');
    storageSet(key, JSON.stringify(next));
    if (CASE_CARDS.every((c) => next[c.id])) onDone && onDone();
  }

  function reset() {
    setPlaced({});
    setPick('');
    setWrong('');
    storageSet(key, '{}');
  }

  const Card = ({ id, inBin }) => {
    const on = pick === id;
    const body = (
      <>
        <b className="block text-[1.0625rem] font-black text-ink">{t(`inv.cases.${id}.name`)}</b>
        <span className="mt-1 block text-[0.9375rem] leading-snug text-ink-2 break-keep">{t(`inv.cases.${id}.desc`)}</span>
      </>
    );
    if (inBin) return <li className="rounded-2xl bg-white border border-[#DCE6F5] px-3.5 py-2.5">{body}</li>;
    return (
      <li>
        <button type="button" onClick={() => { setPick(on ? '' : id); setWrong(''); }} aria-pressed={on}
          className={`w-full h-full text-left rounded-2xl border-2 px-3.5 py-3 transition-colors ${on ? 'border-[#0066D6] bg-[#EAF3FF] ring-4 ring-[#0066D6]/15' : wrong === id ? 'border-[#F59E0B] bg-[#FFF8EC]' : 'border-line bg-white hover:border-[#B9D7FA]'}`}>
          {body}
        </button>
      </li>
    );
  };

  return (
    <section aria-labelledby="case-title" className="rounded-3xl border border-line bg-[#F7FAFE] p-4 md:p-5">
      <div className="flex items-start gap-3">
        <DocFace mood={done ? 'praise' : 'think'} className="w-14 h-14" />
        <div className="min-w-0 flex-1">
          <h2 id="case-title" className="text-[1.25rem] font-black text-ink">{t('inv.case_title')}</h2>
          <p className="text-[0.9375rem] font-bold text-muted break-keep">{t('inv.case_sub')}</p>
        </div>
        {Object.keys(placed).length > 0 && (
          <button type="button" onClick={reset} className="shrink-0 min-h-11 px-3 rounded-xl text-[0.9375rem] font-extrabold text-muted hover:bg-white">{t('inv.case_reset')}</button>
        )}
      </div>

      {left.length > 0 && (
        <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5" aria-label={t('inv.case_cards')}>
          {left.map((c) => <Card key={c.id} id={c.id} />)}
        </ul>
      )}
      <p className="mt-3 min-h-6 text-[0.9375rem] font-bold" role="status">
        {wrong ? <span className="text-[#B45309]">{t('inv.case_wrong')}</span> : !done ? <span className="text-muted">{pick ? t('inv.case_pick_bin') : t('inv.case_pick_card')}</span> : null}
      </p>

      <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-3">
        {CASE_BINS.map((b) => {
          const mine = CASE_CARDS.filter((c) => placed[c.id] === b);
          return (
            <div key={b} className={`rounded-2xl border-2 ${b === 'acidbase' ? 'border-[#B9D7FA] bg-[#EAF3FF]' : 'border-[#D6CBFA] bg-[#F4F0FF]'} p-3`}>
              <button type="button" onClick={() => drop(b)} disabled={!pick}
                className={`w-full min-h-14 rounded-xl px-3 text-left text-[1.0625rem] font-black text-ink flex items-center gap-2 ${pick ? 'bg-white ring-2 ring-[#0066D6] animate-pulse' : 'bg-white/70'}`}>
                <Icon name={pick ? 'arrow' : 'check'} size={18} />{t(`inv.case_bins.${b}`)}
                <span className="ml-auto text-[0.875rem] font-extrabold text-muted">{mine.length}</span>
              </button>
              {mine.length > 0 && <ul className="mt-2.5 space-y-2">{mine.map((c) => <Card key={c.id} id={c.id} inBin />)}</ul>}
            </div>
          );
        })}
      </div>

      {done && (
        <p className="mt-4 flex gap-2 rounded-2xl bg-white border border-[#B5E2CB] px-4 py-3 text-[1.0625rem] leading-[1.7] font-bold text-[#1E6E47]" role="note">
          <Icon name="check" size={20} className="mt-1 shrink-0" />{t('inv.case_done')}
        </p>
      )}
    </section>
  );
}

// 다 나눴는지 (사연 단계의 '연구 시작하기' 조건)
export function casesDone(studentId) {
  try {
    const p = JSON.parse(storageGet(`abl_invent_cases_${studentId}`) || '{}') || {};
    return CASE_CARDS.every((c) => p[c.id] === c.bin);
  } catch {
    return false;
  }
}
