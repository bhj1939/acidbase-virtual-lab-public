'use client';

import { useState } from 'react';
import { Badge, Button, Icon, PageHeader } from '@/components/ui';
import { useStudent } from './StudentContext';
import { VideoBox, hasVideo } from './common';
import SafetyChecklist from './SafetyChecklist';
import CuriousBox from './CuriousBox';
import IndicatorExp from './lab3d/IndicatorExp';
import PropertyLab from './lab2d/PropertyLab';
import MixingLab from './lab2d/MixingLab';
import { hasWebGL } from './lab3d/parts';

// 실험 카드 색 (Canva 시안: 실험1 파랑 · 실험2 초록 · 실험3 보라)
const EXPERIMENTS = [
  { id: 'indicator', iconName: 'drop', color: '#0076F2', soft: '#EAF3FF' },
  { id: 'property', iconName: 'flask', color: '#2E9B67', soft: '#E3F7F1' },
  { id: 'mixing', iconName: 'sparkle', color: '#5E3BC6', soft: '#F0EBFF' },
];

export default function Lab() {
  const { t, progress, labExp, setLabExp, settings } = useStudent();
  const [supported] = useState(() => hasWebGL());
  const [use3D, setUse3D] = useState(supported);
  const doneMap = {
    indicator: progress.lab.indicator >= 1,
    property: progress.lab.property.length >= 2,
    mixing: progress.lab.mixing,
  };

  // 안전 약속을 모두 체크해야 실험을 시작할 수 있음
  if (!progress.safety) return <SafetyChecklist />;

  return (
    <div className="space-y-4">
      <PageHeader
        pose="tube"
        title={t('nav_lab')}
        desc={t('lab_page_desc')}
        actions={supported && (
          <Button variant="secondary" size="sm" icon={use3D ? 'chart' : 'sparkle'} onClick={() => setUse3D((v) => !v)} aria-pressed={use3D}>
            {use3D ? t('lab_2d') : t('lab_3d')}
          </Button>
        )}
      />
      {/* 실험 고르기 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="tablist" aria-label={t('nav_lab')}>
        {EXPERIMENTS.map((e, i) => {
          const active = labExp === e.id;
          return (
            <button key={e.id} role="tab" aria-selected={active} onClick={() => setLabExp(e.id)}
              className={`min-w-0 flex items-start gap-3 p-4 rounded-3xl border-2 text-left transition-all ${active ? 'bg-white shadow-[var(--shadow-2)]' : 'border-transparent hover:-translate-y-0.5'}`}
              style={{ borderColor: active ? e.color : 'transparent', background: active ? '#fff' : e.soft }}>
              <span className="w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center text-white" style={{ background: e.color }}><Icon name={e.iconName} size={20} /></span>
              <span className="flex-1 min-w-0">
                <span className="inline-block text-xs font-black text-white px-2.5 py-0.5 rounded-full mb-1" style={{ background: e.color }}>{t('lab_step_n', { n: i + 1 })}</span>
                <span className="block font-black text-[17px] leading-snug text-ink break-keep">{t(`lab_exp.${e.id}`)}</span>
              </span>
              {doneMap[e.id] && <Badge tone="success">{t('done')}</Badge>}
            </button>
          );
        })}
      </div>
      <p className="text-base md:text-lg font-bold text-ink-2 px-1">{t(`lab_exp_desc.${labExp}`)}</p>
      {!supported && <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">{t('lab_no3d')}</p>}

      {labExp === 'indicator' && <IndicatorExp use3D={use3D} />}
      {labExp === 'property' && <PropertyLab use3D={use3D} />}
      {labExp === 'mixing' && <MixingLab use3D={use3D} />}

      {/* 내가 궁금한 용액은? (예상 → AI봇 과냥이). 실험을 바꾸면 처음 상태로 */}
      <CuriousBox key={labExp} />

      <SafetyChecklist compact />

      {hasVideo(settings, 'lab') && (
        <details className="card-pop p-4">
          <summary className="cursor-pointer font-bold text-ink">{t('lab_video')}</summary>
          <div className="mt-3"><VideoBox slot="lab" /></div>
        </details>
      )}
    </div>
  );
}
