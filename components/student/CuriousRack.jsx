'use client';

import { useEffect, useState } from 'react';

// '내가 궁금한 용액은?' 결과: 실제 실험 도구처럼 그린 장면
// 왼쪽 두 칸: 용액이 담긴 비커에 리트머스 종이를 담금 (담근 부분만 색이 변함)
// 오른쪽 두 칸: 시험관대 위 시험관에 스포이트로 지시약을 떨어뜨림
// 색은 교과서 규칙으로 정해진 값 (props), 잠깐 뒤 천천히 바뀜
const C = [70, 210, 350, 490];

function Beaker({ cx, before, after, on }) {
  return (
    <g>
      {/* 리트머스 종이 (위: 원래 색, 아래 담근 부분: 변한 색) */}
      <rect x={cx - 9} y="58" width="18" height="114" rx="2" fill={before} />
      <rect x={cx - 9} y="170" width="18" height="44" rx="2" fill={on ? after : before} style={{ transition: 'fill 1.4s ease 0.2s' }} />
      <rect x={cx - 9} y="58" width="18" height="156" rx="2" fill="none" stroke="rgba(11,42,91,0.25)" />
      {/* 비커 */}
      <path d={`M${cx - 44} 108 h88 v104 q0 16 -16 16 h-56 q-16 0 -16 -16 z`} fill="url(#glass)" stroke="#9FB3CF" strokeWidth="3" />
      <path d={`M${cx - 41} 168 h82 v44 q0 13 -13 13 h-56 q-13 0 -13 -13 z`} fill="rgba(196,220,245,0.22)" />
      <path d={`M${cx - 48} 108 h96`} stroke="#9FB3CF" strokeWidth="4" strokeLinecap="round" />
      {[130, 150, 190].map((y) => <path key={y} d={`M${cx + 28} ${y} h10`} stroke="#B8C8DD" strokeWidth="2" />)}
      <rect x={cx - 36} y="116" width="6" height="96" rx="3" fill="rgba(255,255,255,0.8)" />
    </g>
  );
}

function Tube({ cx, before, after, on, drop }) {
  return (
    <g>
      {/* 스포이트 */}
      <rect x={cx - 7} y="10" width="14" height="22" rx="7" fill="#F28B82" />
      <path d={`M${cx - 4} 32 h8 l-2 26 h-4 z`} fill="rgba(255,255,255,0.9)" stroke="#9FB3CF" strokeWidth="1.5" />
      <circle cx={cx} cy="64" r="3.5" fill={drop} opacity={on ? 0 : 1} style={{ transition: 'opacity 0.5s' }} />
      {/* 시험관 */}
      <path d={`M${cx - 17} 74 v126 a17 17 0 0 0 34 0 v-126`} fill="#F7FAFE" stroke="#9FB3CF" strokeWidth="3" />
      <path d={`M${cx - 14} 140 v60 a14 14 0 0 0 28 0 v-60 z`} fill={on ? after : before} style={{ transition: 'fill 1.4s ease 0.4s' }} />
      <ellipse cx={cx} cy="140" rx="14" ry="3" fill="rgba(255,255,255,0.55)" />
      <rect x={cx - 11} y="82" width="5" height="120" rx="2.5" fill="rgba(255,255,255,0.75)" />
      <path d={`M${cx - 21} 74 h42`} stroke="#9FB3CF" strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

export default function CuriousRack({ rule, solution = '#EEF4FB', labels }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOn(true), 500);
    return () => clearTimeout(t);
  }, []);
  return (
    <figure className="mx-auto max-w-2xl">
      <svg viewBox="0 0 560 258" className="w-full h-auto" role="img" aria-label={labels.map((l) => `${l.name}: ${l.result}`).join(', ')}>
        <defs>
          <linearGradient id="glass" x1="0" x2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
            <stop offset="0.5" stopColor="#F2F7FD" stopOpacity="0.15" />
            <stop offset="1" stopColor="#E2ECF8" stopOpacity="0.35" />
          </linearGradient>
        </defs>
        {/* 실험대 */}
        <rect x="0" y="228" width="560" height="30" rx="8" fill="#E3EAF3" />
        <rect x="0" y="228" width="560" height="5" fill="#D2DCE9" />
        {/* 시험관대 (나무) */}
        <rect x="290" y="150" width="260" height="14" rx="4" fill="#C99A6B" />
        <rect x="300" y="164" width="10" height="64" fill="#B9875A" />
        <rect x="530" y="164" width="10" height="64" fill="#B9875A" />
        <rect x="290" y="214" width="260" height="10" rx="3" fill="#B9875A" />
        <Beaker cx={C[0]} before={rule[0][0]} after={rule[0][1]} on={on} />
        <Beaker cx={C[1]} before={rule[1][0]} after={rule[1][1]} on={on} />
        <Tube cx={C[2]} before={solution} after={rule[2][1]} on={on} drop="#EEF2F8" />
        <Tube cx={C[3]} before={rule[3][0]} after={rule[3][1]} on={on} drop="#8E63C9" />
      </svg>
      <figcaption className="grid grid-cols-4 gap-2 mt-2">
        {labels.map((l) => (
          <span key={l.name} className="flex flex-col items-center text-center">
            <span className="text-[13px] md:text-sm font-bold text-ink-2 leading-tight break-keep">{l.name}</span>
            <span className={`mt-1 text-sm md:text-[15px] font-black leading-tight break-keep transition-opacity duration-700 ${on ? 'opacity-100' : 'opacity-0'}`}>{l.result}</span>
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
