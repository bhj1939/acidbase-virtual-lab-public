'use client';

import { useRef, useState } from 'react';
import { TYPE } from '@/lib/typeStyle';
import { logActivity, stamp } from '@/lib/content';
import { useStudent } from './StudentContext';
import { Deck, SpeakButton, VideoBox, hasVideo } from './common';

// 개념 학습: 생활 속 궁금증 → 직접 눌러 보고 → 한 줄로 정리
// 한 화면에 개념 하나, 글은 1~2문장. 자세한 설명은 "더 알아보기"에 접어 둠

// 이야기 카드 그림: 사진(Figma 생성) 또는 과냥이
const STORY = ['/photos/kettle-steam.webp', '/photos/chef-kettle.webp', '/photos/fish-cartoon.webp', '/photos/boy-think.webp'];
// 눌렀을 때 보여 줄 실제 사진 (물때가 무엇인지 모르는 학생을 위해)
const STORY_REAL = { 0: '/photos/kettle-scale.webp' };

function More({ children }) {
  const { t } = useStudent();
  return (
    <details className="mt-5 rounded-2xl bg-sky border border-line p-3">
      <summary className="cursor-pointer font-extrabold text-accent">💬 {t('more')}</summary>
      <div className="mt-2 text-gray-700 space-y-1">{children}</div>
    </details>
  );
}

function LitmusDemo({ from, to, fromLabel, toLabel, hint, bg, beaker }) {
  const [changed, setChanged] = useState(false);
  const color = changed ? to : from;
  return (
    <div className={`flex flex-col items-center rounded-3xl p-5 ${bg}`}>
      <p className="text-sm text-gray-600 mb-3 text-center">👆 {hint}</p>
      <button onClick={() => setChanged((c) => !c)} aria-label={fromLabel} className="relative w-36 h-40 group">
        {/* 비커 */}
        <svg viewBox="0 0 120 130" className="absolute inset-0 w-full h-full" aria-hidden>
          <path d="M18 20 L14 110 Q14 124 30 124 L90 124 Q106 124 106 110 L102 20" fill="rgba(255,255,255,0.7)" stroke="#94a3b8" strokeWidth="4" />
          <path d="M17 62 L15 110 Q15 122 30 122 L90 122 Q105 122 105 110 L103 62 Z" fill={beaker} opacity="0.55" />
        </svg>
        {/* 리트머스 종이 */}
        <div
          className="absolute left-1/2 w-8 h-24 rounded-md border-2 border-white shadow-md transition-all duration-700 group-hover:-translate-y-1"
          style={{ backgroundColor: color, transform: `translateX(-50%) translateY(${changed ? 44 : 0}px)`, top: 0, transition: 'background-color 1.2s, transform 0.6s' }}
        />
      </button>
      <p className={`font-display text-xl mt-3 ${color === '#dc143c' ? 'text-red-600' : 'text-blue-600'}`}>{changed ? toLabel : fromLabel}</p>
    </div>
  );
}

const ZOOM_COLORS = [
  [['#dc143c'], ['#4169e1']],
  [['#dc143c'], ['#4169e1']],
  [['#f8fafc'], ['#ff69b4']],
  [['#dc143c'], ['#9acd32']],
];

// [지도서 2차시] 겉보기 성질로 분류하기 (교과서 14~15쪽 관찰 결과 그대로)
const SOLS = [
  { id: 'citric', color: false, clear: true, smell: false, foam: false },
  { id: 'lemon', color: true, clear: false, smell: true, foam: false },
  { id: 'orange', color: true, clear: false, smell: true, foam: false },
  { id: 'glass', color: true, clear: true, smell: true, foam: true },
  { id: 'soda', color: false, clear: true, smell: false, foam: false },
  { id: 'drain', color: false, clear: true, smell: true, foam: true },
];
const CRITS = ['color', 'clear', 'smell', 'foam'];

function SortSlide() {
  const { t } = useStudent();
  const [crit, setCrit] = useState(null);
  const group = (yes) => SOLS.filter((x) => crit && x[crit] === yes);
  return (
    <div>
      <p className="text-base md:text-lg font-extrabold text-ink mb-3">{t('cx.sort_hint')}</p>
      <div className="flex flex-wrap gap-2 mb-4" role="radiogroup" aria-label={t('cx.crit_label')}>
        {CRITS.map((c) => (
          <button key={c} role="radio" aria-checked={crit === c} onClick={() => setCrit(c)}
            className={`min-h-12 px-4 rounded-2xl border-2 font-extrabold text-base transition-colors ${crit === c ? 'bg-ink border-ink text-white' : 'bg-white border-line text-ink hover:border-accent'}`}>
            {t(`cx.crit.${c}`)}
          </button>
        ))}
      </div>
      {!crit ? (
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 rounded-3xl bg-white p-3">
          {SOLS.map((x) => <Bottle key={x.id} id={x.id} />)}
          <p className="col-span-full text-center font-bold text-accent pt-1">{t('cx.pick_first')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 animate-pop" aria-live="polite">
          {[true, false].map((yes) => (
            <div key={String(yes)} className={`rounded-3xl border-2 p-3 ${yes ? 'bg-[#EAF3FF] border-[#B9D7FA]' : 'bg-white border-line'}`}>
              <p className="font-black text-ink text-center mb-2">{yes ? '⭕' : '❌'} {t(yes ? 'cx.yes' : 'cx.no')}</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {group(yes).map((x) => <Bottle key={x.id} id={x.id} />)}
              </div>
            </div>
          ))}
        </div>
      )}
      {crit && (
        <div className="mt-4 rounded-3xl bg-[#FFF6DB] border-2 border-[#F6D78A] p-4">
          <p className="font-extrabold text-ink break-keep">{t('cx.puzzle')}</p>
          <p className="mt-1 font-black text-[#7A4A00] break-keep">{t('cx.puzzle_ans')}</p>
        </div>
      )}
      <More><p>{t('cx.good_rule')}</p></More>
    </div>
  );
}

function Bottle({ id }) {
  const { t } = useStudent();
  return (
    <div className="flex flex-col items-center text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/concept/sol-${id}.webp`} alt="" aria-hidden className="h-24 md:h-28 w-auto object-contain" />
      <span className="mt-1 text-sm font-extrabold text-ink leading-tight break-keep">{t(`cx.sols.${id}`)}</span>
    </div>
  );
}

// [지도서 7차시] 묽은 염산 + 양배추 지시약에 묽은 수산화 나트륨 용액을 조금씩 (교과서 24~25쪽)
const MIX = ['#D9304F', '#E2508C', '#A35BC4', '#7A5FCB', '#4C6FD0', '#3A9C9A', '#9BC53D'];

// 넣을수록 액체가 조금씩 높아짐 (플라스크 옆면 기울기에 맞춰 폭 계산)
function liquid(n) {
  const y = 96 - n * 4;
  const dx = ((y - 52) * 34) / 92;
  return `M${(52 - dx + 2).toFixed(1)} ${y} H${(88 + dx - 2).toFixed(1)} L120 144 q4 12 -10 12 H30 q-14 0 -10 -12 Z`;
}

function MixSlide() {
  const { t, speakIf } = useStudent();
  const [n, setN] = useState(0);
  const names = t('cx.mix_colors');
  const done = n >= MIX.length - 1;
  function add() {
    if (done) return;
    const next = n + 1;
    setN(next);
    if (next === MIX.length - 1) speakIf(t('cx.mix_done'));
  }
  return (
    <div>
      <p className="text-base md:text-lg font-extrabold text-ink mb-3 break-keep">{t('cx.mix_hint')}</p>
      <div className="grid md:grid-cols-[1fr_1.2fr] gap-5 items-center">
        <div className="flex flex-col items-center rounded-3xl bg-white p-4">
          <svg viewBox="0 0 140 170" className="w-40 h-48" aria-hidden>
            <path d="M52 10 h36 v42 l34 92 q4 14 -10 14 H28 q-14 0 -10 -14 l34 -92 z" fill="rgba(255,255,255,0.8)" stroke="#94a3b8" strokeWidth="4" strokeLinejoin="round" />
            <path d={liquid(n)} fill={MIX[n]} style={{ transition: 'fill 0.9s' }} opacity="0.9" />
          </svg>
          <p className="text-sm font-bold text-muted">{t('cx.mix_start')}</p>
          <p className="mt-1 font-black text-xl text-ink" aria-live="polite">{t('cx.mix_now')}: {names[n]}</p>
        </div>
        <div>
          <div className="flex flex-wrap gap-2">
            <button onClick={add} disabled={done} className="min-h-12 px-5 rounded-2xl bg-[#0066D6] text-white font-black disabled:bg-[#C9D3E1]">💧 {t('cx.mix_add')}</button>
            <button onClick={() => setN(0)} className="min-h-12 px-4 rounded-2xl border-2 border-line bg-white font-extrabold text-ink">{t('cx.mix_reset')}</button>
          </div>
          <p className="mt-2 text-sm font-bold text-muted">{t('cx.mix_count', { n })}</p>
          <ol className="mt-3 flex items-end gap-1.5" aria-label={t('cx.mix_now')}>
            {MIX.map((c, i) => (
              <li key={c} className="flex flex-col items-center gap-1">
                <span className={`w-9 h-12 rounded-b-2xl border-2 ${i <= n ? 'border-[#94a3b8]' : 'border-dashed border-[#CFDDF0]'}`} style={{ background: i <= n ? c : 'transparent' }} aria-hidden />
                <span className="text-xs font-bold text-muted">{i}</span>
                <span className="sr-only">{i <= n ? names[i] : ''}</span>
              </li>
            ))}
          </ol>
          {done && (
            <div className="mt-4 rounded-3xl bg-[#EAF3FF] border-2 border-[#B9D7FA] p-4 animate-pop">
              <p className="font-black text-ink break-keep">{t('cx.mix_done')}</p>
              <p className="mt-1 font-bold text-ink-2 break-keep">{t('cx.mix_rev')}</p>
            </div>
          )}
        </div>
      </div>
      <More><p>{t('cx.mix_life')}</p></More>
    </div>
  );
}

// 생활 속 이용: 제산제의 성질 알아보기 (지도서 탐구 활동) — 먼저 예상하고 지시약 색 변화로 확인
const ANTACID_SWATCH = [['#4169e1', '#4169e1'], ['#dc143c', '#4169e1'], ['#f8fafc', '#e75480']];
function AntacidSlide() {
  const { t, speakIf } = useStudent();
  const a = t('antacid');
  const [guess, setGuess] = useState(null);
  const [shown, setShown] = useState(false);
  function check() {
    if (guess === null) return;
    setShown(true);
    speakIf(`${a.result} ${a.why}`);
  }
  return (
    <div>
      <p className="text-base md:text-lg font-extrabold text-ink mb-3 break-keep">{a.story}</p>
      <div className="rounded-3xl bg-white p-4 md:p-5">
        <p id="antacid-q" className="font-black text-ink break-keep">{a.q}</p>
        <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-labelledby="antacid-q">
          {a.guess.map((g, i) => (
            <button key={g} role="radio" aria-checked={guess === i} onClick={() => { setGuess(i); setShown(false); }}
              className={`min-h-12 px-4 rounded-2xl border-2 font-extrabold ${guess === i ? 'bg-[#0066D6] border-[#0066D6] text-white' : 'bg-white border-line text-ink hover:border-accent'}`}>{g}</button>
          ))}
        </div>
        <button onClick={check} disabled={guess === null} className="mt-3 min-h-12 px-5 rounded-2xl bg-[#0066D6] text-white font-black disabled:bg-[#C9D3E1]">🧪 {a.check}</button>
        {guess === null && <p className="mt-1 text-sm font-bold text-muted">{a.pick_first}</p>}
      </div>
      {shown && (
        <div className="mt-4 grid md:grid-cols-2 gap-4 animate-pop" aria-live="polite">
          <table className="w-full rounded-2xl overflow-hidden bg-white text-left">
            <thead><tr className="bg-[#EAF3FF]">{a.head.map((h) => <th key={h} className="px-3 py-2 font-black text-ink">{h}</th>)}</tr></thead>
            <tbody>
              {a.rows.map(([ind, res], i) => (
                <tr key={ind} className="border-t border-line">
                  <td className="px-3 py-2 font-bold text-ink">{ind}</td>
                  <td className="px-3 py-2 font-bold text-ink-2">
                    <span className="inline-flex items-center gap-1.5 mr-2 align-middle" aria-hidden>
                      <span className="w-5 h-5 rounded-md border border-line" style={{ background: ANTACID_SWATCH[i][0] }} />→
                      <span className="w-5 h-5 rounded-md border border-line" style={{ background: ANTACID_SWATCH[i][1] }} />
                    </span>{res}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="rounded-3xl bg-[#EAF3FF] border-2 border-[#B9D7FA] p-4">
            <p className="font-black text-ink">{guess === 1 ? `✅ ${a.right}` : `🤔 ${a.wrong}`}</p>
            <p className="mt-2 font-black text-[#5B21B6] break-keep">➡ {a.result}</p>
            <p className="mt-2 font-bold text-ink-2 break-keep">{a.why}</p>
          </div>
        </div>
      )}
      <More><p>⚠️ {a.safe}</p></More>
    </div>
  );
}

export default function Concept() {
  const { t, progress, updateProgress, goTab, conceptJump, speakIf, settings } = useStudent();
  const [zoom, setZoom] = useState(null);
  const [revealed, setRevealed] = useState([]);
  const tableRef = useRef(null);
  const rows = t('concept_ind_rows');
  const head = t('concept_ind_head');
  const story = t('intro_story');
  const caps = t('intro_caps');

  function reveal(i) {
    setRevealed((r) => (r.includes(i) ? r : [...r, i]));
    speakIf(story[i]);
  }

  const slides = [
    {
      title: t('intro_s1_title'),
      content: (
        <div>
          <div className="flex justify-between items-center gap-2 mb-4">
            <p className="text-base md:text-lg font-extrabold text-ink">{t('intro_s1_hint')}</p>
            <SpeakButton text={story.join(' ')} className="bg-white text-accent" />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            {STORY.map((src, i) => {
              const open = revealed.includes(i);
              return (
                <button key={i} onClick={() => reveal(i)} aria-expanded={open} className={`relative rounded-3xl border-4 text-left overflow-hidden bg-white transition-all ${open ? 'border-accent' : 'border-white hover:-translate-y-0.5 hover:shadow-[var(--shadow-2)]'}`}>
                  <span className="block aspect-[4/5] overflow-hidden bg-sky" aria-hidden>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={open && STORY_REAL[i] ? STORY_REAL[i] : src} alt="" className="w-full h-full object-cover" />
                  </span>
                  {open && STORY_REAL[i] && <span className="absolute top-2 left-2 rounded-full bg-ink/80 px-2.5 py-1 text-xs font-bold text-white">{t('cx.real_photo')}</span>}
                  <span className="block px-3 py-3 min-h-[76px] text-center">
                    <span className="block font-extrabold text-ink break-keep">{caps[i]}</span>
                    {open
                      ? <span className="block mt-1 text-sm font-medium text-ink-2 text-left leading-snug">{story[i]}</span>
                      : <span className="block mt-1 text-sm font-black text-accent">👆 {t('intro_tap')}</span>}
                  </span>
                </button>
              );
            })}
          </div>
          {hasVideo(settings, 'intro') && <More><VideoBox slot="intro" /></More>}
        </div>
      ),
    },
    {
      title: t('intro_s3_title'),
      content: (
        <div className="h-full min-h-[320px] flex items-center">
          <div className="w-full bg-accent text-white rounded-3xl p-6 md:p-8 text-center font-black text-2xl md:text-[28px] leading-snug shadow-[0_12px_28px_rgba(0,118,242,0.25)] break-keep">
            {t('intro_question')}
          </div>
        </div>
      ),
    },
    { title: t('cx.sort_title'), content: <SortSlide /> },
    {
      title: t('concept_acid_title'),
      content: (
        <div>
          <div className="flex justify-end items-center mb-2">
            <SpeakButton text={`${t('concept_acid_title')}. ${t('concept_acid_text')}`} className={TYPE.acid.chip} />
          </div>
          <div className="grid md:grid-cols-2 gap-6 items-center">
            <LitmusDemo from="#4169e1" to="#dc143c" fromLabel={t('blue_litmus')} toLabel={t('turned_red')} hint={t('concept_acid_demo')} bg={TYPE.acid.soft} beaker="#fda4af" />
            <div>
              <p className="text-xl text-gray-800 mb-4 leading-relaxed font-bold">{t('concept_acid_text')}</p>
              <div className="flex flex-wrap gap-2">
                {t('concept_acid_examples').map((s) => <span key={s} className={`px-4 py-2 rounded-full font-bold border ${TYPE.acid.chip}`}>{s}</span>)}
              </div>
            </div>
          </div>
          <More><p>{t('easy_litmus')}</p></More>
        </div>
      ),
    },
    {
      title: t('concept_base_title'),
      content: (
        <div>
          <div className="flex justify-end items-center mb-2">
            <SpeakButton text={`${t('concept_base_title')}. ${t('concept_base_text')}`} className={TYPE.base.chip} />
          </div>
          <div className="grid md:grid-cols-2 gap-6 items-center">
            <LitmusDemo from="#dc143c" to="#4169e1" fromLabel={t('red_litmus')} toLabel={t('turned_blue')} hint={t('concept_base_demo')} bg={TYPE.base.soft} beaker="#93c5fd" />
            <div>
              <p className="text-xl text-gray-800 mb-4 leading-relaxed font-bold">{t('concept_base_text')}</p>
              <div className="flex flex-wrap gap-2">
                {t('concept_base_examples').map((s) => <span key={s} className={`px-4 py-2 rounded-full font-bold border ${TYPE.base.chip}`}>{s}</span>)}
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: t('concept_ind_title'),
      content: (
        <div>
          <div className="flex justify-end items-center mb-2">
            <SpeakButton targetRef={tableRef} />
          </div>
          <p className="text-lg font-bold text-gray-800 mb-3">{t('c_ind_one')}</p>
          <p className="text-sm text-gray-600 mb-2">{t('concept_ind_hint')}</p>
          <div className="grid gap-2" ref={tableRef}>
            <div className="grid grid-cols-3 gap-2 text-center font-display text-lg">
              <span className="text-gray-700">{head[0]}</span>
              <span className={TYPE.acid.text}>{TYPE.acid.icon} {head[1]}</span>
              <span className={TYPE.base.text}>{TYPE.base.icon} {head[2]}</span>
            </div>
            {rows.map((r, i) => (
              <button key={i} onClick={() => setZoom(i)} aria-pressed={zoom === i} className={`grid grid-cols-3 gap-2 items-center rounded-2xl p-2 text-sm md:text-base transition-all ${zoom === i ? 'bg-paper ring-4 ring-accent/30' : 'bg-gray-50 hover:bg-paper'}`}>
                <span className="font-bold text-left px-2">{r[0]}</span>
                <span className="flex items-center justify-center gap-2"><span className="w-5 h-5 rounded-full border shrink-0" style={{ background: ZOOM_COLORS[i][0][0] }} />{r[1]}</span>
                <span className="flex items-center justify-center gap-2"><span className="w-5 h-5 rounded-full border shrink-0" style={{ background: ZOOM_COLORS[i][1][0] }} />{r[2]}</span>
              </button>
            ))}
          </div>
          {zoom !== null && (
            <div className="mt-4 grid grid-cols-2 gap-4 animate-pop">
              {[[head[1], ZOOM_COLORS[zoom][0][0], rows[zoom][1]], [head[2], ZOOM_COLORS[zoom][1][0], rows[zoom][2]]].map(([label, c, text]) => (
                <div key={label} className="rounded-3xl p-4 text-center bg-white border-4 border-line">
                  <p className="font-display text-lg mb-2">{label}</p>
                  <div className="mx-auto w-16 h-24 rounded-b-[2rem] border-4 border-gray-300" style={{ background: c }} />
                  <p className="mt-2 font-bold">{rows[zoom][0]} → {text}</p>
                </div>
              ))}
            </div>
          )}
          <More><p>{t('easy_indicator')}</p></More>
        </div>
      ),
    },
    {
      title: t('concept_prop_title'),
      content: (
        <div>
          <div className="flex justify-end items-center mb-2">
            <SpeakButton text={`${t('c_prop_acid')} ${t('c_prop_base')}`} />
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div className={`p-5 rounded-3xl border-2 text-center ${TYPE.acid.soft} ${TYPE.acid.border}`}>
              <p className={`font-display text-2xl mb-2 ${TYPE.acid.text}`}>{TYPE.acid.icon} {t('acid')}</p>
              <p className="text-5xl mb-2" aria-hidden>🥚🫧</p>
              <p className="font-bold text-gray-800">{t('c_prop_acid')}</p>
            </div>
            <div className={`p-5 rounded-3xl border-2 text-center ${TYPE.base.soft} ${TYPE.base.border}`}>
              <p className={`font-display text-2xl mb-2 ${TYPE.base.text}`}>{TYPE.base.icon} {t('base')}</p>
              <p className="text-5xl mb-2" aria-hidden>⚪🫠</p>
              <p className="font-bold text-gray-800">{t('c_prop_base')}</p>
            </div>
          </div>
          <p className="mt-4 text-sm text-gray-600 text-center">{t('concept_prop_link')}</p>
          <More>
            <ul className="list-disc pl-5">
              {[...t('concept_prop_acid'), ...t('concept_prop_base')].map((line) => <li key={line}>{line}</li>)}
            </ul>
            <VideoBox slot="concept" />
          </More>
        </div>
      ),
    },
    { title: t('cx.mix_title'), content: <MixSlide /> },
    { title: t('antacid.title'), content: <AntacidSlide /> },
  ];

  return (
    <Deck
      eyebrow={t('nav_concept')}
      poses={['think', 'wave', 'point', 'tube', 'tube', 'point', 'write', 'tube']}
      slides={slides}
      jump={conceptJump}
      finishLabel={t('concept_finish')}
      onFinish={() => {
        const at = stamp();
        updateProgress((p) => { p.concept = true; p.intro = true; logActivity(p, 'concept', '', at); });
        goTab('lab');
      }}
    />
  );
}
