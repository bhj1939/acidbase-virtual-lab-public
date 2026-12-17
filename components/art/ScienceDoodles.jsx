// 과학 도구 선화 (배경 장식용, 화면 읽기 프로그램에는 숨김)
export const DOODLES = {
  beaker: 'M14 6h36M18 6v12L8 54a4 4 0 0 0 4 6h40a4 4 0 0 0 4-6L46 18V6M12 40h40M22 30h6M22 22h4',
  flask: 'M26 4h12M28 4v18L10 54a4 4 0 0 0 3.5 6h37a4 4 0 0 0 3.5-6L36 22V4M16 44h32M24 50a2 2 0 1 0 4 0 2 2 0 1 0-4 0M33 47a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  tube: 'M24 4h16M26 4v46a6 6 0 0 0 12 0V4M26 30h12M30 40a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  micro: 'M18 58h30M24 58v-6h18v6M30 52c-8-2-12-10-8-18M26 34l10-24 8 3-10 24zM34 8l8 3M40 30a10 10 0 0 1 4 18',
  dropper: 'M40 6a6 6 0 0 1 8 8l-6 6-8-8zM34 12 14 32l-2 10 10-2 20-20M10 50c0 3 2 6 4 6s4-3 4-6-4-8-4-8-4 5-4 8z',
  atom: 'M6 32a26 10 0 1 0 52 0 26 10 0 1 0-52 0M19 9.5a26 10 60 1 0 26 45 26 10 60 1 0-26-45M45 9.5a26 10 120 1 0-26 45 26 10 120 1 0 26-45M29 32a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  lens: 'M10 26a16 16 0 1 0 32 0 16 16 0 1 0-32 0M38 38l16 16M18 22a9 9 0 0 1 8-6',
  rack: 'M6 30h52M6 50h52M10 30v24M54 30v24M18 10v36a4 4 0 0 0 8 0V10M30 10v36a4 4 0 0 0 8 0V10M42 10v36a4 4 0 0 0 8 0V10',
  bubbles: 'M10 40a10 10 0 1 0 20 0 10 10 0 1 0-20 0M33 22a7 7 0 1 0 14 0 7 7 0 1 0-14 0M41 46a5 5 0 1 0 10 0 5 5 0 1 0-10 0M13 14a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
};

export function Doodle({ name, className = '', style, stroke = 'currentColor', width = 2.4 }) {
  return (
    <svg viewBox="0 0 64 64" className={className} style={style} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={DOODLES[name]} />
    </svg>
  );
}

// 넓은 영역에 흩어 놓는 배경 그림 [이름, 왼쪽 %, 위 %, 크기 px, 회전]
const SPOTS = [
  ['beaker', 2, 12, 64, -12], ['flask', 92, 8, 70, 10], ['micro', 1, 50, 74, 0], ['tube', 95, 38, 60, 18], ['dropper', 46, 2, 52, -20],
  ['atom', 90, 66, 70, 0], ['lens', 4, 86, 58, 0], ['rack', 56, 88, 76, 0], ['bubbles', 30, 58, 50, 0], ['flask', 70, 50, 46, -8],
  ['tube', 22, 30, 44, -24], ['atom', 64, 22, 46, 0], ['beaker', 95, 90, 52, 8], ['bubbles', 80, 3, 44, 0], ['dropper', 14, 72, 46, 30],
];

export function DoodleField({ className = '', color = '#2F3B6B', opacity = 0.14 }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} style={{ color, opacity }} aria-hidden>
      {SPOTS.map(([name, x, y, size, rot], i) => (
        <Doodle key={i} name={name} className="absolute h-auto" style={{ left: `${x}%`, top: `${y}%`, width: size, transform: `rotate(${rot}deg)` }} />
      ))}
    </div>
  );
}
