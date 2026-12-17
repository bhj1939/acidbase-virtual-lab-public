'use client';

// 공통 UI 컴포넌트 (Canva 시안: 흰 바탕 · 파란 강조 · 굵은 고딕)
import { useEffect, useRef } from 'react';
import { gsap, reducedMotion } from '@/lib/motion';
import Icon from './Icon';
import Mascot from '@/components/Mascot';

export { Icon };

// 버튼: 파란 기본 버튼, 흰 보조 버튼 (Canva 시안)
const BTN = {
  primary: 'bg-accent text-white shadow-[0_6px_16px_rgba(0,118,242,0.28)] hover:bg-[#0063D1] active:translate-y-px',
  accent: 'bg-sun text-ink shadow-[0_6px_16px_rgba(255,196,0,0.3)] hover:brightness-105 active:translate-y-px',
  secondary: 'bg-white text-ink border border-line shadow-[var(--shadow-1)] hover:bg-sky active:translate-y-px',
  ghost: 'text-ink-2 hover:bg-ink/5',
  danger: 'bg-white text-red-700 border border-red-200 hover:bg-red-50',
};
const SIZE = { sm: 'min-h-9 px-3.5 text-sm rounded-xl', md: 'min-h-11 px-5 text-[15px] rounded-2xl', lg: 'min-h-14 px-7 text-lg rounded-2xl' };

export function Button({ variant = 'primary', size = 'md', icon, iconRight, className = '', children, ...props }) {
  return (
    <button {...props} className={`inline-flex items-center justify-center gap-2 font-extrabold tracking-tight transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${BTN[variant]} ${SIZE[size]} ${className}`}>
      {icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} />}
      {children}
      {iconRight && <Icon name={iconRight} size={size === 'sm' ? 16 : 18} />}
    </button>
  );
}

export function Card({ as: Tag = 'div', className = '', children, ...props }) {
  return <Tag {...props} className={`bg-white border border-line rounded-3xl shadow-[var(--shadow-2)] ${className}`}>{children}</Tag>;
}

const BADGE = {
  neutral: 'bg-ink/5 text-ink-2',
  success: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
  warn: 'bg-amber-50 text-amber-900 ring-1 ring-amber-200',
  info: 'bg-accent-soft text-accent ring-1 ring-blue-200',
  danger: 'bg-red-50 text-red-800 ring-1 ring-red-200',
};
export function Badge({ tone = 'neutral', className = '', children }) {
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-extrabold whitespace-nowrap ${BADGE[tone]} ${className}`}>{children}</span>;
}

// 화면 제목: 파란 작은 제목 + 아주 굵은 큰 제목, 오른쪽에 과냥이 (pose: 전신 그림)
export function PageHeader({ eyebrow, title, desc, actions, pose, mood }) {
  const cat = pose || mood;
  return (
    <div className="relative flex flex-wrap items-end justify-between gap-4 mb-6">
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="text-sm md:text-base font-extrabold text-accent mb-1.5">{eyebrow}</p>}
        <h1 className="text-[30px] sm:text-[38px] lg:text-[46px] leading-[1.15] font-black text-ink break-keep">{title}</h1>
        {desc && <p className="text-muted mt-2 text-base md:text-lg font-medium max-w-2xl break-keep">{desc}</p>}
        {actions && <div className="flex flex-wrap gap-2 mt-4">{actions}</div>}
      </div>
      {cat && <Mascot pose={pose} mood={mood} className="hidden md:block w-32 lg:w-40 h-auto -mb-2 shrink-0" />}
    </div>
  );
}

export function SectionTitle({ children, aside }) {
  return (
    <div className="flex items-center justify-between gap-2 mb-3">
      <h2 className="text-xl md:text-2xl font-black text-ink">{children}</h2>
      {aside}
    </div>
  );
}

// 진행 막대 (값이 바뀌면 부드럽게 늘어남)
export function Progress({ value, max = 1, label, tone = 'ink' }) {
  const ref = useRef(null);
  const pct = Math.round((Math.min(max, Math.max(0, value)) / (max || 1)) * 100);
  useEffect(() => {
    if (!ref.current) return;
    if (reducedMotion()) gsap.set(ref.current, { width: `${pct}%` });
    else gsap.to(ref.current, { width: `${pct}%`, duration: 0.8, ease: 'power3.out' });
  }, [pct]);
  return (
    <div className="w-full" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
      <div className="h-3 rounded-full overflow-hidden bg-[#E3EDFB]">
        <div ref={ref} className={`h-full rounded-full ${tone === 'ink' ? 'bg-ink' : 'bg-accent'}`} style={{ width: 0 }} />
      </div>
    </div>
  );
}

// 숫자가 0에서 올라가며 표시됨 (실제 값만 표시)
export function CountUp({ value, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const n = Number(value) || 0;
    if (reducedMotion() || !Number.isFinite(n)) {
      el.textContent = String(value);
      return;
    }
    const o = { v: 0 };
    const tw = gsap.to(o, { v: n, duration: 0.9, ease: 'power2.out', onUpdate: () => (el.textContent = String(Math.round(o.v))) });
    return () => tw.kill();
  }, [value]);
  return <span ref={ref} className={className}>{value}</span>;
}

export function Stat({ label, value, suffix, hint }) {
  return (
    <Card className="p-4">
      <p className="text-sm text-muted font-medium">{label}</p>
      <p className="mt-1 text-[28px] font-extrabold tracking-tight text-ink leading-none">
        <CountUp value={value} />{suffix && <span className="text-base font-bold text-muted ml-1">{suffix}</span>}
      </p>
      {hint && <p className="text-xs text-muted mt-2">{hint}</p>}
    </Card>
  );
}

export function Field({ label, hint, id, children }) {
  return (
    <label htmlFor={id} className="block">
      <span className="block text-sm font-bold text-ink mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted mt-1">{hint}</span>}
    </label>
  );
}
export const inputClass = 'w-full min-h-11 px-3.5 py-2.5 rounded-2xl border border-line bg-[#F7FAFF] text-ink placeholder:text-[#9aa3b5] focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25';

// 모달: 열릴 때 살짝 커지며 등장, Esc로 닫기, 처음 포커스는 패널로
export function Modal({ open, onClose, label, children, wide = false }) {
  const panel = useRef(null);
  const overlay = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    panel.current?.focus();
    if (!reducedMotion()) {
      gsap.fromTo(overlay.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 });
      gsap.fromTo(panel.current, { autoAlpha: 0, y: 16, scale: 0.98 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.3, ease: 'power3.out' });
    }
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div ref={overlay} className="fixed inset-0 z-50 bg-ink/45 flex items-center justify-center p-3 md:p-6" onClick={onClose}>
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}
        className={`bg-white rounded-3xl shadow-[var(--shadow-3)] w-full ${wide ? 'max-w-4xl' : 'max-w-2xl'} max-h-[90vh] overflow-y-auto focus:outline-none`}>
        {children}
      </div>
    </div>
  );
}
