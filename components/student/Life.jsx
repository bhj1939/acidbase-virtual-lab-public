'use client';

import { useState } from 'react';
import { LIFE_CASES, LIFE_FORBIDDEN, LIFE_METHOD_TYPE, LIFE_PROBLEMS, LIFE_REASONS, logActivity, stamp } from '@/lib/content';
import { PageHeader } from '@/components/ui';
import { useStudent } from './StudentContext';
import { Confetti, VideoBox, hasVideo } from './common';
import LifeStage, { toolSrc } from './LifeStage';
import { TYPE } from '@/lib/typeStyle';

// 문제 카드 머리 그림·도구 그림: Figma로 만든 부드러운 그림 (public/life)
// 주전자 물때는 선생님이 준 실제 사진 (개념 학습과 같은 사진)
const CARD_IMG = { scale: '/photos/kettle-scale.webp' };

// 문제 하나: 방법 고르기 → 직접 해 보며 관찰 → 이유 고르기 → 확인
function ProblemCard({ p }) {
  const { t, progress, updateProgress, speakIf } = useStudent();
  const saved = progress.life.choices[p.id] || {};
  const [method, setMethod] = useState(saved.method || '');
  const [reason, setReason] = useState(saved.reason || '');
  const [tried, setTried] = useState({}); // 해 본 방법 → 결과
  const [auto, setAuto] = useState(false); // 그림 속 도구를 눌러 고르면 바로 붓기·뿌리기
  const [fb, setFb] = useState(saved.ok ? { ok: true, text: t(`lifep.${p.id}.why`) } : null);
  const forbidden = (LIFE_FORBIDDEN[p.id] || []).includes(method);

  function check() {
    if (!method || !reason) return setFb({ ok: false, text: t('life_need_both') });
    if (forbidden) return setFb({ ok: false, danger: true, text: t('life_forbidden') });
    const ok = method === p.answer && reason === p.reason;
    let text;
    if (ok) text = t(`lifep.${p.id}.why`);
    else if (method !== p.answer) text = t('life_try_method');
    else text = t('life_try_reason');
    setFb({ ok, text });
    const at = stamp();
    updateProgress((pr) => {
      if (ok) logActivity(pr, 'life', p.id, at);
      pr.life.choices[p.id] = { method, reason, ok };
      pr.life.tested = Object.keys(pr.life.choices).length;
      pr.life.done = LIFE_PROBLEMS.every((x) => pr.life.choices[x.id] && pr.life.choices[x.id].ok);
    });
    speakIf(text);
  }

  return (
    <div className={`rounded-3xl border bg-white overflow-hidden shadow-[var(--shadow-2)] ${fb && fb.ok ? 'border-[#39A672]' : 'border-line'}`}>
      <div className="relative h-44 md:h-52 bg-sky" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={CARD_IMG[p.id] || `/life/card-${p.id}.webp`} alt="" className="w-full h-full object-cover" />
        {fb && fb.ok && <span className="absolute top-3 right-3 bg-[#39A672] text-white text-sm font-black px-3 py-1 rounded-full">✓ {t('done')}</span>}
      </div>
      <div className="p-4 md:p-5">
      <h3 className="font-display font-black text-[22px] text-ink">{t(`lifep.${p.id}.title`)}</h3>
      <p className="text-[15px] text-muted font-medium mt-0.5">{t(`lifep.${p.id}.desc`)}</p>
      <p className="mt-4 font-extrabold text-ink"><span className="inline-flex w-6 h-6 mr-1.5 rounded-full bg-accent text-white text-sm items-center justify-center">1</span>{t('life_pick_method')}</p>
      <div className="grid gap-2 mt-2" role="radiogroup" aria-label={t('life_pick_method')}>
        {p.methods.map((m) => {
          const type = LIFE_METHOD_TYPE[m];
          const on = method === m;
          return (
            <button key={m} role="radio" aria-checked={on} onClick={() => { setMethod(m); setFb(null); setAuto(false); }}
              className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 border-2 text-left font-bold transition-colors ${on ? 'border-accent bg-[#EAF3FF]' : 'border-line bg-white hover:border-[#9CC7F7]'}`}>
              <span className={`w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center ${on ? 'border-accent' : 'border-[#B8C4D6]'}`} aria-hidden>{on && <span className="w-2.5 h-2.5 rounded-full bg-accent" />}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={toolSrc(m)} alt="" aria-hidden className="w-8 h-8 object-contain shrink-0" />
              <span className="flex-1 text-ink">{t(`life_method.${m}`)}{' '}<span className={`text-sm ${type === 'water' ? 'text-muted' : TYPE[type].text}`}>({type === 'water' ? t('water') : t(type)})</span></span>
            </button>
          );
        })}
      </div>

      {(method || p.action !== 'scrub') && (forbidden ? (
        <p className="mt-3 rounded-2xl bg-red-50 border border-red-200 text-red-800 font-bold text-sm p-3" role="alert">⚠️ {t('life_forbidden')}</p>
      ) : (
        <LifeStage key={method || 'none'} problem={p} method={method} auto={auto}
          onPick={(m) => { setMethod(m); setFb(null); setAuto(true); }}
          onObserve={(lv) => setTried((x) => ({ ...x, [method]: lv }))} />
      ))}
      {Object.keys(tried).length > 0 && (
        <div className="mt-2 text-sm">
          <p className="font-bold text-ink">📋 {t('life_tried')}</p>
          <ul className="flex flex-wrap gap-1 mt-1">
            {Object.entries(tried).map(([m, lv]) => <li key={m} className="px-2.5 py-1 rounded-full bg-sky text-ink font-medium">{t(`life_method.${m}`)} → {t(`life_lv.${lv}`)}</li>)}
          </ul>
        </div>
      )}

      <label className="block mt-3">
        <span className="font-extrabold text-ink"><span className="inline-flex w-6 h-6 mr-1.5 rounded-full bg-accent text-white text-sm items-center justify-center">2</span>{t('life_pick_reason')}</span>
        <select value={reason} onChange={(e) => { setReason(e.target.value); setFb(null); }} className="mt-2 w-full px-3 py-3 rounded-2xl border-2 border-line bg-[#F7FAFF] text-[15px] font-medium">
          <option value="">{t('life_pick_reason')} ▾</option>
          {LIFE_REASONS.map((r) => <option key={r} value={r}>{t(`life_reason.${r}`)}</option>)}
        </select>
      </label>
      <button onClick={check} className="btn-candy mt-3 px-6 py-2.5 text-white bg-accent">{t('life_check')}</button>
      {fb && (
        <p role="status" className={`mt-2 text-sm rounded-xl px-3 py-2 ${fb.ok ? 'bg-[#E9F7EF] text-[#1E7A4E] font-medium' : fb.danger ? 'bg-red-100 text-red-800 font-bold' : 'bg-[#FFF4CC] text-[#6B4E00]'}`}>
          {fb.ok ? '👏 ' : fb.danger ? '⚠️ ' : '💡 '}{fb.text}
        </p>
      )}
      </div>
    </div>
  );
}

// 활동 D: 생활 속 과학 — 문제 상황에 맞는 방법과 이유 고르기
export default function Life() {
  const { t, progress, speakIf, settings } = useStudent();
  const [flipped, setFlipped] = useState([]);
  const solved = LIFE_PROBLEMS.filter((p) => progress.life.choices[p.id] && progress.life.choices[p.id].ok).length;

  return (
    <div className="space-y-5">
      <PageHeader pose="point" title={t('nav_life')} desc={t('life_desc')}
        actions={<span className="inline-block px-4 py-2 rounded-full bg-sky font-extrabold text-accent">{t('life_solved', { n: solved, total: LIFE_PROBLEMS.length })}</span>} />
      {/* 안전 배너 (Canva 시안: 노란 띠) */}
      <div className="rounded-3xl bg-[#FFF4CC] border border-[#F7E3A1] px-5 py-4 text-[#6B4E00] font-bold flex gap-3 items-center" role="note">
        <span className="text-3xl" aria-hidden>⚠️</span><span className="text-base md:text-lg">{t('life_never_mix')}</span>
      </div>
      {progress.life.done && <><Confetti /><p className="font-display font-black text-xl text-[#1E7A4E]">{t('life_concl_ok')}</p></>}

      <div className="grid md:grid-cols-2 gap-5 items-start">
        {LIFE_PROBLEMS.map((p) => <ProblemCard key={p.id} p={p} />)}
      </div>

      <div className="card-pop p-5">
        <h2 className="text-2xl font-black text-ink mb-1">{t('life_cases_title')}</h2>
        <p className="text-sm text-muted mb-4">{t('life_cases_hint')}</p>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {LIFE_CASES.map((c, i) => {
            const open = flipped.includes(i);
            const text = t('lifecase')[i];
            return (
              <button
                key={i}
                onClick={() => { setFlipped((f) => (open ? f.filter((x) => x !== i) : [...f, i])); if (!open) speakIf(text.back); }}
                aria-expanded={open}
                className={`p-4 rounded-3xl border-2 min-h-[170px] hover:-translate-y-1 transition-all ${TYPE[c.type].border} bg-white`}
              >
                {!open ? (
                  <>
                    <div className="text-5xl" aria-hidden>{c.emoji}</div>
                    <p className="mt-2 font-bold">{text.front}</p>
                    <p className="text-xs text-muted mt-2">{t('life_flip')}</p>
                  </>
                ) : (
                  <div className="text-left animate-pop">
                    <p className={`font-display text-xl ${TYPE[c.type].text}`}>{TYPE[c.type].icon} {t(c.type)}</p>
                    <p className="text-sm mt-1">{text.back}</p>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {hasVideo(settings, 'life') && (
        <div className="card-pop p-5">
          <h2 className="text-xl font-black text-ink mb-3">{t('life_video')}</h2>
          <VideoBox slot="life" />
        </div>
      )}
    </div>
  );
}
