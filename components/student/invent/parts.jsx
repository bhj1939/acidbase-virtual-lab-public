'use client';

// 과냥이의 발명연구소 공통 부품
// - 글자 크기는 rem으로 (앱의 '글자 크기' 설정이 그대로 적용됨)
// - 아이콘·캐릭터: Figma로 만든 그림 (public/invent, public/cat/doc-*)
import { Icon } from '@/components/ui';
import { useStudent } from '../StudentContext';

/* eslint-disable @next/next/no-img-element */
export function InvIcon({ name, className = 'w-10 h-10' }) {
  return <img src={`/invent/${name}.webp`} alt="" aria-hidden className={`object-contain shrink-0 select-none ${className}`} draggable={false} />;
}

// 과냥이 박사: basic(기본) · praise(칭찬) · think(생각 중)
export function DocCat({ mood = 'basic', className = '' }) {
  return <img src={`/cat/doc-${mood}.webp`} alt="" aria-hidden className={`object-contain select-none ${className}`} draggable={false} />;
}

// 프로필용 얼굴 사진 (전신 그림을 줄이면 비율이 어색해서 얼굴만 잘라 둔 그림)
export function DocFace({ mood = 'basic', className = 'w-16 h-16' }) {
  return <img src={`/cat/doc-face-${mood}.webp`} alt="" aria-hidden className={`rounded-full object-cover bg-[#F1ECFF] ring-2 ring-white shadow-[var(--shadow-1)] select-none shrink-0 ${className}`} draggable={false} />;
}

// 지시약 종류 배지: 색 점 + 글자 (색만으로 구분하지 않음)
export const KIND_STYLE = {
  learned: { cls: 'bg-[#EAF3FF] text-[#0062CC] ring-[#B9D7FA]', dot: '#0076F2' },
  real: { cls: 'bg-[#E6F6EE] text-[#1E6E47] ring-[#B5E2CB]', dot: '#2E9B67' },
  imagine: { cls: 'bg-[#F1ECFF] text-[#5333B5] ring-[#D6CBFA]', dot: '#6C4BD6' },
};
export function KindBadge({ kind }) {
  const { t } = useStudent();
  const s = KIND_STYLE[kind] || KIND_STYLE.imagine;
  return (
    <span className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg ring-1 text-[0.8125rem] font-extrabold whitespace-nowrap ${s.cls}`}>
      <span className="w-2 h-2 rounded-full" style={{ background: s.dot }} aria-hidden />{t(`inv.kinds.${kind}`)}
    </span>
  );
}

const STEP_ICONS = ['notebook', 'problem', 'shape', 'canva', 'tile-invent'];

// 연구소 화면 틀: 위쪽 경로 + 왼쪽 연구 단계 + 본문 (태블릿 세로·휴대폰에서는 단계가 위로 올라감)
export function LabShell({ step, reached, onStep, onBoard, title, sub, cat, children }) {
  const { t } = useStudent();
  const steps = t('inv.steps');
  return (
    <div className="rounded-[28px] bg-white/95 border border-line shadow-[var(--shadow-2)] overflow-hidden">
      <div className="flex items-center gap-3 px-4 md:px-6 min-h-16 py-2 border-b border-line bg-white">
        <InvIcon name="tile-invent" className="w-9 h-9" />
        <p className="text-[0.9375rem] font-bold text-muted min-w-0 truncate">
          {t('inv.title')} <span className="mx-1.5 text-[#B8C4D6]" aria-hidden>/</span> <span className="text-ink font-extrabold">{steps[step].label}</span>
        </p>
        <button onClick={onBoard} className="ml-auto shrink-0 inline-flex items-center gap-2 h-11 px-3 md:px-4 rounded-xl border border-line text-[0.9375rem] font-extrabold text-ink-2 hover:bg-sky">
          <InvIcon name="tile-board" className="w-6 h-6" /><span className="hidden sm:inline">{t('inv.board')}</span>
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[15rem_1fr]">
        <nav className="border-b lg:border-b-0 lg:border-r border-line bg-[#F7FAFE] p-3 lg:p-4" aria-label={t('inv.steps_label')} data-no-tts>
          <p className="hidden lg:block px-2 pb-3 text-[0.8125rem] font-extrabold text-muted">{t('inv.steps_label')}</p>
          <ol className="flex lg:flex-col gap-1.5 overflow-x-auto">
            {steps.map((s, i) => {
              const open = i <= reached;
              const done = i < reached && i !== step;
              return (
                <li key={s.label} className="shrink-0">
                  <button onClick={() => open && onStep(i)} disabled={!open} aria-current={i === step ? 'step' : undefined}
                    className={`w-full flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors ${i === step ? 'bg-white shadow-[var(--shadow-1)] ring-1 ring-line' : open ? 'hover:bg-white/70' : 'cursor-not-allowed'}`}>
                    <span className="relative">
                      <InvIcon name={STEP_ICONS[i]} className={`w-10 h-10 ${open ? '' : 'opacity-40 grayscale'}`} />
                      {done && <span className="absolute -right-1 -bottom-1 w-5 h-5 rounded-full bg-[#39A672] text-white flex items-center justify-center ring-2 ring-white"><Icon name="check" size={12} /></span>}
                    </span>
                    <span className="min-w-0">
                      <span className={`block text-base font-extrabold leading-tight whitespace-nowrap ${open ? 'text-ink' : 'text-muted'}`}>{s.label}</span>
                      <span className="hidden lg:block text-[0.8125rem] font-bold text-muted">{s.small}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
        <main className="p-5 md:p-7 min-w-0">
          <Mission full={step <= 1} />
          <div className="mt-6 flex items-end gap-4">
            <div className="flex-1 min-w-0">
              <h1 className="text-[1.75rem] md:text-[2rem] font-black text-ink leading-tight break-keep">{title}</h1>
              {sub && <p className="mt-1 text-[1.0625rem] md:text-[1.125rem] font-medium text-ink-2 break-keep">{sub}</p>}
            </div>
            {cat && <DocCat mood={cat} className="hidden md:block w-28 lg:w-36 h-auto -mb-3 shrink-0" />}
          </div>
          <div className="mt-6">{children}</div>
        </main>
      </div>
    </div>
  );
}

// 오늘의 미션: 무엇을 만드는지 모든 단계 맨 위에 (사연·연구 노트에서는 예시까지)
export function Mission({ full }) {
  const { t } = useStudent();
  return (
    <section aria-label={t('inv.mission_tag')} className="rounded-2xl border-2 border-[#D6CBFA] bg-[#F6F3FF] px-4 md:px-5 py-3.5 flex items-start gap-3.5">
      <InvIcon name="indicator" className={full ? 'w-12 h-12' : 'w-9 h-9'} />
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center h-7 px-2.5 rounded-lg bg-[#5333B5] text-white text-[0.8125rem] font-black">{t('inv.mission_tag')}</span>
          <b className={`${full ? 'text-[1.375rem] md:text-[1.5rem]' : 'text-[1.125rem]'} font-black text-ink leading-tight break-keep`}>{t('inv.mission')}</b>
        </p>
        <p className="mt-1 text-[1rem] md:text-[1.0625rem] font-bold text-ink-2 break-keep">{t('inv.mission_sub')}</p>
        {full && <p className="mt-1.5 text-[0.9375rem] font-medium text-[#5333B5] break-keep">{t('inv.mission_ex')}</p>}
      </div>
    </section>
  );
}

// 입력 칸: 아이콘 + 굵은 이름 + 도움말 + 글자 수 (예시는 회색 안내글로만)
export function NoteField({ id, icon, n, label, help, value, onChange, placeholder, rows = 2, max = 60, extra, before }) {
  const { t } = useStudent();
  const ok = value.trim().length >= 2;
  return (
    <div>
      <div className="flex items-center gap-3">
        <InvIcon name={icon} className="w-11 h-11" />
        <div className="min-w-0 flex-1">
          <label htmlFor={id} className="block text-[1.1875rem] font-extrabold text-ink leading-tight break-keep">
            {n && <span className="text-[#0062CC] mr-1.5">{n}.</span>}{label}
          </label>
          {help && <p id={`${id}-help`} className="text-[0.9375rem] font-medium text-muted break-keep">{help}</p>}
        </div>
        {ok && <span className="shrink-0 inline-flex items-center gap-1 text-[0.875rem] font-extrabold text-[#1E6E47]"><Icon name="check" size={16} />{t('inv.written')}</span>}
      </div>
      {before}
      <div className={`mt-2.5 rounded-2xl border-2 bg-white transition-colors focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15 ${ok ? 'border-[#B9D7FA]' : 'border-line'}`}>
        <textarea id={id} rows={rows} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-describedby={help ? `${id}-help` : undefined}
          className="block w-full resize-none bg-transparent px-4 pt-3 pb-1 text-[1.125rem] leading-[1.7] text-ink placeholder:text-[#9AA8BD] focus:outline-none" />
        <p className="px-4 pb-2 text-right text-[0.8125rem] font-bold text-[#64748B]" aria-hidden>{value.length} / {max}</p>
      </div>
      {extra}
    </div>
  );
}

export function PrimaryButton({ children, className = '', ...props }) {
  return (
    <button {...props} className={`inline-flex items-center justify-center gap-2 min-h-14 px-7 rounded-2xl bg-[#0066D6] text-white text-[1.1875rem] font-black shadow-[0_8px_18px_rgba(0,118,242,0.28)] hover:bg-[#0063D1] disabled:bg-[#C9D3E1] disabled:shadow-none disabled:cursor-not-allowed ${className}`}>
      {children}
    </button>
  );
}
