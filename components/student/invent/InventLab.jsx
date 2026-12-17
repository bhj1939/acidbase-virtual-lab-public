'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, storageGet, storageSet } from '@/lib/client';
import { useStudent } from '../StudentContext';
import { LabShell } from './parts';
import StoryStep from './StoryStep';
import NotebookStep from './NotebookStep';
import DesignStep, { fillDesign, missingDesign } from './DesignStep';
import CanvaStep from './CanvaStep';
import CardStep from './CardStep';

// 과냥이의 발명연구소: 0 사연·사례 분석 → 1 문제와 내 생각 → 2 설계 → (심화·선택) 3 그림 → 4 발명 카드·공유
const EMPTY = { note: { problem: '', find: '', indicator: '', pick: '' }, history: [], design: {} };

export default function InventLab() {
  const { t, user, goTab } = useStudent();
  const key = `abl_invent_step_${user.studentId}`;
  const [record, setRecord] = useState(null);
  const [step, setStep] = useState(() => Number(storageGet(key) || 0) || 0);

  useEffect(() => {
    api('/api/student/invent').then((r) => setRecord(r.success && r.data ? r.data : EMPTY));
  }, []);

  // 갈 수 있는 단계: 사연·노트는 언제나 → 설계는 한 번 이상 물어본 뒤 → 설계 카드를 다 채우면 심화(그림·발명 카드) 둘 다 열림
  const asked = record && (record.history || []).some((h) => !h.type);
  const designed = record && missingDesign(fillDesign(record.design)).length === 0;
  const reached = !record ? 1 : designed && asked ? 4 : asked ? 2 : 1;
  const go = useCallback((i) => {
    setStep(i);
    storageSet(key, String(i));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [key]);

  if (!record) return <div className="card-pop p-10 text-center text-muted font-bold" role="status">…</div>;

  const cur = Math.min(step, reached);
  const titles = [
    [t('inv.story_title'), null], // 첫 단계는 부제 없이 (예시부터 보기)
    [t('inv.note_title'), t('inv.note_sub')], // 과냥이 박사는 오른쪽 AI 연구원 칸에
    [t('inv.design_title'), t('inv.design_sub')],
    [t('inv.canva_title'), t('inv.canva_sub')],
    [t('inv.card_title'), t('inv.card_sub')],
  ][cur];

  return (
    <LabShell step={cur} reached={reached} onStep={go} onBoard={() => goTab('board')} title={titles[0]} sub={titles[1]}>
      {cur === 0 && <StoryStep onStart={() => go(1)} />}
      {cur === 1 && <NotebookStep record={record} onRecord={setRecord} onNext={() => go(2)} />}
      {cur === 2 && <DesignStep record={record} onRecord={setRecord} onNext={() => go(3)} onEditNote={() => go(1)} />}
      {cur === 3 && <CanvaStep record={record} onRecord={setRecord} onNext={() => go(4)} />}
      {cur === 4 && <CardStep record={record} onRecord={setRecord} onEdit={go} />}
    </LabShell>
  );
}
