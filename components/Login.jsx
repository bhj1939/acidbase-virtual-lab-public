'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { Button, Field, Icon, inputClass } from '@/components/ui';

// 체험용 계정 안내: 필요 없어지면 false로 바꾸면 안내가 사라져요.
const DEMO_NOTICE = true;
const DEMO_TEACHER = { name: '냥선생', id: '123', password: '2026' };

export default function Login({ onLogin, storageMode }) {
  const [tab, setTab] = useState('student');
  const [teachers, setTeachers] = useState([]);
  const [form, setForm] = useState({ studentId: '', studentName: '', teacherName: '', teacherId: '', password: '' });
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/api/teachers').then((r) => r.success && setTeachers(r.data));
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));


  async function studentLogin() {
    if (!form.studentId.trim() || !form.studentName.trim()) return setMessage({ type: 'error', text: '학번과 이름을 모두 입력해주세요.' });
    if (!form.teacherName) return setMessage({ type: 'error', text: '담당 선생님을 선택해주세요.' });
    setBusy(true);
    setMessage({ type: 'info', text: '로그인 중...' });
    const r = await api('/api/auth/student', {
      method: 'POST',
      body: { studentId: form.studentId.trim(), studentName: form.studentName.trim(), teacherName: form.teacherName },
    });
    setBusy(false);
    if (r.success) onLogin(r.user);
    else setMessage({ type: 'error', text: r.message });
  }

  async function teacherLogin() {
    if (!form.teacherId.trim() || !form.password) return setMessage({ type: 'error', text: '아이디와 비밀번호를 모두 입력해주세요.' });
    setBusy(true);
    setMessage({ type: 'info', text: '로그인 중...' });
    const r = await api('/api/auth/teacher', { method: 'POST', body: { teacherId: form.teacherId.trim(), password: form.password } });
    setBusy(false);
    if (r.success) onLogin(r.user);
    else setMessage({ type: 'error', text: r.message });
  }

  // 입력칸 왼쪽 아이콘 (Canva 시안)
  const withIcon = (name, input) => (
    <span className="relative block">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-accent pointer-events-none" aria-hidden><Icon name={name} size={18} /></span>
      {input}
    </span>
  );

  const tabBtn = (id, label) => (
    <button
      type="button"
      onClick={() => { setTab(id); setMessage(null); }}
      role="tab"
      aria-selected={tab === id}
      className={`flex-1 min-h-12 rounded-xl text-base font-extrabold transition-colors ${tab === id ? 'bg-accent text-white shadow-[0_6px_14px_rgba(0,118,242,0.28)]' : 'text-muted hover:text-ink'}`}
    >
      {label}
    </button>
  );

  return (
    <div className="w-full max-w-sm">
      <h2 className="sr-only">{tab === 'student' ? '실험실에 들어가기' : '선생님 로그인'}</h2>
      {DEMO_NOTICE && (
        <section aria-labelledby="demo-title" className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 leading-relaxed">
          <h3 id="demo-title" className="font-extrabold text-base mb-2">🔑 체험용 계정 안내</h3>
          <p><b>학생</b>: 학번과 이름에 아무 글자나 넣고 담당 선생님 <b>{DEMO_TEACHER.name}</b>을 고르면 자동으로 등록되고 바로 들어가요.</p>
          <p className="mt-1 text-xs text-amber-900">이미 쓰인 학번이면 이름이 달라 들어가지 않을 수 있어요. 그럴 땐 다른 학번을 넣어 주세요.</p>
          <p className="mt-2"><b>선생님</b>: 아이디 <b>{DEMO_TEACHER.id}</b> / 비밀번호 <b>{DEMO_TEACHER.password}</b></p>
        </section>
      )}
      <div className="flex gap-1 p-1 mb-5 rounded-2xl bg-paper border border-line" role="tablist" aria-label="로그인 종류">
        {tabBtn('student', '학생')}
        {tabBtn('teacher', '선생님')}
      </div>

      {tab === 'student' ? (
        <form onSubmit={(e) => { e.preventDefault(); studentLogin(); }} className="space-y-4">
          <Field label="학번" id="student-id">{withIcon('users', <input id="student-id" value={form.studentId} onChange={set('studentId')} placeholder="예: 60101" className={`${inputClass} pl-11`} autoComplete="off" inputMode="numeric" />)}</Field>
          <Field label="이름" id="student-name">{withIcon('edit', <input id="student-name" value={form.studentName} onChange={set('studentName')} placeholder="예: 홍길동" className={`${inputClass} pl-11`} autoComplete="off" />)}</Field>
          <Field label="담당 선생님" id="student-teacher">
            {withIcon('users', <select id="student-teacher" value={form.teacherName} onChange={set('teacherName')} className={`${inputClass} pl-11`}>
              <option value="">선생님을 선택하세요</option>
              {teachers.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>)}
          </Field>
          <Button type="submit" disabled={busy} size="lg" className="w-full">시작하기</Button>
          <p className="text-center text-sm text-muted">처음이면 자동으로 등록돼요.</p>
        </form>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); teacherLogin(); }} className="space-y-4">
          <Field label="아이디" id="teacher-id">{withIcon('users', <input id="teacher-id" value={form.teacherId} onChange={set('teacherId')} placeholder="아이디 입력" className={`${inputClass} pl-11`} autoComplete="username" />)}</Field>
          <Field label="비밀번호" id="teacher-password">{withIcon('shield', <input id="teacher-password" type="password" value={form.password} onChange={set('password')} placeholder="비밀번호 입력" className={`${inputClass} pl-11`} autoComplete="current-password" />)}</Field>
          <Button type="submit" disabled={busy} size="lg" className="w-full">로그인</Button>
          <p className="text-center text-sm text-muted">선생님 계정은 관리자에게 문의하세요.</p>
        </form>
      )}

      {message && (
        <p role="status" className={`mt-4 text-sm rounded-lg px-3 py-2 ${message.type === 'error' ? 'bg-red-50 text-red-800' : 'bg-accent-soft text-accent'}`}>{message.text}</p>
      )}
      {storageMode === 'local-dev' && (
        <p className="mt-4 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2">개발 모드: Google Sheets가 연결되지 않아 임시 저장소를 쓰고 있어요. (기본 선생님: admin / 1234)</p>
      )}
    </div>
  );
}
