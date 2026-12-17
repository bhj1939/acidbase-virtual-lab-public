'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui';
import { useStudent } from '../StudentContext';
import { DocCat, PrimaryButton } from './parts';
import CaseSort, { casesDone } from './CaseSort';
import IndicatorInventions from './IndicatorInventions';

// 0단계: 지시약으로 만든 발명품 예시 → 과냥이 박사의 사연 영상 → 지시약 사례 분석(분류하기)
// 선생님이 public/video/invent.mp4 (자막 public/video/invent.vtt)를 넣으면 재생, 없으면 안내만 보여 줌
const SRC = '/video/invent.mp4';
const VTT = '/video/invent.vtt';

export default function StoryStep({ onStart }) {
  const { t, lang, user } = useStudent();
  const [sorted, setSorted] = useState(() => casesDone(user.studentId));
  const video = useRef(null);
  const [has, setHas] = useState(null); // null: 확인 중
  const [hasVtt, setHasVtt] = useState(false);
  const [cc, setCc] = useState(true);

  useEffect(() => {
    let alive = true;
    const check = (u) => fetch(u, { method: 'HEAD' }).then((r) => r.ok && !/text\/html/.test(r.headers.get('content-type') || '')).catch(() => false);
    Promise.all([check(SRC), check(VTT)]).then(([v, c]) => {
      if (!alive) return;
      setHas(v);
      setHasVtt(c);
    });
    return () => {
      alive = false;
    };
  }, []);

  // 자막 켜기/끄기
  useEffect(() => {
    const tr = video.current?.textTracks?.[0];
    if (tr) tr.mode = cc ? 'showing' : 'hidden';
  }, [cc, has, hasVtt]);

  return (
    <div className="space-y-6">
    {/* 3차시 도입: 환경을 살피는 도구에 배운 지시약 원리가 쓰임 → 그런데 지시약은 모두 산성·염기성만 알려 줄까? (사연 영상·분류로 이어짐) */}
    <IndicatorInventions />
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_15rem] gap-6 items-end">
      <div>
        <div className="relative aspect-video rounded-2xl bg-[#0B2A5B] overflow-hidden">
          {has ? (
            <video ref={video} className="w-full h-full object-contain bg-black" controls playsInline preload="metadata" poster="/video/invent-poster.webp" aria-label={t('inv.story_video')} crossOrigin="anonymous">
              <source src={SRC} type="video/mp4" />
              <source src="/video/invent.webm" type="video/webm" />
              {hasVtt && <track kind="subtitles" src={VTT} srcLang={lang} label="자막" default />}
            </video>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-center px-6">
              <span className="w-20 h-20 rounded-full bg-white/95 flex items-center justify-center text-[#0B2A5B]" aria-hidden><Icon name="play" size={34} /></span>
              {has === false && <p className="text-white text-[1.125rem] font-bold max-w-md break-keep">{t('inv.story_none')}</p>}
            </div>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {has && hasVtt && (
            <button onClick={() => setCc((v) => !v)} aria-pressed={cc} className="inline-flex items-center gap-2 min-h-14 px-5 rounded-2xl border-2 border-line bg-white text-[1.0625rem] font-extrabold text-ink">
              <span className={`w-9 h-6 rounded-md text-[0.75rem] font-black flex items-center justify-center ${cc ? 'bg-ink text-white' : 'bg-[#E3E9F2] text-muted'}`} aria-hidden>CC</span>
              {cc ? t('inv.cc_on') : t('inv.cc_off')}
            </button>
          )}
        </div>
      </div>
      <DocCat mood="think" className="hidden lg:block w-full h-auto" />
    </div>
    <CaseSort onDone={() => setSorted(true)} />
    <div className="pt-5 border-t border-line flex flex-wrap items-center justify-end gap-3">
      {!sorted && <p className="text-[0.9375rem] font-bold text-muted" role="status">{t('inv.case_need')}</p>}
      <PrimaryButton onClick={onStart} disabled={!sorted}>{t('inv.start')} <Icon name="arrow" size={20} /></PrimaryButton>
    </div>
    </div>
  );
}
