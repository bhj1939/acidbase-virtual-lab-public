'use client';

import { useState } from 'react';
import { CABBAGE_STEPS, MIX_CONDITIONS, MIX_MAX, logActivity, mixStep, stamp } from '@/lib/content';
import { MascotSays } from '@/components/Mascot';
import { useStudent } from '../StudentContext';
import { SafetyTips, useTimers } from '../common';
import MixingScene, { MIX_SURFACE, MIX_TIP, PREP_SECONDS } from '../lab3d/MixingScene';
import { dropHitDelay } from '../lab3d/parts';

const clockNow = () => performance.now();

const COLOR_OF = Object.fromEntries(CABBAGE_STEPS.map((c) => [c.id, c.color]));

// 활동 C: 양배추 지시약을 넣은 용액에 다른 용액을 조금씩 넣으며 색 변화를 단계별로 기록
export default function MixingLab({ use3D }) {
  const { t, progress, updateProgress, openNote, speakIf } = useStudent();
  const timers = useTimers();
  const [cond, setCond] = useState('acidFirst');
  const [dropping, setDropping] = useState(false);
  const [presses, setPresses] = useState([]); // 스포이트를 누른 시각 (3D 방울)
  const [clouds, setClouds] = useState([]); // 방울마다 번지는 색 (누른 순간에 정해 둠)
  const [prepAt, setPrepAt] = useState(-1); // 3D 준비하기(붓기) 시작 시각
  const [prepping, setPrepping] = useState(false);
  const log = progress.records.mix[cond] || [];
  const added = Math.max(0, log.length - 1);
  const current = log.length ? COLOR_OF[log[log.length - 1]] : mixStep(cond, 0).color;
  const started = log.length > 0;
  const startSol = cond === 'acidFirst' ? 'sol.hcl' : 'sol.naoh';
  const addSol = cond === 'acidFirst' ? 'sol.naoh' : 'sol.hcl';

  function clearDrops() {
    setPresses([]);
    setClouds([]);
  }

  function start() {
    clearDrops();
    if (use3D) {
      // 용액과 지시약을 붓는 동안에는 색이 아직 퍼지지 않음
      setPrepAt(clockNow());
      setPrepping(true);
      timers.later(() => setPrepping(false), PREP_SECONDS * 1000 - 400);
    }
    updateProgress((p) => (p.records.mix[cond] = [mixStep(cond, 0).id]));
  }

  function drop() {
    if (dropping || !started || added >= MIX_MAX) return;
    setDropping(true);
    setPresses((p) => [...p, clockNow()]);
    setClouds((c) => [...c, mixStep(cond, added + 1).color]);
    // 3D에서는 방울이 표면에 닿는 순간부터 색이 퍼짐
    const wait = use3D ? dropHitDelay({ tipY: MIX_TIP, surfaceY: MIX_SURFACE }) * 1000 + 150 : 700;
    timers.later(() => {
      const next = mixStep(cond, added + 1);
      const at = stamp();
      updateProgress((p) => {
        p.records.mix[cond] = [...p.records.mix[cond], next.id];
        if (p.records.mix[cond].length === MIX_MAX + 1) logActivity(p, 'mix', cond, at);
        if (p.records.mix[cond].length >= 4) p.lab.mixing = true;
      });
      setDropping(false);
      speakIf(t(`cabbage.${next.id}`));
    }, wait);
  }

  function resetCond() {
    clearDrops();
    timers.clear();
    setDropping(false);
    updateProgress((p) => (p.records.mix[cond] = []));
  }

  const bothDone = MIX_CONDITIONS.every((c) => (progress.records.mix[c] || []).length > MIX_MAX);

  return (
    <div className="card-pop overflow-hidden">
      <div className="px-4 md:px-5 py-3 border-b border-line">
        <h3 className="text-base font-bold text-ink">{t('mc_desc')}</h3>
      </div>

      {/* 조건 고르기 */}
      <div className="px-4 pt-3 grid sm:grid-cols-2 gap-2" role="radiogroup" aria-label={t('mc_cond_label')}>
        {MIX_CONDITIONS.map((c) => (
          <button key={c} role="radio" aria-checked={cond === c} onClick={() => { if (!dropping) { setCond(c); clearDrops(); } }}
            className={`rounded-2xl p-3 border-4 text-left ${cond === c ? 'border-ink bg-paper' : 'border-gray-100 bg-white hover:border-ink-2'}`}>
            <span className="block font-display text-lg text-ink">{t(`mix_cond.${c}`)}</span>
            <span className="text-xs text-gray-600">{t(`mc_cond_desc.${c}`)}</span>
            {(progress.records.mix[c] || []).length > 0 && <span className="block text-xs text-green-700 mt-1">📒 {t('mc_steps_n', { n: progress.records.mix[c].length - 1 })}</span>}
          </button>
        ))}
      </div>

      <div className="px-4 pt-3"><MascotSays size={52} mood={added >= MIX_MAX ? 'wow' : 'happy'}>{!started ? t('mc_guide_start') : added >= MIX_MAX ? t('mc_guide_end') : t('mc_guide_drop', { s: t(addSol) })}</MascotSays></div>

      {/* 실험 무대 */}
      <div className="mx-4 mt-3 rounded-3xl bg-slate-50 p-4 flex flex-col items-center">
        {use3D ? (
          <div className="w-full h-[320px] md:h-[380px] rounded-2xl overflow-hidden">
            <MixingScene color={started && !prepping ? current : '#eef2f6'} fill={started ? 0.55 : 0.02} prepAt={prepAt} presses={presses} clouds={clouds} onSqueeze={drop} canSqueeze={!dropping && !prepping && added < MIX_MAX} showDropper={started && !prepping} startLabel={`${t(startSol)} + ${t('ind.cabbage')}`} solLabel={t(startSol)} indLabel={t('ind.cabbage')} dropLabel={`💧 ${t(addSol)}`} max={MIX_MAX} />
          </div>
        ) : (
        <div className="relative">
          <svg viewBox="0 0 160 200" className="w-40 h-52" role="img" aria-label={`${t(startSol)} + ${t('ind.cabbage')}: ${started ? t(`cabbage.${log[log.length - 1]}`) : ''}`}>
            {/* 스포이트 */}
            <g opacity={started && added < MIX_MAX ? 1 : 0.3}>
              <ellipse cx="80" cy="12" rx="12" ry="9" fill="#f472b6" />
              <rect x="75" y="18" width="10" height="34" rx="3" fill="#e0f2fe" stroke="#94a3b8" />
              <path d="M75 52 L80 62 L85 52 Z" fill="#e0f2fe" stroke="#94a3b8" />
            </g>
            {dropping && <circle cx="80" cy="70" r="5" fill="#cbd5e1" className="drop-fall" />}
            <path d="M26 70 L30 182 Q30 194 44 194 L116 194 Q130 194 130 182 L134 70" fill="rgba(255,255,255,0.75)" stroke="#64748b" strokeWidth="4" />
            <path d="M29 112 L32 180 Q32 191 44 191 L116 191 Q128 191 128 180 L131 112 Z" style={{ fill: started ? current : '#f1f5f9', transition: 'fill 1s' }} opacity="0.9" />
          </svg>
        </div>
        )}
        <p className="font-display text-2xl mt-1" style={{ color: started && !prepping ? current : '#6b7280' }}>{prepping ? t('mc_preparing') : started ? t(`cabbage.${log[log.length - 1]}`) : t('mc_empty')}</p>
        <p className="text-sm text-gray-700">{t('mc_added', { n: added, max: MIX_MAX, s: t(addSol) })}</p>
        <div className="flex flex-wrap justify-center gap-2 mt-3">
          {!started
            ? <button onClick={start} className="btn-candy px-6 py-3 text-white bg-ink">{t('mc_start', { s: t(startSol) })}</button>
            : <button onClick={drop} disabled={dropping || prepping || added >= MIX_MAX} className="btn-candy px-6 py-3 text-white bg-ink disabled:opacity-50">💧 {t('mc_drop', { s: t(addSol) })}</button>}
          {started && <button onClick={resetCond} className="px-4 py-2 rounded-full bg-white font-bold text-sm">🔄 {t('reset')}</button>}
        </div>
      </div>

      {/* 단계별 기록 + 조건 비교 */}
      <div className="p-4 grid md:grid-cols-[1fr_auto] gap-3 items-start">
        <div className="space-y-3">
          <div className="overflow-x-auto">
            <table className="w-full text-sm bg-white rounded-2xl overflow-hidden">
              <caption className="text-left font-display text-lg text-gray-800 mb-2">📒 {t('mc_log', { c: t(`mix_cond.${cond}`) })}</caption>
              <thead><tr className="bg-paper"><th className="p-2">{t('mc_col_step')}</th><th className="p-2 text-left">{t('mc_col_color')}</th></tr></thead>
              <tbody>
                {log.length === 0 && <tr><td colSpan={2} className="p-3 text-center text-gray-500">{t('mc_log_empty')}</td></tr>}
                {log.map((id, i) => (
                  <tr key={i} className="border-t">
                    <td className="p-2 text-center">{i === 0 ? t('mc_step0') : t('mc_step_n', { n: i })}</td>
                    <td className="p-2"><span className="inline-block w-4 h-4 rounded-full align-middle mr-2 border" style={{ background: COLOR_OF[id] }} />{t(`cabbage.${id}`)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="rounded-2xl bg-white p-3">
            <p className="font-display text-lg text-gray-800 mb-2">⚖️ {t('mc_compare')}</p>
            {MIX_CONDITIONS.map((c) => (
              <div key={c} className="mb-2">
                <p className="text-xs font-bold text-gray-700">{t(`mix_cond.${c}`)}</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {(progress.records.mix[c] || []).length === 0 && <span className="text-xs text-gray-500">{t('mc_log_empty')}</span>}
                  {(progress.records.mix[c] || []).map((id, i) => (
                    <span key={i} className="inline-flex items-center gap-1 px-2 py-1 rounded-full border text-xs" style={{ borderColor: COLOR_OF[id] }}>
                      <span className="w-3 h-3 rounded-full" style={{ background: COLOR_OF[id] }} />{t(`cabbage.${id}`)}
                    </span>
                  ))}
                </div>
              </div>
            ))}
            {bothDone && <p className="mt-2 text-sm rounded-xl bg-paper p-3 text-ink">🤔 {t('mc_compare_q')}</p>}
          </div>
        </div>
        <div className="space-y-2 md:w-64">
          <button onClick={() => openNote(1)} className="btn-candy w-full px-4 py-3 bg-emerald-700 text-white">{t('lab_open_note')}</button>
          <SafetyTips exp="mixing" />
        </div>
      </div>
    </div>
  );
}
