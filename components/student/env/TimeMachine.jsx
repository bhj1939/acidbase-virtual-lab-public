'use client';

import { useEffect, useRef, useState } from 'react';
import { useStudent } from '../StudentContext';

// 산성화 타임머신: 같은 장면의 세 시점(처음 → 지금 → 계속되면) 그림을 시간 막대로 겹쳐 보여 줌
// - 그림: public/env-tm/{카드}-0.webp · -1 · -2 (Figma AI로 한 번에 만든 세 장면이라 모양·배경이 같음)
// - unlocked가 아니면 '더 진행되면?'이 잠김 (지금 환경 조사 화면은 늘 열어 둠)
// - 움직임 줄이기 설정이면 빗줄기 없이 바로 바뀜
// - 카드를 바꾸면 처음부터 (부모에서 key={카드}로 새로 그림)
export default function TimeMachine({ card, unlocked, onNeedPredict, hideTitle }) {
  const { t } = useStudent();
  const [v, setV] = useState(0);
  const [raining, setRaining] = useState(false);
  const [missing, setMissing] = useState(false);
  const raf = useRef(0);
  const max = unlocked ? 2 : 1;
  const k = Math.round(Math.min(v, max));

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  function go(to) {
    if (to > max) return onNeedPredict && onNeedPredict();
    cancelAnimationFrame(raf.current);
    const reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return setV(to);
    const from = v;
    let start = null;
    const dur = Math.max(400, Math.abs(to - from) * 2200);
    setRaining(to > from);
    const step = (now) => {
      if (start === null) start = now;
      const p = Math.min(1, (now - start) / dur);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      setV(from + (to - from) * e);
      if (p < 1) raf.current = requestAnimationFrame(step);
      else setRaining(false);
    };
    raf.current = requestAnimationFrame(step);
  }

  if (missing) return null;
  const stages = t('tm.stages');
  const op = [1, Math.max(0, Math.min(1, v)), Math.max(0, Math.min(1, v - 1))];

  return (
    <section aria-labelledby="tm-title" className="rounded-3xl border border-line bg-white overflow-hidden shadow-[var(--shadow-1)]">
      <div className="relative aspect-[3/4] max-h-[26rem] mx-auto bg-[#0B2A5B]">
        {[0, 1, 2].map((i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={`/env-tm/${card}-${i}.webp`} alt={i === k ? `${t(`env_cards.${card}`)} · ${stages[k]}` : ''} aria-hidden={i !== k}
            onError={() => setMissing(true)} className="absolute inset-0 w-full h-full object-cover" style={{ opacity: op[i] }} draggable={false} />
        ))}
        <div className={`tm-rain absolute inset-0 pointer-events-none transition-opacity duration-300 ${raining ? 'opacity-100' : 'opacity-0'}`} aria-hidden />
        <span className="absolute left-3 top-3 rounded-xl bg-[#0B2A5B]/85 text-white font-black px-3 py-1.5 text-[0.9375rem]" aria-live="polite">{stages[k]}</span>
      </div>
      <div className="p-4 space-y-3">
        <p id="tm-title" className={hideTitle ? 'sr-only' : 'text-[1.125rem] font-black text-ink'}>{t('tm.title')}</p>
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={t('tm.title')}>
          {[0, 1, 2].map((i) => (
            <button key={i} type="button" onClick={() => go(i)} aria-pressed={k === i}
              className={`min-h-12 rounded-xl border-2 text-[0.9375rem] font-extrabold ${k === i ? 'border-accent bg-[#EAF3FF] text-ink' : 'border-line bg-white text-ink-2'} ${i > max ? 'opacity-60' : ''}`}>
              {i > max && <span aria-hidden>🔒 </span>}{t('tm.btn')[i]}
            </button>
          ))}
        </div>
        <input type="range" min="0" max={max} step="0.01" value={Math.min(v, max)} onChange={(e) => { cancelAnimationFrame(raf.current); setV(Number(e.target.value)); }}
          aria-label={t('tm.slider')} aria-valuetext={stages[k]} className="w-full accent-[#0066D6]" />
        <button type="button" onClick={() => go(max)} className="w-full min-h-12 rounded-2xl bg-accent text-white font-black text-[1.0625rem]">▶ {t('tm.go')}</button>
        <p className="rounded-2xl bg-[#F7F4FF] border border-[#E2D9FB] px-3.5 py-2.5 text-[0.9375rem] leading-relaxed text-ink">{t('tm.say')[k]}</p>
        {!unlocked && <p className="text-[0.875rem] font-bold text-[#8A4B00]">🔒 {t('tm.lock')}</p>}
      </div>
    </section>
  );
}
