'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { useStudent } from '../StudentContext';

const MAX = 100;

// 공유보드 카드 댓글: 같은 반 친구와 카드를 만든 학생이 자유롭게 씀 · 내 댓글은 지울 수 있음
// onCount: 목록 카드의 댓글 수를 바로 맞춤
export default function BoardComments({ board, owner, onCount }) {
  const { t } = useStudent();
  const [list, setList] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    let live = true;
    api(`/api/student/invent/comment?board=${board}&owner=${encodeURIComponent(owner)}`).then((r) => {
      if (live) setList(r.success && !r.off ? r.comments : r.success ? false : []);
    });
    return () => {
      live = false;
    };
  }, [board, owner]);

  function update(next) {
    setList(next);
    onCount?.(next.length);
  }

  async function send(e) {
    e.preventDefault();
    if (busy || text.trim().length < 2) return;
    setBusy(true);
    setMsg('');
    const r = await api('/api/student/invent/comment', { method: 'POST', body: { board, owner, text } });
    setBusy(false);
    if (!r.success) return setMsg(r.message || '');
    setText('');
    update([...(list || []), r.comment]);
  }

  async function remove(c) {
    if (!window.confirm(t('inv.cm.remove_ask'))) return;
    const r = await api('/api/student/invent/comment', { method: 'DELETE', body: { id: c.id } });
    if (!r.success) return setMsg(r.message || '');
    update(list.filter((x) => x.id !== c.id));
  }

  if (list === false) return null; // 선생님이 댓글을 껐음
  return (
    <section aria-labelledby={`cm-${owner}`} className="rounded-2xl border border-line bg-white p-4">
      <h3 id={`cm-${owner}`} className="text-[1.125rem] font-black text-ink">{t('inv.cm.title')}{list ? ` ${list.length}` : ''}</h3>
      <p className="mt-0.5 text-[0.875rem] font-bold text-muted break-keep">{t('inv.cm.tip')}</p>
      {!list && <p className="mt-3 text-muted font-bold" role="status">…</p>}
      {list && list.length === 0 && <p className="mt-3 text-[0.9375rem] font-bold text-muted">{t('inv.cm.empty')}</p>}
      {list && list.length > 0 && (
        <ul className="mt-3 space-y-2">
          {list.map((c) => (
            <li key={c.id} className={`rounded-2xl px-3.5 py-2.5 ${c.isMine ? 'bg-[#EAF3FF]' : 'bg-[#F4F7FB]'}`}>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.875rem] font-extrabold text-ink-2">
                <span className="text-ink">{c.name}</span>
                {c.byOwner && <span className="inline-flex items-center h-6 px-2 rounded-md bg-[#FFF4D6] text-[#8A5A00] text-[0.75rem]">{t('inv.cm.owner')}</span>}
                {c.isMine && <span className="inline-flex items-center h-6 px-2 rounded-md bg-white text-[#0062CC] text-[0.75rem]">{t('inv.cm.me')}</span>}
                <span className="font-bold text-muted">{c.at}</span>
                {c.isMine && <button onClick={() => remove(c)} className="ml-auto min-h-9 px-2.5 rounded-lg text-[0.8125rem] font-extrabold text-[#B42318] hover:bg-white">{t('inv.cm.remove')}</button>}
              </p>
              <p className="mt-1 text-[1rem] text-ink whitespace-pre-line break-words">{c.text}</p>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={send} className="mt-3 flex flex-col sm:flex-row gap-2">
        <input value={text} onChange={(e) => setText(e.target.value.slice(0, MAX))} placeholder={t('inv.cm.ph')} aria-label={t('inv.cm.label')} maxLength={MAX}
          className="flex-1 min-w-0 min-h-12 px-4 rounded-2xl border-2 border-line bg-white text-[1rem] text-ink placeholder:text-[#9AA8BD] focus:outline-none focus:border-accent focus:ring-4 focus:ring-accent/15" />
        <button type="submit" disabled={busy || text.trim().length < 2} className="min-h-12 px-5 rounded-2xl bg-[#0066D6] text-white font-black disabled:bg-[#C9D3E1]">{busy ? t('inv.cm.sending') : t('inv.cm.send')}</button>
      </form>
      <p className="mt-1 text-right text-xs font-bold text-muted" aria-hidden>{text.length} / {MAX}</p>
      {msg && <p className="mt-2 rounded-xl bg-red-50 text-red-800 font-bold px-4 py-3" role="alert">{msg}</p>}
    </section>
  );
}
