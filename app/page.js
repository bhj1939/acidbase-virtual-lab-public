'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import Login from '@/components/Login';
import Welcome from '@/components/Welcome';
import StudentApp from '@/components/student/StudentApp';
import TeacherApp from '@/components/teacher/TeacherApp';

export default function Home() {
  const [user, setUser] = useState(undefined); // undefined = 확인 중
  const [storageMode, setStorageMode] = useState('');

  useEffect(() => {
    api('/api/auth/me').then((r) => {
      setUser(r.success ? r.user : null);
      setStorageMode(r.storageMode || '');
    });
  }, []);

  async function logout() {
    await api('/api/auth/me', { method: 'DELETE' });
    setUser(null);
  }

  if (user === undefined) {
    return <div className="min-h-screen sky-bg" aria-busy="true" />;
  }
  if (!user) {
    return (
      <Welcome>
        <Login onLogin={setUser} storageMode={storageMode} />
      </Welcome>
    );
  }
  if (user.role === 'teacher') return <TeacherApp user={user} onLogout={logout} />;
  return <StudentApp key={user.studentId} user={user} onLogout={logout} />;
}
