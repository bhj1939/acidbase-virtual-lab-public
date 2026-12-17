'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, storageGet, storageSet, setVoiceLang, speak, stopSpeaking } from '@/lib/client';
import { defaultProgress, isLabDone, logActivity, stamp } from '@/lib/content';
import { LANGS, translate } from '@/lib/i18n';
import { Button, Icon } from '@/components/ui';
import Mascot from '@/components/Mascot';
import { gsap, reducedMotion, useGSAP } from '@/lib/motion';
import { StudentContext, mergeProgress } from './StudentContext';
import Home from './Home';
import Concept from './Concept';
import Report, { PrintReport } from './Report';
import Quiz from './Quiz';
import Life from './Life';
import Env from './Env';
import Helper from './Helper';
import NotebookModal from './NotebookModal';
import { SHOW_ORDER, TABS } from './tabs';

// 위쪽 메뉴에만 덧붙이는 발명연구소 · 공유보드 (별 개수(TABS)에는 넣지 않음)
const NAV_EXTRA = [
  { id: 'invent', iconName: 'sparkle', key: 'inv.nav_invent' },
  { id: 'board', iconName: 'users', key: 'inv.nav_board' },
];
import useNotebook from './useNotebook';
import IntroVideo from '@/components/story/IntroVideo';
import InventLab from './invent/InventLab';
import InventBoard from './invent/InventBoard';

// 3D 실험실은 필요할 때만 불러옴 (처음 화면을 가볍게)
const Lab = dynamic(() => import('./Lab'), {
  ssr: false,
  loading: () => <div className="card-pop p-10 text-center text-5xl animate-pulse">🧪</div>,
});



function loadLocalProgress(key) {
  try {
    return mergeProgress(defaultProgress(), JSON.parse(storageGet(key) || 'null'));
  } catch {
    return defaultProgress();
  }
}

// 로그인 후에만 그려지는 화면이라(서버 렌더링 없음) 처음 값을 이 기기 저장소에서 바로 읽음
export default function StudentApp({ user, onLogout }) {
  const progressKey = `acidbase_progress_${user.studentId}`;
  const [progress, setProgress] = useState(() => loadLocalProgress(progressKey));
  const [tab, setTab] = useState('home');
  const [loaded, setLoaded] = useState(false);
  const [settings, setSettings] = useState({ passRate: 50, videos: {} });
  const [lang, setLang] = useState(() => {
    const saved = storageGet('acidbase_lang');
    return LANGS.some((l) => l.id === saved) ? saved : 'ko';
  });
  const [fontLevel, setFontLevel] = useState(() => Number(storageGet('acidbase_font') || 0) % 3);
  const [cvd, setCvd] = useState(() => storageGet('acidbase_cvd') === '1'); // 색 구별 도움(적록 색약 보정)
  const [ttsMode, setTtsMode] = useState(false);
  const [noteOpen, setNoteOpen] = useState(null); // null | 페이지 번호
  const [helperOpen, setHelperOpen] = useState(false);
  const [conceptJump, setConceptJump] = useState(null);
  const [labExp, setLabExp] = useState('indicator');
  const [toolsOpen, setToolsOpen] = useState(false);
  // 동기 유발 영상: 앱에 들어올 때 자동 재생 ('다시 보지 않기'를 고르면 끔, 대시보드에서 다시 보기)
  const storyKey = `abl_story_off_${user.studentId}`;
  const [storyOff, setStoryOff] = useState(() => storageGet(storyKey) === '1');
  const [storyOpen, setStoryOpen] = useState(() => storageGet(storyKey) !== '1');
  const saveTimer = useRef(null);
  const mainRef = useRef(null);
  const toolsRef = useRef(null);

  // 화면 전환: 탭을 바꾸면 내용이 살짝 올라오며 나타남 (움직임 줄이기면 바로)
  useGSAP(() => {
    if (!mainRef.current || reducedMotion()) return;
    gsap.fromTo(mainRef.current, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out', clearProps: 'transform,opacity,visibility' });
  }, { dependencies: [tab] });

  // 도구 메뉴 열기
  useGSAP(() => {
    if (!toolsOpen || !toolsRef.current || reducedMotion()) return;
    gsap.fromTo(toolsRef.current, { height: 0, autoAlpha: 0 }, { height: 'auto', autoAlpha: 1, duration: 0.25, ease: 'power2.out', clearProps: 'height' });
  }, { dependencies: [toolsOpen] });

  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]);
  const markReport = useCallback(() => {
    const at = stamp();
    setProgress((p) => {
      const next = { ...p, report: true };
      logActivity(next, 'report', '', at);
      return next;
    });
  }, []);
  const notebook = useNotebook(user, markReport, settings.reportMode);

  // ---------- 서버 기록 불러오기 (다른 기기에서 하던 것 이어서) ----------
  useEffect(() => {
    api('/api/student/progress').then((r) => {
      if (r.success && r.data) setProgress((p) => mergeProgress(p, r.data));
      setLoaded(true);
    });
    api('/api/settings').then((r) => r.success && r.data && setSettings(r.data));
  }, [progressKey]);

  // ---------- 진도 저장 (기기 + 서버) ----------
  useEffect(() => {
    if (!loaded) return;
    storageSet(progressKey, JSON.stringify(progress));
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      api('/api/student/progress', { method: 'POST', body: { progress } });
    }, 1200);
  }, [progress, loaded, progressKey]);

  const updateProgress = useCallback((fn) => {
    setProgress((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      fn(next);
      return next;
    });
  }, []);

  const setStoryOptOut = useCallback((off) => {
    setStoryOff(off);
    storageSet(storyKey, off ? '1' : '0');
  }, [storyKey]);

  // ---------- 접근성 ----------
  useEffect(() => {
    document.documentElement.classList.remove('fs-1', 'fs-2');
    if (fontLevel) document.documentElement.classList.add('fs-' + fontLevel);
    storageSet('acidbase_font', String(fontLevel));
  }, [fontLevel]);
  useEffect(() => {
    document.documentElement.classList.toggle('cvd-on', cvd);
    storageSet('acidbase_cvd', cvd ? '1' : '0');
    return () => document.documentElement.classList.remove('cvd-on');
  }, [cvd]);

  useEffect(() => {
    document.documentElement.lang = lang;
    setVoiceLang(LANGS.find((l) => l.id === lang)?.voice || 'ko-KR');
    storageSet('acidbase_lang', lang);
  }, [lang]);

  useEffect(() => () => document.documentElement.classList.remove('fs-1', 'fs-2'), []);

  // "눌러서 듣기" 모드: 화면 글자를 누르면 읽어 줌
  useEffect(() => {
    if (!ttsMode) return;
    function onClick(e) {
      const el = e.target.closest('p, h2, h3, h4, li, td, th, label');
      if (el && !el.closest('[data-no-tts]')) speak(el.innerText);
    }
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [ttsMode]);

  const speakIf = useCallback((text) => ttsMode && speak(text), [ttsMode]);

  function toggleTts() {
    const on = !ttsMode;
    setTtsMode(on);
    if (on) speak(t('tts_on_msg'));
    else stopSpeaking();
  }

  // ---------- 화면 이동 ----------
  const goTab = useCallback((id) => {
    setTab(id);
    stopSpeaking();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goConcept = useCallback((slide) => {
    goTab('concept');
    setConceptJump({ slide, at: Date.now() });
  }, [goTab]);

  // 지시약 실험 기록 (같은 용액+지시약은 최신 결과 하나만)
  const addTestResult = useCallback((r) => {
    const at = stamp();
    updateProgress((p) => {
      logActivity(p, 'ind', `${r.solId}|${r.indId}`, at);
      p.lab.indicator += 1;
      p.records.ind = [r, ...p.records.ind.filter((x) => !(x.solId === r.solId && x.indId === r.indId))].slice(0, 40);
    });
  }, [updateProgress]);
  const testResults = progress.records.ind;

  const done = useMemo(() => ({
    concept: progress.concept,
    lab: isLabDone(progress),
    report: progress.report,
    quiz: progress.quiz.passed,
    life: progress.life.done,
    env: progress.env.saved,
  }), [progress]);

  const ctx = useMemo(() => ({
    user, progress, updateProgress, settings, t, lang, ttsMode, speakIf,
    tab, goTab, goConcept, conceptJump, testResults, addTestResult, done,
    openNote: (page = 0) => setNoteOpen(page),
    openHelper: () => setHelperOpen(true),
    labExp, setLabExp, notebook,
    openStory: () => setStoryOpen(true),
  }), [user, progress, updateProgress, settings, t, lang, ttsMode, speakIf, tab, goTab, goConcept, conceptJump, testResults, addTestResult, done, labExp, notebook]);

  const stars = Object.values(done).filter(Boolean).length;

  return (
    <StudentContext.Provider value={ctx}>
      <div className="lab-backdrop no-print" aria-hidden />
      {/* 상단 바: 브랜드 · 차시 탭 · 도구 */}
      <header className="no-print sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-line">
                <div className="max-w-6xl mx-auto flex flex-wrap items-center gap-x-3 gap-y-1 px-3 md:px-5 py-2">
          <button onClick={() => goTab('home')} className="flex items-center gap-2.5 shrink-0 min-h-11 rounded-lg pr-2 relative z-10 bg-white" aria-label={t('home')}>
            <Mascot size={34} mood="happy" className="shrink-0" />
            <span className="text-left leading-tight">
              <span className="block font-display font-black text-[18px] text-ink">{t('app_title')}</span>
              <span className="hidden sm:block text-xs text-muted">{t('app_sub')}</span>
            </span>
          </button>

          <div className="ml-auto flex items-center gap-1 shrink-0" data-no-tts>
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg bg-sky text-accent text-sm font-extrabold" title={t('home_progress', { n: stars })}>
              <Icon name="star" size={16} /> {stars}/{TABS.length}
            </span>
            <button onClick={() => setToolsOpen((o) => !o)} aria-expanded={toolsOpen} aria-controls="student-tools" className="w-11 h-11 rounded-lg text-ink-2 hover:bg-paper flex items-center justify-center" aria-label={t('a11y_label')}>
              <Icon name="settings" />
            </button>
          </div>

          <nav className="order-last w-full min-w-0 flex md:flex-wrap md:justify-center gap-1 overflow-x-auto md:overflow-visible -mx-1 px-1 py-1" role="tablist" aria-label={t('app_title')} data-no-tts>
            {SHOW_ORDER.map((id) => [...TABS, ...NAV_EXTRA].find((x) => x.id === id)).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => goTab(item.id)}
                  role="tab"
                  aria-selected={active}
                  className={`relative shrink-0 flex items-center gap-1.5 h-10 px-3.5 rounded-full font-display font-extrabold text-[16px] whitespace-nowrap transition-colors ${active ? 'text-white bg-accent shadow-[0_6px_14px_rgba(0,118,242,0.28)]' : 'text-ink-2 hover:bg-sky hover:text-accent'}`}
                >
                  <Icon name={item.iconName} size={17} />
                  <span>{t(item.key)}</span>
                  {done[item.id] && <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-white' : 'bg-[#39A672]'}`} aria-label={t('done')} />}
                </button>
              );
            })}
          </nav>
        </div>

        {/* 학습 도우미 도구 */}
        {toolsOpen && (
          <div id="student-tools" ref={toolsRef} className="border-t border-line bg-white" data-no-tts>
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-end gap-2 px-3 md:px-5 py-2.5 text-sm">
              <span className="mr-auto text-muted">{user.studentName} · {user.studentId}</span>
              <Button variant="secondary" size="sm" icon="type" onClick={() => setFontLevel((f) => (f + 1) % 3)}>{t('font_size')}: {t('font_levels')[fontLevel]}</Button>
              <Button variant={ttsMode ? 'accent' : 'secondary'} size="sm" icon="volume" onClick={toggleTts} aria-pressed={ttsMode}>{t('tts_mode')}: {ttsMode ? t('on') : t('off')}</Button>
              <Button variant={cvd ? 'accent' : 'secondary'} size="sm" icon="eye" onClick={() => setCvd((v) => !v)} aria-pressed={cvd} title={t('cvd_hint')}>{t('cvd_mode')}: {cvd ? t('on') : t('off')}</Button>
              <label className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg border border-line bg-white">
                <Icon name="globe" size={16} />
                <select value={lang} onChange={(e) => setLang(e.target.value)} className="bg-transparent outline-none font-bold text-ink" aria-label="Language">
                  {LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
                </select>
              </label>
              <Button variant="secondary" size="sm" icon="play" onClick={() => setStoryOptOut(!storyOff)} aria-pressed={!storyOff}>{t('story.autoplay')}: {storyOff ? t('off') : t('on')}</Button>
              <Button variant="ghost" size="sm" icon="logout" onClick={onLogout}>{t('logout')}</Button>
            </div>
          </div>
        )}
      </header>
      {/* 적록 색약 보정 필터: 빨강·초록의 차이를 파랑·밝기 차이로 옮겨 구별되게 함 (daltonize 방식 · 보정 세기 2배, 지도서 '모두를 위한 수업') */}
      <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
        <filter id="cvd-rg" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="1 0 0 0 0  -0.875 1.875 0 0 0  0.525 -1.125 1.6 0 0  0 0 0 1 0" />
        </filter>
      </svg>

      <main ref={mainRef} className="no-print px-3 md:px-5 pt-6 pb-24 max-w-6xl mx-auto">
        {tab === 'home' && <Home stars={stars} />}
        <section hidden={tab !== 'concept'}><Concept /></section>
        {tab === 'lab' && <Lab />}
        <section hidden={tab !== 'report'}><Report /></section>
        <section hidden={tab !== 'quiz'}><Quiz /></section>
        <section hidden={tab !== 'life'}><Life /></section>
        <section hidden={tab !== 'env'}><Env /></section>
        {tab === 'invent' && <InventLab />}
        {tab === 'board' && <InventBoard />}
      </main>

      <footer className="no-print text-center p-4 text-muted text-xs">{t('app_title')} · {t('app_sub')}</footer>

      <PrintReport />
      <Helper open={helperOpen} setOpen={setHelperOpen} />
      {noteOpen !== null && <NotebookModal startPage={noteOpen} onClose={() => setNoteOpen(null)} />}
      {storyOpen && (
        <IntroVideo t={t} optOut={storyOff} onOptOut={setStoryOptOut} onClose={() => { setStoryOpen(false); goTab('home'); }} />
      )}
    </StudentContext.Provider>
  );
}
