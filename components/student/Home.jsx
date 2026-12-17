'use client';

import { useRef, useState } from 'react';
import { LIFE_PROBLEMS, QUIZ, stamp } from '@/lib/content';
import Mascot from '@/components/Mascot';
import { enter, useGSAP } from '@/lib/motion';
import { useStudent } from './StudentContext';
import { SHOW_ORDER, TABS } from './tabs';

// 최근 활동 시각을 "방금 / n분 전 / n시간 전 / 날짜"로
function ago(t, at, now) {
  const m = Math.floor((now - at) / 60000);
  if (m < 1) return t('dash_ago_now');
  if (m < 60) return t('dash_ago_min', { n: m });
  const h = Math.floor(m / 60);
  if (h < 24) return t('dash_ago_hour', { n: h });
  const d = new Date(at);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

// 활동 기록 한 줄을 학생 언어로
function activityText(t, a) {
  if (a.k === 'ind') {
    const [sol, ind] = a.d.split('|');
    return t('dash_act.ind', { s: t(`sol.${sol}`), i: t(`ind.${ind}`) });
  }
  if (a.k === 'prop') return t('dash_act.prop', { m: t(`mat.${a.d}`) });
  if (a.k === 'mix') return t('dash_act.mix', { c: t(`mix_cond.${a.d}`) });
  if (a.k === 'quiz') return t('dash_act.quiz', { s: a.d });
  if (a.k === 'life') return t('dash_act.life', { p: t(`lifep.${a.d}.title`) });
  if (a.k === 'env') return t('dash_act.env', { p: t(`env_topic.${a.d}.name`) });
  if (a.k === 'free') return t('dash_act.free', { e: t(`lab_exp.${a.d}`) });
  return t(`dash_act.${a.k}`);
}

const ACT_COLOR = { ind: '#0076F2', prop: '#0076F2', mix: '#0076F2', quiz: '#5E3BC6', life: '#F08C00', env: '#39A672', report: '#39A672', concept: '#0076F2' };
// 6단계 칸: Canva 시안처럼 옅은 바탕 + 3D 아이콘 + 굵은 제목
const STEP_STYLE = {
  concept: { bg: '#EAF3FF', line: '#CFE3FC' },
  lab: { bg: '#E3F7F1', line: '#C4ECDF' },
  report: { bg: '#FFF5DD', line: '#F7E3B0' },
  quiz: { bg: '#F0EBFF', line: '#DDD3FB' },
  life: { bg: '#E6F6E6', line: '#C9EAC9' },
  env: { bg: '#FFEFE6', line: '#F8D9C6' },
};

const EXTRA_TILES = [
  // 발명연구소 칸: 생각 중인 폭탄머리 과냥이 박사 얼굴 (Figma)
  { id: 'invent', key: 'inv.title', icon: 'tile-invent-face', size: 'w-[58%] -mt-2', bg: '#F1ECFF', line: '#D6CBFA' },
  { id: 'board', key: 'inv.board', icon: 'tile-board', size: 'w-[42%] mt-3', bg: '#FFF1E0', line: '#F6D7AE' },
];

// 학생 대시보드 (Canva 시안): 인사 · 다음 활동 · 전체 진행률 → 6단계 칸 → 최근 활동 · 내 학습 결과
export default function Home({ stars }) {
  const { t, user, goTab, done, progress, openStory } = useStudent();
  const root = useRef(null);
  const [now] = useState(stamp); // 화면을 처음 그릴 때의 시각 ("n분 전" 계산용)
  const nextStep = TABS.find((s) => !done[s.id]);
  const lifeSolved = LIFE_PROBLEMS.filter((p) => progress.life.choices[p.id]?.ok).length;
  const hello = t('dash_hello', { name: user.studentName });
  const cut = hello.search(/[,，] /); // "김과학님," / "오늘도 탐구해 볼까요?" 두 줄로
  const helloA = cut > 0 ? hello.slice(0, cut + 1) : '';
  const helloB = cut > 0 ? hello.slice(cut + 2) : hello;

  useGSAP(() => {
    enter(root.current.querySelectorAll('[data-enter]'));
  }, { scope: root });

  const stats = [
    { label: t('dash_r_quiz'), value: progress.quiz.attempts ? `${progress.quiz.best}/${QUIZ.length}` : '—' },
    { label: t('dash_r_report'), value: progress.report ? t('dash_submitted') : t('dash_not_yet') },
    { label: t('dash_r_life'), value: `${lifeSolved} / ${LIFE_PROBLEMS.length}` },
    { label: t('dash_r_env'), value: progress.env.saved ? t('dash_saved') : t('dash_not_yet') },
  ];

  // [추가] 과냥이의 발명연구소 · 우리 반 공유보드 칸 (진도 별에는 세지 않음)
  const extraTile = (x) => (
    <li key={x.id} data-enter>
      <button
        onClick={() => goTab(x.id)}
        className="group relative w-full aspect-[5/4] rounded-[28px] border-2 shadow-[var(--shadow-1)] flex flex-col items-center justify-center gap-3 px-2 transition-transform hover:-translate-y-1"
        style={{ background: x.bg, borderColor: x.line }}
      >
        <span className="absolute top-2.5 right-2.5 bg-[#6C4BD6] text-white font-extrabold text-xs px-2.5 py-1 rounded-full" aria-hidden>{t('inv.new')}</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/invent/${x.icon}.webp`} alt="" aria-hidden className={`${x.size} h-auto drop-shadow-[0_10px_12px_rgba(11,42,91,0.15)] transition-transform group-hover:scale-105`} />
        <b className="text-[19px] sm:text-[20px] lg:text-[22px] font-black text-ink leading-tight text-center break-keep">{t(x.key)}</b>
      </button>
    </li>
  );

  return (
    <div ref={root} className="relative">
      <div className="relative space-y-6 md:space-y-8">
        <h1 className="text-[30px] md:text-[40px] font-black text-ink">{t('dash_title')}</h1>
        {/* 인사 · 다음 활동 · 전체 진행률 */}
        <section data-enter className="relative overflow-hidden rounded-[32px] border border-line px-6 py-7 md:px-10 md:py-9 grid grid-cols-1 lg:grid-cols-[1fr_auto] items-center gap-6 shadow-[var(--shadow-2)]" style={{ backgroundColor: '#EAF3FF', backgroundImage: 'linear-gradient(90deg, rgba(234,243,255,0.97) 0%, rgba(234,243,255,0.9) 45%, rgba(234,243,255,0.3) 100%), url(/bg/lab.webp)', backgroundSize: '100% 100%, cover', backgroundPosition: 'center, right center', backgroundRepeat: 'no-repeat' }}>
          <div className="relative min-w-0">
            <p className="text-[30px] sm:text-[40px] lg:text-[48px] leading-[1.2] font-black text-ink break-keep">
              {helloA && <span className="block text-accent">{helloA}</span>} <span className="block">{helloB}</span>
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3 bg-white rounded-3xl border border-line p-3 pl-4 shadow-[var(--shadow-1)] max-w-xl">
              {nextStep ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/icons/canva-${nextStep.id}.webp`} alt="" className="w-12 h-12 rounded-2xl bg-sky p-1.5" />
                  <p className="flex-1 min-w-[10rem] text-lg md:text-xl font-bold text-ink">{t('dash_next_label')} <span className="text-accent font-black">{t(nextStep.key)}</span></p>
                </>
              ) : (
                <p className="flex-1 min-w-[10rem] text-lg md:text-xl font-black text-ink">{t('dash_all_done')}</p>
              )}
              <button onClick={() => goTab(nextStep ? nextStep.id : 'quiz')} className="text-lg md:text-xl font-black text-white px-7 py-3 rounded-2xl bg-accent hover:bg-[#0063D1] shadow-[0_8px_18px_rgba(0,118,242,0.3)]">
                {nextStep ? t('dash_continue_btn') : t('dash_review_btn')}
              </button>
            </div>
            <button onClick={openStory} className="mt-4 text-base font-bold text-accent hover:underline">▶ {t('story.replay')}</button>
          </div>
          <div className="relative flex items-end gap-4 lg:gap-2">
            <Mascot pose="point" className="w-28 sm:w-36 lg:w-64 h-auto shrink-0 drop-shadow-[0_14px_18px_rgba(11,42,91,0.18)]" />
            <div className="flex-1 lg:flex-none lg:w-44 bg-white rounded-3xl border border-line shadow-[var(--shadow-2)] p-4 lg:mb-6">
              <p className="text-sm font-bold text-muted">{t('dash_progress_label')}</p>
              <p className="text-[34px] font-black text-ink leading-tight">{stars} / {TABS.length}</p>
              <div className="mt-2 h-3 rounded-full bg-[#E3EDFB] overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={TABS.length} aria-valuenow={stars} aria-label={t('dash_progress_label')}>
                <div className="h-full rounded-full bg-accent" style={{ width: `${(stars / TABS.length) * 100}%` }} />
              </div>
            </div>
          </div>
        </section>

        {/* 학습 단계 6칸 */}
        <section>
          <h2 className="sr-only">{t('dash_steps_title')}</h2>
          <ol className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4">
            {SHOW_ORDER.map((id) => {
              const i = TABS.findIndex((x) => x.id === id);
              const s = TABS[i];
              if (!s) {
                const x = EXTRA_TILES.find((e) => e.id === id);
                return x && extraTile(x);
              }
              const st = STEP_STYLE[s.id];
              const isDone = done[s.id];
              const isNext = nextStep && nextStep.id === s.id;
              return (
                <li key={s.id} data-enter>
                  <button
                    onClick={() => goTab(s.id)}
                    aria-label={`${i + 1}. ${t(s.key)}`}
                    className={`group relative w-full aspect-[5/4] rounded-[28px] border-2 shadow-[var(--shadow-1)] flex flex-col items-center justify-center gap-3 px-2 transition-transform hover:-translate-y-1 ${isNext ? 'ring-4 ring-accent ring-offset-2' : ''}`}
                    style={{ background: st.bg, borderColor: st.line }}
                  >
                    {isDone && <span className="absolute top-2.5 right-2.5 bg-[#39A672] text-white font-extrabold text-xs px-2.5 py-1 rounded-full">✓ {t('done')}</span>}
                    {isNext && <span className="absolute top-2.5 right-2.5 bg-accent text-white font-extrabold text-xs px-2.5 py-1 rounded-full">{t('dash_next_tag')}</span>}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/icons/canva-${s.id}.webp`} alt="" aria-hidden className="w-[42%] h-auto mt-3 drop-shadow-[0_10px_12px_rgba(11,42,91,0.15)] transition-transform group-hover:scale-105" />
                    <b className="text-[19px] sm:text-[20px] lg:text-[22px] font-black text-ink leading-tight text-center break-keep">{t(s.key)}</b>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        {/* 최근 활동 · 내 학습 결과 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section data-enter className="bg-white rounded-[28px] border border-line shadow-[var(--shadow-2)] p-6 md:p-7">
            <h2 className="text-[24px] md:text-[28px] font-black text-ink mb-3">{t('dash_recent_title')}</h2>
            {progress.activity.length === 0 ? (
              <p className="text-lg text-muted">{t('dash_recent_empty')}</p>
            ) : (
              <ul>
                {progress.activity.slice(0, 5).map((a) => (
                  <li key={`${a.k}${a.at}`} className="flex items-start gap-3 py-3 border-t border-line first:border-t-0 text-[17px]">
                    <span className="mt-2 w-3 h-3 shrink-0 rounded-full" style={{ background: ACT_COLOR[a.k] || '#0076F2' }} aria-hidden />
                    <span className="flex-1 text-ink font-medium">{activityText(t, a)}</span>
                    <time className="text-sm text-muted whitespace-nowrap mt-0.5">{ago(t, a.at, now)}</time>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section data-enter className="bg-white rounded-[28px] border border-line shadow-[var(--shadow-2)] p-6 md:p-7">
            <h2 className="text-[24px] md:text-[28px] font-black text-ink mb-3">{t('dash_result_title')}</h2>
            <dl className="grid grid-cols-2 gap-3">
              {stats.map((x) => (
                <div key={x.label} className="rounded-[20px] px-4 py-3.5 bg-[#F2F7FE] border border-line">
                  <dt className="text-sm font-bold text-muted">{x.label}</dt>
                  <dd className="text-[26px] md:text-[32px] font-black leading-tight text-accent">{x.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
