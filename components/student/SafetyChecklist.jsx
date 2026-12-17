'use client';

import { useState } from 'react';
import { speak } from '@/lib/client';
import Mascot from '@/components/Mascot';
import { useStudent } from './StudentContext';

// 가상실험 첫 화면의 안전 약속 체크리스트 (모두 체크해야 실험 시작)
// compact: 이미 약속한 뒤에 접어서 다시 보는 모양
export default function SafetyChecklist({ compact = false }) {
  const { t, progress, updateProgress } = useStudent();
  const items = t('safety_items');
  const [checked, setChecked] = useState(() => items.map(() => progress.safety));
  const all = checked.every(Boolean);

  const list = (
    <ul className="grid md:grid-cols-2 gap-2">
      {items.map((item, i) => (
        <li key={i}>
          <label className={`flex items-start gap-3 p-3 rounded-2xl border-2 cursor-pointer h-full ${checked[i] ? 'border-[#39A672] bg-[#E9F7EF]' : 'border-line bg-white hover:border-accent'}`}>
            <input type="checkbox" checked={checked[i]} onChange={(e) => setChecked((c) => c.map((v, j) => (j === i ? e.target.checked : v)))} className="mt-1 w-6 h-6 accent-[#39A672] shrink-0" />
            <span className="text-base font-medium text-ink">{item}</span>
          </label>
        </li>
      ))}
    </ul>
  );

  if (compact) {
    return (
      <details className="card-pop p-4">
        <summary className="cursor-pointer font-display font-black text-lg text-ink">🦺 {t('safety_again')}</summary>
        <div className="mt-3">{list}</div>
      </details>
    );
  }

  return (
    <section className="card-pop p-5 md:p-8" aria-labelledby="safety-title" data-no-tts>
      <div className="flex flex-wrap justify-between items-end gap-2 mb-4">
        <div className="flex items-end gap-3">
          <Mascot pose="tube" className="w-20 md:w-28 h-auto" />
          <h2 id="safety-title" className="text-[28px] md:text-[40px] font-black text-ink">{t('safety_title')}</h2>
        </div>
        <button onClick={() => speak(items.join(' '))} className="px-3 py-1 rounded-full bg-sky text-accent text-sm font-bold">🔊 {t('listen')}</button>
      </div>
      <p className="mb-4 rounded-2xl bg-[#FFF4CC] border border-[#F7E3A1] px-4 py-3 font-bold text-[#6B4E00]">⚠️ {t('safety_desc')}</p>
      {list}
      <p className="mt-4 text-sm text-muted bg-paper rounded-xl p-3">{t('safety_note')}</p>
      <button onClick={() => updateProgress((p) => (p.safety = true))} disabled={!all}
        className={`btn-candy mt-4 w-full py-4 text-xl text-white ${all ? 'bg-accent' : 'bg-[#AAB4C3] cursor-not-allowed'}`}>
        {all ? t('safety_ok') : t('safety_need', { n: checked.filter(Boolean).length, total: items.length })}
      </button>
    </section>
  );
}
