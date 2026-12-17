'use client';

import { envCard } from '@/lib/envCards';
import CardNews from '../env/CardNews';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/client';
import { Icon, Modal } from '@/components/ui';
import { useStudent } from '../StudentContext';
import BoardComments from './BoardComments';
import { InventionCard } from './CardStep';
import { fillDesign } from './DesignStep';
import { DocCat, InvIcon, PrimaryButton } from './parts';

const STICKERS = [['idea', 'st-idea'], ['useful', 'st-useful'], ['try', 'st-try']];

// 발명 카드 단계 표시: 그림(심화)까지 만든 카드는 '완성 발명품', 설계 카드만 올린 것은 '설계 카드'
function StageBadge({ card, className = '' }) {
  const { t } = useStudent();
  const done = Boolean(card.image);
  return (
    <span className={`inline-flex items-center h-7 px-2.5 rounded-lg text-[0.8125rem] font-extrabold ${done ? 'bg-[#0066D6] text-white' : 'bg-white text-[#5333B5] border-2 border-dashed border-[#9B87E0]'} ${className}`}>
      {done ? t('inv.stage_done') : t('inv.stage_design')}
    </span>
  );
}
const TOPIC_PHOTO = { acidRain: 'acidrain', ocean: 'coral', soil: 'soil' };

// 환경 조사 카드 자세히 보기: 활동지 내용 그대로
function EnvDetail({ card }) {
  const { t } = useStudent();
  const d = card.sheet;
  const ec = envCard(d.card);
  // 새 형식(실험관찰 카드)은 카드뉴스 6장으로 보여 줌
  if (ec) return <CardNews sheet={d} card={ec} photo={card.image} name={card.name} />;
  return (
    <div className="rounded-3xl border border-line bg-white overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={card.image || (d.card ? `/env-tm/${d.card}-1.webp` : `/photos/${TOPIC_PHOTO[d.topic] || 'acidrain'}.webp`)} alt={card.image ? t('env_board_img') : ''} className="w-full max-h-80 object-contain bg-[#EEF3FA]" />
      <div className="p-5 space-y-3">
        <p className="flex flex-wrap items-center gap-2">
          {d.card && <span className="inline-flex items-center h-7 px-2.5 rounded-lg bg-[#EAF3FF] text-[#0062CC] ring-1 ring-[#B9D7FA] text-[0.8125rem] font-extrabold">{t(`env_cards.${d.card}`)}</span>}
          <span className="text-[0.9375rem] font-bold text-muted">{card.name}</span>
        </p>
        <dl className="grid sm:grid-cols-2 gap-3">
          {['case', 'cause', 'property', 'impact', 'solution', 'learned', 'source'].filter((k) => d[k]).map((k) => (
            <div key={k} className={`rounded-2xl bg-[#F4F7FB] p-3 ${k === 'source' ? 'sm:col-span-2' : ''}`}>
              <dt className="text-[0.875rem] font-extrabold text-muted">{t(`env_field.${k}`)}</dt>
              <dd className="mt-0.5 text-[1rem] text-ink whitespace-pre-line break-words">{d[k]}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

// 칭찬 스티커 버튼: 아이콘 + 글자 + 수 (색만으로 구분하지 않음)
function StickerButtons({ card, onPraise, busy }) {
  const { t } = useStudent();
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={t('inv.st_group')}>
      {STICKERS.map(([k, ic]) => {
        const on = Boolean(card.mine[k]);
        const disabled = card.isMine || on || busy;
        return (
          <button key={k} onClick={() => onPraise(card, k)} disabled={disabled} aria-pressed={on}
            className={`inline-flex items-center gap-2 min-h-14 px-4 rounded-2xl border-2 text-[1rem] font-extrabold transition-colors ${on ? 'border-accent bg-[#EAF3FF] text-[#0062CC]' : 'border-line bg-white text-ink hover:border-accent'} disabled:cursor-not-allowed ${card.isMine ? 'opacity-70' : ''}`}>
            <InvIcon name={ic} className="w-8 h-8" />{t(`inv.st.${k}`)}
            <span className="min-w-7 h-7 px-1.5 rounded-full bg-[#F4F7FB] text-ink text-[0.9375rem] font-black inline-flex items-center justify-center">{card.stickers[k]}</span>
            {on && <Icon name="check" size={16} />}
          </button>
        );
      })}
    </div>
  );
}

export default function InventBoard() {
  const { t, goTab } = useStudent();
  const [type, setType] = useState('invent'); // invent: 발명연구소 · env: 환경 조사
  const [data, setData] = useState(null);
  const [sort, setSort] = useState('new');
  const [open, setOpen] = useState(null); // 자세히 보는 카드 주인
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(() => {
    api(`/api/student/invent/board${type === 'env' ? '?board=env' : ''}`).then((r) => setData(r.success ? r : { cards: [], closed: false }));
  }, [type]);
  function switchType(next) {
    if (next === type) return;
    setData(null);
    setType(next);
    setOpen(null);
    setMsg('');
  }
  useEffect(() => {
    load();
  }, [load]);

  const cards = useMemo(() => {
    const list = [...(data?.cards || [])];
    const total = (c) => c.stickers.idea + c.stickers.useful + c.stickers.try;
    return [...list].sort((a, b) => (sort === 'praise' ? total(b) - total(a) || String(b.savedAt).localeCompare(String(a.savedAt)) : String(b.savedAt).localeCompare(String(a.savedAt))));
  }, [data, sort]);

  async function praise(card, stype) {
    if (card.isMine || card.mine[stype] || busy) return;
    setBusy(true);
    setMsg('');
    const r = await api('/api/student/invent/praise', { method: 'POST', body: { owner: card.owner, type: stype, board: type } });
    setBusy(false);
    if (!r.success) return setMsg(r.message || '');
    // 화면에 바로 반영
    setData((d) => ({ ...d, cards: d.cards.map((c) => (c.owner === card.owner ? { ...c, stickers: { ...c.stickers, [stype]: c.stickers[stype] + 1 }, mine: { ...c.mine, [stype]: true } } : c)) }));
  }

  const detail = open && (data?.cards || []).find((c) => c.owner === open);

  return (
    <div className="rounded-[28px] bg-white/95 border border-line shadow-[var(--shadow-2)] p-5 md:p-7">
      <div className="flex flex-wrap items-center gap-4">
        <InvIcon name="tile-board" className="w-14 h-14" />
        <div className="flex-1 min-w-[12rem]">
          <h1 className="text-[1.75rem] md:text-[2rem] font-black text-ink leading-tight">{t('inv.board')}</h1>
          <p className="text-[1.0625rem] text-ink-2 font-medium break-keep">{t('inv.board_sub')}</p>
        </div>
        {data && !data.closed && data.cards.length > 0 && (
          <label className="inline-flex items-center gap-2 min-h-12 px-4 rounded-xl border-2 border-line text-[1rem] font-extrabold text-ink">
            {t('inv.sort')}
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="min-h-11 bg-transparent text-[#0062CC] font-extrabold focus:outline-none" aria-label={t('inv.sort')}>
              <option value="new">{t('inv.sort_new')}</option>
              <option value="praise">{t('inv.sort_praise')}</option>
            </select>
          </label>
        )}
      </div>

      {/* 공유보드 종류: 발명연구소 / 환경 조사 (따로 저장 · 따로 보기) */}
      <div className="mt-5 inline-flex rounded-2xl bg-[#F4F7FB] p-1.5 gap-1" role="tablist" aria-label={t('inv.board_tabs')}>
        {[['invent', t('inv.board_tab_invent')], ['env', t('inv.board_tab_env')]].map(([k, label]) => (
          <button key={k} role="tab" aria-selected={type === k} onClick={() => switchType(k)}
            className={`min-h-12 px-5 rounded-xl text-[1.0625rem] font-black transition-colors ${type === k ? 'bg-white text-ink shadow-[var(--shadow-1)]' : 'text-ink-2 hover:text-ink'}`}>{label}</button>
        ))}
      </div>

      {!data && <p className="mt-6 text-muted font-bold" role="status">…</p>}

      {data && data.closed && (
        <div className="mt-6 rounded-3xl border-2 border-dashed border-line p-8 flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
          <DocCat mood="think" className="w-40 h-auto" />
          <p className="text-[1.375rem] font-black text-ink break-keep">{t('inv.board_closed')}</p>
        </div>
      )}

      {data && !data.closed && data.cards.length === 0 && (
        <div className="mt-6 rounded-3xl border-2 border-dashed border-line p-6 md:p-10 flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
          <DocCat mood="praise" className="w-48 md:w-56 h-auto" />
          <div className="flex-1">
            <p className="text-[1.75rem] font-black text-ink break-keep">{type === 'env' ? t('inv.board_env_empty') : t('inv.board_empty')}</p>
            <p className="mt-1 text-[1.0625rem] font-medium text-ink-2 break-keep">{type === 'env' ? t('inv.board_env_empty_sub') : t('inv.board_empty_sub')}</p>
            <PrimaryButton onClick={() => goTab(type === 'env' ? 'env' : 'invent')} className="mt-5">{type === 'env' ? t('inv.board_env_go') : t('inv.title')}</PrimaryButton>
          </div>
        </div>
      )}

      {data && !data.closed && data.cards.length > 0 && (
        <>
          {msg && <p className="mt-3 rounded-xl bg-red-50 text-red-800 font-bold px-4 py-3" role="alert">{msg}</p>}
          {cards.length === 0 ? (
            <p className="mt-6 text-[1.0625rem] font-bold text-muted">{t('inv.board_none_kind')}</p>
          ) : (
            <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {cards.map((c) => {
                const d = type === 'env' ? null : fillDesign(c.design);
                return (
                  <li key={c.owner}>
                    <button onClick={() => setOpen(c.owner)} className={`w-full text-left rounded-2xl bg-white overflow-hidden shadow-[var(--shadow-1)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-2)] transition-all ${type !== 'env' && !c.image ? 'border-2 border-dashed border-[#B9A8EC]' : 'border border-line'}`}>
                      <span className="relative block aspect-[4/3] bg-[#EEF3FA]">
                        {type !== 'env' && <StageBadge card={c} className="absolute top-2 left-2 z-10" />}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {c.image ? <img src={c.image} alt="" className="w-full h-full object-cover" loading="lazy" />
                          : type === 'env' // eslint-disable-next-line @next/next/no-img-element
                            ? <img style={{ objectPosition: (envCard(c.sheet.card) || {}).focus || 'center' }} src={c.sheet.card ? `/env-tm/${c.sheet.card}-1.webp` : `/photos/${TOPIC_PHOTO[c.sheet.topic] || 'acidrain'}.webp`} alt="" className="w-full h-full object-cover opacity-80" loading="lazy" />
                            : <InvIcon name="image" className="w-12 h-12 m-auto mt-16 opacity-60" />}
                      </span>
                      <span className="block p-4">
                        {type === 'env' ? (
                          <>
                            <span className="block text-[1.125rem] font-black text-ink leading-snug break-keep line-clamp-2">{c.sheet.card ? t(`env_cards.${c.sheet.card}`) : c.sheet.case}</span>
                          </>
                        ) : (
                          <>
                            <span className="block text-[1.25rem] font-black text-ink leading-tight break-keep">{d.name}</span>
                          </>
                        )}
                        <span className="block text-[0.9375rem] font-bold text-muted">{c.name}{c.isMine && ` · ${t('inv.mine')}`}</span>
                        <span className="mt-3 flex gap-1.5">
                          {STICKERS.map(([k, ic]) => (
                            <span key={k} className="inline-flex items-center gap-1 h-9 px-2 rounded-lg bg-[#F4F7FB] text-[0.875rem] font-extrabold text-ink">
                              <InvIcon name={ic} className="w-6 h-6" /><span className="sr-only">{t(`inv.st.${k}`)}</span>{c.stickers[k]}
                            </span>
                          ))}
                          {data.comments && (
                            <span className="inline-flex items-center gap-1 h-9 px-2 rounded-lg bg-[#F4F7FB] text-[0.875rem] font-extrabold text-ink">
                              <span aria-hidden>💬</span><span className="sr-only">{t('inv.cm.count', { n: c.comments || 0 })}</span><span aria-hidden>{c.comments || 0}</span>
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <Modal open={Boolean(detail)} onClose={() => setOpen(null)} label={detail ? (type === 'env' ? t(`env_topic.${detail.sheet.topic}.name`) : fillDesign(detail.design).name) : ''} wide>
        {detail && (
          <div className="p-4 md:p-6 space-y-4">
            <div className="flex justify-end">
              <button onClick={() => setOpen(null)} className="w-11 h-11 rounded-full hover:bg-[#F4F7FB] flex items-center justify-center" aria-label={t('close')}><Icon name="x" /></button>
            </div>
            {type !== 'env' && <StageBadge card={detail} />}
            {type === 'env' ? <EnvDetail card={detail} /> : <InventionCard record={{ ...detail, history: [] }} owner={detail.name} />}
            <div className="rounded-2xl bg-[#F4F7FB] p-4">
              <p className="text-[1rem] font-extrabold text-ink mb-2">{detail.isMine ? t('inv.st_mine') : t('inv.st_give')}</p>
              <StickerButtons card={detail} onPraise={praise} busy={busy} />
            </div>
            {data.comments && (
              <BoardComments key={`${type}-${detail.owner}`} board={type} owner={detail.owner}
                onCount={(n) => setData((d) => ({ ...d, cards: d.cards.map((c) => (c.owner === detail.owner ? { ...c, comments: n } : c)) }))} />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
