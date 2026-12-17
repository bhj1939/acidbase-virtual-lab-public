'use client';

import { useRef } from 'react';
import Mascot from '@/components/Mascot';
import { enter, gsap, reducedMotion, useGSAP } from '@/lib/motion';

// 시작(로그인) 화면
export default function Welcome({ children }) {
  const root = useRef(null);

  useGSAP(() => {
    enter(root.current.querySelectorAll('[data-enter]'));
    if (reducedMotion()) return;
    gsap.from('.welcome-cat', { y: 60, autoAlpha: 0, duration: 0.7, delay: 0.35, ease: 'back.out(1.8)' });
    gsap.from('.welcome-bubble', { scale: 0.6, autoAlpha: 0, duration: 0.45, delay: 0.85, ease: 'back.out(2)', transformOrigin: '0% 100%' });
  }, { scope: root });

  // Canva 시안 1쪽: 밝은 실험실 사진 배경 · 왼쪽 인사하는 과냥이 · 오른쪽 제목과 로그인 카드
  return (
    <div ref={root} className="relative min-h-screen overflow-hidden">
      <div className="lab-backdrop lab-backdrop-strong" aria-hidden />
      <div className="relative max-w-6xl mx-auto min-h-screen grid grid-cols-1 md:grid-cols-[1.1fr_1fr] gap-4 md:gap-8 items-center px-4 py-6 md:py-10">
        <section className="relative order-2 md:order-1 flex items-end justify-center md:justify-start">
          <div className="welcome-cat relative w-[62%] sm:w-[48%] md:w-[88%] max-w-[520px]">
            <Mascot pose="wave" alt="손을 흔드는 과학자 고양이 과냥이" className="w-full h-auto drop-shadow-[0_24px_30px_rgba(11,42,91,0.22)]" />
            {/* 만화 말풍선: 굵은 테두리 + 과냥이 쪽으로 휘어진 꼬리 */}
            <div className="welcome-bubble absolute right-[-22%] sm:right-[-8%] top-[2%] max-w-[78%] sm:max-w-[60%] drop-shadow-[0_8px_14px_rgba(11,42,91,0.18)]">
              <p className="relative bg-white rounded-[2rem] border-[3px] border-ink px-3.5 py-2.5 sm:px-4 sm:py-3 md:px-5 md:py-3.5 text-sm sm:text-base md:text-lg font-black text-ink leading-snug break-keep text-center">
                <span className="inline-block whitespace-nowrap">안녕! 우리 또 어떤</span>{' '}
                <span className="inline-block whitespace-nowrap">실험을 해 볼까냐옹?</span>
              </p>
              <svg viewBox="0 0 44 36" className="absolute left-[16%] -bottom-[30px] w-11 h-9" aria-hidden>
                <path d="M6 0 C 11 13, 9 25, 1 34 C 17 30, 30 17, 36 0 Z" fill="#fff" />
                <path d="M6 0 C 11 13, 9 25, 1 34 C 17 30, 30 17, 36 0" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" className="text-ink" />
              </svg>
            </div>
          </div>
        </section>
        <div className="order-1 md:order-2 w-full max-w-md mx-auto">
          <div className="text-center mb-5">
            <h1 data-enter className="text-[38px] md:text-[52px] leading-[1.1] font-black text-ink">산과 염기 실험실</h1>
            <p data-enter className="mt-2 text-lg md:text-xl font-extrabold text-accent">탐구하며 배우는 6학년 과학</p>
          </div>
          <div data-enter className="bg-white/95 backdrop-blur border border-line rounded-[28px] shadow-[var(--shadow-3)] p-6 md:p-8 flex justify-center">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
