'use client';

import { useState } from 'react';
import { useStudent } from '../StudentContext';

// 지시약으로 만든 발명품 예시: 배운 지시약처럼 색깔 변화로 산성·염기성을 알려 주는 생활 속 도구
// - 2차시(산성화 피해 조사)와 3차시 설계를 잇는 사례: 흙, 하천·연못 물, 빗물
// - 그림: public/invent/examples/{id}.webp (Figma AI로 만든 채취 장면, 숫자·글자 없음), 없으면 그림 카드로 보임
export const INVENTION_EXAMPLES = [
  { id: 'soil', icon: '🌱', bg: 'from-[#F3E3C8] to-[#DDBF8F]' },
  { id: 'water', icon: '🏞️', bg: 'from-[#D3ECF7] to-[#9FD0E8]' },
  { id: 'rain', icon: '🌧️', bg: 'from-[#E3E8F4] to-[#B7C3DC]' },
];

function Photo({ id, icon, bg, alt }) {
  const { t } = useStudent();
  const [missing, setMissing] = useState(false);
  if (missing) {
    return (
      <span className={`relative flex flex-col items-center justify-center aspect-[4/3] bg-gradient-to-br ${bg}`} aria-hidden>
        <span className="text-6xl drop-shadow-sm">{icon}</span>
        <span className="absolute bottom-2 right-2 rounded-lg bg-white/80 px-2 py-0.5 text-xs font-bold text-muted">{t('inv.ex.photo_none')}</span>
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/invent/examples/${id}.webp`} alt={alt} onError={() => setMissing(true)} className="block w-full aspect-[4/3] object-cover bg-[#EEF3FA]" loading="lazy" />
  );
}

export default function IndicatorInventions() {
  const { t } = useStudent();
  return (
    <section aria-labelledby="inv-ex-title" className="rounded-3xl border border-line bg-white p-4 md:p-5">
      <h2 id="inv-ex-title" className="text-[1.25rem] font-black text-ink">{t('inv.ex.title')}</h2>
      <p className="mt-1 text-[0.9375rem] font-bold text-muted break-keep">{t('inv.ex.sub')}</p>
      <ul className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        {INVENTION_EXAMPLES.map((x) => {
          const item = t(`inv.ex.items.${x.id}`);
          return (
            <li key={x.id} className="rounded-2xl border border-line overflow-hidden bg-[#F7FAFE]">
              <Photo id={x.id} icon={x.icon} bg={x.bg} alt={item.name} />
              <div className="p-3.5">
                <p className="text-[1.0625rem] font-black text-ink">{item.name}</p>
                <p className="mt-0.5 text-[0.875rem] font-extrabold text-[#0062CC]">🔎 {item.what}</p>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-2 break-keep"><span className="font-extrabold text-ink">{t('inv.ex.how')}: </span>{item.how}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 rounded-2xl bg-[#EAF3FF] border border-[#B9D7FA] px-4 py-3 text-[1rem] font-bold text-ink break-keep">💡 {t('inv.ex.next')}</p>
    </section>
  );
}
