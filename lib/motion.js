'use client';

// GSAP 공통 설정: 한 곳에서 플러그인 등록과 "움직임 줄이기" 처리를 맡음
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);
gsap.defaults({ ease: 'power2.out', duration: 0.45 });

// 기기 설정(움직임 줄이기)을 켠 학생에게는 애니메이션을 건너뜀
export function reducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// 내용이 들어올 때: 살짝 위로 올라오며 나타남 (움직임 줄이기면 바로 보임)
export function enter(targets, vars = {}) {
  if (reducedMotion()) {
    gsap.set(targets, { autoAlpha: 1, clearProps: 'transform' });
    return null;
  }
  return gsap.fromTo(targets, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.42, stagger: 0.06, clearProps: 'transform', ...vars });
}

export { gsap, useGSAP };
