'use client';

// 그림책 느낌의 실험실 일러스트 (SVG)
// - 창문·선반·실험대·시험관대·비커·용액 병
// - 구름·기포는 CSS로 살짝 움직임 (움직임 줄이기면 멈춤)
// - 과냥이 사건 영상에서 GSAP으로 움직일 수 있게 data-* 이름을 붙여 둠
//   [data-bottle] 실험대 위 병, [data-label] 병 이름표, [data-splash] 쏟아진 용액, [data-tube] 시험관

// 실험대 위 병 (x: 병 중심, liquid: 용액 색, cap: 뚜껑 색)
export const BENCH_BOTTLES = [
  { x: 100, liquid: '#fff3a6', cap: '#f59f00' },
  { x: 170, liquid: '#e9f1f7', cap: '#4dabf7' },
  { x: 240, liquid: '#c5e7ff', cap: '#228be6' },
  { x: 560, liquid: '#b197fc', cap: '#7048e8' },
  { x: 630, liquid: '#f3f4f6', cap: '#e64980' },
  { x: 700, liquid: '#ffd8a8', cap: '#fd7e14' },
];
const SPLASH = ['#ff8787', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc', '#f783ac'];

export default function LabScene({ labels = [], className = '', title }) {
  return (
    <svg viewBox="0 0 800 450" className={`block w-full h-auto ${className}`} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id="ls-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e7f4ff" />
          <stop offset="1" stopColor="#f6fbff" />
        </linearGradient>
        <linearGradient id="ls-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fd0ff" />
          <stop offset="1" stopColor="#d6efff" />
        </linearGradient>
        <linearGradient id="ls-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2c48d" />
          <stop offset="1" stopColor="#e2a565" />
        </linearGradient>
        <clipPath id="ls-window"><rect x="300" y="38" width="200" height="170" rx="10" /></clipPath>
      </defs>

      {/* 벽 · 아래 벽판 · 바닥 */}
      <rect width="800" height="450" fill="url(#ls-wall)" />
      <rect y="250" width="800" height="200" fill="#fdf1dc" />
      <rect y="250" width="800" height="6" fill="#f5dfb8" />
      <rect y="420" width="800" height="30" fill="#f0dcbc" />

      {/* 창문 */}
      <g>
        <rect x="292" y="30" width="216" height="186" rx="14" fill="#ffffff" />
        <g clipPath="url(#ls-window)">
          <rect x="300" y="38" width="200" height="170" fill="url(#ls-sky)" />
          <circle cx="455" cy="78" r="20" fill="#ffe066" />
          <g className="ls-cloud"><ellipse cx="350" cy="80" rx="30" ry="12" fill="#fff" /><ellipse cx="368" cy="72" rx="18" ry="12" fill="#fff" /></g>
          <g className="ls-cloud ls-cloud-2"><ellipse cx="430" cy="130" rx="26" ry="10" fill="#fff" /><ellipse cx="444" cy="123" rx="14" ry="10" fill="#fff" /></g>
          <path d="M300 208 Q350 168 400 186 Q450 160 500 190 L500 208 Z" fill="#8ce99a" />
        </g>
        <rect x="397" y="38" width="6" height="170" fill="#ffffff" />
        <rect x="300" y="120" width="200" height="6" fill="#ffffff" />
        {/* 화분 */}
        <path d="M312 216 L340 216 L336 236 L316 236 Z" fill="#ff922b" />
        <path d="M326 216 Q314 196 320 186 Q330 200 326 216 Q334 194 344 192 Q340 206 326 216" fill="#51cf66" />
        <path d="M460 216 L488 216 L484 236 L464 236 Z" fill="#74c0fc" />
        <circle cx="474" cy="204" r="12" fill="#69db7c" /><circle cx="466" cy="196" r="7" fill="#8ce99a" />
      </g>

      {/* 왼쪽 선반 */}
      <g>
        <rect x="40" y="92" width="200" height="8" rx="4" fill="#d9a066" />
        <rect x="40" y="172" width="200" height="8" rx="4" fill="#d9a066" />
        {[['#ffa8a8', 60], ['#ffe066', 92], ['#8ce99a', 124], ['#74c0fc', 156], ['#d0bfff', 188]].map(([c, x], i) => (
          <g key={i}>
            <rect x={x} y={56} width="22" height="36" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
            <rect x={x + 2} y={70} width="18" height="20" rx="4" fill={c} />
            <rect x={x + 5} y={48} width="12" height="9" rx="2" fill="#94a3b8" />
          </g>
        ))}
        {/* 책 */}
        {[['#4dabf7', 58, 46], ['#ff8787', 74, 40], ['#ffd43b', 90, 50], ['#63e6be', 108, 44]].map(([c, x, h], i) => (
          <rect key={i} x={x} y={172 - h} width="14" height={h} rx="3" fill={c} />
        ))}
        {/* 지구본 */}
        <circle cx="190" cy="146" r="20" fill="#74c0fc" />
        <path d="M176 138 Q186 132 192 140 Q198 150 186 156 Q178 150 176 138 Z M196 130 Q206 136 204 146 Q198 142 196 130 Z" fill="#8ce99a" />
        <rect x="186" y="166" width="8" height="6" fill="#adb5bd" />
      </g>

      {/* 오른쪽 선반 */}
      <g>
        <rect x="560" y="100" width="200" height="8" rx="4" fill="#d9a066" />
        <rect x="560" y="180" width="200" height="8" rx="4" fill="#d9a066" />
        {[['#fcc2d7', 578], ['#a5d8ff', 612], ['#ffec99', 646]].map(([c, x], i) => (
          <g key={i}>
            <path d={`M${x + 8} 64 L${x + 18} 64 L${x + 18} 76 L${x + 28} 100 L${x - 2} 100 L${x + 8} 76 Z`} fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" strokeLinejoin="round" />
            <path d={`M${x + 3} 88 L${x + 23} 88 L${x + 28} 100 L${x - 2} 100 Z`} fill={c} />
          </g>
        ))}
        <rect x="690" y="58" width="52" height="42" rx="6" fill="#fff" stroke="#cbd5e1" strokeWidth="2" />
        <path d="M698 90 L708 74 L716 84 L724 70 L734 90" stroke="#ff6b6b" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {/* 현미경 */}
        <g transform="translate(600 120)">
          <rect x="0" y="52" width="44" height="8" rx="3" fill="#495057" />
          <path d="M14 52 L14 40 Q14 30 24 28 L30 14" stroke="#495057" strokeWidth="7" fill="none" strokeLinecap="round" />
          <rect x="22" y="0" width="12" height="22" rx="3" fill="#868e96" transform="rotate(20 28 10)" />
          <rect x="8" y="36" width="30" height="5" rx="2" fill="#adb5bd" />
        </g>
        <circle cx="712" cy="150" r="22" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
        <path d="M712 134 L712 150 L724 156" stroke="#495057" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>

      {/* 실험대 */}
      <g>
        <rect x="20" y="330" width="760" height="18" rx="6" fill="url(#ls-wood)" />
        <rect x="40" y="348" width="720" height="76" rx="6" fill="#f7d9ad" />
        {[60, 300, 540].map((x) => (
          <g key={x}>
            <rect x={x} y="358" width="200" height="56" rx="8" fill="#fbe5c4" stroke="#eac393" strokeWidth="2" />
            <rect x={x + 84} y="380" width="32" height="6" rx="3" fill="#d9a066" />
          </g>
        ))}
      </g>

      {/* 시험관대 */}
      <g>
        <rect x="350" y="300" width="110" height="10" rx="3" fill="#b07a45" />
        <rect x="350" y="322" width="110" height="8" rx="3" fill="#b07a45" />
        <rect x="352" y="300" width="6" height="30" fill="#9a6838" />
        <rect x="452" y="300" width="6" height="30" fill="#9a6838" />
        {['#ff8fab', '#b197fc', '#69db7c', '#ffd43b'].map((c, i) => (
          <g key={c} data-tube={i}>
            <rect x={366 + i * 22} y="262" width="14" height="66" rx="7" fill="#ffffff" fillOpacity="0.85" stroke="#adb5bd" strokeWidth="2" />
            <rect x={368 + i * 22} y="292" width="10" height="34" rx="5" fill={c} className="ls-shimmer" />
          </g>
        ))}
      </g>

      {/* 끓는 플라스크 + 기포 */}
      <g>
        <rect x="474" y="318" width="40" height="12" rx="3" fill="#868e96" />
        <path d="M486 270 L502 270 L502 286 L516 316 Q518 320 512 320 L476 320 Q470 320 472 316 L486 286 Z" fill="#ffffff" fillOpacity="0.9" stroke="#adb5bd" strokeWidth="2" strokeLinejoin="round" />
        <path d="M480 302 L508 302 L516 316 Q518 320 512 320 L476 320 Q470 320 472 316 Z" fill="#63e6be" />
        <circle cx="490" cy="312" r="3" fill="#fff" className="ls-bubble" />
        <circle cx="498" cy="310" r="2" fill="#fff" className="ls-bubble ls-bubble-2" />
        <circle cx="494" cy="314" r="2.5" fill="#fff" className="ls-bubble ls-bubble-3" />
      </g>

      {/* 쏟아진 용액 (사건 영상에서 나타남) */}
      <g>
        {SPLASH.map((c, i) => (
          <ellipse key={c} data-splash={i} cx={110 + i * 120} cy={338} rx="48" ry="10" fill={c} opacity="0" />
        ))}
      </g>

      {/* 용액 병 */}
      {BENCH_BOTTLES.map((b, i) => (
        <g key={i} data-bottle={i}>
          <rect x={b.x - 22} y="262" width="44" height="68" rx="10" fill="#ffffff" fillOpacity="0.9" stroke="#adb5bd" strokeWidth="2" />
          <rect x={b.x - 19} y="288" width="38" height="39" rx="8" fill={b.liquid} />
          <rect x={b.x - 10} y="248" width="20" height="16" rx="3" fill={b.cap} />
          <g data-label={i}>
            <rect x={b.x - 20} y="294" width="40" height="20" rx="4" fill="#ffffff" stroke="#dee2e6" strokeWidth="1.5" />
            {labels[i] && (
              <text x={b.x} y="308" textAnchor="middle" fontSize={labels[i].length > 4 ? 8 : 10} fontWeight="700" fill="#343a40">{labels[i]}</text>
            )}
          </g>
        </g>
      ))}
    </svg>
  );
}
