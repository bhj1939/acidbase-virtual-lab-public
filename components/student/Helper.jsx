'use client';

import { useEffect, useRef, useState } from 'react';
import { api, storageGet } from '@/lib/client';
import { helperReply, recordLines } from '@/lib/content';
import Mascot from '@/components/Mascot';
import { useStudent } from './StudentContext';

// AI 과학 도우미: 우리 서버(/api/student/chat)를 거쳐 AI에게 질문 (API 키는 서버 환경 변수에만 있음)
// AI를 쓸 수 없거나 금지 용어가 걸러지면 교과서 기반 오프라인 답변으로 대체
export default function Helper({ open, setOpen }) {
  const { t, lang, tab, labExp, speakIf, progress, user } = useStudent();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [aiOn, setAiOn] = useState(null); // null: 확인 전, true/false: 실제로 AI에 연결되는지
  const [aiReason, setAiReason] = useState('');
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const activity = tab === 'lab' ? 'lab-' + labExp : tab;

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, thinking]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    api('/api/student/chat').then((r) => {
      if (!r.success) return;
      setAiOn(!!r.enabled);
      setAiReason(r.reason || '');
    });
  }, [open]);

  async function send(text) {
    const q = String(text || '').trim();
    if (!q || thinking) return;
    setInput('');
    const history = messages.slice(-10);
    setMessages((m) => [...m, { who: 'me', text: q }]);
    setThinking(true);
    // 학생이 실제로 관찰한 기록만 함께 보냄 (AI가 관찰하지 않은 결과를 지어내지 않도록)
    const records = recordLines((k) => t(k), progress.records).join('; ').slice(0, 800);
    let envCard = '';
    try {
      envCard = (JSON.parse(storageGet(`acidbase_env_${user.studentId}`) || '{}') || {}).card || '';
    } catch {}
    const r = await api('/api/student/chat', { method: 'POST', body: { message: q, history, activity, lang, records, envCard } });
    const isAi = !!(r.success && r.reply);
    // AI가 실패하면 까닭을 먼저 알려 주고 교과서 기반 답변을 보여 줌
    const why = [r.reason && `⚠️ ${r.reason}`, r.message].filter(Boolean).join('\n');
    const answer = isAi ? r.reply : (why ? why + '\n\n' : '') + helperReply(lang, q);
    if (!isAi && r.reason) { setAiOn(false); setAiReason(r.reason); }
    setThinking(false);
    setMessages((m) => [...m, { who: 'bot', text: answer, ai: isAi }]);
    speakIf(answer);
  }

  function contextHint() {
    const hint = t(`ai_hints.${activity}`);
    setMessages((m) => [...m, { who: 'me', text: t('ai_hint_q') }, { who: 'bot', text: typeof hint === 'string' && !hint.startsWith('ai_hints') ? hint : t('ai_hints.concept') }]);
  }

  // 과냥이 표정: 생각 중 → 궁금, 오류·기본 답변 → 걱정, 답변 → 기쁨/윙크
  const last = messages[messages.length - 1];
  const mood = thinking ? 'curious' : !last ? 'wave' : last.who === 'bot' ? (last.ai === false ? 'worried' : messages.length % 4 === 2 ? 'wink' : 'happy') : 'wow';

  return (
    <div className="no-print" data-no-tts>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="cat-launcher fixed bottom-3 right-3 md:bottom-5 md:right-5 z-40 flex items-center gap-1 pl-1 pr-1 md:pr-5 rounded-full bg-white text-ink border border-line shadow-[0_12px_32px_rgba(11,42,91,0.18)] hover:-translate-y-0.5 transition-transform"
          aria-label={t('ai_open')}
          title={t('ai_open')}
        >
          <span className="relative w-16 h-16 rounded-full bg-sky flex items-end justify-center overflow-hidden">
            <Mascot size={60} mood="happy" className="translate-y-1" />
          </span>
          <span className="hidden md:flex flex-col items-start leading-tight">
            <span className="text-[11px] font-bold text-accent">{t('ai_sub')}</span>
            <span className="text-base font-black">{t('ai_short')}</span>
          </span>
          <span className="absolute top-1 right-1 md:right-3 w-3 h-3 rounded-full bg-[#39A672] ring-2 ring-white" aria-hidden />
        </button>
      )}
      {open && (
        <div className="cat-pop fixed bottom-3 right-3 left-3 md:left-auto md:bottom-5 md:right-5 md:w-[26rem] z-40 bg-white rounded-[28px] shadow-[0_24px_60px_rgba(11,42,91,0.25)] overflow-hidden border border-line flex flex-col max-h-[calc(100dvh-1.5rem)]" role="dialog" aria-label={t('ai_title')}>
          <div className="relative bg-gradient-to-br from-[#0076F2] to-[#2C5BD9] px-4 pt-3 pb-3 flex justify-between items-end gap-2">
            <div className="flex items-end gap-3 min-w-0">
              <span className="w-[72px] h-[72px] -mb-1 rounded-2xl bg-white/95 flex items-end justify-center overflow-hidden shrink-0">
                <Mascot size={70} mood={mood === 'wave' ? 'happy' : mood} className="translate-y-1" />
              </span>
              <div className="min-w-0 pb-1">
                <h3 className="text-white text-xl font-black">{t('ai_title')}</h3>
                <p className="text-white/80 text-xs font-medium">{t('ai_sub')}</p>
                {aiOn !== null && (
                  <span title={aiReason || undefined} className={`inline-block mt-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full ${aiOn ? 'bg-[#DDF5EA] text-[#1E7A4E]' : 'bg-white/85 text-ink-2'}`}>
                    {aiOn ? t('ai_status_on') : t('ai_status_off')}
                  </span>
                )}
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="self-start text-white/90 hover:text-white text-3xl leading-none w-10 h-10 rounded-full hover:bg-white/15" aria-label={t('close')}>&times;</button>
          </div>
          <div ref={listRef} className="h-[46vh] max-h-[22rem] overflow-y-auto p-3 space-y-3 bg-[#F4F8FE] text-[15px]" aria-live="polite">
            {aiOn === false && aiReason && (
              <p className="rounded-2xl bg-[#FFF4CC] border border-[#F7E3A1] px-3 py-2 text-xs font-bold text-[#6B4E00]" role="note">⚠️ {aiReason}</p>
            )}
            {messages.length === 0 && (
              <div className="text-center text-muted py-3">
                <Mascot size={150} pose="wave" className="mx-auto" />
                <p className="font-black text-ink text-lg mt-1">{t('ai_hello')}</p>
                <p className="text-sm mt-1">{t('ai_examples')}</p>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`flex items-end gap-2 ${m.who === 'me' ? 'justify-end' : 'justify-start'}`}>
                {m.who === 'bot' && <Mascot size={34} mood={m.ai === false ? 'worried' : i % 4 === 1 ? 'wink' : 'happy'} className="shrink-0" />}
                <div className={m.who === 'me'
                  ? 'max-w-[80%] px-4 py-2.5 rounded-3xl bg-accent text-white rounded-br-md font-medium'
                  : 'max-w-[84%] px-4 py-2.5 rounded-3xl bg-white text-ink rounded-bl-md border border-line whitespace-pre-line'}
                >
                  {m.text}
                  {m.who === 'bot' && m.ai !== undefined && <span className="block mt-1 text-[11px] text-muted">{m.ai ? t('ai_badge_ai') : t('ai_badge_basic')}</span>}
                </div>
              </div>
            ))}
            {thinking && (
              <div className="flex items-end gap-2 justify-start">
                <Mascot size={34} mood="curious" className="shrink-0" />
                <div className="px-4 py-2.5 rounded-3xl bg-white text-muted rounded-bl-md border border-line animate-pulse">{t('ai_thinking')}</div>
              </div>
            )}
          </div>
          <div className="px-3 pt-2.5 flex flex-wrap gap-1.5 border-t border-line">
            <button onClick={contextHint} className="text-xs px-3 py-1.5 rounded-full bg-[#FFF4CC] text-[#7A5600] font-extrabold">{t('ai_hint_btn')}</button>
            {t('ai_quick').map((q) => (
              <button key={q} onClick={() => send(q)} className="text-xs px-3 py-1.5 rounded-full bg-sky text-accent font-bold">{q}</button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="p-3 flex gap-2">
            <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} placeholder={t('ai_placeholder')} className="flex-1 min-w-0 px-4 py-3 border border-line bg-[#F7FAFF] rounded-full text-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20" aria-label={t('ai_placeholder')} maxLength={500} />
            <button type="submit" disabled={thinking} className="px-5 rounded-full bg-accent text-white font-extrabold disabled:opacity-50">{t('ai_send')}</button>
          </form>
        </div>
      )}
    </div>
  );
}
