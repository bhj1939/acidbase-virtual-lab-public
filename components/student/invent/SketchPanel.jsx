'use client';

import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/client';
import { Icon } from '@/components/ui';
import { useStudent } from '../StudentContext';
import { shrink } from './CanvaStep';

// 생김새를 글로 쓰기 어려울 때: 사진으로 올리거나 화면에 직접 그린 스케치
// - 스케치는 본인·선생님만 봄 (공유보드에는 안 나옴), 캔바에서 참고 이미지로 씀
// - 과냥이 박사는 스케치를 보고 '생김새' 묘사 후보만 제안 (학생이 골라서 고쳐 씀)
const PEN = ['#0B2A5B', '#E03131', '#F76707', '#F5C400', '#2F9E44', '#1C7ED6', '#7048E8', '#8B5E34'];
const W = 640;
const H = 420;

function Pad({ onSave, busy }) {
  const { t } = useStudent();
  const ref = useRef(null);
  const strokes = useRef([]);
  const cur = useRef(null);
  const [color, setColor] = useState(PEN[0]);
  const [size, setSize] = useState(6);
  const [eraser, setEraser] = useState(false);
  const [count, setCount] = useState(0);

  function redraw() {
    const g = ref.current.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, W, H);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    strokes.current.forEach((s) => {
      g.strokeStyle = s.color;
      g.lineWidth = s.size;
      g.beginPath();
      s.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      if (s.pts.length === 1) g.lineTo(s.pts[0][0] + 0.1, s.pts[0][1]);
      g.stroke();
    });
  }
  useEffect(() => {
    redraw();
  }, []);

  const pos = (e) => {
    const r = ref.current.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  };
  function down(e) {
    e.preventDefault();
    ref.current.setPointerCapture(e.pointerId);
    cur.current = { color: eraser ? '#ffffff' : color, size: eraser ? size * 3 : size, pts: [pos(e)] };
    strokes.current.push(cur.current);
    redraw();
  }
  function move(e) {
    if (!cur.current) return;
    cur.current.pts.push(pos(e));
    redraw();
  }
  function up() {
    if (cur.current) setCount((n) => n + 1);
    cur.current = null;
  }
  function undo() {
    strokes.current.pop();
    setCount((n) => Math.max(0, n - 1));
    redraw();
  }
  function clear() {
    strokes.current = [];
    setCount(0);
    redraw();
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label={t('inv.sk_tools')}>
        {PEN.map((c, i) => (
          <button key={c} type="button" onClick={() => { setColor(c); setEraser(false); }} aria-pressed={!eraser && color === c} aria-label={t('inv.sk_colors')[i]}
            className={`w-9 h-9 rounded-full border-2 ${!eraser && color === c ? 'border-ink ring-2 ring-offset-1 ring-ink' : 'border-white shadow'}`} style={{ background: c }} />
        ))}
        <span className="w-px h-7 bg-line mx-1" aria-hidden />
        {[3, 6, 12].map((s) => (
          <button key={s} type="button" onClick={() => setSize(s)} aria-pressed={size === s} aria-label={t('inv.sk_size', { n: s })}
            className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center ${size === s ? 'border-[#0066D6] bg-[#EAF3FF]' : 'border-line bg-white'}`}>
            <span className="rounded-full bg-ink" style={{ width: s + 2, height: s + 2 }} />
          </button>
        ))}
        <button type="button" onClick={() => setEraser((v) => !v)} aria-pressed={eraser} className={`min-h-10 px-3 rounded-xl border-2 text-sm font-extrabold ${eraser ? 'border-[#0066D6] bg-[#EAF3FF] text-[#0062CC]' : 'border-line bg-white text-ink'}`}>{t('inv.sk_eraser')}</button>
        <button type="button" onClick={undo} disabled={!count} className="min-h-10 px-3 rounded-xl border-2 border-line bg-white text-sm font-extrabold text-ink disabled:opacity-40">{t('inv.sk_undo')}</button>
        <button type="button" onClick={clear} disabled={!count} className="min-h-10 px-3 rounded-xl border-2 border-line bg-white text-sm font-extrabold text-ink disabled:opacity-40">{t('inv.sk_clear')}</button>
      </div>
      <canvas ref={ref} width={W} height={H} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        className="w-full aspect-[640/420] rounded-2xl border-2 border-dashed border-[#B9D7FA] bg-white touch-none cursor-crosshair" aria-label={t('inv.sk_canvas')} role="img" />
      <button type="button" onClick={() => onSave(ref.current.toDataURL('image/jpeg', 0.85))} disabled={!count || busy}
        className="min-h-12 px-5 rounded-2xl bg-[#0066D6] text-white font-black disabled:bg-[#C9D3E1]">{t('inv.sk_save_draw')}</button>
    </div>
  );
}

export default function SketchPanel({ record, onRecord, look, setLook }) {
  const { t, lang } = useStudent();
  const [mode, setMode] = useState(null); // photo | draw
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [sug, setSug] = useState(null);
  const sketch = record.sketch || '';

  async function save(dataUrl) {
    setBusy(true);
    setMsg(null);
    const r = await api('/api/student/invent/sketch', { method: 'POST', body: { image: dataUrl } });
    setBusy(false);
    if (!r.success) return setMsg({ err: true, text: r.message || '' });
    onRecord((x) => ({ ...x, sketch: r.link }));
    setMode(null);
    setSug(null);
    setMsg({ text: t('inv.sk_saved') });
  }

  async function pick(file) {
    if (!file) return;
    if (!/^image\/(png|jpeg)$/.test(file.type)) return setMsg({ err: true, text: t('inv.upload_type') });
    try {
      save(await shrink(file));
    } catch {
      setMsg({ err: true, text: t('inv.upload_big') });
    }
  }

  async function describe() {
    setBusy(true);
    setMsg(null);
    const r = await api('/api/student/invent/sketch/describe', { method: 'POST', body: { lang } });
    setBusy(false);
    if (!r.success) return setMsg({ err: true, text: r.message || '' });
    setSug(r.suggestion);
  }

  return (
    <div className="mt-3 rounded-2xl border-2 border-[#D6CBFA] bg-[#FBFAFF] p-3.5">
      <p className="font-black text-ink">✏️ {t('inv.sk_title')}</p>
      <p className="text-[0.9375rem] font-medium text-ink-2 break-keep">{t('inv.sk_help')}</p>

      {sketch && !mode && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={sketch} alt={t('inv.sk_mine')} className="w-40 h-auto rounded-xl border border-line bg-white" />
          <button type="button" onClick={describe} disabled={busy} className="min-h-12 px-4 rounded-2xl bg-[#5333B5] text-white font-black disabled:opacity-60">
            🔍 {busy ? t('inv.asking') : t('inv.sk_describe')}
          </button>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <input type="file" id="sk-file" accept="image/png,image/jpeg" capture="environment" className="sr-only" onChange={(e) => { pick(e.target.files[0]); e.target.value = ''; }} />
        <label htmlFor="sk-file" className="inline-flex items-center gap-1.5 min-h-11 px-4 rounded-xl border-2 border-[#D6CBFA] bg-white font-extrabold text-ink cursor-pointer">📷 {t('inv.sk_photo')}</label>
        <button type="button" onClick={() => setMode(mode === 'draw' ? null : 'draw')} aria-expanded={mode === 'draw'} className="inline-flex items-center gap-1.5 min-h-11 px-4 rounded-xl border-2 border-[#D6CBFA] bg-white font-extrabold text-ink">✏️ {t('inv.sk_draw')}</button>
      </div>
      {mode === 'draw' && <div className="mt-3"><Pad onSave={save} busy={busy} /></div>}

      {msg && <p className={`mt-2 text-sm font-bold ${msg.err ? 'text-red-700' : 'text-[#1E6E47]'}`} role="status">{msg.text}</p>}

      {sug && (
        <div className="mt-3 rounded-2xl bg-white border border-[#D6CBFA] p-3.5" aria-live="polite">
          <p className="text-sm font-black text-[#5333B5]">{t('inv.sk_sug_title')}</p>
          {sug.look ? <p className="mt-1 text-[1.0625rem] text-ink break-keep">{sug.look}</p> : null}
          {sug.tip && <p className="mt-1 text-[0.9375rem] font-bold text-ink-2 break-keep">{sug.tip}</p>}
          {sug.missing.length > 0 && <p className="mt-1 text-[0.9375rem] font-bold text-[#8A4B00] break-keep">{t('inv.sk_missing', { list: sug.missing.map((m) => t(`inv.look_f.${m}`)).join(', ') })}</p>}
          {sug.look && (
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => setLook(sug.look.slice(0, 200))} className="min-h-11 px-4 rounded-xl bg-[#5333B5] text-white font-extrabold">{look.trim() ? t('inv.sk_replace') : t('inv.sk_use')}</button>
              {look.trim() && <button type="button" onClick={() => setLook(`${look.trim()} ${sug.look}`.slice(0, 200))} className="min-h-11 px-4 rounded-xl border-2 border-[#D6CBFA] bg-white font-extrabold text-ink">{t('inv.sk_append')}</button>}
              <span className="self-center text-sm font-bold text-muted"><Icon name="edit" size={14} /> {t('inv.sk_edit_after')}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
