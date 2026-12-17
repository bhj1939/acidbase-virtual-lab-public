'use client';

import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/client';
import { Icon } from '@/components/ui';
import { useStudent } from '../StudentContext';
import { missingDesign, fillDesign } from './DesignStep';
import { InvIcon, PrimaryButton } from './parts';

// 그림을 화면에서 줄여 data URL로 (시트 칸에 나눠 저장할 수 있는 크기까지)
const MAX_CHARS = 45000 * 8; // 환경 조사 카드뉴스 그림도 같은 크기로 줄임
export function shrink(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      let size = 1100;
      let q = 0.85;
      for (let i = 0; i < 8; i++) {
        const scale = Math.min(1, size / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        const g = c.getContext('2d');
        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        const data = c.toDataURL('image/jpeg', q);
        if (data.length - 23 <= MAX_CHARS) return resolve(data);
        size = Math.round(size * 0.85);
        q = Math.max(0.6, q - 0.05);
      }
      reject(new Error('too big'));
    };
    img.onerror = () => reject(new Error('bad image'));
    img.src = url;
  });
}

// 5단계: 캔바 AI 프롬프트 → 캔바에서 그림 만들기 → 완성한 그림 올리기
export default function CanvaStep({ record, onRecord, onNext }) {
  const { t, settings } = useStudent();
  const design = fillDesign(record.design);
  const ready = missingDesign(design).length === 0;
  const [prompt, setPrompt] = useState(record.finalPrompt || record.prompt || '');
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState('');
  const [copied, setCopied] = useState(false);
  const [upload, setUpload] = useState({ state: 'idle', msg: '' });
  const [drag, setDrag] = useState(false);
  const fileRef = useRef(null);
  const timer = useRef(null);
  const canva = settings.canvaUrl || '';

  // 학생이 고친 프롬프트는 잠시 뒤 저장
  useEffect(() => {
    if (!prompt || prompt === (record.finalPrompt || record.prompt)) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      api('/api/student/invent/prompt', { method: 'PUT', body: { prompt } }).then((r) => r.success && onRecord((x) => ({ ...x, finalPrompt: prompt })));
    }, 1200);
    return () => clearTimeout(timer.current);
  }, [prompt, record.finalPrompt, record.prompt, onRecord]);

  async function make() {
    if (!ready || busy) return;
    setBusy(true);
    const r = await api('/api/student/invent/prompt', { method: 'POST', body: { design } });
    setBusy(false);
    if (!r.success) return setReason(r.message || '');
    setPrompt(r.prompt);
    setReason(r.reason || '');
    onRecord((x) => ({ ...x, prompt: r.prompt, finalPrompt: r.prompt }));
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = prompt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function pick(file) {
    if (!file) return;
    if (!/^image\/(png|jpeg)$/.test(file.type)) return setUpload({ state: 'error', msg: t('inv.upload_type') });
    setUpload({ state: 'busy', msg: t('inv.uploading') });
    try {
      const image = await shrink(file);
      const r = await api('/api/student/invent/image', { method: 'POST', body: { image } });
      if (!r.success) return setUpload({ state: 'error', msg: r.message || '' });
      onRecord((x) => ({ ...x, image: r.link }));
      setUpload({ state: 'ok', msg: t('inv.upload_ok') });
    } catch {
      setUpload({ state: 'error', msg: t('inv.upload_big') });
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-6 items-start">
      <div className="space-y-5">
        <ol className="space-y-3 text-[1.0625rem] font-bold text-ink">
          {[['ai', t('inv.c_step1')], ['canva', t('inv.c_step2')], ['upload', t('inv.c_step3')]].map(([ic, label], i) => (
            <li key={ic} className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-[#0066D6] text-white text-[0.9375rem] font-black flex items-center justify-center shrink-0" aria-hidden>{i + 1}</span>
              <InvIcon name={ic} className="w-9 h-9" />
              <span className="break-keep">{label}</span>
            </li>
          ))}
        </ol>

        {!ready && <p className="rounded-2xl bg-[#FFF6DB] px-4 py-3 font-bold text-[#7A5600]" role="note">{t('inv.need_design')}</p>}
        <PrimaryButton onClick={make} disabled={!ready || busy} className="w-full sm:w-auto">
          <InvIcon name="ai" className="w-7 h-7" />{busy ? t('inv.making') : prompt ? t('inv.make_again') : t('inv.make_prompt')}
        </PrimaryButton>
        {reason && <p className="rounded-xl bg-[#FFF6DB] px-3.5 py-2 text-[0.875rem] font-bold text-[#7A5600]" role="note">{reason} · {t('inv.ai_basic')}</p>}

        {prompt && (
          <div className="rounded-2xl border-2 border-line bg-white focus-within:border-accent">
            <label htmlFor="inv-prompt" className="block px-4 pt-3 text-[0.875rem] font-extrabold text-muted">{t('inv.prompt_label')}</label>
            <textarea id="inv-prompt" rows={6} value={prompt} maxLength={800} onChange={(e) => setPrompt(e.target.value)} aria-describedby="inv-prompt-tip" className="block w-full resize-none bg-transparent px-4 py-2 text-[1.0625rem] leading-[1.7] text-ink focus:outline-none" />
            {/* 프롬프트 문해력: 자세히 묘사할수록 AI가 정확하게 그림 */}
            <div id="inv-prompt-tip" className="mx-3 mb-3 rounded-xl bg-[#F1ECFF] px-3.5 py-2.5">
              <p className="flex items-start gap-2 text-[0.9375rem] font-bold text-[#5333B5] break-keep"><InvIcon name="canva" className="w-6 h-6 mt-0.5" />{t('inv.prompt_tip')}</p>
              <ul className="mt-1.5 flex flex-wrap gap-1.5 pl-8">
                {t('inv.prompt_tip_tags').map((x) => <li key={x} className="px-2.5 py-1 rounded-lg bg-white text-[0.875rem] font-extrabold text-ink-2">{x}</li>)}
              </ul>
            </div>
            <div className="flex flex-wrap gap-2 px-3 pb-3">
              <button onClick={copy} className="min-h-12 px-4 rounded-xl border-2 border-line text-[1rem] font-extrabold text-ink inline-flex items-center gap-2" aria-live="polite">
                <Icon name={copied ? 'check' : 'notebook'} size={18} />{copied ? t('inv.copied') : t('inv.copy')}
              </button>
              {canva ? (
                <a href={canva} target="_blank" rel="noopener noreferrer" className="min-h-12 px-4 rounded-xl bg-[#6C4BD6] text-white text-[1rem] font-extrabold inline-flex items-center gap-2">
                  {t('inv.open_canva')} <span aria-hidden>↗</span><span className="sr-only">({t('new_tab')})</span>
                </a>
              ) : (
                <span className="min-h-12 px-4 rounded-xl bg-[#F4F7FB] text-muted text-[0.9375rem] font-bold inline-flex items-center">{t('inv.canva_none')}</span>
              )}
            </div>
          </div>
        )}
        {/* 내 스케치를 캔바의 참고 이미지로 */}
        {record.sketch && (
          <div className="rounded-2xl border-2 border-[#D6CBFA] bg-[#FBFAFF] p-4">
            <p className="font-black text-ink">✏️ {t('inv.sk_canva_title')}</p>
            <div className="mt-2 flex flex-wrap items-start gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={record.sketch} alt={t('inv.sk_mine')} className="w-32 h-auto rounded-xl border border-line bg-white" />
              <ol className="flex-1 min-w-[12rem] space-y-1.5 text-[0.9375rem] font-bold text-ink-2 break-keep">
                {t('inv.sk_canva_steps').map((x, i) => <li key={x}><span className="inline-flex w-6 h-6 mr-1.5 rounded-full bg-[#5333B5] text-white text-xs font-black items-center justify-center">{i + 1}</span>{x}</li>)}
              </ol>
            </div>
            <a href={record.sketch} download="my-sketch.jpg" className="mt-3 inline-flex items-center gap-2 min-h-11 px-4 rounded-xl bg-[#5333B5] text-white font-extrabold">⬇️ {t('inv.sk_download')}</a>
          </div>
        )}
        <p className="text-[0.9375rem] font-bold text-muted leading-relaxed break-keep">{t('inv.canva_tip')}</p>
      </div>

      <div className="space-y-4">
        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
          className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${drag ? 'border-accent bg-[#EAF3FF]' : 'border-[#B9D7FA] bg-[#F5F9FF]'}`}
        >
          {record.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={record.image} alt={t('inv.my_image')} className="mx-auto max-h-72 rounded-xl object-contain bg-white" />
          ) : (
            <InvIcon name="upload" className="w-16 h-16 mx-auto" />
          )}
          <p className="mt-3 text-[1.125rem] font-black text-ink">{record.image ? t('inv.change_image') : t('inv.upload')}</p>
          <p className="text-[0.9375rem] font-bold text-muted">{t('inv.upload_help')}</p>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg" className="sr-only" id="inv-file" onChange={(e) => { pick(e.target.files[0]); e.target.value = ''; }} />
          <label htmlFor="inv-file" className="mt-3 inline-flex items-center justify-center min-h-12 px-5 rounded-xl bg-white border-2 border-[#B9D7FA] text-[#0062CC] font-extrabold cursor-pointer">{t('inv.pick_file')}</label>
          {upload.msg && <p className={`mt-3 font-bold ${upload.state === 'error' ? 'text-red-700' : upload.state === 'ok' ? 'text-[#1E6E47]' : 'text-[#0062CC]'}`} role="status">{upload.msg}</p>}
        </div>
        <PrimaryButton onClick={onNext} className="w-full">{t(record.image ? 'inv.finish_card' : 'inv.skip_canva')} <Icon name="arrow" size={20} /></PrimaryButton>
      </div>
    </div>
  );
}
