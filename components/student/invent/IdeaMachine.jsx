'use client';

import { useState } from 'react';
import { useStudent } from '../StudentContext';
import { InvIcon } from './parts';

// 과냥이의 영감 자판기: 문제를 떠올리기 어려운 학생에게 생활 속 키워드를 무작위로 3개 보여 줌
// 키워드는 생각을 돕는 힌트일 뿐, 입력 칸에 대신 써 넣지 않음 (문제는 학생이 직접 정함)
function draw(list, prev) {
  const pool = list.filter((x) => !prev.includes(x));
  const out = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}

export default function IdeaMachine() {
  const { t, speakIf } = useStudent();
  const [picks, setPicks] = useState([]);
  const list = t('inv.idea_words');

  function spin() {
    const next = draw(list, picks);
    setPicks(next);
    speakIf(next.join(', '));
  }

  return (
    <div className="mt-2.5" data-no-tts>
      <button type="button" onClick={spin} className="inline-flex items-center gap-2 min-h-11 px-3.5 rounded-xl border border-[#F6D7AE] bg-[#FFF6E8] text-[0.9375rem] font-extrabold text-[#8A4B00] hover:bg-[#FFEFD6]">
        <InvIcon name="st-idea" className="w-7 h-7" />{picks.length ? t('inv.idea_again') : t('inv.idea_btn')}
      </button>
      {picks.length > 0 && (
        <div className="mt-2 rounded-2xl bg-[#FFFBF3] border border-[#F6D7AE] px-4 py-3" role="status">
          <p className="text-[0.875rem] font-bold text-[#8A4B00]">{t('inv.idea_hint')}</p>
          <ul className="mt-1.5 flex flex-wrap gap-2">
            {picks.map((w) => <li key={w} className="px-3 py-1.5 rounded-full bg-white border border-[#F6D7AE] text-[1rem] font-extrabold text-ink">{w}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
