'use client';

import { useState } from 'react';
import { api } from '@/lib/client';
import { Icon } from '@/components/ui';
import { useStudent } from '../StudentContext';
import { RULE_ROWS } from '@/lib/inventRules';
import { ColorChip, fillDesign } from './DesignStep';
import { InvIcon, KindBadge, PrimaryButton } from './parts';

// 카드 한 칸: 머리글(아이콘 + 굵은 이름)과 내용을 칸마다 상자로 나눔
function Row({ icon, label, children, wide }) {
  return (
    <section className={`rounded-2xl border border-[#DCE6F5] bg-[#F8FBFF] overflow-hidden ${wide ? 'md:col-span-2' : ''}`}>
      <h3 className="flex items-center gap-2 px-4 py-2.5 bg-white border-b border-[#DCE6F5] text-[1rem] font-black text-ink">
        <InvIcon name={icon} className="w-7 h-7" />{label}
      </h3>
      <div className="px-4 py-3 text-[1.0625rem] leading-[1.7] text-ink break-words">{children}</div>
    </section>
  );
}

// 한 칸 안의 작은 항목 (예: 내 생각 → 확인할 것 / 이용할 지시약)
function Sub({ label, children }) {
  return (
    <div className="[&+&]:mt-2.5 [&+&]:pt-2.5 [&+&]:border-t [&+&]:border-dashed [&+&]:border-[#DCE6F5]">
      <p className="text-[0.875rem] font-extrabold text-[#0062CC]">{label}</p>
      <p>{children}</p>
    </div>
  );
}

// 발명 카드 한 장 (공유보드 자세히 보기에서도 씀). showAi: 본인·선생님만 AI 피드백을 봄
export function InventionCard({ record, showAi = false, owner }) {
  const { t } = useStudent();
  const d = fillDesign(record.design);
  const notes = (record.history || []).filter((h) => !h.type);
  const last = notes[notes.length - 1];
  return (
    <article className="rounded-3xl border border-line bg-white overflow-hidden shadow-[var(--shadow-1)]">
      <div className="bg-[#EEF3FA] flex items-center justify-center">
        {record.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={record.image} alt={d.name} className="w-full max-h-[26rem] object-contain bg-white" />
        ) : (
          <InvIcon name="image" className="w-16 h-16 my-12 opacity-60" />
        )}
      </div>
      <div className="p-5 md:p-6 space-y-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">{d.kind && <KindBadge kind={d.kind} />}{owner && <span className="text-[0.9375rem] font-bold text-muted">{owner}</span>}</div>
          <h2 className="mt-1.5 text-[1.75rem] font-black text-ink leading-tight break-keep">{d.name}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <Row icon="problem" label={t('inv.f_problem')}>{record.note.problem}</Row>
          <Row icon="find" label={t('inv.card_thought')}>
            <Sub label={t('inv.card_find_lbl')}>{record.note.find}</Sub>
            <Sub label={t('inv.card_ind_lbl')}>{record.note.indicator}</Sub>
          </Row>
          {d.indicator && <Row icon="indicator" label={t('inv.d_ind')}>{t(`inv.ind_names.${d.indicator}`)}</Row>}
          <Row icon="colors" label={t('inv.d_colors')}>
            <ul className="space-y-1.5">
              {d.colors.map((r, i) => (r.what || r.color) && (
                <li key={i} className="flex flex-wrap items-center gap-2 rounded-xl bg-white border border-[#E3EAF3] px-3 py-1.5">
                  <span className="font-bold">{i < 2 && r.what === RULE_ROWS[i] ? t(i === 0 ? 'inv.d_acid_row' : 'inv.d_base_row') : r.what}</span><span aria-hidden className="text-muted">→</span><ColorChip color={r.color} />
                </li>
              ))}
            </ul>
          </Row>
          {d.judge && <Row icon="find" label={t('inv.d_judge')}>{d.judge}</Row>}
          <Row icon="steps" label={t('inv.d_how')}>
            <ol className="space-y-0.5">{d.how.filter(Boolean).map((s, i) => <li key={i}><b className="text-[#0062CC] mr-1">{i + 1}.</b>{s}</li>)}</ol>
          </Row>
          <Row icon="caution" label={t('inv.d_caution')}>{d.caution}</Row>
          {d.look && <Row icon="shape" label={t('inv.d_look')}>{d.look}</Row>}
          {d.who && <Row icon="who" label={t('inv.d_who')}>{d.who}</Row>}
          {d.help && <Row icon="help" label={t('inv.d_help')}>{d.help}</Row>}
        </div>
        {showAi && last && last.feedback && (
          <div className="rounded-2xl bg-[#F7F4FF] border border-[#E2D9FB] p-4">
            <p className="text-[0.9375rem] font-extrabold text-[#5333B5] flex items-center gap-2"><InvIcon name="ai" className="w-7 h-7" />{t('inv.card_ai')} <span className="text-muted font-bold">· {t('inv.card_ai_private')}</span></p>
            <p className="mt-1 text-[1rem] leading-[1.7] text-ink-2">{last.feedback.find.text} {last.feedback.indicator.text}</p>
          </div>
        )}
      </div>
    </article>
  );
}

// 6단계: 내 발명 카드 (언제든 고칠 수 있고, 고치면 공유보드에도 바로 반영)
export default function CardStep({ record, onRecord, onEdit }) {
  const { t, user } = useStudent();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function share(on) {
    setBusy(true);
    setMsg('');
    const r = await api('/api/student/invent/share', { method: 'POST', body: { shared: on } });
    setBusy(false);
    if (!r.success) return setMsg(r.message || '');
    onRecord((x) => ({ ...x, shared: r.shared }));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#F4F7FB] px-4 py-3">
        <InvIcon name="tile-board" className="w-10 h-10" />
        <p className="flex-1 min-w-[12rem] text-[1.0625rem] font-bold text-ink" role="status">{record.shared ? t('inv.shared_now') : t('inv.share_hint')}</p>
        {record.shared ? (
          <button onClick={() => share(false)} disabled={busy} className="min-h-14 px-5 rounded-2xl border-2 border-line bg-white text-[1.0625rem] font-extrabold text-ink">{t('inv.share_off')}</button>
        ) : (
          <PrimaryButton onClick={() => share(true)} disabled={busy}>{t('inv.share_on')}</PrimaryButton>
        )}
      </div>
      {msg && <p className="rounded-xl bg-red-50 text-red-800 font-bold px-4 py-3" role="alert">{msg}</p>}
      <InventionCard record={record} showAi owner={user.studentName} />
      <div className="flex flex-wrap gap-2 justify-end">
        <button onClick={() => onEdit(1)} className="min-h-12 px-4 rounded-xl border-2 border-line bg-white font-extrabold text-ink inline-flex items-center gap-2"><Icon name="edit" size={18} />{t('inv.edit_note')}</button>
        <button onClick={() => onEdit(2)} className="min-h-12 px-4 rounded-xl border-2 border-line bg-white font-extrabold text-ink inline-flex items-center gap-2"><Icon name="edit" size={18} />{t('inv.edit_design')}</button>
        <button onClick={() => onEdit(3)} className="min-h-12 px-4 rounded-xl border-2 border-line bg-white font-extrabold text-ink inline-flex items-center gap-2"><Icon name="edit" size={18} />{t('inv.edit_image')}</button>
      </div>
    </div>
  );
}
