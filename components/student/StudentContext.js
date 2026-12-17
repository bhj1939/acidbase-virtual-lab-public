'use client';

import { createContext, useContext } from 'react';

export const StudentContext = createContext(null);

export function useStudent() {
  return useContext(StudentContext);
}

// 기기에 저장된 기록과 서버 기록을 합쳐서 "더 많이 한 쪽"을 남김
export function mergeProgress(base, p) {
  if (!p) return base;
  const next = JSON.parse(JSON.stringify(base));
  next.intro = next.intro || !!p.intro;
  next.introThought = next.introThought || p.introThought || '';
  next.concept = next.concept || !!p.concept;
  next.safety = next.safety || !!p.safety;
  if (p.lab) {
    next.lab.indicator = Math.max(next.lab.indicator, Number(p.lab.indicator) || 0);
    next.lab.property = Array.from(new Set([...next.lab.property, ...(p.lab.property || [])]));
    next.lab.mixing = next.lab.mixing || !!p.lab.mixing;
  }
  // 관찰 기록: 기록이 더 많은 쪽을 남김
  if (p.records && typeof p.records === 'object') {
    const a = next.records;
    const b = p.records;
    if (Array.isArray(b.ind) && b.ind.length > a.ind.length) a.ind = b.ind.slice(0, 60);
    if (b.prop && Object.keys(b.prop).length > Object.keys(a.prop).length) a.prop = b.prop;
    if (b.mix) ['acidFirst', 'baseFirst'].forEach((c) => {
      if (Array.isArray(b.mix[c]) && b.mix[c].length > a.mix[c].length) a.mix[c] = b.mix[c].slice(0, 10);
    });
    if (b.classify && Object.keys(b.classify).length > Object.keys(a.classify).length) a.classify = b.classify;
    // 없어진 자유 탐구실 기록: 화면에서는 쓰지 않지만 이미 저장된 기록이 지워지지 않게 그대로 둠
    if (Array.isArray(b.free) && b.free.length > (a.free || []).length) a.free = b.free.slice(0, 20);
  }
  if (p.free && typeof p.free === 'object' && !next.free) next.free = p.free;
  if (Array.isArray(p.activity)) {
    const seen = new Set(next.activity.map((x) => `${x.k}|${x.d}|${x.at}`));
    next.activity = [...next.activity, ...p.activity.filter((x) => x && !seen.has(`${x.k}|${x.d}|${x.at}`))].sort((a, b) => b.at - a.at).slice(0, 12);
  }
  next.report = next.report || !!p.report;
  if (p.env) next.env.saved = next.env.saved || !!p.env.saved;
  if (p.quiz) {
    next.quiz.best = Math.max(next.quiz.best, Number(p.quiz.best) || 0);
    next.quiz.passed = next.quiz.passed || !!p.quiz.passed;
    next.quiz.attempts = Math.max(next.quiz.attempts, Number(p.quiz.attempts) || 0);
    if (next.quiz.last == null && p.quiz.last != null) next.quiz.last = p.quiz.last;
  }
  if (p.life) {
    next.life.tested = Math.max(next.life.tested, Number(p.life.tested) || 0);
    next.life.done = next.life.done || !!p.life.done;
    if (p.life.choices && Object.keys(p.life.choices).length > Object.keys(next.life.choices).length) next.life.choices = p.life.choices;
  }
  return next;
}
