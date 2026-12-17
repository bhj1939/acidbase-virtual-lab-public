'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { INDICATORS, INDICATOR_RULES, SOLUTIONS, isNoChange } from '@/lib/content';
import { MascotSays } from '@/components/Mascot';
import { TYPE } from '@/lib/typeStyle';
import { useStudent } from '../StudentContext';
import { SafetyTips, useTimers } from '../common';
import { DropperDrops, Label, LabScene, TestTube, dropHitDelay, nameLines, toColor, ease } from './parts';

// 이벤트 처리에서만 쓰는 현재 시각
const clockNow = () => performance.now();

const SEL = 1.15; // 앞으로 나온 시험관 크기
const STAGE = new THREE.Vector3(0, 0.25, 1.1);
// 시험관대 위치: 용액 수에 맞춰 가운데 정렬 (9개까지 대 안에 들어감)
const rackX = (i) => (i - (SOLUTIONS.length - 1) / 2) * Math.min(0.78, 5.6 / Math.max(1, SOLUTIONS.length - 1));

// ---------------- 3D 부품 ----------------
function RackTube({ sol, index, selected, liquid, onPick, label }) {
  const g = useRef();
  const home = useMemo(() => new THREE.Vector3(rackX(index), 0.12, -0.7), [index]);
  useFrame((_, dt) => {
    if (!g.current) return;
    const goal = selected ? STAGE : home;
    const k = 1 - Math.exp(-dt * 5);
    g.current.position.lerp(goal, k);
    const s = selected ? SEL : 1;
    g.current.scale.x += (s - g.current.scale.x) * k;
    g.current.scale.y = g.current.scale.z = g.current.scale.x;
  });
  const c = toColor(liquid, sol.color);
  return (
    <group ref={g} position={home.toArray()} onClick={(e) => { e.stopPropagation(); onPick(); }} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
      <TestTube liquidColor={c.color} liquidOpacity={selected ? 0.5 : Math.max(0.35, c.opacity * 0.8)} speed={1.2} />
      <Label {...nameLines(`${sol.emoji} ${label}`)} subColor="#374151" position={selected ? [0.62, 1.15, 0] : [0, 2.05 + (index % 2) * 0.42, 0]} width={selected ? 0.75 : 0.82} onClick={(e) => { e.stopPropagation(); onPick(); }} />
    </group>
  );
}

function Rack() {
  return (
    <group position={[0, 0, -0.7]}>
      <RoundedBox args={[6.9, 0.12, 0.7]} radius={0.04} position={[0, 0.9, 0]} castShadow>
        <meshStandardMaterial color="#c4b5fd" />
      </RoundedBox>
      <RoundedBox args={[6.9, 0.1, 0.7]} radius={0.04} position={[0, 0.05, 0]}>
        <meshStandardMaterial color="#a78bfa" />
      </RoundedBox>
      {[-3.35, 3.35].map((x) => (
        <mesh key={x} position={[x, 0.48, 0]} castShadow>
          <boxGeometry args={[0.12, 0.9, 0.6]} />
          <meshStandardMaterial color="#8b5cf6" />
        </mesh>
      ))}
    </group>
  );
}

// 실험대 위 시험관의 높이 (시험관 1.7 × 크기 SEL, 액체 55%)
const TUBE_TOP = STAGE.y + 1.7 * SEL;
const SURFACE = STAGE.y + (0.02 + 1.7 * 0.55) * SEL;
const TIP_Y = TUBE_TOP + 0.25;
const DROPS = 2; // 지시약은 한두 방울

// 리트머스 종이: 핀셋으로 내려가 용액에 젖은 부분부터 색이 천천히 바뀌고, 물이 타고 올라가듯 조금 위까지 번짐
const SEG = 18;
const SEG_H = 0.05;
const START_BOTTOM = TUBE_TOP + 0.15;
const END_BOTTOM = SURFACE - 0.45;
function LitmusTool({ indicator, phase, actAt, resultColor }) {
  const g = useRef();
  const segs = useRef([]);
  const wetAt = useRef([]);
  const firstWet = useRef(null);
  const base = useMemo(() => new THREE.Color(indicator.color), [indicator.color]);
  const target = useMemo(() => new THREE.Color(resultColor || indicator.color), [resultColor, indicator.color]);

  useFrame(({ clock }) => {
    if (!g.current) return;
    const now = performance.now();
    const active = phase === 'acting' || phase === 'result';
    const el = active ? (now - actAt) / 1000 : 0;
    const bob = phase === 'ready' ? Math.sin(clock.elapsedTime * 3) * 0.05 : 0;
    const bottom = START_BOTTOM - ease(el / 0.9) * (START_BOTTOM - END_BOTTOM) + bob;
    g.current.position.y = bottom;
    segs.current.forEach((m, i) => {
      if (!m) return;
      const y = bottom + (i + 0.5) * SEG_H;
      if (active && wetAt.current[i] == null) {
        if (y < SURFACE) {
          wetAt.current[i] = now;
          if (firstWet.current == null) firstWet.current = now;
        } else if (firstWet.current != null && y < SURFACE + 0.16) {
          // 모세관 현상처럼 표면 위로 천천히 번짐
          if ((now - firstWet.current) / 1000 > ((y - SURFACE) / 0.16) * 1.6 + 0.4) wetAt.current[i] = now;
        }
      }
      const w = wetAt.current[i];
      if (w == null) {
        m.material.color.copy(base);
        return;
      }
      const t = (now - w) / 1000;
      const p = Math.min(1, Math.max(0, (t - 0.15) / 0.9));
      m.material.color.copy(base).lerp(target, p * p * (3 - 2 * p)).multiplyScalar(1 - 0.14 * Math.min(1, t / 0.3));
    });
  });

  return (
    <group ref={g} position={[STAGE.x, START_BOTTOM, STAGE.z]}>
      {Array.from({ length: SEG }, (_, i) => (
        <mesh key={i} ref={(el) => (segs.current[i] = el)} position={[0, (i + 0.5) * SEG_H, 0]}>
          <boxGeometry args={[0.16, SEG_H + 0.002, 0.012]} />
          <meshStandardMaterial color={indicator.color} roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, SEG * SEG_H + 0.17, 0]} castShadow>
        <boxGeometry args={[0.16, 0.34, 0.012]} />
        <meshStandardMaterial color={indicator.color} roughness={0.9} />
      </mesh>
      {/* 핀셋 */}
      {[-1, 1].map((d) => (
        <mesh key={d} position={[d * 0.045, SEG * SEG_H + 0.55, 0]} rotation={[0, 0, -d * 0.07]}>
          <boxGeometry args={[0.03, 0.6, 0.03]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------- 2D 대체 화면 ----------------
function Stage2D({ liquid, indicator, phase }) {
  return (
    <div className="h-full flex flex-col items-center justify-center gap-4 p-4">
      <svg viewBox="0 0 80 160" className="w-24 h-44" role="img" aria-label="test tube">
        <path d="M25 10 L25 120 Q25 145 40 145 Q55 145 55 120 L55 10" fill="none" stroke="#94a3b8" strokeWidth="4" />
        <path d="M28 40 L28 118 Q28 140 40 140 Q52 140 52 118 L52 40" style={{ fill: liquid, transition: 'fill 1.5s' }} />
        {indicator && indicator.type === 'paper' && phase !== 'pickInd' && (
          <rect x="35" y={phase === 'ready' ? 0 : 60} width="10" height="70" rx="2" style={{ fill: indicator.color, transition: 'y 0.8s' }} />
        )}
      </svg>
    </div>
  );
}

// ---------------- 분류하기: 관찰 결과를 근거로 산성·염기성 고르기 ----------------
function ClassifyPanel() {
  const { t, progress, updateProgress } = useStudent();
  const records = progress.records.ind;
  const classify = progress.records.classify;
  const tested = SOLUTIONS.filter((s) => records.some((r) => r.solId === s.id));
  const [checked, setChecked] = useState(false);

  function set(solId, patch) {
    setChecked(false);
    updateProgress((p) => {
      p.records.classify[solId] = { ...(p.records.classify[solId] || {}), ...patch };
    });
  }

  function feedback(s) {
    const c = classify[s.id] || {};
    if (!c.type || !c.reason) return { tone: 'todo', text: t('cls_need') };
    const rec = records.find((r) => `${r.solId}|${r.indId}` === c.reason);
    if (!rec) return { tone: 'todo', text: t('cls_need') };
    if (c.type !== s.type) return { tone: 'no', text: t('cls_wrong') };
    if (isNoChange(rec.indId, rec.solutionType)) return { tone: 'mid', text: t('cls_weak') };
    return { tone: 'ok', text: t('cls_ok') };
  }

  return (
    <div className="mx-4 mb-4 rounded-3xl border-4 border-line bg-white p-4">
      <h4 className="font-display text-xl text-ink">🏷️ {t('cls_title')}</h4>
      <p className="text-sm text-gray-600 mb-3">{t('cls_desc')}</p>
      {tested.length === 0 && <p className="text-sm text-gray-500">{t('cls_empty')}</p>}
      <div className="space-y-2">
        {tested.map((s) => {
          const c = classify[s.id] || {};
          const mine = records.filter((r) => r.solId === s.id);
          const fb = checked ? feedback(s) : null;
          return (
            <div key={s.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-paper/60 p-2">
              <span className="font-bold w-40">{s.emoji} {t(`sol.${s.id}`)}</span>
              <div className="flex gap-1" role="radiogroup" aria-label={t(`sol.${s.id}`)}>
                {['acid', 'base'].map((type) => (
                  <button key={type} role="radio" aria-checked={c.type === type} onClick={() => set(s.id, { type })}
                    className={`px-3 py-2 rounded-xl border-2 text-sm font-bold ${c.type === type ? TYPE[type].solid : 'bg-white border-gray-200'}`}>
                    {TYPE[type].icon} {t(type)}
                  </button>
                ))}
              </div>
              <label className="flex-1 min-w-[12rem] text-sm">
                <span className="sr-only">{t('cls_reason')}</span>
                <select value={c.reason || ''} onChange={(e) => set(s.id, { reason: e.target.value })} className="w-full px-2 py-2 rounded-xl border-2 border-gray-200 bg-white">
                  <option value="">{t('cls_reason')} ▾</option>
                  {mine.map((r) => (
                    <option key={r.indId} value={`${r.solId}|${r.indId}`}>{t(`ind.${r.indId}`)} → {t(`rule.${r.indId}.${r.solutionType}`)}</option>
                  ))}
                </select>
              </label>
              {fb && (
                <p className={`w-full text-sm rounded-xl px-3 py-1 ${fb.tone === 'ok' ? 'bg-green-100 text-green-800' : fb.tone === 'mid' ? 'bg-yellow-100 text-yellow-900' : fb.tone === 'no' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-700'}`}>
                  {fb.tone === 'ok' ? '✅ ' : fb.tone === 'no' ? '❌ ' : '💡 '}{fb.text}
                </p>
              )}
            </div>
          );
        })}
      </div>
      {tested.length > 0 && (
        <button onClick={() => setChecked(true)} className="btn-candy mt-3 px-5 py-2 text-white bg-ink">{t('cls_check')}</button>
      )}
    </div>
  );
}

// ---------------- 실험 본체 ----------------
export default function IndicatorExp({ use3D }) {
  const { t, testResults, addTestResult, speakIf, openNote } = useStudent();
  const timers = useTimers();
  const [solId, setSolId] = useState(null);
  const [indId, setIndId] = useState(null);
  const [phase, setPhase] = useState('pickSol'); // pickSol | pickInd | ready | acting | result
  const [actAt, setActAt] = useState(0);
  const [liquid, setLiquid] = useState(null);
  const [result, setResult] = useState(null);
  const [dropHover, setDropHover] = useState(false);
  const actRef = useRef(false);
  const [presses, setPresses] = useState([]); // 스포이트를 누른 시각들

  const solution = SOLUTIONS.find((s) => s.id === solId);
  const indicator = INDICATORS.find((i) => i.id === indId);
  const step = { pickSol: 1, pickInd: 2, ready: 3, acting: 4, result: 4 }[phase];

  useEffect(() => () => (document.body.style.cursor = ''), []);

  function pickSolution(id) {
    if (phase === 'acting') return;
    timers.clear();
    const s = SOLUTIONS.find((x) => x.id === id);
    setSolId(id);
    setIndId(null);
    setPresses([]);
    setLiquid(s.color);
    setResult(null);
    setPhase('pickInd');
  }

  function pickIndicator(id) {
    if (!solution || phase === 'acting') return;
    if (phase === 'result') {
      // 같은 용액으로 다른 지시약 실험 → 새 시험관으로
      setLiquid(solution.color);
      setResult(null);
    }
    setIndId(id);
    setPresses([]);
    setPhase('ready');
  }

  // 리트머스 종이: 담그기
  function act() {
    if (phase !== 'ready' || !solution || !indicator || indicator.type !== 'paper' || actRef.current) return;
    actRef.current = true;
    setActAt(clockNow());
    setPhase('acting');
    timers.later(() => finish(), 2600);
  }

  // 액체 지시약: 학생이 스포이트를 누를 때마다 한 방울 (두 방울이면 결과 기록)
  function squeeze() {
    if (!solution || !indicator || indicator.type !== 'liquid') return;
    if (!(phase === 'ready' || phase === 'acting') || presses.length >= DROPS) return;
    const now = clockNow();
    const n = presses.length + 1;
    setPresses((p) => [...p, now]);
    setPhase('acting');
    const hit = dropHitDelay({ tipY: TIP_Y, surfaceY: SURFACE }) * 1000;
    const rule = INDICATOR_RULES[indicator.id][solution.type];
    if (n === 1) timers.later(() => setLiquid(rule.solutionColor), hit + 150);
    if (n === DROPS) timers.later(() => finish(), hit + 1500);
  }

  function finish() {
    const rule = INDICATOR_RULES[indicator.id][solution.type];
    const text = t(`rule.${indicator.id}.${solution.type}`);
    const color = rule.resultColor || rule.paperColor || rule.solutionColor;
    actRef.current = false;
    setPhase('result');
    setResult({ type: indicator.type, text, color, paperColor: rule.paperColor });
    addTestResult({ solId: solution.id, indId: indicator.id, solutionType: solution.type, color, timestamp: new Date().toLocaleTimeString() });
    speakIf(`${t(`sol.${solution.id}`)} + ${t(`ind.${indicator.id}`)}: ${text}`);
  }

  function reset() {
    timers.clear();
    actRef.current = false;
    setPresses([]);
    setSolId(null);
    setIndId(null);
    setLiquid(null);
    setResult(null);
    setPhase('pickSol');
  }

  const guide = step === 3 && indicator && indicator.type === 'liquid' ? t('ind_guide_drop') : t(`ind_guide.${step}`);

  return (
    <div className="card-pop overflow-hidden">
      <div className="px-4 md:px-5 py-3 flex flex-wrap gap-2 justify-between items-center border-b border-line">
        <h3 className="text-base font-bold text-ink">{t('ind_title')}</h3>
        <button onClick={reset} className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg border border-line text-sm font-bold text-ink-2 hover:bg-paper">{t('reset')}</button>
      </div>

      {/* 단계 */}
      <ol className="flex items-center gap-1 px-4 pt-3 text-xs md:text-sm" aria-label="steps">
        {t('ind_steps').map((label, i) => (
          <li key={label} className="contents">
            {i > 0 && <span className="text-line" aria-hidden>▶</span>}
            <span aria-current={step === i + 1 ? 'step' : undefined} className={`flex-1 text-center px-2 py-2 rounded-2xl font-bold ${step === i + 1 ? 'bg-ink text-white' : step > i + 1 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
              {step > i + 1 ? '✓ ' : `${i + 1}. `}{label}
            </span>
          </li>
        ))}
      </ol>

      <div className="px-4 pt-3"><MascotSays size={52} mood={phase === 'result' ? 'wow' : 'happy'}>{guide}</MascotSays></div>

      {/* 실험 무대 */}
      <div
        className={`relative mx-4 mt-3 h-[380px] md:h-[460px] rounded-3xl overflow-hidden bg-slate-50 ${dropHover ? 'drop-ready' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDropHover(true); }}
        onDragLeave={() => setDropHover(false)}
        onDrop={(e) => { e.preventDefault(); setDropHover(false); if (e.dataTransfer.getData('text/plain') === 'indicator') (indicator && indicator.type === 'liquid' ? squeeze() : act()); }}
      >
        {use3D ? (
          <LabScene camera={[0, 3.7, 8.3]} target={[0, 1.75, 0]}>
            <Rack />
            {SOLUTIONS.map((s, i) => (
              <RackTube
                key={s.id}
                sol={s}
                index={i}
                selected={s.id === solId}
                liquid={s.id === solId && liquid ? liquid : s.color}
                onPick={() => pickSolution(s.id)}
                label={t(`sol.${s.id}`)}
              />
            ))}
            {indicator && indicator.type === 'paper' && (phase === 'ready' || phase === 'acting' || phase === 'result') && (
              <LitmusTool key={indicator.id + solId + actAt} indicator={indicator} phase={phase} actAt={actAt} resultColor={INDICATOR_RULES[indicator.id][solution.type].paperColor} />
            )}
            {indicator && indicator.type === 'liquid' && (phase === 'ready' || phase === 'acting' || phase === 'result') && (() => {
              const rule = INDICATOR_RULES[indicator.id][solution.type];
              const cloud = toColor(rule.solutionColor);
              return (
                <DropperDrops
                  key={indicator.id + solId}
                  x={STAGE.x} z={STAGE.z} tipY={TIP_Y} surfaceY={SURFACE}
                  presses={presses} onSqueeze={squeeze} canSqueeze={presses.length < DROPS && phase !== 'result'} max={DROPS}
                  dropColor={indicator.dropletColor || indicator.color}
                  cloudColor={cloud.color}
                  cloudOpacity={indicator.id === 'phenol' && solution.type === 'acid' ? 0 : 0.85}
                  spread={0.11}
                />
              );
            })()}
          </LabScene>
        ) : (
          <Stage2D liquid={toColor(liquid || 'transparent', '#f8fafc').color} indicator={indicator} phase={phase} />
        )}

        {use3D && <p className="absolute bottom-2 left-3 text-xs text-ink bg-white/80 rounded-full px-2 py-1 pointer-events-none">{t('lab_3d_hint')}</p>}

        {indicator && indicator.type === 'liquid' && (phase === 'ready' || phase === 'acting') && presses.length < DROPS && (
          <button onClick={squeeze} className="absolute bottom-4 left-1/2 -translate-x-1/2 btn-candy px-6 py-3 text-lg text-white bg-ink">
            💧 {t('ind_squeeze', { n: presses.length, max: DROPS })}
          </button>
        )}
        {phase === 'ready' && indicator.type === 'paper' && (
          <button onClick={act} className="absolute bottom-4 left-1/2 -translate-x-1/2 btn-candy px-6 py-3 text-lg text-white bg-ink">
            {t('ind_dip')}
          </button>
        )}

        {result && (
          <div className="absolute top-3 right-3 left-3 md:left-auto md:w-80 bg-white rounded-3xl shadow-xl p-4 animate-pop border-4" style={{ borderColor: result.color }} role="status">
            <p className="text-sm text-gray-500">{t(`sol.${solution.id}`)} + {t(`ind.${indicator.id}`)}</p>
            <div className="flex items-center gap-3 mt-1">
              <span className="w-12 h-12 rounded-full border-4 border-white shadow" style={{ background: result.color }} />
              <div>
                <p className="font-bold text-gray-600 text-sm">{result.type === 'paper' ? t('ind_result_paper') : t('ind_result_liquid')}</p>
                <p className="font-display text-2xl" style={{ color: result.color }}>{result.text}</p>
              </div>
            </div>
            <p className="text-xs text-green-600 mt-2">{t('ind_recorded')}</p>
          </div>
        )}
      </div>

      {/* 용액 고르기 (시험관대 이름표와 같은 기능) */}
      <div className="px-4 pt-4">
        <p className="font-display text-lg text-ink mb-2">🧪 {t('ind_steps')[0]}</p>
        <div className="flex flex-wrap gap-2">
          {SOLUTIONS.map((s) => (
            <button key={s.id} onClick={() => pickSolution(s.id)} aria-pressed={solId === s.id} disabled={phase === 'acting'}
              className={`px-3 py-2 rounded-2xl border-4 text-sm font-bold transition-all ${solId === s.id ? 'border-ink bg-paper scale-105' : 'border-gray-100 bg-white hover:border-ink-2'}`}>
              {s.emoji} {t(`sol.${s.id}`)}
            </button>
          ))}
        </div>
      </div>

      {/* 지시약 도구 상자 */}
      <div className="p-4">
        <p className="font-display text-lg text-ink mb-2">{t('ind_tray')}</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {INDICATORS.map((ind) => {
            const disabled = !solution || phase === 'acting';
            return (
              <button
                key={ind.id}
                draggable={!disabled}
                onDragStart={(e) => { pickIndicator(ind.id); e.dataTransfer.setData('text/plain', 'indicator'); }}
                onClick={() => pickIndicator(ind.id)}
                disabled={disabled}
                aria-pressed={indId === ind.id}
                className={`rounded-2xl p-3 border-4 transition-all text-left flex items-center gap-3 ${indId === ind.id ? 'border-ink bg-paper scale-[1.03]' : 'border-gray-100 bg-white hover:border-ink'} ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-grab'}`}
              >
                {ind.type === 'paper'
                  ? <span className="w-6 h-12 rounded-md shadow-inner border-2 border-white" style={{ background: ind.color }} />
                  : <span className="text-3xl" aria-hidden>{ind.isColorless ? '💧' : '🟣'}</span>}
                <span>
                  <span className="block text-sm font-bold text-gray-700 leading-tight">{t(`ind.${ind.id}`)}</span>
                  <span className="text-xs text-gray-400">{ind.type === 'paper' ? t('paper') : t('liquid')}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <ClassifyPanel />

      <div className="px-4 pb-4 grid md:grid-cols-[1fr_auto] gap-3 items-start">
        <div className="rounded-3xl bg-gray-50 p-3">
          <p className="font-display text-lg text-gray-700 mb-2">{t('ind_records')} ({testResults.length})</p>
          <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
            {testResults.length === 0 && <p className="text-gray-400 text-sm">{t('ind_records_empty')}</p>}
            {testResults.map((r, i) => (
              <span key={testResults.length - i} className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border-2 text-xs" style={{ borderColor: r.color }}>
                <span className="w-3 h-3 rounded-full" style={{ background: r.color }} />
                <strong>{t(`sol.${r.solId}`)}</strong> + {t(`ind.${r.indId}`)} → {t(`rule.${r.indId}.${r.solutionType}`)}
              </span>
            ))}
          </div>
        </div>
        <div className="space-y-2 md:w-64">
          <button onClick={() => openNote(1)} className="btn-candy w-full px-4 py-3 bg-emerald-700 text-white">{t('lab_open_note')}</button>
          <SafetyTips exp="indicator" />
        </div>
      </div>
    </div>
  );
}
