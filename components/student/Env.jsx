'use client';

import { useEffect, useState } from 'react';
import { api, storageGet, storageSet, youtubeId } from '@/lib/client';
import { logActivity, stamp } from '@/lib/content';
import { ENV_CARDS, ENV_VIDEOS, countSources, envCard } from '@/lib/envCards';
import { PageHeader } from '@/components/ui';
import { useStudent } from './StudentContext';
import { hasVideo } from './common';
import { shrink } from './invent/CanvaStep';
import TimeMachine from './env/TimeMachine';
import CardNews from './env/CardNews';

// 조사 4칸 (실험관찰 16쪽): 피해 정도 · 피해 원인 · 계속되면 예상되는 결과 · 해결 방법 (+ 출처)
const RESEARCH = ['case', 'cause', 'property', 'impact', 'solution'];
const REQUIRED = ['card', 'known', ...RESEARCH, 'source'];
// 출처 한 줄마다 만든 곳이 공공기관·전문 기관인지 확인 (이 기기에만 기억, 활동지 칸은 바꾸지 않음)
const CHECKS = ['org'];
function SourceCheck({ text, storeKey }) {
  const { t } = useStudent();
  const lines = String(text || '').split('\n').map((l) => l.trim()).filter((l) => l.length >= 2).slice(0, 6);
  const [checked, setChecked] = useState(() => {
    try {
      return JSON.parse(storageGet(storeKey) || '{}') || {};
    } catch {
      return {};
    }
  });
  if (!lines.length) return null;
  const toggle = (line, k) => {
    const cur = checked[line] || [];
    const next = { ...checked, [line]: cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k] };
    setChecked(next);
    storageSet(storeKey, JSON.stringify(next));
  };
  const done = lines.filter((l) => CHECKS.every((k) => (checked[l] || []).includes(k))).length;
  return (
    <div className="mt-2 rounded-2xl border border-line bg-[#F7FAFE] p-3">
      <p className="text-sm font-black text-ink">✅ {t('env_check_title')} <span className="ml-1 text-xs font-extrabold text-muted">{t('env_check_n', { n: done, total: lines.length })}</span></p>
      <ul className="mt-2 space-y-2">
        {lines.map((l) => (
          <li key={l} className="rounded-xl bg-white border border-line px-3 py-2">
            <p className="text-sm font-bold text-ink break-all">{l}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label={`${t('env_check_title')}: ${l}`}>
              {CHECKS.map((k) => {
                const on = (checked[l] || []).includes(k);
                return (
                  <button key={k} type="button" aria-pressed={on} onClick={() => toggle(l, k)}
                    className={`min-h-9 px-2.5 rounded-lg border-2 text-xs font-extrabold ${on ? 'border-[#39A672] bg-[#E9F7EF] text-[#1E6E47]' : 'border-line bg-white text-ink-2 hover:border-[#B9D7FA]'}`}>
                    {on ? `✓ ${t('env_check.on')}` : t(`env_check.${k}`)}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// 조사 시작 전 과냥이 주의: 믿기 어려운 자료(블로그 · 누구나 고치는 사전 · AI 답) vs 찾아야 할 자료
function SourceWarning() {
  const { t } = useStudent();
  const w = t('env_warn');
  return (
    <div className="relative mb-5 rounded-3xl border-2 border-[#F7C873] bg-[#FFF8EB] p-4 md:p-5 overflow-hidden" role="note" aria-label={w.say}>
      <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-stretch">
        <div className="shrink-0 flex sm:flex-col items-center gap-3 sm:w-36">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/cat/pose-point.webp" alt="" aria-hidden className="w-20 sm:w-28 h-auto" />
          <p className="relative rounded-2xl bg-white border-2 border-[#F7C873] px-3 py-2 text-[0.9375rem] font-black text-[#8A4B00] leading-snug break-keep">{w.say}</p>
        </div>
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-2.5 w-full">
          {w.items.map((x) => (
            <div key={x.name} className="relative rounded-2xl bg-white border border-[#F3D9A8] px-3.5 py-3 pr-12">
              <p className="font-black text-ink"><span aria-hidden>{x.icon} </span>{x.name}</p>
              <p className="text-sm text-ink-2 mt-0.5 break-keep">{x.why}</p>
              <span className="absolute right-3 top-3 w-8 h-8 rounded-full bg-[#FDE2E1] text-[#C2410C] font-black flex items-center justify-center" aria-hidden>✕</span>
            </div>
          ))}
          <div className="relative rounded-2xl bg-[#E9F7EF] border border-[#B5E2CB] px-3.5 py-3 pr-12">
            <p className="font-black text-[#1E6E47]"><span aria-hidden>{w.ok.icon} </span>{w.ok.name}</p>
            <p className="text-sm text-[#1E6E47] mt-0.5 break-keep">{w.ok.why}</p>
            <span className="absolute right-3 top-3 w-8 h-8 rounded-full bg-[#39A672] text-white font-black flex items-center justify-center" aria-hidden>✓</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// 영상 이름: 유튜브의 실제 제목 (가져오지 못하면 기본 이름)
function VideoTitle({ id, fallback }) {
  const [title, setTitle] = useState('');
  useEffect(() => {
    if (!id) return undefined;
    let live = true;
    api(`/api/student/video-title?id=${id}`).then((r) => live && r.success && r.title && setTitle(r.title));
    return () => { live = false; };
  }, [id]);
  return title || fallback;
}

const NUM = 'inline-flex w-8 h-8 mr-2 rounded-full bg-accent text-white text-base font-black items-center justify-center align-middle';

function emptySheet() {
  return { card: '', topic: 'acidRain', known: '', case: '', cause: '', property: '', impact: '', solution: '', source: '', learned: '' };
}

// 활동 F: 환경 산성화 조사 (지도서 10차시 · 실험관찰 16~17쪽)
// ① 피해 사례 카드 고르기 → ② 알고 있는 것 → ③ 스마트 기기로 조사(5칸(관련된 산·염기의 성질 포함) + 출처, 산성화 타임머신) → ④ 생각 나누기 → (심화) 만들고 나누기
export default function Env() {
  const { t, user, settings, updateProgress, goTab } = useStudent();
  const key = `acidbase_env_${user.studentId}`;
  const [sheet, setSheet] = useState(() => {
    try {
      return { ...emptySheet(), ...(JSON.parse(storageGet(key) || 'null') || {}) };
    } catch {
      return emptySheet();
    }
  });
  const [hasLocal] = useState(() => !!storageGet(key));
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);
  const card = envCard(sheet.card);
  const links = (card && settings.envLinks && settings.envLinks[card.topic]) || [];
  const [tmPick, setTmPick] = useState('');
  const tmCard = tmPick || sheet.card || ENV_CARDS[0].id;
  const padlet = settings.padletUrl || '';

  // 공유보드: 저장한 활동지가 있어야 올릴 수 있음 (공개 여부 · 카드뉴스 그림은 서버 기록 기준)
  const [board, setBoard] = useState({ saved: false, shared: false, image: '' });
  const [boardMsg, setBoardMsg] = useState(null);
  const [boardBusy, setBoardBusy] = useState(false);

  // 이 기기에 쓰던 활동지가 없으면 제출했던 활동지를 불러옴
  useEffect(() => {
    api('/api/student/env').then((r) => {
      if (!r.success || !r.data) return;
      const { shared, image, hidden, ...rest } = r.data;
      if (!hasLocal) setSheet((s) => ({ ...s, ...rest }));
      setBoard({ saved: true, shared: shared === true, image: image || '' });
    });
  }, [hasLocal]);

  async function share(on) {
    if (boardBusy) return;
    setBoardBusy(true);
    const r = await api('/api/student/env/share', { method: 'POST', body: { shared: on } });
    setBoardBusy(false);
    if (!r.success) return setBoardMsg({ type: 'error', text: r.message || '' });
    setBoard((b) => ({ ...b, shared: r.shared }));
    setBoardMsg({ type: 'ok', text: r.message });
  }

  async function pickImage(file) {
    if (!file) return;
    if (!/^image\/(png|jpeg)$/.test(file.type)) return setBoardMsg({ type: 'error', text: t('inv.upload_type') });
    setBoardBusy(true);
    setBoardMsg({ type: 'info', text: t('inv.uploading') });
    try {
      const image = await shrink(file);
      const r = await api('/api/student/env/image', { method: 'POST', body: { image } });
      if (!r.success) setBoardMsg({ type: 'error', text: r.message || '' });
      else {
        setBoard((b) => ({ ...b, image: r.link }));
        setBoardMsg({ type: 'ok', text: t('inv.upload_ok') });
      }
    } catch {
      setBoardMsg({ type: 'error', text: t('inv.upload_big') });
    }
    setBoardBusy(false);
  }

  useEffect(() => {
    storageSet(key, JSON.stringify(sheet));
  }, [key, sheet]);

  const set = (k, v) => {
    setSheet((s) => ({ ...s, [k]: String(v).slice(0, 2000) }));
    setMsg(null);
  };
  const srcN = countSources(sheet.source);
  const missing = REQUIRED.filter((k) => (k === 'card' ? !card : k === 'source' ? srcN < 1 : String(sheet[k] || '').trim().length < 2));
  const pickCard = (id) => {
    setSheet((s) => ({ ...s, card: id, topic: envCard(id).topic }));
    setTmPick(id);
  };

  async function save() {
    if (saving) return;
    if (missing.length) return setMsg({ type: 'error', text: `${t('env_missing')}: ${missing.map((k) => t(`env_field.${k}`)).join(', ')}` });
    setSaving(true);
    setMsg({ type: 'info', text: t('report_submitting') });
    const r = await api('/api/student/env', { method: 'POST', body: { sheet } });
    setSaving(false);
    if (r.success) {
      const at = stamp();
      updateProgress((p) => {
        p.env.saved = true;
        logActivity(p, 'env', sheet.topic, at);
      });
      setBoard((b) => ({ ...b, saved: true }));
      setMsg({ type: 'ok', text: '✅ ' + r.message });
    } else {
      setMsg({ type: 'error', text: '❌ ' + (r.message || t('rf_failed')) });
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <PageHeader pose="clipboard" title={t('nav_env')} desc={t('env_desc')} />

      {/* 1. 피해 사례 카드 고르기 (실험관찰 71쪽 카드 6장) */}
      <section>
        <h3 className="font-display font-black text-[22px] text-ink mb-1"><span className={NUM}>1</span>{t('env_pick')}</h3>
        <p className="text-sm text-muted mb-3">{t('env_pick_hint')}</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3" role="radiogroup" aria-label={t('env_pick')}>
          {ENV_CARDS.map((c) => {
            const on = sheet.card === c.id;
            return (
              <button key={c.id} role="radio" aria-checked={on} onClick={() => pickCard(c.id)}
                className={`rounded-3xl overflow-hidden text-left bg-white border-2 transition-all ${on ? 'border-accent shadow-[0_10px_24px_rgba(0,118,242,0.18)]' : 'border-line hover:-translate-y-0.5'}`}>
                <span className="relative block aspect-[4/3] bg-sky" aria-hidden>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/env-tm/${c.id}-1.webp`} alt="" className="w-full h-full object-cover" style={{ objectPosition: c.focus || 'center' }} loading="lazy" />
                  {on && <span className="absolute top-3 right-3 w-8 h-8 rounded-full bg-accent text-white font-black flex items-center justify-center">✓</span>}
                </span>
                <span className="block px-4 py-3">
                  <span className="block font-display font-black text-lg text-ink">{t(`env_cards.${c.id}`)}</span>
                  <span className="block text-xs text-muted font-bold mt-0.5">{t(`env_topic.${c.topic}.name`)}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 산성화 타임머신: 카드를 고르지 않아도 6장 모두 볼 수 있음 (내 카드만 예상을 쓴 뒤 '계속되면' 열림) */}
      <section aria-labelledby="tm-all-title" className="card-pop p-5 md:p-6">
        <h3 id="tm-all-title" className="font-display font-black text-[22px] text-ink mb-4">⏳ {t('tm.all_title')}</h3>
        <div className="grid md:grid-cols-[22rem_1fr] gap-5 items-start">
          <TimeMachine key={tmCard} card={tmCard} unlocked hideTitle />
          <div role="radiogroup" aria-label={t('tm.pick')} className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {ENV_CARDS.map((c) => {
              const on = tmCard === c.id;
              return (
                <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => setTmPick(c.id)}
                  className={`rounded-2xl overflow-hidden text-left bg-white border-2 ${on ? 'border-accent ring-4 ring-accent/15' : 'border-line hover:border-[#B9D7FA]'}`}>
                  <span className="relative block aspect-[4/3] bg-sky" aria-hidden>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/env-tm/${c.id}-1.webp`} alt="" className="w-full h-full object-cover" style={{ objectPosition: c.focus || 'center' }} loading="lazy" />
                    {sheet.card === c.id && <span className="absolute left-2 top-2 rounded-lg bg-accent text-white text-xs font-black px-2 py-0.5">{t('tm.mine')}</span>}
                  </span>
                  <span className="block px-3 py-2 text-sm font-black text-ink">{t(`env_cards.${c.id}`)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {card && (
        <>
          {/* 2. 알고 있는 것 (조사 전 내 생각) */}
          <section className="card-pop p-5 md:p-6">
            <label className="block">
              <span className="font-display font-black text-[22px] text-ink"><span className={NUM}>2</span>{t('env_field.known')} <span className="text-red-600" aria-hidden>*</span></span>
              <span className="block text-sm text-muted mt-1 mb-2">{t('env_field_hint.known', { card: t(`env_cards.${card.id}`) })}</span>
              <textarea value={sheet.known} onChange={(e) => set('known', e.target.value)} rows={3} aria-required="true"
                className="w-full p-3 rounded-2xl border-2 border-line focus:outline-none focus:border-accent notebook-paper" />
            </label>
          </section>

          {/* 3. 스마트 기기로 조사하기: 조사표 4칸 + 출처 · 오른쪽에 자료 */}
          <div className="relative rounded-[28px] bg-[#EAF3FF] border border-line p-3 md:p-4 pt-8 md:pt-9">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 w-28 h-8 rounded-xl bg-[#9CB3D1] border-4 border-[#7F98BA]" aria-hidden />
            <div className="bg-white rounded-3xl p-5 md:p-6 shadow-[var(--shadow-1)]">
              <h3 className="font-display font-black text-[22px] text-ink mb-1"><span className={NUM}>3</span>{t('env_sheet')} — <span className="text-accent">{t(`env_cards.${card.id}`)}</span></h3>
              <p className="text-sm text-muted mb-4">{t('env_sheet_hint')}</p>
              {/* 조사 전에 먼저 보는 영상: 카드 영상(산성비 · 해양 산성화) + 선생님이 설정에 넣은 영상 — 조사표보다 위에 두어 먼저 보게 함, 그림을 누르면 유튜브 */}
              <div className="rounded-3xl border border-line bg-[#F7FAFE] p-4 mb-5">
                <p className="font-black text-ink">🎬 {t('env_video_title')}</p>
                <ul className="mt-2 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    { key: card.video, id: ENV_VIDEOS[card.video].id },
                    ...(hasVideo(settings, 'env') ? [{ key: 'teacher', id: youtubeId(settings.videos.env), url: settings.videos.env }] : []),
                  ].filter((v, i, all) => !v.id || all.findIndex((x) => x.id === v.id) === i).map((v) => (
                    <li key={v.key}>
                      <a href={v.id ? `https://www.youtube.com/watch?v=${v.id}` : v.url} target="_blank" rel="noopener noreferrer"
                        className="group relative block rounded-2xl overflow-hidden border-2 border-white shadow-[var(--shadow-1)] bg-[#0B2A5B]">
                        {v.id ? (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" className="w-full aspect-video object-cover" />
                            <span className="absolute inset-x-0 top-0 aspect-video flex items-center justify-center" aria-hidden>
                              <span className="w-14 h-10 rounded-xl bg-[#FF0033] flex items-center justify-center group-hover:scale-110 transition-transform">
                                <span className="ml-1 w-0 h-0 border-y-[9px] border-y-transparent border-l-[15px] border-l-white" />
                              </span>
                            </span>
                          </>
                        ) : <span className="block py-6 text-center text-4xl" aria-hidden>▶️</span>}
                        <span className="block bg-white px-3 py-2 text-sm font-extrabold text-ink"><VideoTitle id={v.id} fallback={t(`env_video_name.${v.key}`)} /><span className="sr-only"> ({t('new_tab')})</span></span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <SourceWarning />
              <div className="grid lg:grid-cols-[1fr_20rem] gap-5 items-start">
                <div className="space-y-4">
                  {RESEARCH.map((k) => (
                    <label key={k} className="block">
                      <span className="font-extrabold text-ink">{t(`env_field.${k}`)} <span className="text-red-600" aria-hidden>*</span></span>
                      <span className="block text-xs text-muted mb-1">{t(`env_field_hint.${k}`)}</span>
                      <textarea id={`env-${k}`} value={sheet[k]} onChange={(e) => set(k, e.target.value)} rows={3} aria-required="true"
                        className={`w-full p-3 rounded-2xl border-2 focus:outline-none focus:border-accent notebook-paper border-line`} />
                    </label>
                  ))}
                  <label className="block">
                    <span className="font-extrabold text-ink">{t('env_field.source')} <span className="text-red-600" aria-hidden>*</span></span>
                    <span id="env-src-hint" className="block text-xs text-muted mb-1">{t('env_field_hint.source')}</span>
                    <textarea value={sheet.source} onChange={(e) => set('source', e.target.value)} rows={3} aria-required="true" aria-describedby="env-src-hint"
                      className="w-full p-3 rounded-2xl border-2 border-line focus:outline-none focus:border-accent notebook-paper" />
                  </label>
                  <SourceCheck text={sheet.source} storeKey={`acidbase_env_check_${user.studentId}`} />
                </div>
                <div className="space-y-4 lg:sticky lg:top-24">
                  {/* 직접 찾기: 자료 주소는 주지 않음 (선생님이 설정에서 넣은 자료만 보임) */}
                  <div className="rounded-3xl border border-line bg-white p-4">
                    <p className="font-black text-ink">🔎 {t('env_find_title')}</p>
                    <ul className="mt-2 space-y-1.5 text-sm text-ink-2 list-disc pl-5">
                      {t('env_find_tips').map((x) => <li key={x}>{x}</li>)}
                    </ul>
                    {links.length > 0 && (
                      <>
                        <p className="mt-3 text-sm font-black text-ink">{t('env_res_title')}</p>
                        <ul className="mt-1.5 space-y-2">
                          {links.map((l) => (
                            <li key={l.url}>
                              <a href={l.url} target="_blank" rel="noopener noreferrer" className="block p-3 rounded-2xl bg-white border border-line hover:border-accent text-sm font-bold text-ink">
                                🔗 {l.title || l.url}<span className="sr-only">({t('new_tab')})</span>
                              </a>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4. 생각 나누기: 조사 전 내 생각과 비교해 새롭게 알게 된 것 */}
          <section className="card-pop p-5 md:p-6">
            <h3 className="font-display font-black text-[22px] text-ink mb-3"><span className={NUM}>4</span>{t('env_field.learned')}</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-paper border-2 border-dashed border-line p-4">
                <p className="text-sm font-extrabold text-muted">{t('env_before')}</p>
                <p className="mt-1 text-ink whitespace-pre-wrap break-words">{sheet.known || '-'}</p>
              </div>
              <label className="block">
                <span className="block text-sm text-muted mb-1">{t('env_field_hint.learned')}</span>
                <textarea value={sheet.learned} onChange={(e) => set('learned', e.target.value)} rows={4}
                  className="w-full p-3 rounded-2xl border-2 border-line focus:outline-none focus:border-accent notebook-paper" />
              </label>
            </div>
            <div className="mt-4 flex flex-wrap gap-3 items-center">
              <button onClick={save} disabled={saving} className="btn-candy px-6 py-3 text-lg text-white bg-accent disabled:opacity-60">{saving ? t('report_submitting') : t('env_save')}</button>
              {msg && <p role="status" className={`font-bold ${msg.type === 'error' ? 'text-red-700' : msg.type === 'ok' ? 'text-[#1E7A4E]' : 'text-accent'}`}>{msg.text}</p>}
            </div>
          </section>
        </>
      )}

      {/* 5. 카드뉴스로 나누기: 조사표 내용으로 6장이 자동으로 만들어짐 (사진은 한 장: 표지와 피해 정도에 함께 들어감) */}
      <section>
        <h3 className="font-display font-black text-[22px] text-ink mb-1"><span className={NUM}>5</span>{t('cn.heading')}</h3>
        <p className="text-sm text-muted mb-3">{t('cn.hint')}</p>
        {!card ? (
          <p className="rounded-2xl bg-paper border-2 border-dashed border-line p-4 text-ink-2">{t('cn.need_card')}</p>
        ) : (
          <div className="grid lg:grid-cols-[1fr_22rem] gap-5 items-start">
            <CardNews sheet={sheet} card={card} photo={board.image} name={user.studentName} />
            <div className="space-y-4">
              {/* 피해 사례 사진 한 장 */}
              <div className="rounded-3xl p-5 bg-[#FFF1E0] border border-[#F6D7AE]">
                <p className="font-display font-black text-xl text-[#8A4B00]">📷 {t('cn.photo_title')}</p>
                <p className="text-sm text-ink-2 mt-1">{board.saved ? t('cn.photo_tip') : t('cn.photo_need')}</p>
                <div className="mt-3 flex items-center gap-3">
                  <span className="w-20 h-20 rounded-2xl bg-white border-2 border-dashed border-[#F6D7AE] overflow-hidden flex items-center justify-center shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {board.image ? <img src={board.image} alt={t('cn.photo_title')} className="w-full h-full object-cover" /> : <span className="text-2xl" aria-hidden>🖼️</span>}
                  </span>
                  <div className="min-w-0">
                    <input type="file" id="env-img" accept="image/png,image/jpeg" className="sr-only" disabled={!board.saved || boardBusy} onChange={(e) => { pickImage(e.target.files[0]); e.target.value = ''; }} />
                    <label htmlFor="env-img" className={`inline-flex items-center min-h-11 px-4 rounded-xl bg-white border-2 border-[#F6D7AE] font-extrabold text-ink ${board.saved ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}>{board.image ? t('inv.change_image') : t('cn.photo_up')}</label>
                    <p className="text-xs text-muted mt-1">{t('cn.photo_src')}</p>
                  </div>
                </div>
              </div>
              {/* 우리 반 공유보드에 올리기 */}
              <div className="rounded-3xl p-5 bg-white border border-line">
                <p className="font-display font-black text-xl text-ink">🧡 {t('env_board_title')}</p>
                <p className="text-sm text-ink-2 mt-1">{board.saved ? t('cn.board_tip') : t('env_board_need')}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {board.shared ? (
                    <>
                      <span className="inline-flex items-center min-h-11 px-4 rounded-xl bg-[#E6F6EE] text-[#1E6E47] font-extrabold">✓ {t('env_board_on')}</span>
                      <button onClick={() => goTab('board')} className="min-h-11 px-4 rounded-xl bg-[#B45309] text-white font-extrabold">{t('env_board_see')}</button>
                      <button onClick={() => share(false)} disabled={boardBusy} className="min-h-11 px-4 rounded-xl border-2 border-line bg-white font-bold text-ink-2">{t('env_board_off')}</button>
                    </>
                  ) : (
                    <button onClick={() => share(true)} disabled={!board.saved || boardBusy} className="btn-candy px-5 py-3 text-white bg-[#B45309] disabled:opacity-50">🧡 {t('env_board_btn')}</button>
                  )}
                </div>
                {boardMsg && <p role="status" className={`mt-2 text-sm font-bold ${boardMsg.type === 'error' ? 'text-red-700' : boardMsg.type === 'ok' ? 'text-[#1E7A4E]' : 'text-accent'}`}>{boardMsg.text}</p>}
              </div>
              {/* 심화(선택): 캔바로 더 꾸미기 */}
              <a href={settings.envCanvaUrl || 'https://www.canva.com/'} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-2xl px-4 py-3 bg-[#F0EBFF] border border-[#DDD3FB] font-extrabold text-[#5E3BC6]">
                🎨 {t('cn.canva_more')}<span className="ml-auto inline-flex items-center h-7 px-2.5 rounded-lg bg-white text-[0.8125rem]">{t('inv.adv_tag')}</span><span className="sr-only">({t('new_tab')})</span>
              </a>
            </div>
          </div>
        )}
        {/* 파들렛: 선생님이 주소를 넣었을 때만 */}
        {padlet && (
          <div className="mt-4 rounded-3xl p-5 bg-[#E3F7F1] border border-[#C4ECDF]">
            <p className="font-display font-black text-xl text-[#1E7A4E]">📌 {t('env_padlet_btn')}</p>
            <a href={padlet} target="_blank" rel="noopener noreferrer" className="btn-candy mt-3 inline-flex px-5 py-3 text-white bg-[#2E9B67]">
              📌 {t('env_padlet_btn')} <span className="sr-only">({t('new_tab')})</span>↗
            </a>
            <p className="text-xs text-muted mt-2">{t('env_padlet_tip')}</p>
          </div>
        )}
      </section>
    </div>
  );
}
