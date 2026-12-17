'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap, reducedMotion } from '@/lib/motion';
import { LIFE_METHOD_TYPE } from '@/lib/content';
import { useStudent } from './StudentContext';
import { useTimers } from './common';

// 생활 속 과학: 고른 방법으로 직접 닦거나 붓거나 뿌려서 변화를 관찰하는 장면
// - 배경·도구·식물 그림: Figma로 만든 그림(public/life)
// - 닦기: 얼룩을 캔버스에 그려 두고, 문지른 자리만 지워짐 (거품이 생김)
// - 붓기·뿌리기: 병이 기울어 용액이 흘러가거나 가루가 떨어지고, 시간이 지나며 변함 (화면에서는 빨리 감기)
// clean: 0(처음) ~ 1(완전히 해결). 방법마다 닿을 수 있는 최대값(cap)이 달라서, 맞지 않는 방법은 아무리 해도 조금만 변함
// worse: 0 ~ 1. 맞지 않는 방법으로 붓거나 뿌렸을 때 나빠지는 모습 (배수구에 물이 더 고임, 산성 용액을 뿌린 흙의 새싹이 더 시듦)
// 붓기·뿌리기 문제는 그림 속 도구를 눌러도 고를 수 있음 (고르면 바로 그 도구로 붓거나 뿌림)

const W = 640;
const H = 480;
const TOOL = { vinegar: 'vinegar', lemon: 'lemon', glass: 'glass', drain: 'drain', lime: 'lime', water: 'water' };
export const toolSrc = (m) => `/life/tool-${TOOL[m] || 'water'}.webp`;
// 방법별 용액 색 (흐르는 줄기·거품·물방울)
const TINT = { vinegar: '#F7E36B', lemon: '#FFD43B', glass: '#7CC4FF', drain: '#B197FC', lime: '#FFFFFF', water: '#A5D8FF' };

// 늘 같은 모양이 나오도록 정해진 난수
function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// 얼룩 그리기 (닦기 문제만)
function paintDirt(ctx, id) {
  const r = rng(id.length * 97 + 13);
  ctx.clearRect(0, 0, W, H);
  if (id === 'scale') {
    // 주전자 바닥의 하얀 물때: 분필처럼 뿌연 얼룩 + 고리 자국
    for (let i = 0; i < 34; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * 170;
      const x = W / 2 + Math.cos(a) * d * 1.15;
      const y = H / 2 + Math.sin(a) * d * 0.9;
      const rad = 12 + r() * 26;
      for (let k = 0; k < 4; k++) {
        const g = ctx.createRadialGradient(x + (r() - 0.5) * rad, y + (r() - 0.5) * rad, 0, x, y, rad);
        g.addColorStop(0, 'rgba(255,255,255,0.95)');
        g.addColorStop(0.6, 'rgba(244,244,238,0.7)');
        g.addColorStop(1, 'rgba(235,235,228,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x + (r() - 0.5) * rad * 0.6, y + (r() - 0.5) * rad * 0.6, rad * (0.6 + r() * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // 물이 닿던 높이에 남은 뿌연 고리
    ctx.strokeStyle = 'rgba(250,250,245,0.5)';
    ctx.lineWidth = 12;
    ctx.filter = 'blur(3px)';
    ctx.beginPath();
    ctx.ellipse(W / 2, H / 2, 205, 170, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.filter = 'none';
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.5})`;
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * 200;
      ctx.fillRect(W / 2 + Math.cos(a) * d * 1.1, H / 2 + Math.sin(a) * d * 0.88, 2, 2);
    }
  } else if (id === 'fish') {
    // 생선을 손질한 도마: 젖은 자국과 비린내 기운
    ctx.save();
    ctx.translate(W / 2, H / 2 + 10);
    ctx.fillStyle = 'rgba(120,80,40,0.22)';
    ctx.beginPath();
    ctx.ellipse(-20, 0, 150, 58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(110, 0);
    ctx.lineTo(190, -55);
    ctx.lineTo(180, 55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < 9; i++) {
      const x = 140 + r() * 360;
      const y = 120 + r() * 240;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 90);
      g.addColorStop(0, 'rgba(170,190,80,0.32)');
      g.addColorStop(1, 'rgba(170,190,80,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 90, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = `rgba(210,225,235,${0.5 + r() * 0.4})`;
      ctx.beginPath();
      ctx.ellipse(160 + r() * 320, 150 + r() * 190, 3 + r() * 3, 2 + r() * 2, r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'protein') {
    // 유리창의 손자국과 음식 얼룩
    const hand = (x, y, s, rot) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(s, s);
      ctx.fillStyle = 'rgba(175,155,125,0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 20, 34, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      [[-30, -28, -0.35], [-12, -44, -0.1], [6, -46, 0.05], [24, -38, 0.2], [44, 6, 0.9]].forEach(([fx, fy, fr]) => {
        ctx.beginPath();
        ctx.ellipse(fx, fy, 9, 21, fr, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.strokeStyle = 'rgba(235,225,205,0.55)';
      ctx.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.ellipse(0, 22, 26 - k * 6, 30 - k * 7, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    };
    hand(190, 170, 1.15, -0.25);
    hand(430, 140, 1, 0.2);
    hand(330, 300, 0.9, 0.05);
    for (let i = 0; i < 22; i++) {
      const x = 120 + r() * 400;
      const y = 90 + r() * 300;
      ctx.fillStyle = `rgba(225,160,90,${0.25 + r() * 0.3})`;
      ctx.beginPath();
      ctx.arc(x, y, 3 + r() * 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(190,170,140,0.35)';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(150, 360);
    ctx.quadraticCurveTo(260, 330, 360, 380);
    ctx.stroke();
  }
}

// 문지른 자리 지우기 (부드러운 붓)
function erase(ctx, x, y, strength) {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const g = ctx.createRadialGradient(x, y, 0, x, y, 52);
  g.addColorStop(0, `rgba(0,0,0,${strength})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 배수구를 막은 머리카락 뭉치 (부드러운 선으로 간단히)
function Clog({ dirt }) {
  const s = 0.15 + dirt * 0.85;
  return (
    <g transform={`translate(320 212) scale(${s})`} opacity={0.25 + dirt * 0.75}>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <path key={i} d={`M${-46 + i * 9} ${-14 + (i % 3) * 9} q${18 + i} ${-22 + (i % 2) * 30} ${44 - i * 3} ${6 + (i % 3) * 5} t${20 + (i % 4) * 4} ${-10 + i}`}
          stroke={i % 2 ? '#5C4033' : '#7A5A44'} strokeWidth="4" fill="none" strokeLinecap="round" />
      ))}
    </g>
  );
}

export default function LifeStage({ problem, method, onObserve, onPick, auto }) {
  const { t } = useStudent();
  const timers = useTimers();
  const [clean, setClean] = useState(0);
  const [worse, setWorse] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pouring, setPouring] = useState(false);
  const [poured, setPoured] = useState(0);
  const [cursor, setCursor] = useState(null);
  const [foam, setFoam] = useState([]);
  const [splash, setSplash] = useState(0); // 처음 문지를 때 용액을 뿌리는 효과
  const stage = useRef(null);
  const canvas = useRef(null);
  const tool = useRef(null);
  const drag = useRef(null);
  const cleanRef = useRef(0);
  const worseRef = useRef(0);
  const foamId = useRef(0);
  const lastFoam = useRef(null);
  const cap = problem.cap[method] ?? 0;
  const scrub = problem.action === 'scrub';
  // 나빠지는 방법: 막힌 배수구에 맞지 않는 용액을 부으면 고이고, 산성인 흙에 산성 용액을 뿌리면 더 시듦
  const worsens = !!method && (problem.id === 'hair' ? cap < 0.5 : problem.id === 'soil' && LIFE_METHOD_TYPE[method] === 'acid');
  const tint = TINT[method] || '#A5D8FF';
  const rubWith = method === 'lemon' ? toolSrc('lemon') : '/life/tool-sponge.webp';

  useEffect(() => {
    if (!scrub || !canvas.current) return;
    paintDirt(canvas.current.getContext('2d'), problem.id);
  }, [scrub, problem.id]);

  function level(v) {
    return v >= 0.85 ? 'high' : v >= 0.3 ? 'mid' : 'low';
  }

  // 손을 멈추면 지금 상태를 관찰 기록으로 알려 줌
  function settle(v) {
    timers.clear();
    timers.later(() => onObserve(level(v)), 700);
  }

  function add(amount) {
    // 맞는 방법은 끝까지, 맞지 않는 방법은 cap까지만 변함
    const next = Math.min(cap, cleanRef.current + amount * Math.max(cap, 0.02));
    cleanRef.current = next;
    setClean(next);
    settle(next);
  }

  const spawnFoam = useCallback((x, y) => {
    const id = ++foamId.current;
    const items = [0, 1, 2].map((k) => ({ id: `${id}-${k}`, x: x + (k - 1) * 22 + Math.random() * 10, y: y + (Math.random() - 0.5) * 26, s: 10 + Math.random() * 16 }));
    setFoam((f) => [...f.slice(-24), ...items]);
    timers.later(() => setFoam((f) => f.filter((b) => !items.includes(b))), 900);
  }, [timers]);

  // 한 번 문지르기: 지우기 + 거품 (cap에 닿으면 더 지워지지 않음)
  function dab(x, y) {
    if (!canvas.current) return;
    if (cleanRef.current < cap) erase(canvas.current.getContext('2d'), x, y, 0.55 * Math.max(cap, 0.05));
    const last = lastFoam.current;
    if (!last || Math.hypot(x - last.x, y - last.y) > 46) {
      lastFoam.current = { x, y };
      spawnFoam(x, y);
    }
    if (!splash) setSplash(1);
  }

  function toStage(e) {
    const box = stage.current.getBoundingClientRect();
    return { x: ((e.clientX - box.left) / box.width) * W, y: ((e.clientY - box.top) / box.height) * H };
  }

  function onPointerDown(e) {
    if (!scrub) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toStage(e);
    drag.current = p;
    dab(p.x, p.y);
  }
  function onPointerMove(e) {
    if (!scrub) return;
    const p = toStage(e);
    setCursor(p);
    if (!drag.current) return;
    const d = Math.hypot(p.x - drag.current.x, p.y - drag.current.y);
    // 손가락이 빨리 움직여도 사이사이를 지움
    const steps = Math.max(1, Math.round(d / 18));
    for (let i = 1; i <= steps; i++) dab(drag.current.x + ((p.x - drag.current.x) * i) / steps, drag.current.y + ((p.y - drag.current.y) * i) / steps);
    drag.current = p;
    const box = stage.current.getBoundingClientRect();
    add((d * (box.width / W)) / 900);
  }
  function onPointerUp() {
    drag.current = null;
  }

  // 버튼으로 문지르기: 스펀지가 지그재그로 한 번 지나감
  function scrubOnce() {
    const path = [];
    const row = 120 + ((foamId.current * 53) % 240);
    for (let i = 0; i <= 12; i++) path.push({ x: 120 + i * 33, y: row + (i % 2 ? -40 : 40) });
    if (reducedMotion()) {
      path.forEach((p) => dab(p.x, p.y));
    } else {
      const o = { i: 0 };
      gsap.to(o, {
        i: path.length - 1, duration: 0.7, ease: 'none',
        onUpdate: () => {
          const p = path[Math.round(o.i)];
          setCursor(p);
          dab(p.x, p.y);
        },
        onComplete: () => setCursor(null),
      });
    }
    add(0.18);
  }

  // 붓기·뿌리기: 도구가 들어와 기울고, 용액이 흘러 닿은 뒤 시간이 지나며 천천히 변함 (화면에서는 빨리 감기)
  function pourAndWait() {
    if (busy || !method) return;
    setBusy(true);
    const motion = tool.current && !reducedMotion();
    if (motion) {
      gsap.timeline()
        .fromTo(tool.current, { x: -70, y: 40, rotation: 0, opacity: 0.4 }, { x: 0, y: 0, opacity: 1, duration: 0.5, ease: 'power2.out' })
        .to(tool.current, { rotation: problem.action === 'pour' ? -70 : -50, y: 10, duration: 0.45, ease: 'back.out(1.6)', transformOrigin: '50% 60%' });
    }
    let step = 0;
    const tick = () => {
      step += 1;
      cleanRef.current = Math.min(cap, cleanRef.current + Math.max(cap, 0.02) / 12);
      setClean(cleanRef.current);
      if (worsens) {
        worseRef.current = Math.min(1, worseRef.current + 0.5 / 12);
        setWorse(worseRef.current);
      }
      if (step < 12) timers.later(tick, 220);
      else {
        setBusy(false);
        setPouring(false);
        setPoured((n) => n + 1);
        if (motion) gsap.to(tool.current, { rotation: 0, y: 0, duration: 0.4, ease: 'power2.out' });
        onObserve(level(cleanRef.current));
      }
    };
    timers.later(() => { setPouring(true); tick(); }, motion ? 950 : 50);
  }

  // 그림 속 도구를 눌러서 고르고 바로 부음
  useEffect(() => {
    if (!auto || scrub || !method) return;
    const id = setTimeout(pourAndWait, 60);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 더 붓거나 뿌려도 달라지지 않으면 버튼을 막음 (변하지 않는 방법도 한 번은 해 볼 수 있음)
  const finished = !method || (worsens ? worse >= 1 : cap > 0 ? clean >= cap : poured > 0);
  // 다 붓고 난 뒤 장면 아래 한 줄 설명
  const sceneKey = poured > 0 && !busy && !scrub
    ? problem.id === 'hair' ? (cap >= 0.5 ? 'hair_ok' : 'hair_no')
      : method === 'lime' ? 'soil_ok' : worsens ? 'soil_bad' : 'soil_water'
    : '';

  const lv = level(clean);
  const dirt = 1 - clean;
  const pct = Math.round(clean * 100);
  const toolImg = problem.action === 'sprinkle' && method === 'water' ? '/life/tool-can.webp' : toolSrc(method);

  return (
    <div className="mt-3 rounded-3xl bg-[#F4F8FE] border border-line p-3 md:p-4">
      <div className="flex items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {method && <img src={toolImg} alt="" aria-hidden className="w-9 h-9 object-contain" />}
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-ink">🔍 {t('life_try_title')}{method && <> — {t(`life_method.${method}`)}</>}</p>
          <p className="text-xs text-muted">{t(`life_action_hint.${problem.action}`)}</p>
        </div>
      </div>

      <div
        ref={stage}
        className={`life-stage relative mt-2 w-full aspect-[4/3] rounded-2xl overflow-hidden bg-white touch-none select-none ${scrub ? 'cursor-none' : ''}`}
        role={scrub ? 'img' : 'group'}
        aria-label={`${t(`lifep.${problem.id}.title`)}: ${t(`life_lv.${lv}`)}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => { onPointerUp(); setCursor(null); }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/life/bg-${problem.id}.webp`} alt="" draggable={false} className="absolute inset-0 w-full h-full object-cover pointer-events-none" />

        {scrub && (
          <>
            {/* 처음 문지를 때 고른 용액을 뿌린 자국 */}
            <div className="absolute inset-0 pointer-events-none transition-opacity duration-700" style={{ opacity: splash ? 0.22 : 0, background: `radial-gradient(60% 55% at 50% 50%, ${tint}, transparent 70%)` }} aria-hidden />
            {/* 문지른 자리는 지워지고, 바뀐 정도만큼 얼룩 전체도 옅어짐 */}
            <canvas ref={canvas} width={W} height={H} className="absolute inset-0 w-full h-full pointer-events-none transition-opacity duration-300" style={{ opacity: clean >= 0.999 ? 0 : 1 - 0.75 * clean }} aria-hidden />
          </>
        )}

        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden>
          {/* 비린내: 물결 모양 냄새 줄기 (깨끗해질수록 흐려짐) */}
          {problem.id === 'fish' && (
            <g opacity={dirt * 0.9}>
              {[210, 320, 430].map((x, i) => (
                <path key={x} d={`M${x} 330 q16 -24 0 -48 q-16 -24 0 -48 q16 -24 0 -48`} stroke="#8DBB3C" strokeWidth="9" fill="none" strokeLinecap="round" className="smell-wave" style={{ animationDelay: `${i * 0.35}s` }} />
              ))}
            </g>
          )}
          {/* 막힌 배수구: 고인 물 + 머리카락 뭉치, 용액이 흘러 들어가는 줄기 */}
          {problem.id === 'hair' && (
            <>
              {/* 고인 물: 막혀 있으면 부은 만큼 더 넓게 고이고, 뚫리면 줄어듦 */}
              <ellipse cx="320" cy="214" rx={40 + dirt * 150 + worse * 70} ry={30 + dirt * 110 + worse * 50} fill={worse > 0 ? tint : '#9CCBF0'} opacity={0.25 + dirt * 0.4} style={{ transition: 'all .3s' }} />
              <ellipse cx="320" cy="214" rx={30 + dirt * 120 + worse * 60} ry={22 + dirt * 86 + worse * 44} fill="none" stroke="#FFFFFF" strokeWidth="3" opacity={dirt * 0.6} />
              <Clog dirt={dirt} />
              {pouring && <path d="M396 140 Q368 170 328 206" stroke={tint} strokeWidth="13" fill="none" strokeLinecap="round" className="life-stream" opacity="0.9" />}
              {pouring && [0, 1].map((i) => <ellipse key={i} cx="322" cy="210" rx="34" ry="24" fill="none" stroke="#FFFFFF" strokeWidth="4" className="life-ripple" style={{ animationDelay: `${i * 0.5}s` }} />)}
              {/* 배수구 세정제: 머리카락이 녹으며 거품이 올라옴 / 다른 용액: 거품 없이 고임 */}
              {pouring && cap >= 0.5 && [0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={292 + i * 11} cy={212 + (i % 2) * 8} r={6 + (i % 3) * 3} fill="#fff" stroke={tint} strokeWidth="2" className="bubble-rise" style={{ animationDelay: `${i * 0.16}s` }} />)}
            </>
          )}
          {/* 화단: 뿌린 용액이 흙에 스며든 자국 (산성 용액은 짙게) */}
          {problem.id === 'soil' && method && method !== 'lime' && poured + (pouring ? 1 : 0) > 0 && (
            <ellipse cx="320" cy="318" rx={150 + worse * 80} ry={18 + worse * 8} fill={worsens ? '#5A3A1A' : '#4A6A8A'} opacity={worsens ? 0.18 + worse * 0.3 : 0.18} style={{ transition: 'all .4s' }} />
          )}
          {pouring && problem.action === 'sprinkle' && [0, 1].map((i) => <ellipse key={i} cx="320" cy="316" rx="70" ry="12" fill="none" stroke={method === 'lime' ? '#FFFFFF' : tint} strokeWidth="3" className="life-ripple" style={{ animationDelay: `${i * 0.5}s` }} />)}
          {/* 화단: 뿌린 가루가 흙 위에 쌓임 */}
          {problem.id === 'soil' && method === 'lime' && Array.from({ length: Math.round(clean * 46) }, (_, i) => (
            <circle key={i} cx={30 + ((i * 131) % 580)} cy={300 + ((i * 37) % 26)} r={2.5 + (i % 3)} fill="#FAFAF7" opacity="0.95" />
          ))}
          {pouring && problem.action === 'sprinkle' && Array.from({ length: 14 }, (_, i) => (
            <circle key={i} cx={210 + i * 15} cy={150 + ((i * 29) % 110)} r={method === 'lime' ? 4 : 5} fill={method === 'lime' ? '#FFFFFF' : tint} stroke={method === 'lime' ? '#D9D9D2' : 'none'} className="drop-fall" style={{ animationDelay: `${(i % 5) * 0.12}s`, animationIterationCount: 'infinite' }} />
          ))}
        </svg>

        {/* 화단의 새싹: 시든 모습 → 건강한 모습 */}
        {problem.id === 'soil' && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-[30%] w-[30%] aspect-[35/36] pointer-events-none" aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/life/plant-wilt.webp" alt="" className="absolute inset-0 w-full h-full object-contain transition-all duration-500"
              style={{ opacity: 1 - clean, transformOrigin: '50% 100%', transform: `rotate(${worse * 9}deg) scale(${1 - worse * 0.14}, ${1 - worse * 0.22})`, filter: `sepia(${worse * 0.7}) saturate(${1 - worse * 0.5}) brightness(${1 - worse * 0.15})` }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/life/plant-ok.webp" alt="" className="absolute inset-0 w-full h-full object-contain transition-opacity duration-500" style={{ opacity: clean }} />
          </div>
        )}

        {/* 붓기·뿌리기 도구 (기울어지며 붓거나 뿌림) */}
        {!scrub && method && (
          // eslint-disable-next-line @next/next/no-img-element
          <img ref={tool} src={toolImg} alt="" aria-hidden className={`absolute pointer-events-none drop-shadow-[0_8px_10px_rgba(11,42,91,0.25)] ${problem.action === 'pour' ? 'left-[60%] top-[17%] w-[15%]' : 'left-[68%] top-[16%] w-[14%]'}`} />
        )}

        {/* 그림 속 도구 선반: 눌러서 고르면 바로 붓거나 뿌림 */}
        {!scrub && (
          <div className="absolute left-[2%] top-[3%] flex flex-col gap-1.5 w-[17%]" role="group" aria-label={t(`life_scene.tap_${problem.action}`)}>
            {problem.methods.filter((m) => m !== method).map((m) => (
              <button key={m} type="button" disabled={busy} onClick={() => onPick && onPick(m)}
                className="group flex flex-col items-center rounded-2xl bg-white/85 backdrop-blur border-2 border-white hover:border-accent focus-visible:border-accent px-1 py-1 shadow-[0_4px_10px_rgba(11,42,91,0.15)] disabled:opacity-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={problem.action === 'sprinkle' && m === 'water' ? '/life/tool-can.webp' : toolSrc(m)} alt="" aria-hidden className="w-[70%] aspect-square object-contain group-hover:-translate-y-0.5 transition-transform" />
                <span className="text-[11px] md:text-xs font-extrabold text-ink leading-tight text-center break-keep">{t(`life_method.${m}`)}</span>
              </button>
            ))}
          </div>
        )}
        {!scrub && !method && (
          <p className="absolute left-[22%] right-[3%] top-[5%] rounded-xl bg-white/90 px-3 py-2 text-sm font-extrabold text-ink" aria-hidden>👈 {t(`life_scene.tap_${problem.action}`)}</p>
        )}
        {sceneKey && (
          <p className={`absolute left-[22%] right-[3%] top-[5%] rounded-xl px-3 py-2 text-sm font-extrabold animate-pop ${sceneKey.endsWith('ok') ? 'bg-[#E9F7EF] text-[#1E7A4E]' : sceneKey === 'soil_water' ? 'bg-white/95 text-ink' : 'bg-[#FFF4E5] text-[#9A3412]'}`} role="status">{t(`life_scene.${sceneKey}`)}</p>
        )}

        {/* 거품 */}
        {foam.map((b) => (
          <span key={b.id} className="life-foam absolute rounded-full pointer-events-none" aria-hidden
            style={{ left: `${(b.x / W) * 100}%`, top: `${(b.y / H) * 100}%`, width: b.s, height: b.s, borderColor: tint }} />
        ))}

        {/* 문지르는 도구가 손가락을 따라다님 */}
        {scrub && cursor && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={rubWith} alt="" aria-hidden className="absolute w-[19%] pointer-events-none -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_8px_10px_rgba(11,42,91,0.25)]"
            style={{ left: `${(cursor.x / W) * 100}%`, top: `${(cursor.y / H) * 100}%`, transform: `translate(-50%,-50%) rotate(${Math.sin(cursor.x / 24) * 10}deg)` }} />
        )}

        {/* 지금 상태 */}
        <div className="absolute left-2 right-2 bottom-2 flex items-center gap-2 rounded-xl bg-white/90 backdrop-blur px-3 py-1.5" aria-hidden>
          <span className="text-xs font-extrabold text-ink-2 whitespace-nowrap">{t('life_gauge')}</span>
          <span className="flex-1 h-2.5 rounded-full bg-[#E3EDFB] overflow-hidden">
            <span className={`block h-full rounded-full transition-[width] duration-300 ${lv === 'high' ? 'bg-[#39A672]' : lv === 'mid' ? 'bg-[#F59F00]' : 'bg-[#8A93A3]'}`} style={{ width: `${pct}%` }} />
          </span>
          <span className="text-xs font-black text-ink w-9 text-right">{pct}%</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-3">
        {scrub ? (
          <button onClick={scrubOnce} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-line font-extrabold text-sm text-ink hover:border-accent">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={rubWith} alt="" aria-hidden className="w-6 h-6 object-contain" /> {t('life_scrub_btn')}
          </button>
        ) : method && (
          <button onClick={pourAndWait} disabled={busy || finished} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-line font-extrabold text-sm text-ink hover:border-accent disabled:opacity-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={toolImg} alt="" aria-hidden className="w-6 h-6 object-contain" /> {t(`life_action_btn.${problem.action}`)}
          </button>
        )}
        <span className={`text-sm font-extrabold ${lv === 'high' ? 'text-[#1E7A4E]' : lv === 'mid' ? 'text-[#B45309]' : 'text-muted'}`} role="status">{t(`life_lv.${lv}`)}</span>
        {busy && <span className="text-xs text-muted">⏩ {t('life_time_note')}</span>}
      </div>
    </div>
  );
}
