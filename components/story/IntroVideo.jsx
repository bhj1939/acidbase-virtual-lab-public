'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui';
import { reducedMotion } from '@/lib/motion';
import SolutionChaos from './SolutionChaos';

// 동기 유발 영상 "과냥이의 용액 대참사" — 선생님이 준비한 영상(public/video)을 재생
// - 앱에 들어오면 자동 재생 (브라우저가 막으면 '영상 보기' 버튼)
// - 움직임 줄이기: 자동 재생하지 않고 직접 재생
// - '건너뛰기 ×'는 언제나 보이며, 영상이 끝나면 '추리 시작!'
// - 영상을 불러오지 못하면 기존 그림 연출(SolutionChaos)로 대신 보여 줌
export default function IntroVideo({ t, onClose, optOut, onOptOut }) {
  const root = useRef(null);
  const video = useRef(null);
  const startBtn = useRef(null);
  const [failed, setFailed] = useState(false);
  const [blocked, setBlocked] = useState(false); // 자동 재생이 막힘
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    root.current?.focus();
    const v = video.current;
    if (!v || reducedMotion()) return;
    const p = v.play();
    if (p && p.catch) p.catch(() => setBlocked(true));
  }, []);

  useEffect(() => {
    if (ended) startBtn.current?.focus();
  }, [ended]);

  if (failed) return <SolutionChaos t={t} onClose={onClose} optOut={optOut} onOptOut={onOptOut} />;

  function play() {
    setBlocked(false);
    setEnded(false);
    video.current?.play().catch(() => setBlocked(true));
  }

  return (
    <div
      ref={root}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={t('story.title')}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      className="fixed inset-0 z-[70] overflow-y-auto bg-[#0B2A5B]/90 backdrop-blur-sm outline-none"
      data-no-tts
    >
      <div className="max-w-5xl mx-auto px-3 md:px-6 py-3 md:py-6 min-h-full flex flex-col justify-center">
        <div className="flex items-center gap-2 mb-3">
          <h2 className="text-lg md:text-2xl font-black !text-white mr-auto">🎬 {t('story.title')}</h2>
          <button onClick={onClose} className="inline-flex items-center gap-1 min-h-11 px-4 rounded-full bg-white text-ink text-sm font-extrabold">
            {t('story.skip')} <Icon name="x" size={16} />
          </button>
        </div>

        <div className="relative rounded-3xl overflow-hidden bg-black shadow-[0_24px_60px_rgba(0,0,0,0.4)] aspect-video">
          <video
            ref={video}
            className="w-full h-full object-contain"
            poster="/video/intro-poster.webp"
            controls
            playsInline
            preload="auto"
            onEnded={() => setEnded(true)}
            onPlay={() => { setBlocked(false); setEnded(false); }}
            // React는 <source>의 오류도 위로 전달하므로 영상 자체의 오류일 때만 대체 연출로
            onError={(e) => e.target === e.currentTarget && setFailed(true)}
            aria-label={t('story.title')}
          >
            <source src="/video/intro.mp4" type='video/mp4; codecs="avc1.4d401f, mp4a.40.2"' onError={(e) => e.stopPropagation()} />
            {/* 마지막 형식까지 못 열면 대체 연출 (mp4를 못 여는 브라우저는 webm으로) */}
            <source src="/video/intro.webm" type="video/webm" onError={(e) => { e.stopPropagation(); setFailed(true); }} />
          </video>
          {(blocked || ended) && (
            <button onClick={play} className="absolute inset-0 m-auto w-fit h-fit inline-flex items-center gap-2 px-7 py-4 rounded-full bg-white/95 text-ink text-xl font-black shadow-[var(--shadow-3)]">
              ▶ {ended ? t('story.watch_again') : t('story.watch')}
            </button>
          )}
        </div>

        {/* 소리를 못 들어도 내용을 알 수 있게 한 줄 설명 */}
        <p className="mt-3 rounded-2xl bg-white/95 px-4 py-3 text-ink font-bold md:text-lg">{t('story.video_desc')}</p>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 min-h-11 text-sm text-white font-bold">
            <input type="checkbox" checked={optOut} onChange={(e) => onOptOut(e.target.checked)} className="w-5 h-5 accent-[var(--color-accent)]" />
            {t('story.dont_show')}
          </label>
          <button ref={startBtn} onClick={onClose} className={`ml-auto min-h-12 px-6 rounded-2xl text-xl font-black ${ended ? 'bg-accent text-white shadow-[0_8px_18px_rgba(0,118,242,0.4)]' : 'bg-white/90 text-ink'}`}>
            🔍 {t('story.start')}
          </button>
        </div>
      </div>
    </div>
  );
}
