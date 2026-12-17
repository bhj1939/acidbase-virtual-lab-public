'use client';

import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/client';
import { Icon } from '@/components/ui';
import { lookFactors, LOOK_FACTORS } from '@/lib/inventLook';
import { LEARNED_INDICATORS, RULE_ROWS, ruleMismatch } from '@/lib/inventRules';
import { useStudent } from '../StudentContext';
import { DocFace, InvIcon, NoteField, PrimaryButton } from './parts';
import CuriousBox from '../CuriousBox';
import SketchPanel from './SketchPanel';

// 생김새에 들어가면 좋은 다섯 가지: 쓴 내용에 들어가면 ✓ (도움말일 뿐, 다음 단계 조건은 아님)
function LookChips({ text }) {
  const { t } = useStudent();
  const found = lookFactors(text);
  return (
    <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label={t('inv.look_label')}>
      {LOOK_FACTORS.map(([id]) => {
        const on = found.includes(id);
        return (
          <li key={id} className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[0.875rem] font-extrabold ring-1 ${on ? 'bg-[#E6F6EE] text-[#1E6E47] ring-[#B5E2CB]' : 'bg-white text-ink-2 ring-line'}`}>
            {on ? <Icon name="check" size={14} /> : <span className="w-3.5 h-3.5 rounded-full border-2 border-[#B8C4D6]" aria-hidden />}
            {t(`inv.look_f.${id}`)}<span className="sr-only">{on ? ` ${t('inv.look_in')}` : ` ${t('inv.look_out')}`}</span>
          </li>
        );
      })}
    </ul>
  );
}

// 색 변화 표에서 고를 수 있는 색 (서버 lib/server/invent.js COLORS와 같은 순서)
export const PALETTE = [
  ['red', '#E03131'], ['orange', '#F76707'], ['yellow', '#F5C400'], ['green', '#2F9E44'], ['blue', '#1C7ED6'],
  ['purple', '#7048E8'], ['pink', '#E64980'], ['brown', '#8B5E34'], ['colorless', '#FFFFFF'],
];
export const HEX = Object.fromEntries(PALETTE);

export function emptyDesign() {
  return { name: '', look: '', who: '', how: ['', '', ''], colors: RULE_ROWS.map((what) => ({ what, color: '' })), kind: '', help: '', caution: '', indicator: '', judge: '' };
}
export function fillDesign(d) {
  const e = emptyDesign();
  const src = d || {};
  const how = Array.isArray(src.how) ? [...src.how, '', '', ''].slice(0, 3) : e.how;
  let colors = Array.isArray(src.colors) ? src.colors.map((r) => ({ what: r.what || '', color: r.color || '' })) : [];
  // 예전 설계 카드(무엇을 만나면 → 무슨 색)는 지우지 않고 뒤에 둠. 앞 두 줄은 산성 용액일 때 / 염기성 용액일 때
  if (!(colors[0] && colors[0].what === RULE_ROWS[0])) colors = [...e.colors, ...colors.filter((r) => r.what || r.color)];
  return { ...e, ...src, how, colors, indicator: src.indicator || '', judge: src.judge || '' };
}
// 빠진 칸 (서버 missingDesign과 같은 기준). 생김새·누가 어디에서·주는 도움은 심화(선택)
export function missingDesign(d) {
  const miss = [];
  if (String(d.name || '').trim().length < 2) miss.push('name');
  if (!d.indicator) miss.push('indicator');
  const rows = d.colors.slice(0, 2);
  if (rows.length < 2 || rows.some((r) => !r.color)) miss.push('colors');
  else if (ruleMismatch(d.indicator, rows).length) miss.push('rule');
  if (String(d.judge || '').trim().length < 2) miss.push('judge');
  if (d.how.filter((x) => x.trim().length >= 2).length < 2) miss.push('how');
  if (String(d.caution || '').trim().length < 2) miss.push('caution');
  return miss;
}

// 색 점 + 색 이름 (색만으로 구분하지 않음)
export function ColorChip({ color, className = '' }) {
  const { t } = useStudent();
  if (!color) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 font-extrabold text-ink ${className}`}>
      <span className="w-5 h-5 rounded-full ring-1 ring-[#CBD5E1] shrink-0" style={{ background: color === 'colorless' ? 'repeating-linear-gradient(45deg,#fff 0 3px,#E2E8F0 3px 6px)' : HEX[color] }} aria-hidden />
      {t(`inv.colors.${color}`)}
    </span>
  );
}

function SectionLabel({ icon, n, label, help, id }) {
  return (
    <div className="flex items-center gap-3">
      <InvIcon name={icon} className="w-11 h-11" />
      <div className="min-w-0">
        <p id={id} className="text-[1.1875rem] font-extrabold text-ink leading-tight break-keep"><span className="text-[#0062CC] mr-1.5">{n}.</span>{label}</p>
        {help && <p className="text-[0.9375rem] font-medium text-muted break-keep">{help}</p>}
      </div>
    </div>
  );
}

// 2단계: 발명품 설계 카드 — 배운 지시약의 산성·염기성 색깔 변화로 판단하는 발명품
// 필수: 이름 · 확인할 것(연구 노트) · 이용할 지시약 · 색 변화 표(교과서 규칙과 대조) · 판단 방법 · 쓰는 방법 · 주의할 점
// 심화(선택): 생김새·스케치 · 누가 어디에서 · 주는 도움 (예전에 쓴 내용은 그대로 남아 있음)
export default function DesignStep({ record, onRecord, onNext, onEditNote }) {
  const { t, goTab, setLabExp } = useStudent();
  const [d, setD] = useState(() => fillDesign(record.design));
  const [check, setCheck] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pickFor, setPickFor] = useState(-1); // 색을 고르는 줄
  const timer = useRef(null);
  const first = useRef(true);
  const missing = missingDesign(d);
  const bad = ruleMismatch(d.indicator, d.colors.slice(0, 2));
  const oldRows = d.colors.slice(2).filter((r) => r.what || r.color);
  const hasAdv = Boolean(d.look || d.who || d.help || record.sketch);

  // 쓰다가 멈추면 1.2초 뒤 저장
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      api('/api/student/invent/design', { method: 'POST', body: { design: d } }).then((r) => r.success && onRecord((x) => ({ ...x, design: r.design })));
    }, 1200);
    return () => clearTimeout(timer.current);
  }, [d, onRecord]);

  const set = (k) => (v) => setD((x) => ({ ...x, [k]: v }));
  const setHow = (i, v) => setD((x) => ({ ...x, how: x.how.map((s, j) => (j === i ? v : s)) }));
  const setRow = (i, patch) => setD((x) => ({ ...x, colors: x.colors.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));
  const toLab = () => { setLabExp('indicator'); goTab('lab'); };

  async function askCheck() {
    if (busy) return;
    setBusy(true);
    setError('');
    clearTimeout(timer.current);
    const r = await api('/api/student/invent/check', { method: 'POST', body: { design: d } });
    setBusy(false);
    if (!r.success) return setError(r.message || '');
    setCheck(r.result);
    setReason(r.reason || '');
    onRecord((x) => ({ ...x, design: d })); // 확인받을 때 서버에도 저장됨
  }

  // 다음 단계로 가기 전에 지금 내용을 바로 저장 (자동 저장을 기다리지 않음)
  // 설계 카드만 먼저 공유보드에 올리기 (그림을 만들기 전 · 공유보드에 '설계 카드'로 표시됨)
  const [shareMsg, setShareMsg] = useState('');
  async function shareDesign(on) {
    setShareMsg('');
    clearTimeout(timer.current);
    if (on) await api('/api/student/invent/design', { method: 'POST', body: { design: d } });
    const r = await api('/api/student/invent/share', { method: 'POST', body: { shared: on } });
    if (!r.success) return setShareMsg(r.message || '');
    onRecord((x) => ({ ...x, design: d, shared: r.shared }));
  }

  async function next() {
    clearTimeout(timer.current);
    onRecord((x) => ({ ...x, design: d }));
    await api('/api/student/invent/design', { method: 'POST', body: { design: d } });
    onNext();
  }

  return (
    <div className="space-y-7">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">
        <NoteField id="d-name" icon="name" n="1" label={t('inv.d_name')} placeholder={t('inv.d_name_ph')} value={d.name} onChange={set('name')} rows={1} max={20} />
        {/* 2. 확인할 것: 연구 노트에서 가져옴 */}
        <div role="group" aria-labelledby="d-find">
          <SectionLabel id="d-find" icon="find" n="2" label={t('inv.d_find')} help={t('inv.d_find_help')} />
          <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-2xl border-2 border-line bg-[#F8FBFF] px-4 py-3">
            <p className="flex-1 min-w-[10rem] text-[1.0625rem] text-ink break-keep">{record.note.find || '-'}</p>
            {onEditNote && <button type="button" onClick={onEditNote} className="min-h-11 px-3 rounded-xl border-2 border-line bg-white text-[0.9375rem] font-extrabold text-ink inline-flex items-center gap-1.5"><Icon name="edit" size={16} />{t('inv.d_find_edit')}</button>}
          </div>
        </div>
      </div>

      {/* 3. 이용할 지시약: 배운 지시약 중 하나 */}
      <div role="radiogroup" aria-labelledby="d-ind">
        <SectionLabel id="d-ind" icon="indicator" n="3" label={t('inv.d_ind')} help={t('inv.d_ind_help')} />
        <div className="mt-2.5 flex flex-wrap gap-2">
          {LEARNED_INDICATORS.map((k) => {
            const on = d.indicator === k;
            return (
              <button key={k} role="radio" aria-checked={on} onClick={() => setD((x) => ({ ...x, indicator: k, kind: 'learned' }))}
                className={`inline-flex items-center gap-2.5 min-h-14 px-5 rounded-2xl border-2 text-[1.0625rem] font-extrabold ${on ? 'border-[#0066D6] bg-[#EAF3FF] text-ink' : 'border-line bg-white text-ink-2'}`}>
                <span className={`w-5 h-5 rounded-full ${on ? 'border-[6px] border-[#0066D6] bg-white' : 'border-2 border-[#B8C4D6]'}`} aria-hidden />
                {t(`inv.ind_names.${k}`)}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. 색 변화 표: 산성 용액일 때 / 염기성 용액일 때 → 교과서 규칙과 대조 */}
      <div role="group" aria-labelledby="d-colors">
        <SectionLabel id="d-colors" icon="colors" n="4" label={t('inv.d_colors')} help={t('inv.d_colors_help')} />
        <div className="mt-2.5 rounded-2xl border-2 border-line overflow-hidden">
          {[0, 1].map((i) => {
            const r = d.colors[i] || { color: '' };
            const row = t(i === 0 ? 'inv.d_acid_row' : 'inv.d_base_row');
            return (
              <div key={i} className={`border-t first:border-t-0 border-line px-3 sm:px-4 py-3 ${bad.includes(i) ? 'bg-[#FFF8EC]' : 'bg-white'}`}>
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr] gap-2 items-center">
                  <span className="text-[1.0625rem] font-extrabold text-ink">{row}</span>
                  <button onClick={() => setPickFor(pickFor === i ? -1 : i)} aria-expanded={pickFor === i} aria-label={`${row}: ${r.color ? t(`inv.colors.${r.color}`) : t('inv.d_pick')}`}
                    className={`min-h-12 px-3.5 rounded-xl border-2 text-left text-[1.0625rem] ${r.color ? (bad.includes(i) ? 'border-[#F59E0B] bg-white' : 'border-[#B9D7FA] bg-white') : 'border-dashed border-line text-muted font-bold'}`}>
                    {r.color ? <ColorChip color={r.color} /> : t('inv.d_pick')}
                  </button>
                </div>
                {pickFor === i && (
                  <div className="mt-2.5 flex flex-wrap gap-2" role="radiogroup" aria-label={row}>
                    {PALETTE.map(([c]) => (
                      <button key={c} role="radio" aria-checked={r.color === c} onClick={() => { setRow(i, { what: RULE_ROWS[i], color: c }); setPickFor(-1); }}
                        className={`min-h-11 px-3 rounded-xl border-2 text-[0.9375rem] ${r.color === c ? 'border-accent bg-[#EAF3FF]' : 'border-line bg-white'}`}>
                        <ColorChip color={c} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-2 min-h-6" role="status">
          {!d.indicator ? (
            <p className="text-[0.9375rem] font-bold text-muted">{t('inv.d_need_ind')}</p>
          ) : bad.length ? (
            <p className="flex flex-wrap items-center gap-2 text-[0.9375rem] font-bold text-[#B45309]">
              {t('inv.d_rule_bad', { row: bad.map((i) => t(i === 0 ? 'inv.d_acid_row' : 'inv.d_base_row')).join(', ') })}
              <button type="button" onClick={toLab} className="inline-flex items-center gap-1.5 min-h-11 px-3 rounded-xl bg-white border-2 border-[#B9D7FA] text-[#0062CC] font-extrabold"><Icon name="flask" size={16} />{t('inv.go_lab')}</button>
            </p>
          ) : d.colors[0].color && d.colors[1].color ? (
            <p className="flex items-center gap-1.5 text-[0.9375rem] font-bold text-[#1E6E47]"><Icon name="check" size={16} />{t('inv.d_rule_ok')}</p>
          ) : null}
        </div>
      </div>

      <NoteField id="d-judge" icon="find" n="5" label={t('inv.d_judge')} help={t('inv.d_judge_help')} placeholder={t('inv.d_judge_ph')} value={d.judge} onChange={set('judge')} max={100} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">
        {/* 6. 쓰는 방법 1~3단계 */}
        <div role="group" aria-labelledby="d-how">
          <SectionLabel id="d-how" icon="steps" n="6" label={t('inv.d_how')} help={t('inv.d_how_help')} />
          <ol className="mt-2.5 space-y-2">
            {d.how.map((v, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="w-9 h-9 rounded-full bg-[#0066D6] text-white font-black flex items-center justify-center shrink-0" aria-hidden>{i + 1}</span>
                <input value={v} maxLength={60} onChange={(e) => setHow(i, e.target.value)} aria-label={t('inv.d_how_n', { n: i + 1 })} placeholder={t('inv.d_how_ph')[i]}
                  className="flex-1 min-w-0 min-h-14 px-4 rounded-2xl border-2 border-line bg-white text-[1.0625rem] text-ink placeholder:text-[#9AA8BD] focus:outline-none focus:border-accent focus:ring-4 focus:ring-accent/15" />
              </li>
            ))}
          </ol>
        </div>
        <NoteField id="d-caution" icon="caution" n="7" label={t('inv.d_caution')} help={t('inv.d_caution_help')} placeholder={t('inv.d_caution_ph')} value={d.caution} onChange={set('caution')} max={100} />
      </div>

      {/* 설계한 대상 확인: 산성·염기성을 예상하고 '내가 궁금한 용액은?'으로 확인 (가상실험실과 같은 상자) */}
      <section aria-labelledby="inv-cur-title" className="rounded-3xl border border-[#B9D7FA] bg-[#F4F9FF] p-4 md:p-5">
        <h2 id="inv-cur-title" className="text-[1.25rem] font-black text-ink">🔎 {t('inv.curious_title')}</h2>
        <p className="mt-1 mb-4 text-[0.9375rem] font-bold text-muted break-keep">{t('inv.curious_sub')}</p>
        <CuriousBox />
      </section>

      {/* 심화(선택): 생김새·스케치 · 누가 어디에서 · 주는 도움 */}
      <details className="rounded-3xl border border-line bg-[#F7FAFE] p-4 md:p-5" open={hasAdv}>
        <summary className="cursor-pointer text-[1.125rem] font-black text-ink">
          <span className="inline-flex items-center h-7 px-2.5 mr-2 rounded-lg bg-[#F1ECFF] text-[#5333B5] text-[0.8125rem] font-extrabold align-middle">{t('inv.adv_tag')}</span>
          {t('inv.adv_title')}
        </summary>
        <p className="mt-1 text-[0.9375rem] font-bold text-muted break-keep">{t('inv.adv_sub')}</p>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">
          <NoteField id="d-look" icon="shape" label={t('inv.d_look')} help={t('inv.d_look_help')} placeholder={t('inv.d_look_ph')} value={d.look} onChange={set('look')} rows={4} max={200}
            before={<LookChips text={d.look} />} extra={<SketchPanel record={record} onRecord={onRecord} look={d.look} setLook={set('look')} />} />
          <div className="space-y-6">
            <NoteField id="d-who" icon="who" label={t('inv.d_who')} help={t('inv.d_who_help')} placeholder={t('inv.d_who_ph')} value={d.who} onChange={set('who')} max={80} />
            <NoteField id="d-help" icon="help" label={t('inv.d_help')} help={t('inv.d_help_help')} placeholder={t('inv.d_help_ph')} value={d.help} onChange={set('help')} max={100} />
            {oldRows.length > 0 && (
              <div>
                <p className="text-[0.9375rem] font-extrabold text-muted">{t('inv.d_old_colors')}</p>
                <ul className="mt-1.5 space-y-1.5">{oldRows.map((r, i) => <li key={i} className="flex flex-wrap items-center gap-2 rounded-xl bg-white border border-[#E3EAF3] px-3 py-1.5"><span className="font-bold">{r.what}</span><span aria-hidden className="text-muted">→</span><ColorChip color={r.color} /></li>)}</ul>
              </div>
            )}
          </div>
        </div>
      </details>

      {/* 설계 확인받기: 과냥이 박사가 산성·염기성 판단이 맞는지 질문으로만 짚어 줌 */}
      <section className="rounded-3xl bg-[#F7F4FF] border border-[#E2D9FB] p-4 md:p-5" aria-live="polite">
        <div className="flex flex-wrap items-center gap-3">
          <DocFace mood={busy ? 'think' : check && !check.questions.length ? 'praise' : 'think'} className="w-14 h-14" />
          <div className="flex-1 min-w-[12rem]">
            <p className="text-[1.0625rem] font-black text-ink">{t('inv.check_head')}</p>
            <p className="text-[0.9375rem] font-bold text-muted">{missing.length ? t('inv.design_left', { n: missing.length }) : t('inv.design_done')}</p>
          </div>
          <PrimaryButton onClick={askCheck} disabled={busy} className="!text-[1.0625rem] !px-6">{busy ? t('inv.checking') : t('inv.check')}</PrimaryButton>
        </div>
        {reason && check && <p className="mt-3 rounded-xl bg-[#FFF6DB] px-3.5 py-2 text-[0.875rem] font-bold text-[#7A5600]" role="note">{reason} · {t('inv.ai_basic')}</p>}
        {check && (
          <div className="mt-3">
            {check.questions.length ? (
              <ul className="space-y-2">
                {check.questions.map((q, i) => (
                  <li key={i} className="flex gap-3 rounded-2xl bg-white border border-[#E2D9FB] px-4 py-3">
                    <span className="w-7 h-7 rounded-full bg-[#6C4BD6] text-white text-sm font-black flex items-center justify-center shrink-0" aria-hidden>?</span>
                    <p className="text-[1.0625rem] leading-[1.7] text-ink">{q}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl bg-white border border-[#B5E2CB] px-4 py-3 text-[1.0625rem] font-bold text-[#1E6E47] flex items-center gap-2"><Icon name="check" size={18} />{check.praise}</p>
            )}
          </div>
        )}
        {error && <p className="mt-3 rounded-xl bg-red-50 text-red-800 font-bold px-4 py-3" role="alert">{error}</p>}
      </section>

      {missing.length === 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#F4F7FB] px-4 py-3">
          <InvIcon name="tile-board" className="w-10 h-10" />
          <p className="flex-1 min-w-[12rem] text-[1rem] font-bold text-ink break-keep" role="status">{record.shared ? t('inv.shared_now') : t('inv.share_design_hint')}</p>
          {record.shared ? (
            <button onClick={() => shareDesign(false)} className="min-h-12 px-5 rounded-2xl border-2 border-line bg-white text-[1rem] font-extrabold text-ink">{t('inv.share_off')}</button>
          ) : (
            <button onClick={() => shareDesign(true)} className="min-h-12 px-5 rounded-2xl border-2 border-accent bg-white text-[1rem] font-extrabold text-[#0062CC]">{t('inv.share_design_on')}</button>
          )}
        </div>
      )}
      {shareMsg && <p className="rounded-xl bg-red-50 text-red-800 font-bold px-4 py-3" role="alert">{shareMsg}</p>}

      <div className="pt-5 border-t border-line flex justify-end">
        <PrimaryButton onClick={next} disabled={missing.length > 0}>{t('inv.go_next_adv')} <Icon name="arrow" size={20} /></PrimaryButton>
      </div>
    </div>
  );
}
