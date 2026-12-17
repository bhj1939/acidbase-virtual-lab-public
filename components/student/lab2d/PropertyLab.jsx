'use client';

import { useState } from 'react';
import { MATERIALS, logActivity, propertyResult, stamp } from '@/lib/content';
import { MascotSays } from '@/components/Mascot';
import { useStudent } from '../StudentContext';
import { SafetyTips, useTimers } from '../common';
import PropertyScene, { FALL_END, REACT } from '../lab3d/PropertyScene';

const RESULTS = ['bubble', 'slow', 'none'];
const RESULT_ICON = { bubble: '🫧', slow: '🫠', none: '➖' };
const DURATION = 4200; // 화면 속 시간 (실제 시간은 훨씬 김 → 시간 압축 안내)

// 비커 하나 (SVG): 물질이 가라앉고, 결과에 따라 기포·녹기 표현
function Beaker({ label, liquid, material, result, playing, done }) {
  const show = material && (playing || done);
  const shrink = !done && !playing ? 1 : result === 'bubble' ? (done ? 0.08 : 0.6) : result === 'slow' ? (done ? 0.35 : 0.75) : 1;
  const opacity = result === 'slow' && done ? 0.55 : 1;
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 160 190" className="w-36 h-44 md:w-44 md:h-52" role="img" aria-label={label}>
        <path d="M20 20 L24 170 Q24 182 38 182 L122 182 Q136 182 136 170 L140 20" fill="rgba(255,255,255,0.75)" stroke="#64748b" strokeWidth="4" />
        <path d="M23 70 L26 168 Q26 179 38 179 L122 179 Q134 179 134 168 L137 70 Z" fill={liquid} opacity="0.8" />
        {[90, 120, 150].map((y) => <line key={y} x1="28" x2="40" y1={y} y2={y} stroke="#94a3b8" strokeWidth="2" />)}
        {show && material.look === 'powder' && (
          <g style={{ transform: `scale(${shrink})`, transformOrigin: '80px 172px', transition: 'transform 3.5s ease-out', opacity }}>
            {[...Array(14)].map((_, i) => <circle key={i} cx={50 + ((i * 37) % 60)} cy={164 + (i % 3) * 5} r="6" fill={material.color} stroke="#64748b" strokeWidth="1.5" />)}
          </g>
        )}
        {show && material.look === 'shell' && (
          <g style={{ transform: `scale(${shrink})`, transformOrigin: '80px 172px', transition: 'transform 3.5s ease-out' }}>
            <path d="M50 172 Q58 142 80 150 Q102 140 112 172 Z" fill={material.color} stroke="#7c5a2e" strokeWidth="2.5" />
          </g>
        )}
        {show && material.look === 'chunk' && (
          <g style={{ transform: `scale(${shrink})`, transformOrigin: '80px 172px', transition: 'transform 3.5s ease-out, opacity 3.5s', opacity }}>
            <rect x="52" y="138" width="56" height="36" rx="12" fill="#ffffff" stroke="#64748b" strokeWidth="2.5" />
          </g>
        )}
        {show && result === 'bubble' && playing && [...Array(8)].map((_, i) => (
          <circle key={i} cx={58 + i * 6} cy="160" r={2 + (i % 3)} fill="white" stroke="#94a3b8" className="bubble-rise" style={{ animationDelay: `${i * 0.25}s` }} />
        ))}
      </svg>
      <figcaption className="font-bold text-gray-800 text-center text-sm md:text-base">{label}</figcaption>
    </figure>
  );
}

// 비커 속 물질의 남은 양 막대 (그림 속 양을 막대로 보여 줌. 결과 낱말은 쓰지 않아 학생이 직접 판단)
const LEFT = { bubble: 8, slow: 35, none: 100 };
function AmountBars({ t, truth, active, done, use3D }) {
  const delay = use3D ? FALL_END : 0.3;
  const dur = use3D ? REACT : 3.5;
  return (
    <div className="mt-3 grid grid-cols-2 gap-3" aria-label={t('pb_amount')}>
      {['acid', 'base'].map((side) => {
        const go = (active || done) && truth;
        const w = go ? LEFT[truth[side]] : 100;
        return (
          <div key={side} className="rounded-2xl bg-white px-3 py-2 border border-line">
            <p className="text-xs font-bold text-ink-2 mb-1">{t(side === 'acid' ? 'sol.hcl' : 'sol.naoh')} · {t('pb_amount')}</p>
            <div className="h-3 rounded-full bg-slate-200 overflow-hidden" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={w} aria-label={`${t(side === 'acid' ? 'sol.hcl' : 'sol.naoh')} ${t('pb_amount')}`}>
              <div className="h-full rounded-full bg-[#7c5a2e]" style={{ width: `${w}%`, transition: go && !done ? `width ${dur}s ease-out ${delay}s` : 'none' }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function PropertyLab({ use3D }) {
  const { t, progress, updateProgress, openNote, speakIf } = useStudent();
  const timers = useTimers();
  const [matId, setMatId] = useState(null);
  const [phase, setPhase] = useState('pick'); // pick | playing | observe | saved
  const [answer, setAnswer] = useState({ acid: '', base: '' });
  const [wrong, setWrong] = useState(false);
  const [startAt, setStartAt] = useState(-1);
  const material = MATERIALS.find((m) => m.id === matId);
  const prop = progress.records.prop;
  const truth = material ? { acid: propertyResult(material.type, 'acid'), base: propertyResult(material.type, 'base') } : null;

  function pick(id) {
    if (phase === 'playing') return;
    timers.clear();
    setMatId(id);
    setStartAt(-1);
    setPhase('pick');
    setAnswer({ acid: '', base: '' });
    setWrong(false);
  }

  function play() {
    if (!material) return;
    setPhase('playing');
    setStartAt(performance.now());
    setWrong(false);
    timers.later(() => setPhase('observe'), DURATION);
  }

  function save() {
    if (!answer.acid || !answer.base) return;
    if (answer.acid !== truth.acid || answer.base !== truth.base) {
      setWrong(true);
      return;
    }
    const at = stamp();
    updateProgress((p) => {
      logActivity(p, 'prop', material.id, at);
      p.records.prop[`${material.id}-acid`] = truth.acid;
      p.records.prop[`${material.id}-base`] = truth.base;
      if (!p.lab.property.includes(material.id)) p.lab.property.push(material.id);
    });
    setPhase('saved');
    speakIf(`${t(`mat.${material.id}`)}: ${t(`prop_res.${truth.acid}`)}, ${t(`prop_res.${truth.base}`)}`);
  }

  const resultChoice = (side) => (
    <fieldset className={`rounded-2xl p-3 bg-slate-50 border border-slate-200`}>
      <legend className="font-bold text-sm px-1">{t(side === 'acid' ? 'sol.hcl' : 'sol.naoh')}</legend>
      <div className="grid gap-1">
        {RESULTS.map((r) => (
          <label key={r} className={`flex items-center gap-2 rounded-xl px-3 py-2 border-2 cursor-pointer ${answer[side] === r ? 'border-ink bg-white' : 'border-transparent bg-white/70'}`}>
            <input type="radio" name={`obs-${side}`} value={r} checked={answer[side] === r} onChange={() => { setAnswer((a) => ({ ...a, [side]: r })); setWrong(false); }} />
            <span aria-hidden>{RESULT_ICON[r]}</span> {t(`prop_res.${r}`)}
          </label>
        ))}
      </div>
    </fieldset>
  );

  const done = phase === 'observe' || phase === 'saved';

  return (
    <div className="card-pop overflow-hidden">
      <div className="px-4 md:px-5 py-3 border-b border-line">
        <h3 className="text-base font-bold text-ink">{t('pb_desc')}</h3>
      </div>
      <div className="px-4 pt-3"><MascotSays size={52} mood={phase === 'saved' ? 'wow' : 'happy'}>{t(`pb_guide.${phase}`)}</MascotSays></div>

      {/* 물질 고르기 */}
      <div className="px-4 pt-3">
        <p className="font-display text-lg text-orange-700 mb-2">{t('prop_tray')}</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {MATERIALS.map((m) => {
            const tried = prop[`${m.id}-acid`];
            return (
              <button key={m.id} onClick={() => pick(m.id)} aria-pressed={matId === m.id} disabled={phase === 'playing'}
                className={`relative rounded-2xl p-3 border-4 text-left flex items-center gap-2 ${matId === m.id ? 'border-orange-400 bg-orange-50' : 'border-gray-100 bg-white hover:border-orange-200'}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/icons/mat/${m.id}.webp`} alt="" aria-hidden className="w-12 h-12 rounded-xl object-cover shrink-0 bg-white" />
                <span className="text-sm font-bold text-gray-800 leading-tight">{t(`mat.${m.id}`)}</span>
                {tried && <span className="absolute top-1 right-2 text-sm" aria-label={t('done')}>✅</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* 실험 무대 */}
      <div className="relative mx-4 mt-4 rounded-3xl bg-slate-50 p-4">
        {use3D ? (
          <div className="h-[320px] md:h-[400px] -mx-2 rounded-2xl overflow-hidden">
            <PropertyScene material={material} truth={truth || {}} startAt={startAt} acidLabel={t('sol.hcl')} baseLabel={t('sol.naoh')} />
          </div>
        ) : (
          <div className="flex justify-around items-end">
            <Beaker label={t('prop_acid_beaker')} liquid="#cfe3f7" material={material} result={truth && truth.acid} playing={phase === 'playing'} done={done} />
            <Beaker label={t('prop_base_beaker')} liquid="#cfe3f7" material={material} result={truth && truth.base} playing={phase === 'playing'} done={done} />
          </div>
        )}
        {phase === 'playing' && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-white shadow font-bold text-orange-700 text-sm" role="status">
            ⏩ {t('pb_timelapse')}
          </div>
        )}
        {material && <AmountBars t={t} truth={truth} active={phase === 'playing'} done={done} use3D={use3D} />}
        <p className="mt-2 text-xs text-gray-700 text-center bg-white/70 rounded-full px-3 py-1">⏱️ {t('pb_time_note')}</p>
        {material && phase === 'pick' && (
          <div className="text-center mt-3">
            <button onClick={play} className="btn-candy px-6 py-3 text-lg text-white bg-ink">{t('pb_put_both')}</button>
          </div>
        )}
      </div>

      {/* 관찰 기록 */}
      {done && material && (
        <div className="mx-4 mt-4 rounded-3xl border-4 border-orange-100 bg-white p-4 animate-pop">
          <p className="font-display text-lg text-gray-800 mb-2">✏️ {t('pb_observe_q', { m: t(`mat.${material.id}`) })}</p>
          <div className="grid md:grid-cols-2 gap-3">
            {resultChoice('acid')}
            {resultChoice('base')}
          </div>
          {wrong && <p className="mt-2 text-sm rounded-xl px-3 py-2 bg-yellow-100 text-yellow-900" role="status">💡 {t('pb_recheck')}</p>}
          <div className="flex flex-wrap gap-2 mt-3">
            {phase === 'observe' && <button onClick={save} disabled={!answer.acid || !answer.base} className="btn-candy px-5 py-2 text-white bg-emerald-700 disabled:opacity-50">{t('pb_save')}</button>}
            <button onClick={play} className="px-4 py-2 rounded-full bg-gray-100 font-bold text-sm">🔁 {t('pb_replay')}</button>
            {phase === 'saved' && <span className="px-3 py-2 text-green-700 font-bold" role="status">✅ {t('ind_recorded')}</span>}
          </div>
        </div>
      )}

      {/* 비교 표 */}
      <div className="p-4 grid md:grid-cols-[1fr_auto] gap-3 items-start">
        <div className="overflow-x-auto">
          <table className="w-full text-sm bg-white rounded-2xl overflow-hidden">
            <caption className="text-left font-display text-lg text-gray-800 mb-2">📊 {t('pb_table')}</caption>
            <thead>
              <tr className="bg-orange-100">
                <th className="p-2 text-left">{t('prop_table_head')[0]}</th>
                <th className="p-2">{t('sol.hcl')}</th>
                <th className="p-2">{t('sol.naoh')}</th>
              </tr>
            </thead>
            <tbody>
              {MATERIALS.map((m) => (
                <tr key={m.id} className="border-t">
                  <td className="p-2 font-bold"><span className="inline-flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/icons/mat/${m.id}.webp`} alt="" aria-hidden className="w-7 h-7 rounded-md object-cover" />{t(`mat.${m.id}`)}</span></td>
                  {['acid', 'base'].map((side) => {
                    const v = prop[`${m.id}-${side}`];
                    return <td key={side} className="p-2 text-center">{v ? `${RESULT_ICON[v]} ${t(`prop_res.${v}`)}` : <span className="text-gray-400">?</span>}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {Object.keys(prop).length >= 8 && <p className="mt-2 text-sm rounded-xl bg-paper p-3 text-ink">🤔 {t('pb_think')}</p>}
        </div>
        <div className="space-y-2 md:w-64">
          <button onClick={() => openNote(1)} className="btn-candy w-full px-4 py-3 bg-emerald-700 text-white">{t('lab_open_note')}</button>
          <SafetyTips exp="property" />
        </div>
      </div>
    </div>
  );
}
