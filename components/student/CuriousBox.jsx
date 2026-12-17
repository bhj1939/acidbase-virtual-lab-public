'use client';

import { useState } from 'react';
import { api } from '@/lib/client';
import Mascot from '@/components/Mascot';
import { useStudent } from './StudentContext';
import CuriousRack from './CuriousRack';

// 가상실험실 '내가 궁금한 용액은?' — ① 용액 쓰기 → ② 내 예상 고르기 → ③ AI봇 과냥이가 알려 줌
// 지시약 색 변화는 AI가 아니라 교과서 규칙으로 보여 줌
// 예상 버튼: [값, 아이콘, 기본 모양, 고른 모양]
const GUESS = [
  ['acid', '🟧', 'bg-[#FFF7ED] border-[#FCD9A8] text-[#8A4B00] hover:border-[#B45309]', 'bg-[#B45309] border-[#B45309] text-white'],
  ['base', '🟪', 'bg-[#F5F3FF] border-[#D8CCFB] text-[#5B21B6] hover:border-[#6D28D9]', 'bg-[#6D28D9] border-[#6D28D9] text-white'],
  ['dunno', '❔', 'bg-white border-[#D7DFEA] text-[#475569] hover:border-[#64748B]', 'bg-[#475569] border-[#475569] text-white'],
];
const RULE = {
  acid: [['#4169e1', '#dc143c'], ['#dc143c', '#dc143c'], ['#f8fafc', '#f8fafc'], ['#9370db', '#dc143c']],
  base: [['#4169e1', '#4169e1'], ['#dc143c', '#4169e1'], ['#f8fafc', '#e75480'], ['#9370db', '#3cb371']],
  none: [['#4169e1', '#4169e1'], ['#dc143c', '#dc143c'], ['#f8fafc', '#f8fafc'], ['#9370db', '#9370db']],
};

// 한국어 조사 은/는 (받침 있으면 '은')
function topic(word) {
  const c = String(word || '').trim().slice(-1).charCodeAt(0);
  if (c < 0xac00 || c > 0xd7a3) return '은(는)';
  return (c - 0xac00) % 28 ? '은' : '는';
}

export default function CuriousBox() {
  const { t, lang, speakIf } = useStudent();
  const [q, setQ] = useState('');
  const [guess, setGuess] = useState('');
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null); // { question, guess, result }
  const [err, setErr] = useState('');
  const ready = q.trim().length >= 1 && guess;

  async function check() {
    if (!ready || busy) return;
    setBusy(true);
    setErr('');
    const r = await api('/api/student/curious', { method: 'POST', body: { question: q.trim(), guess: guess === 'dunno' ? '' : guess, lang } });
    setBusy(false);
    if (!r.success) return setErr(r.message || '');
    setRes({ question: q.trim(), guess, result: r.result });
    if (r.result.status === 'ok') speakIf(`${r.result.name}. ${t(`cur.type.${r.result.type}`)}. ${r.result.reason}`);
  }

  function again() {
    setRes(null);
    setQ('');
    setGuess('');
  }

  const r = res && res.result;
  const right = r && r.status === 'ok' && res.guess !== 'dunno' && res.guess === r.type;
  const inds = t('cur.inds');
  return (
    <section aria-labelledby="cur-title" className="space-y-4">
      {/* 질문 카드 (Canva 시안: 흰 카드 · 파란 테두리 · 왼쪽 과냥이) */}
      <div className="rounded-[28px] border-2 border-[#B9D7FA] bg-white p-5 md:p-7 shadow-[var(--shadow-1)]">
        <h2 id="cur-title" className="text-center text-[26px] md:text-[32px] font-black text-ink leading-tight break-keep">{t('cur.title')}</h2>
        <p className="mt-1 text-center font-bold text-ink-2 break-keep">{t('cur.sub')}</p>
        <div className="mt-5 grid md:grid-cols-[13rem_1fr] gap-5 items-center">
          <Mascot pose={busy ? 'think' : 'point'} alt="" className="w-36 md:w-52 h-auto mx-auto" />
          <div className="space-y-3">
            <label className="block">
              <span className="sr-only">1.{t('cur.q_label')}</span>
              <input value={q} onChange={(e) => { setQ(e.target.value.slice(0, 60)); setRes(null); }} placeholder={t('cur.q_ph')} aria-label={`1.${t('cur.q_label')}`}
                className="w-full min-h-14 px-5 rounded-2xl border-2 border-[#B9D7FA] bg-white text-lg font-bold text-ink placeholder:text-[#8A97AB] placeholder:font-medium focus:outline-none focus:border-[#0066D6] focus:ring-4 focus:ring-[#0066D6]/15" />
            </label>
            {/* 내 예상: 산성(주황) · 염기성(보라) · 잘 모르겠어(회색) — 색과 글자로 구분 */}
            <div className="rounded-2xl bg-[#F7F9FC] border border-[#E3EAF3] p-3">
              <p className="text-[15px] font-black text-ink-2 mb-2" id="cur-guess">2. {t('cur.guess_label')}</p>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-labelledby="cur-guess">
                {GUESS.map(([k, icon, idle, onCls]) => (
                  <button key={k} type="button" role="radio" aria-checked={guess === k} onClick={() => { setGuess(k); setRes(null); }}
                    className={`min-h-14 px-2 rounded-2xl border-2 font-black text-[15px] md:text-[16px] leading-tight break-keep transition-colors ${guess === k ? onCls : idle}`}>
                    <span className="block text-lg" aria-hidden>{icon}</span>{t(`cur.guess.${k}`)}
                  </button>
                ))}
              </div>
            </div>
            <button onClick={check} disabled={!ready || busy}
              className="w-full min-h-14 rounded-2xl bg-[#0066D6] text-white text-lg font-black shadow-[0_8px_18px_rgba(0,102,214,0.25)] hover:bg-[#0058B8] disabled:bg-[#C9D3E1] disabled:shadow-none disabled:cursor-not-allowed">
              {busy ? t('cur.asking') : t('cur.check')}
            </button>
            {!ready && <p className="text-sm font-bold text-muted text-center" role="status">{t('cur.need')}</p>}
            {err && <p className="rounded-xl bg-red-50 text-red-800 font-bold px-4 py-3" role="alert">{err}</p>}
          </div>
        </div>
      </div>

      {/* 결과 카드: AI봇 과냥이의 답 */}
      {res && (
        <div className="rounded-[28px] border-2 border-[#B9D7FA] bg-[#F3F8FF] p-5 md:p-7 text-center animate-pop" aria-live="polite">
          <p className="inline-flex items-center gap-2 text-sm font-black text-[#0062CC]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/cat/face-happy.webp" alt="" aria-hidden className="w-8 h-8 rounded-full bg-white" />{t('cur.bot')}
          </p>
          {r.status === 'ok' && (
            <>
              <p className="mt-2 text-[26px] md:text-[30px] font-black text-ink leading-tight break-keep">
                {t(`cur.answer.${r.type}`, { name: r.name, eun: topic(r.name) })}
              </p>
              {res.guess !== 'dunno' && (
                <p className={`mt-1 text-lg font-black ${right ? 'text-[#1E6E47]' : 'text-[#8A4B00]'}`}>{right ? `✓ ${t('cur.right')}` : t('cur.wrong')}</p>
              )}
              <p className="mt-2 max-w-xl mx-auto text-[17px] leading-relaxed text-ink-2 break-keep">{r.reason}</p>
              <p className="mt-2 text-sm font-extrabold text-muted">
                {r.source === 'textbook' ? `✔ ${t('cur.src_book')}` : `🤖 ${t('cur.src_ai')}${r.confidence !== 'high' ? ` · ${t('cur.maybe')}` : ''}`}
              </p>
              <p className="mt-5 font-black text-ink">{t('cur.ind_title')}</p>
              <div className="mt-3 rounded-3xl bg-white border border-[#D6E4F5] px-3 pt-4 pb-3">
                <CuriousRack key={`${res.question}-${r.type}`} rule={RULE[r.type]} labels={inds.map((name, i) => ({ name, result: t(`cur.ind_result.${r.type}`)[i] }))} />
              </div>
              <p className="mt-4 text-sm font-bold text-muted">{t('cur.try_lab')}</p>
            </>
          )}
          {r.status === 'danger' && <p className="mt-3 rounded-xl bg-red-50 text-red-800 font-bold px-4 py-3 break-keep">⚠️ {t('cur.danger')}</p>}
          {r.status === 'unknown' && <p className="mt-3 text-[17px] text-ink break-keep">{r.reason || t('cur.unknown')}</p>}
          {r.status === 'offline' && <p className="mt-3 rounded-xl bg-[#FFF6DB] text-[#7A5600] font-bold px-4 py-3 break-keep">{t('cur.offline')} ({r.why})</p>}
          <button onClick={again} className="mt-5 min-h-12 px-5 rounded-2xl border-2 border-[#B9D7FA] bg-white font-black text-[#0062CC]">{t('cur.again')}</button>
        </div>
      )}
    </section>
  );
}
