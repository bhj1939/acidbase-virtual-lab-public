'use client';

import { useEffect, useRef, useState } from 'react';
import { speak, stopSpeaking, youtubeId } from '@/lib/client';
import Mascot from '@/components/Mascot';
import { useStudent } from './StudentContext';

export function SpeakButton({ targetRef, text, className = '' }) {
  const { t } = useStudent();
  return (
    <button
      type="button"
      data-no-tts
      onClick={() => speak(text || (targetRef && targetRef.current ? targetRef.current.innerText : ''))}
      className={`px-3 py-1 rounded-full text-sm font-bold ${className || 'bg-paper text-ink'}`}
    >
      🔊 {t('listen')}
    </button>
  );
}

// 한 화면에 하나의 개념만 보여 주는 슬라이드 (Canva 시안: 단계 동그라미 · 오른쪽 과냥이 · 파란 다음 버튼)
export function Deck({ slides, finishLabel, onFinish, jump, eyebrow, poses = [] }) {
  const { t } = useStudent();
  const [index, setIndex] = useState(0);
  const [prevJump, setPrevJump] = useState(jump);
  const last = slides.length - 1;

  // 퀴즈 오답에서 "개념 다시 보기"로 넘어오면 해당 슬라이드로 이동
  if (jump !== prevJump) {
    setPrevJump(jump);
    if (jump) setIndex(Math.max(0, Math.min(last, jump.slide)));
  }

  function go(i) {
    stopSpeaking();
    setIndex(Math.max(0, Math.min(last, i)));
  }

  const pose = poses[index % (poses.length || 1)];
  // Canva 시안 3쪽: 왼쪽 위 작은 제목 + 큰 제목, 오른쪽 위 단계 동그라미, 옅은 파란 판 위 내용, 오른쪽 과냥이와 다음 버튼
  return (
    <div className="relative max-w-6xl mx-auto">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <div className="min-w-0">
          {eyebrow && <p className="text-base md:text-lg font-black text-accent">{eyebrow}</p>}
          <h1 className="text-[30px] sm:text-[38px] lg:text-[46px] leading-[1.15] font-black text-ink break-keep">{slides[index].title}</h1>
        </div>
        <div className="flex flex-col items-end gap-1.5" data-no-tts>
          <ol className="flex items-center">
            {slides.map((s, i) => (
              <li key={i} className="flex items-center">
                {i > 0 && <span className={`w-3 md:w-5 h-0.5 ${i <= index ? 'bg-accent' : 'bg-[#CFDDF0]'}`} aria-hidden />}
                <button onClick={() => go(i)} aria-label={s.title} aria-current={i === index}
                  className={`w-9 h-9 md:w-10 md:h-10 rounded-full font-black text-sm md:text-base flex items-center justify-center transition-colors ${i === index ? 'bg-accent text-white shadow-[0_6px_14px_rgba(0,118,242,0.3)]' : 'bg-white text-ink-2 border border-[#CFDDF0]'}`}>
                  {i + 1}
                </button>
              </li>
            ))}
          </ol>
          <span className="text-sm md:text-base font-extrabold text-ink-2 pr-1">{index + 1}/{slides.length} {t('step_unit')}</span>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_220px] gap-4 lg:gap-6 items-stretch">
        <div className="flex flex-col rounded-[28px] bg-[#EAF3FF]/90 backdrop-blur border border-[#D6E6FA] p-4 md:p-6 shadow-[var(--shadow-1)]">
          <div key={index} className="animate-slide min-h-[320px] flex-1">{slides[index].content}</div>
        </div>
        <div className="flex lg:flex-col items-center lg:items-stretch justify-between gap-3" data-no-tts>
          {pose && <Mascot pose={pose} className="hidden lg:block w-full h-auto mt-auto drop-shadow-[0_14px_18px_rgba(11,42,91,0.16)]" />}
          <button onClick={() => go(index - 1)} className={`btn-candy px-5 py-3 bg-white border border-line text-ink-2 lg:order-last ${index === 0 ? 'invisible' : ''}`}>← {t('prev')}</button>
          <button
            onClick={() => (index === last ? onFinish() : go(index + 1))}
            className="btn-candy px-7 py-3.5 text-white text-lg bg-accent shadow-[0_8px_18px_rgba(0,118,242,0.3)]"
          >
            {index === last ? finishLabel : t('next_step')}
          </button>
        </div>
      </div>
    </div>
  );
}

// 선생님이 등록한 영상 (유튜브는 바로 재생, 그 외 주소는 새 창, 없으면 검색 링크)
// 선생님이 설정에 넣은 영상 링크가 있는지
export function hasVideo(settings, slot) {
  return /^https?:\/\//.test(((settings && settings.videos) || {})[slot] || '');
}

// poster: 그림을 주면 앱 안에서 재생하지 않고 그림을 눌러 유튜브로 엶 (퍼가기가 막힌 영상용)
export function VideoBox({ slot, poster }) {
  const { settings, t } = useStudent();
  const url = (settings.videos || {})[slot] || '';
  const id = youtubeId(url);

  if (id && poster) {
    return (
      <div>
        <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer"
          className="group relative block w-full rounded-3xl overflow-hidden shadow-lg border-4 border-white focus-visible:ring-4 focus-visible:ring-accent">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poster} alt={t('life_video')} className="w-full aspect-video object-cover transition-transform group-hover:scale-[1.02]" />
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
            <span className="w-20 h-14 rounded-2xl bg-[#FF0033] shadow-xl flex items-center justify-center group-hover:scale-110 transition-transform">
              <span className="ml-1 w-0 h-0 border-y-[12px] border-y-transparent border-l-[20px] border-l-white" />
            </span>
          </span>
          <span className="sr-only">({t('new_tab')})</span>
        </a>
        <p className="text-sm font-bold text-muted mt-2">▶ {t('video_click')}</p>
      </div>
    );
  }
  if (id) {
    return (
      <div>
        <div className="relative w-full rounded-3xl overflow-hidden shadow-lg border-4 border-white" style={{ paddingTop: '56.25%' }}>
          <iframe
            className="absolute inset-0 w-full h-full"
            src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&cc_load_policy=1`}
            title="video"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        {/* 유튜브에서 퍼가기를 막은 영상은 앱 안에서 재생되지 않으므로 늘 유튜브로 여는 길을 둠 */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
          <p className="text-xs text-gray-500">{t('video_teacher')}</p>
          <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-accent underline underline-offset-2">{t('video_open_yt')} ↗</a>
        </div>
      </div>
    );
  }
  if (/^https?:\/\//.test(url)) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-5 rounded-3xl bg-sky-50 border-2 border-sky-200 hover:bg-sky-100">
        <span className="text-5xl">▶️</span>
        <span className="font-bold text-sky-700">{t('video_open')}</span>
      </a>
    );
  }
  // 선생님이 설정에 영상 링크를 넣지 않은 곳은 아무것도 보이지 않음
  return null;
}

// setTimeout 묶음 관리 (다시하기·화면 이동 시 한꺼번에 정리)
export function useTimers() {
  const ref = useRef([]);
  useEffect(() => () => ref.current.forEach(clearTimeout), []);
  return {
    later(fn, ms) {
      const id = setTimeout(fn, ms);
      ref.current.push(id);
      return id;
    },
    clear() {
      ref.current.forEach(clearTimeout);
      ref.current = [];
    },
  };
}

// 축하 색종이
export function Confetti({ count = 40 }) {
  const [pieces] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 0.8,
      color: ['#f472b6', '#a78bfa', '#facc15', '#34d399', '#60a5fa', '#fb923c'][i % 6],
    }))
  );
  return (
    <div aria-hidden>
      {pieces.map((p) => (
        <span key={p.id} className="confetti-piece" style={{ left: `${p.left}vw`, background: p.color, animationDelay: `${p.delay}s` }} />
      ))}
    </div>
  );
}

// 실제 실험 시 유의점 카드
export function SafetyTips({ exp }) {
  const { t } = useStudent();
  const [open, setOpen] = useState(false);
  const tips = t(`tips.${exp}`) || [];
  return (
    <div className="rounded-2xl bg-yellow-50 border-2 border-yellow-300 text-yellow-900 text-sm">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="w-full flex items-center justify-between gap-2 px-3 py-2 font-bold">
        <span>🦺 {t('tip_title')}</span>
        <span>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <ul className="px-4 pb-3 space-y-1 animate-pop">
          {tips.map((tip) => <li key={tip}>{tip}</li>)}
        </ul>
      )}
    </div>
  );
}
