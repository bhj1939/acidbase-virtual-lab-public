'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, storageGet, storageSet, storageRemove, today } from '@/lib/client';
import { CORRECT_ACIDS, CORRECT_ANSWERS, CORRECT_BASES, REPORT_INDICATORS, REPORT_SOLUTIONS } from '@/lib/content';

// 보고서 6단계 항목 (서버 검증과 같은 이름)
export const INQUIRY_FIELDS = ['title', 'purpose', 'procedure', 'observation', 'interpretation', 'conclusion'];
// 간단 보고서(1차시용): 관찰 결과와 결론만 씀 (선생님 설정 reportMode = 'short')
export const SHORT_FIELDS = ['observation', 'conclusion'];
export const requiredFields = (mode) => (mode === 'short' ? SHORT_FIELDS : INQUIRY_FIELDS);
// 각 항목이 있는 노트 쪽 번호
export const FIELD_PAGE = { title: 1, purpose: 1, procedure: 2, observation: 3, interpretation: 4, conclusion: 5 };

function emptyInquiry() {
  return { title: '', purpose: '', procedure: '', observation: '', interpretation: '', conclusion: '' };
}

function emptyReport(name) {
  return { studentName: name, date: today(), experiment: 'indicator', inquiry: emptyInquiry(), answers: {}, acid: [], base: [], reflection: '' };
}

// 서버 저장 형식: 기존 칸(answers·acidAnswer·baseAnswer·reflection)은 그대로 두고 새 칸만 덧붙임
function toServer(r, experimentCount, records) {
  return {
    studentName: r.studentName,
    date: r.date,
    answers: r.answers,
    acidAnswer: r.acid.join(', '),
    baseAnswer: r.base.join(', '),
    reflection: r.inquiry.conclusion,
    experimentCount,
    experiment: r.experiment,
    inquiry: r.inquiry,
    labRecords: records,
  };
}

function fromServer(d, name) {
  const split = (s) => String(s || '').split(', ').filter((x) => x.trim());
  const inquiry = { ...emptyInquiry(), ...(d.inquiry || {}) };
  if (!inquiry.conclusion && d.reflection) inquiry.conclusion = d.reflection;
  return {
    studentName: d.studentName || name,
    date: d.date || today(),
    experiment: d.experiment || 'indicator',
    inquiry,
    answers: d.answers || {},
    acid: split(d.acidAnswer),
    base: split(d.baseAnswer),
    reflection: d.reflection || '',
  };
}

export function missingFields(report, mode) {
  return requiredFields(mode).filter((k) => String(report.inquiry[k] || '').trim().length < 2);
}

// 채점 (기존 방식과 같음)
export function gradeReport(report) {
  const cells = {};
  let correct = 0;
  REPORT_INDICATORS.forEach((ind) => {
    REPORT_SOLUTIONS.forEach((sol) => {
      const k = `${ind}-${sol}`;
      const v = report.answers[k];
      const ok = v === CORRECT_ANSWERS[ind][sol];
      if (ok) correct++;
      cells[k] = ok ? 'ok' : v ? 'wrong' : 'empty';
    });
  });
  const acidCorrect = report.acid.filter((s) => CORRECT_ACIDS.includes(s)).length;
  const baseCorrect = report.base.filter((s) => CORRECT_BASES.includes(s)).length;
  const classificationWrong = report.acid.length - acidCorrect + report.base.length - baseCorrect;
  return { cells, correct, total: 18, classificationCorrect: acidCorrect + baseCorrect, classificationTotal: 6, classificationWrong };
}

export default function useNotebook(user, onSubmitted, mode = 'full') {
  const key = `acidbase_report_${user.studentId}`;
  const [local] = useState(() => {
    try {
      return JSON.parse(storageGet(key) || 'null');
    } catch {
      return null;
    }
  });
  const [report, setReport] = useState(() => {
    const base = emptyReport(user.studentName);
    if (!local) return base;
    const merged = { ...base, ...local, inquiry: { ...base.inquiry, ...(local.inquiry || {}) } };
    if (!merged.inquiry.conclusion && local.reflection) merged.inquiry.conclusion = local.reflection;
    return merged;
  });
  const [loaded, setLoaded] = useState(!!local);
  const [checked, setChecked] = useState(null);
  const [submitMsg, setSubmitMsg] = useState(null);

  // 이 기기에 기록이 없으면 서버에 제출했던 보고서를 불러옴
  useEffect(() => {
    if (local) return;
    api('/api/student/report').then((r) => {
      if (r.success && r.data) setReport(fromServer(r.data, user.studentName));
      setLoaded(true);
    });
  }, [local, user.studentName]);

  useEffect(() => {
    if (loaded) storageSet(key, JSON.stringify(report));
  }, [report, loaded, key]);

  const patch = useCallback((p) => {
    setReport((r) => ({ ...r, ...p }));
  }, []);

  // 학생이 쓴 글은 그대로 저장 (번역·자동 수정하지 않음)
  const setField = useCallback((k, v) => {
    setReport((r) => ({ ...r, inquiry: { ...r.inquiry, [k]: String(v).slice(0, 3000) } }));
    setSubmitMsg(null);
  }, []);

  const setAnswer = useCallback((k, v) => {
    setReport((r) => ({ ...r, answers: { ...r.answers, [k]: v } }));
    setChecked(null);
  }, []);

  const place = useCallback((solution, type) => {
    setReport((r) => {
      if (r.acid.includes(solution) || r.base.includes(solution)) return r;
      return { ...r, [type]: [...r[type], solution] };
    });
    setChecked(null);
  }, []);

  const remove = useCallback((solution) => {
    setReport((r) => ({ ...r, acid: r.acid.filter((s) => s !== solution), base: r.base.filter((s) => s !== solution) }));
    setChecked(null);
  }, []);

  const check = useCallback(() => {
    const g = gradeReport(report);
    setChecked(g);
    return g;
  }, [report]);

  const reset = useCallback(() => {
    storageRemove(key);
    setReport(emptyReport(user.studentName));
    setChecked(null);
    setSubmitMsg(null);
  }, [key, user.studentName]);

  const [submitting, setSubmitting] = useState(false);
  const submit = useCallback(async (experimentCount, records, labels) => {
    if (submitting) return; // 두 번 눌러도 한 번만 저장
    const missing = missingFields(report, mode);
    if (missing.length) {
      setSubmitMsg({ type: 'error', text: '❌ ' + labels.missing, missing });
      return;
    }
    setSubmitting(true);
    setSubmitMsg({ type: 'info', text: labels.submitting });
    const r = await api('/api/student/report', { method: 'POST', body: { reportData: toServer(report, experimentCount, records) } });
    setSubmitting(false);
    if (r.success) {
      onSubmitted();
      setSubmitMsg({ type: 'ok', text: '✅ ' + r.message });
    } else {
      setSubmitMsg({ type: 'error', text: '❌ ' + (r.message || labels.failed) });
    }
  }, [report, onSubmitted, submitting, mode]);

  const filled = Object.values(report.answers).filter(Boolean).length;
  const sorted = report.acid.length + report.base.length;

  const missing = missingFields(report, mode);
  const required = requiredFields(mode);
  return { report, patch, setField, setAnswer, place, remove, check, checked, reset, submit, submitting, submitMsg, filled, sorted, missing, required, mode };
}
