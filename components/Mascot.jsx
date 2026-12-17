'use client';

// 과학자 고양이 "과냥이" — Figma로 만든 3D 그림 (public/cat)
// mood(표정, 상반신): happy | wow | think | cheer | worried | wink (sly·tease는 wink)
// pose(전신): wave | think | tube | write | point | clipboard — pose를 주면 전신 그림을 씀
const FACE = { happy: 'happy', wow: 'wow', think: 'curious', curious: 'curious', cheer: 'cheer', worried: 'worried', wink: 'wink', sly: 'wink', tease: 'wink' };

export function catSrc({ mood = 'happy', pose } = {}) {
  return pose ? `/cat/pose-${pose}.webp` : `/cat/face-${FACE[mood] || 'happy'}.webp`;
}

export default function Mascot({ size = 96, mood = 'happy', pose, className = '', alt = '' }) {
  const sized = /(^|\s)(sm:|md:|lg:)?w-/.test(className); // 클래스로 너비를 정한 경우
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={catSrc({ mood, pose })}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      width={sized ? undefined : size}
      style={sized ? undefined : { width: size, height: 'auto' }}
      className={`select-none object-contain ${className}`}
      draggable={false}
    />
  );
}

// 말풍선과 함께 (표정은 mood로)
export function MascotSays({ children, mood = 'happy', size = 72, className = '' }) {
  return (
    <div className={`flex items-end gap-3 ${className}`}>
      <Mascot size={Math.min(size, 64)} mood={mood} className="shrink-0" />
      <div className="relative flex-1 bg-[#EAF3FF] rounded-2xl rounded-bl-md px-4 py-3 text-ink text-[15px] md:text-base leading-relaxed font-medium" role="status">
        {children}
      </div>
    </div>
  );
}
