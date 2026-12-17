'use client';

import { useEffect, useRef, useState } from 'react';
import LabScene from '@/components/art/LabScene';
import Mascot from '@/components/Mascot';
import { Icon } from '@/components/ui';
import { gsap, reducedMotion, useGSAP } from '@/lib/motion';

// 동기 유발 영상 "과냥이의 용액 대참사" (이야기 연출일 뿐 실제 반응을 보여 주는 것이 아님)
// 1 평화로운 연구실 → 2 용액 대참사 → 3 사건 발생 → 4 학생 탐정 출동
// - 소리가 없으므로 자막(말풍선)을 늘 보여 줌
// - '건너뛰기 ×'는 언제나 보이며 바로 대시보드로 감
// - 움직임 줄이기: 움직임 없이 장면을 한 장씩 넘겨 봄
const SCENES = [1, 2, 3, 4];

// 장면 n의 마지막 모습으로 이동 (다음 장면이 시작되는 시점 바로 앞)
function seekSceneEnd(x, n) {
  const next = x.labels[`s${n + 1}`];
  x.seek(next !== undefined ? next - 0.02 : x.duration(), false);
}
const SFX = [
  { key: 'crash', left: '8%', top: '14%', rot: -12, color: '#f03e3e' },
  { key: 'bubble', left: '58%', top: '10%', rot: 8, color: '#7048e8' },
  { key: 'splash', left: '30%', top: '40%', rot: -4, color: '#1c7ed6' },
];

export default function SolutionChaos({ t, onClose, optOut, onOptOut }) {
  const root = useRef(null);
  const tl = useRef(null);
  const startBtn = useRef(null);
  const [scene, setScene] = useState(1);
  const [mood, setMood] = useState('sly');
  const [running, setRunning] = useState(false); // 과냥이가 뛰어가는 중
  const [paused, setPaused] = useState(false);
  const [stepMode] = useState(() => reducedMotion());

  useGSAP(() => {
    const q = (s) => root.current.querySelectorAll(s);
    const bottles = q('[data-bottle]');
    const labels = q('[data-label]');
    const splashes = q('[data-splash]');
    gsap.set('.story-cat', { left: '104%' });
    gsap.set('.story-sfx, .story-banner, .story-alarm, .story-bubble', { autoAlpha: 0 });

    const x = gsap.timeline({ paused: true, onComplete: () => startBtn.current?.focus() });
    // 1. 평화로운 연구실: 과냥이가 살금살금 다가와 병을 건드림
    x.addLabel('s1')
      .call(() => { setScene(1); setMood('sly'); setRunning(false); })
      .to('.story-cat', { left: '62%', duration: 1.8, ease: 'power1.inOut' }, 's1+=0.3')
      .to('.story-cat-inner', { y: -8, duration: 0.3, yoyo: true, repeat: 5, ease: 'sine.inOut' }, 's1+=0.3')
      .to([bottles[3], bottles[4]], { rotation: 8, transformOrigin: '50% 100%', duration: 0.18, yoyo: true, repeat: 5, ease: 'sine.inOut' }, 's1+=2.4')
      .addLabel('s1end', 's1+=4.4')
      // 2. 용액 대참사: 병이 넘어지고 용액이 쏟아짐 (색이 마구 바뀌는 화면)
      .addLabel('s2', 's1end')
      .call(() => { setScene(2); setMood('cheer'); }, null, 's2')
      .to(bottles, { rotation: (i) => (i % 2 ? 78 : -84), x: (i) => (i % 2 ? 22 : -22), y: 4, transformOrigin: '50% 100%', duration: 0.5, stagger: 0.14, ease: 'back.in(1.6)' }, 's2+=0.2')
      .fromTo(splashes, { autoAlpha: 0, scaleX: 0.2, transformOrigin: '50% 50%' }, { autoAlpha: 0.9, scaleX: 1.25, duration: 0.6, stagger: 0.14, ease: 'power2.out' }, 's2+=0.6')
      .to('.story-stage', { x: 7, duration: 0.06, yoyo: true, repeat: 13, ease: 'none' }, 's2+=0.5')
      .to('.story-stage', { x: 0, duration: 0.05 }, '>')
      .fromTo('.story-rainbow', { autoAlpha: 0 }, { autoAlpha: 0.55, duration: 0.35, yoyo: true, repeat: 5, ease: 'sine.inOut' }, 's2+=0.8')
      .to('.story-scene > svg', { filter: 'hue-rotate(300deg) saturate(1.4)', duration: 2.4, ease: 'none' }, 's2+=0.8')
      .to('.story-scene > svg', { filter: 'hue-rotate(0deg) saturate(1)', duration: 0.6 }, '>')
      .fromTo('.story-sfx', { autoAlpha: 0, scale: 0.3 }, { autoAlpha: 1, scale: 1, duration: 0.4, stagger: 0.6, ease: 'back.out(2.4)' }, 's2+=0.5')
      .to('.story-cat-inner', { y: -14, rotation: 6, duration: 0.22, yoyo: true, repeat: 9, ease: 'sine.inOut' }, 's2+=1.2')
      .addLabel('s2end', 's2+=5.4')
      // 3. 사건 발생: 경보, 이름표가 떨어지고 과냥이는 꼬리를 흔들며 도망
      .addLabel('s3', 's2end')
      .call(() => { setScene(3); setMood('tease'); }, null, 's3')
      .to('.story-sfx', { autoAlpha: 0, duration: 0.3 }, 's3')
      .fromTo('.story-alarm', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, yoyo: true, repeat: 7, ease: 'sine.inOut' }, 's3+=0.1')
      .to(labels, { y: 70, rotation: (i) => (i % 2 ? 40 : -50), autoAlpha: 0, duration: 0.8, stagger: 0.12, ease: 'power2.in' }, 's3+=0.4')
      .fromTo('.story-banner', { autoAlpha: 0, y: -60 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'bounce.out' }, 's3+=1.4')
      .call(() => setRunning(true), null, 's3+=2.4')
      .to('.story-cat', { left: '-24%', duration: 1.6, ease: 'power2.in' }, 's3+=2.6')
      .addLabel('s3end', 's3+=4.8')
      // 4. 학생 탐정 출동: 과냥이 말풍선 + '추리 시작!'
      .addLabel('s4', 's3end')
      .call(() => { setScene(4); setMood('sly'); setRunning(false); }, null, 's4')
      .set('.story-cat', { left: '4%' }, 's4')
      .fromTo('.story-cat', { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, ease: 'back.out(2)', immediateRender: false }, 's4+=0.1')
      .fromTo('.story-bubble', { autoAlpha: 0, scale: 0.7 }, { autoAlpha: 1, scale: 1, duration: 0.45, ease: 'back.out(2)', transformOrigin: '0% 100%' }, 's4+=0.4')
      .addLabel('s4end', 's4+=1');
    tl.current = x;
    if (stepMode) seekSceneEnd(x, 1);
    else x.play();
  }, { scope: root });

  // 영상이 떠 있는 동안 뒤쪽 화면이 스크롤되지 않게
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    root.current?.focus();
    return () => { document.body.style.overflow = prev; };
  }, []);

  function togglePause() {
    const x = tl.current;
    if (!x) return;
    x.paused(!x.paused());
    setPaused(x.paused());
  }

  // 움직임 줄이기: 다음 장면의 마지막 모습으로 바로 넘김
  function nextStep() {
    const x = tl.current;
    if (!x || scene >= 4) return;
    seekSceneEnd(x, scene + 1);
    if (scene + 1 === 4) setTimeout(() => startBtn.current?.focus(), 0);
  }

  const caption = t(`story.s${scene}.line`);
  const names = t('story.labels');

  return (
    <div
      ref={root}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={t('story.title')}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      className="fixed inset-0 z-[70] overflow-y-auto bg-cream outline-none"
      data-no-tts
    >
      <div className="max-w-4xl mx-auto px-3 md:px-6 py-3 md:py-5 min-h-full flex flex-col">
        {/* 위쪽 막대: 제목 · 장면 표시 · 일시정지 · 건너뛰기 */}
        <div className="flex items-center gap-2">
          <h2 className="text-lg md:text-2xl text-ink mr-auto">{t('story.title')}</h2>
          <ol className="hidden sm:flex items-center gap-1.5" aria-label={t('story.scene_n', { n: scene })}>
            {SCENES.map((n) => (
              <li key={n} className={`h-2 rounded-full transition-all ${n === scene ? 'w-6 bg-accent' : n < scene ? 'w-2 bg-accent/50' : 'w-2 bg-ink/15'}`} />
            ))}
          </ol>
          {!stepMode && scene < 4 && (
            <button onClick={togglePause} className="min-h-11 px-3 rounded-full bg-white border-2 border-line text-sm font-bold text-ink-2" aria-pressed={paused}>
              {paused ? t('story.play') : t('story.pause')}
            </button>
          )}
          <button onClick={onClose} className="inline-flex items-center gap-1 min-h-11 px-4 rounded-full bg-ink text-white text-sm font-bold">
            {t('story.skip')} <Icon name="x" size={16} />
          </button>
        </div>

        <p className="mt-2 text-sm font-bold text-accent">{t('story.scene_n', { n: scene })} · {t(`story.s${scene}.name`)}</p>

        {/* 무대 */}
        <div className="story-stage relative mt-2">
          <div className="story-scene scene-card relative overflow-hidden">
            <LabScene labels={Array.isArray(names) ? names : []} />
            <div className="story-rainbow absolute inset-0 pointer-events-none mix-blend-multiply" style={{ background: 'conic-gradient(from 90deg at 50% 60%, #ff8787, #ffd43b, #69db7c, #4dabf7, #b197fc, #f783ac, #ff8787)' }} aria-hidden />
            <div className="story-alarm absolute inset-0 pointer-events-none" aria-hidden />
            {SFX.map((s) => (
              <span key={s.key} className="story-sfx sfx absolute text-3xl md:text-6xl pointer-events-none" style={{ left: s.left, top: s.top, color: s.color, transform: `rotate(${s.rot}deg)` }} aria-hidden>
                {t(`story.sfx.${s.key}`)}
              </span>
            ))}
            <div className="story-cat absolute bottom-[14%] w-[17%]" aria-hidden>
              <div className="story-cat-inner">
                <div className={running ? 'cat-wag' : 'cat-idle'} style={running ? { transform: 'scaleX(-1)' } : undefined}>
                  <Mascot mood={mood} pose={!running && scene !== 3 ? 'tube' : undefined} className="w-full h-auto" />
                </div>
              </div>
            </div>
            <div className="story-banner absolute left-1/2 top-[6%] -translate-x-1/2 w-[88%] md:w-auto text-center">
              <p className="inline-block px-4 md:px-6 py-2 md:py-3 rounded-2xl bg-[#f03e3e] text-white font-display text-lg md:text-3xl break-keep shadow-[0_4px_0_#a51111]">
                🚨 {t('story.banner')}
              </p>
            </div>
            {scene === 4 && <div className="absolute inset-0 bg-white/30" aria-hidden />}
            <div className="story-bubble absolute left-[20%] bottom-[46%] max-w-[60%] bg-white rounded-2xl rounded-bl-sm border-2 border-line px-3 py-2 md:px-4 md:py-3 shadow-[var(--shadow-2)]">
              <p className="text-xs font-bold text-accent">{t('story.cat_name')}</p>
              <p className="font-bold text-ink md:text-lg">{t('story.s4.line')}</p>
            </div>
          </div>
        </div>

        {/* 자막: 소리가 없어도 내용을 알 수 있게 늘 보여 줌 */}
        <div className="mt-3 flex items-start gap-3 bg-white rounded-2xl border-2 border-line p-3 md:p-4 shadow-[var(--shadow-1)]">
          <Mascot size={44} mood={mood} className="shrink-0" />
          <div className="flex-1 min-w-0" aria-live="polite">
            <p className="text-sm text-muted">{t(`story.s${scene}.narr`)}</p>
            <p className="mt-0.5 font-bold text-ink md:text-lg">“{caption}”</p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 min-h-11 text-sm text-ink-2 font-bold">
            <input type="checkbox" checked={optOut} onChange={(e) => onOptOut(e.target.checked)} className="w-5 h-5 accent-[var(--color-accent)]" />
            {t('story.dont_show')}
          </label>
          <div className="ml-auto flex gap-2">
            {stepMode && scene < 4 && (
              <button onClick={nextStep} className="min-h-12 px-5 rounded-2xl bg-white border-2 border-line font-bold text-ink shadow-[0_3px_0_#e2eaf3]">
                {t('story.next')} ▶
              </button>
            )}
            {scene === 4 && (
              <button ref={startBtn} onClick={onClose} className="min-h-12 px-6 rounded-2xl bg-accent text-white font-display text-xl shadow-[0_3px_0_#065f61]">
                🔍 {t('story.start')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
