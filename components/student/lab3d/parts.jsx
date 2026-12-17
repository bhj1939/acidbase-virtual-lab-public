'use client';

import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls, RoundedBox } from '@react-three/drei';

// 'rgba(250,250,250,0.5)', 'transparent', '#hex' → { color, opacity }
export function toColor(str, fallback = '#ffffff') {
  if (!str || str === 'transparent') return { color: fallback, opacity: 0.35 };
  const m = String(str).match(/rgba?\(([^)]+)\)/);
  if (m) {
    const [r, g, b, a = 1] = m[1].split(',').map((v) => Number(v.trim()));
    return { color: `rgb(${r},${g},${b})`, opacity: a };
  }
  return { color: str, opacity: 1 };
}

export const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

// 공통 실험대 장면
export function LabScene({ children, camera = [0, 3.2, 7.5], target = [0, 0.8, 0], onPointerMissed }) {
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: camera, fov: 38 }} gl={{ antialias: true, alpha: true }} onPointerMissed={onPointerMissed}>
      <ambientLight intensity={1.0} />
      <hemisphereLight args={['#ffffff', '#fde68a', 0.6]} />
      <directionalLight position={[4, 8, 5]} intensity={1.3} castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[-4, 3, 2]} intensity={0.4} color="#f0abfc" />
      {/* 유리 반사: 실험실 형광등을 흉내 낸 빛판으로 만든 환경 (외부 HDR 파일 없이, 처음 한 번만 그림) */}
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.2} position={[0, 5, -2]} scale={[10, 1.2, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[-6, 2, 1]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[6, 2, 1]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} />
        <Lightformer form="ring" intensity={0.8} color="#fde68a" position={[0, 2, 6]} scale={3} />
      </Environment>
      {/* 실험대 */}
      <RoundedBox args={[11, 0.4, 5]} radius={0.12} position={[0, -0.2, 0]} receiveShadow>
        <meshStandardMaterial color="#fde7c4" roughness={0.8} />
      </RoundedBox>
      <mesh position={[0, -0.41, 2.45]}>
        <boxGeometry args={[11, 0.05, 0.12]} />
        <meshStandardMaterial color="#f59e0b" />
      </mesh>
      {/* 뒷벽 장식 */}
      <mesh position={[0, 2.6, -2.6]}>
        <planeGeometry args={[14, 6]} />
        <meshBasicMaterial color="#f5f3ff" />
      </mesh>
      {[['#fbcfe8', -4.5, 3.6], ['#bae6fd', -3.2, 2.6], ['#fde68a', 3.4, 3.4], ['#bbf7d0', 4.6, 2.4], ['#ddd6fe', 2.2, 4.4]].map(([c, x, y]) => (
        <mesh key={c} position={[x, y, -2.58]}>
          <circleGeometry args={[0.45, 32]} />
          <meshStandardMaterial color={c} />
        </mesh>
      ))}
      <ContactShadows position={[0, 0.005, 0]} opacity={0.35} scale={12} blur={2.2} far={4} />
      <OrbitControls
        target={target}
        enablePan={false}
        minDistance={5}
        maxDistance={11}
        minPolarAngle={0.6}
        maxPolarAngle={1.45}
        minAzimuthAngle={-0.8}
        maxAzimuthAngle={0.8}
      />
      {children}
    </Canvas>
  );
}

// 둥근 바닥 시험관 모양
function tubeProfile(r, h, steps = 10) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r * Math.sin(a), r - r * Math.cos(a)));
  }
  pts.push(new THREE.Vector2(r, h));
  return pts;
}

// 납작 바닥 비커 모양
function beakerProfile(r, h) {
  return [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(r - 0.08, 0),
    new THREE.Vector2(r, 0.08),
    new THREE.Vector2(r, h),
    new THREE.Vector2(r + 0.06, h + 0.04),
  ];
}

// 목표 색으로 부드럽게 바뀌는 액체
export function Liquid({ kind = 'tube', radius, height, color, opacity = 0.85, y = 0, speed = 2.5 }) {
  const mat = useRef();
  const mesh = useRef();
  const target = useMemo(() => new THREE.Color(), []);
  const geom = useMemo(() => {
    const pts = kind === 'tube' ? tubeProfile(radius, 1) : beakerProfile(radius, 1).slice(0, 4);
    return new THREE.LatheGeometry(pts, 40);
  }, [kind, radius]);

  useFrame((_, dt) => {
    if (!mat.current) return;
    target.set(color);
    const k = 1 - Math.exp(-dt * speed);
    mat.current.color.lerp(target, k);
    mat.current.opacity += (opacity - mat.current.opacity) * k;
    if (mesh.current) mesh.current.scale.y += (height - mesh.current.scale.y) * k;
  });

  // 처음 값만 넘기고 이후 변화는 useFrame에서 천천히 따라가게 함 (리렌더 때 값이 덮어써지지 않도록)
  const [initial] = useState(() => ({ color, opacity, height }));
  return (
    <mesh ref={mesh} geometry={geom} position={[0, y, 0]} scale={[1, initial.height, 1]}>
      {/* depthWrite 끔: 용액 속에 넣은 물질·방울이 용액에 가려 흐려지지 않게 */}
      <meshPhysicalMaterial ref={mat} color={initial.color} transparent opacity={initial.opacity} roughness={0.08} clearcoat={0.6} envMapIntensity={0.9} depthWrite={false} />
    </mesh>
  );
}

const glassProps = { color: '#e0f2fe', transparent: true, opacity: 0.28, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false };

export function TestTube({ height = 1.7, radius = 0.22, liquidColor, liquidOpacity = 0.85, fill = 0.55, speed, children, ...props }) {
  const glass = useMemo(() => new THREE.LatheGeometry(tubeProfile(radius, height), 40), [radius, height]);
  return (
    <group {...props}>
      <mesh geometry={glass} castShadow>
        <meshPhysicalMaterial {...glassProps} />
      </mesh>
      <mesh position={[0, height, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.025, 8, 32]} />
        <meshStandardMaterial color="#cbd5e1" />
      </mesh>
      <group scale={[0.9, 1, 0.9]}>
        <Liquid kind="tube" radius={radius} height={height * fill} color={liquidColor} opacity={liquidOpacity} y={0.02} speed={speed} />
      </group>
      {children}
    </group>
  );
}

export function Beaker({ radius = 0.9, height = 1.6, liquidColor, liquidOpacity = 0.6, fill = 0.6, speed, children, ...props }) {
  const glass = useMemo(() => new THREE.LatheGeometry(beakerProfile(radius, height), 48), [radius, height]);
  return (
    <group {...props}>
      <mesh geometry={glass} castShadow>
        <meshPhysicalMaterial {...glassProps} opacity={0.22} />
      </mesh>
      {[0.3, 0.55, 0.8].map((f) => (
        <mesh key={f} position={[-radius * 0.72, height * f, radius * 0.7]} rotation={[0, -Math.PI / 4, 0]}>
          <boxGeometry args={[0.18, 0.02, 0.01]} />
          <meshStandardMaterial color="#94a3b8" />
        </mesh>
      ))}
      <group scale={[0.94, 1, 0.94]}>
        <Liquid kind="beaker" radius={radius} height={height * fill} color={liquidColor} opacity={liquidOpacity} y={0.02} speed={speed} />
      </group>
      {children}
    </group>
  );
}

// ---------------- 스포이트 방울 (중력으로 떨어지고, 물결과 색 번짐이 생김) ----------------
export const GRAVITY = 3.4;
const SQUEEZE = 0.3; // 고무를 눌러 방울이 맺히는 시간(초)

// 누른 뒤 방울이 액체 표면에 닿기까지 걸리는 시간(초) → 부모가 이 시각에 맞춰 액체 색을 바꿈
export function dropHitDelay({ tipY, surfaceY }) {
  return SQUEEZE + Math.sqrt((2 * Math.max(0.05, tipY - surfaceY)) / GRAVITY);
}

// 학생이 고무 부분을 누를 때마다 한 방울씩 떨어지는 스포이트
// presses: 누른 시각(performance.now()) 목록, onSqueeze: 고무를 눌렀을 때
// tipY: 스포이트 끝 높이, surfaceY: 액체 표면 높이 (월드 좌표), cloudColor: 방울이 퍼지며 보이는 색 (방울마다 다르면 배열)
export function DropperDrops({ x = 0, z = 0, tipY, surfaceY, presses = [], onSqueeze, canSqueeze = true, dropColor = '#e9d5ff', dropOpacity = 0.6, cloudColor = '#ffffff', cloudOpacity = 0.7, spread = 0.25, bulbColor = '#f472b6', max = 6 }) {
  const body = useRef();
  const bulb = useRef();
  const drops = useRef([]);
  const ripples = useRef([]);
  const clouds = useRef([]);
  const hover = useRef(false);
  const fall = Math.sqrt((2 * Math.max(0.05, tipY - surfaceY)) / GRAVITY);

  useFrame(({ clock }) => {
    const now = performance.now();
    if (body.current) body.current.position.y = tipY + (presses.length === 0 ? Math.sin(clock.elapsedTime * 2.5) * 0.03 : 0);
    let squeeze = 0;
    for (let i = 0; i < max; i++) {
      const at = presses[i];
      const local = at == null ? -1 : (now - at) / 1000;
      const d = drops.current[i];
      const rp = ripples.current[i];
      const cl = clouds.current[i];
      if (local > 0 && local < SQUEEZE) squeeze = Math.max(squeeze, Math.sin((local / SQUEEZE) * Math.PI));
      if (d) {
        if (local < 0) d.visible = false;
        else if (local < SQUEEZE) {
          // 끝에 방울이 맺힘
          d.visible = true;
          const g = local / SQUEEZE;
          d.scale.set(g, g * 1.15, g);
          d.position.y = tipY - 0.03 - g * 0.05;
        } else {
          const ft = local - SQUEEZE;
          if (ft < fall) {
            d.visible = true;
            d.scale.set(0.9, 1.25, 0.9); // 떨어질 때 살짝 길쭉하게
            d.position.y = tipY - 0.08 - 0.5 * GRAVITY * ft * ft;
          } else d.visible = false;
        }
      }
      const after = local - SQUEEZE - fall; // 표면에 닿은 뒤 시간
      if (rp) {
        const on = local >= 0 && after > 0 && after < 0.9;
        rp.visible = on;
        if (on) {
          const sc = 0.15 + (after / 0.9) * spread * 4;
          rp.scale.set(sc, sc, sc);
          rp.material.opacity = 0.55 * (1 - after / 0.9);
        }
      }
      if (cl) {
        const on = local >= 0 && after > 0 && after < 2.2 && cloudOpacity > 0;
        cl.visible = on;
        if (on) {
          const p = after / 2.2;
          const sc = 0.06 + p * spread * 1.6;
          cl.scale.set(sc, sc * 0.8, sc);
          cl.position.y = surfaceY - 0.05 - p * 0.35; // 아래로 가라앉으며 퍼짐
          cl.material.opacity = cloudOpacity * (1 - p) ** 1.5;
        }
      }
    }
    if (bulb.current) {
      const h = hover.current && canSqueeze ? 0.06 : 0;
      bulb.current.scale.set(1 + squeeze * 0.15 + h, 1 - squeeze * 0.3 + h, 1 + squeeze * 0.15 + h);
    }
  });

  const press = (e) => {
    e.stopPropagation();
    if (canSqueeze && onSqueeze) onSqueeze();
  };
  const dc = toColor(dropColor, '#e9d5ff');
  return (
    <group position={[x, 0, z]}>
      <group ref={body} position={[0, tipY, 0]}>
        <mesh
          ref={bulb}
          position={[0, 1.0, 0]}
          castShadow
          onClick={press}
          onPointerOver={() => { hover.current = true; if (canSqueeze) document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { hover.current = false; document.body.style.cursor = ''; }}
        >
          <sphereGeometry args={[0.19, 24, 16]} />
          <meshStandardMaterial color={bulbColor} roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.065, 0.065, 0.8, 16]} />
          <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.35} roughness={0.05} />
        </mesh>
        <mesh position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.55, 16]} />
          <meshStandardMaterial color={dc.color} transparent opacity={Math.max(0.3, dc.opacity)} />
        </mesh>
        <mesh position={[0, 0.06, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.065, 0.16, 16]} />
          <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.45} />
        </mesh>
      </group>
      {Array.from({ length: max }, (_, i) => (
        <group key={i}>
          <mesh ref={(el) => (drops.current[i] = el)} position={[0, tipY, 0]} visible={false}>
            <sphereGeometry args={[0.05, 14, 12]} />
            <meshPhysicalMaterial color={dc.color} transparent opacity={Math.max(0.45, dropOpacity)} roughness={0.05} />
          </mesh>
          <mesh ref={(el) => (ripples.current[i] = el)} position={[0, surfaceY + 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
            <ringGeometry args={[0.8, 1, 32]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.5} depthWrite={false} />
          </mesh>
          <mesh ref={(el) => (clouds.current[i] = el)} position={[0, surfaceY, 0]} visible={false}>
            <sphereGeometry args={[1, 20, 14]} />
            <meshStandardMaterial color={Array.isArray(cloudColor) ? cloudColor[i] || '#ffffff' : cloudColor} transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ---------------- 병을 기울여 붓기 (액체 줄기가 흘러내림) ----------------
// 시약병 겉에 붙인 종이 이름표 (실제 시약병처럼 병에 이름이 쓰여 있음)
function useBottleLabel(text) {
  return useMemo(() => {
    if (!text) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 192;
    const g = c.getContext('2d');
    g.fillStyle = '#fffdf7';
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#0B2A5B';
    g.fillRect(0, 0, c.width, 22);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 58px "Noto Sans KR", sans-serif';
    const words = String(text).split(' ');
    const lines = words.length > 2 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [text];
    lines.forEach((l, i) => g.fillText(l, c.width / 2, lines.length === 1 ? 110 : 78 + i * 66, c.width - 30));
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [text]);
}

// startAt: 붓기 시작 시각(performance.now), from~to: 붓는 구간(초), x: 병 위치, mouthX: 줄기가 떨어지는 곳
// label: 병에 쓰인 이름 (병 몸통의 종이 이름표 + 병 위 이름표) — 준비하기를 누르면 두 병이 함께 나타나 무엇을 붓는지 보임
export function PouringBottle({ x = 1.6, mouthX = 0.35, startAt = -1, from = 0, to = 1.2, liquid = '#eef2f6', cap = '#64748b', surfaceY = 0.9, label = '' }) {
  const g = useRef();
  const stream = useRef();
  const tag = useRef();
  const inner = useRef();
  const paper = useBottleLabel(label);
  useFrame(({ clock }) => {
    const el = startAt < 0 ? -1 : (performance.now() - startAt) / 1000;
    const p = el < from ? 0 : el > to ? 0 : (el - from) / (to - from);
    const tilt = p > 0 ? Math.sin(Math.min(1, p * 1.6) * (Math.PI / 2)) * (p > 0.85 ? (1 - p) / 0.15 : 1) : 0;
    const shown = el >= 0 && el <= to + 0.8;
    if (g.current) {
      g.current.visible = shown;
      // 병 입구가 가운데 비커 쪽을 향하도록: 오른쪽 병은 왼쪽으로, 왼쪽 병은 오른쪽으로 기울임
      g.current.rotation.z = tilt * 1.9 * (x >= 0 ? 1 : -1);
      g.current.position.y = 2.2 + Math.min(1, Math.max(0, el - from + 0.5)) * 0.25;
    }
    // 부은 만큼 병 속 용액이 줄어듦
    if (inner.current) {
      const left = el < from ? 1 : el > to ? 0.15 : 1 - 0.85 * ((el - from) / (to - from));
      inner.current.scale.y = Math.max(0.15, left);
      inner.current.position.y = 0.03 + 0.33 * inner.current.scale.y;
    }
    if (tag.current) tag.current.visible = shown;
    if (stream.current) {
      const on = p > 0.2 && p < 0.88;
      stream.current.visible = on;
      const top = 2.25;
      const len = Math.max(0.1, top - surfaceY);
      const w = 1 + Math.sin(clock.elapsedTime * 18) * 0.12; // 줄기가 살짝 출렁임
      stream.current.scale.set(w, len, w);
      stream.current.position.set(mouthX, top - len / 2, 0);
    }
  });
  return (
    <group>
      <group ref={g} position={[x, 2.2, 0]} visible={false}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.32, 0.9, 28]} />
          <meshPhysicalMaterial {...glassProps} opacity={0.32} />
        </mesh>
        <mesh ref={inner} position={[0, 0.36, 0]}>
          <cylinderGeometry args={[0.26, 0.28, 0.66, 28]} />
          <meshPhysicalMaterial color={liquid} transparent opacity={0.88} roughness={0.08} clearcoat={0.6} />
        </mesh>
        {paper && (
          <mesh position={[0, 0.42, 0]}>
            <cylinderGeometry args={[0.322, 0.322, 0.34, 32, 1, true, -Math.PI * 0.42, Math.PI * 0.84]} />
            <meshStandardMaterial map={paper} roughness={0.9} side={THREE.FrontSide} />
          </mesh>
        )}
        <mesh position={[0, 0.98, 0]}>
          <cylinderGeometry args={[0.12, 0.24, 0.2, 20]} />
          <meshPhysicalMaterial {...glassProps} opacity={0.35} />
        </mesh>
        <mesh position={[0, 1.1, 0]}>
          <cylinderGeometry args={[0.125, 0.125, 0.06, 20]} />
          <meshStandardMaterial color={cap} />
        </mesh>
      </group>
      {label && (
        <group ref={tag} visible={false}>
          <Label {...nameLines(label)} subColor="#334155" color="#0B2A5B" position={[x, 3.75, 0]} width={1.75} />
        </group>
      )}
      <mesh ref={stream} visible={false}>
        <cylinderGeometry args={[0.03, 0.05, 1, 10, 1, true]} />
        <meshPhysicalMaterial color={liquid} transparent opacity={0.75} roughness={0.05} clearcoat={0.8} />
      </mesh>
    </group>
  );
}

// ---------------- 기포 (아래에서 올라와 표면에서 사라짐) ----------------
const BUBBLE_SEEDS = Array.from({ length: 18 }, (_, i) => ({ a: (i * 2.399) % (Math.PI * 2), r: 0.05 + ((i * 37) % 10) / 40, off: ((i * 53) % 17) / 17, sp: 0.55 + ((i * 29) % 7) / 10, size: 0.025 + ((i * 13) % 5) / 200 }));
export function Bubbles({ bottomY, surfaceY, active, strength = 1 }) {
  const refs = useRef([]);
  useFrame(({ clock }) => {
    const h = surfaceY - bottomY;
    BUBBLE_SEEDS.forEach((b, i) => {
      const m = refs.current[i];
      if (!m) return;
      const on = active && i < Math.ceil(BUBBLE_SEEDS.length * strength);
      m.visible = on;
      if (!on) return;
      const p = (clock.elapsedTime * b.sp * 0.6 + b.off) % 1;
      const wobble = Math.sin(clock.elapsedTime * 6 + i) * 0.015;
      m.position.set(Math.cos(b.a) * b.r + wobble, bottomY + p * h, Math.sin(b.a) * b.r);
      const s = b.size * (0.7 + p * 0.8);
      m.scale.set(s, s, s);
    });
  });
  return (
    <group>
      {BUBBLE_SEEDS.map((b, i) => (
        <mesh key={i} ref={(el) => (refs.current[i] = el)} visible={false}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshPhysicalMaterial color="#ffffff" transparent opacity={0.65} roughness={0} />
        </mesh>
      ))}
    </group>
  );
}

// 긴 이름은 두 줄로 (시험관 위 이름표)
export function nameLines(name) {
  if (name.length <= 8) return { text: name };
  const words = name.split(' ');
  let best = 1;
  for (let i = 1; i < words.length; i++) if (Math.abs(words.slice(0, i).join(' ').length - name.length / 2) < Math.abs(words.slice(0, best).join(' ').length - name.length / 2)) best = i;
  return { text: words.slice(0, best).join(' '), sub: words.slice(best).join(' ') };
}

// WebGL 사용 가능 여부
export function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

// 3D 장면 안 이름표 (HTML 대신 그림으로 그려서 화면 이동 시 오류가 없게 함)
export function Label({ text, sub, color = '#374151', subColor = '#7c3aed', position = [0, 0, 0], width = 1.6, onClick }) {
  const texture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = sub ? 200 : 140;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.strokeStyle = '#ddd6fe';
    g.lineWidth = 10;
    const r = 50;
    g.beginPath();
    g.roundRect(6, 6, c.width - 12, c.height - 12, r);
    g.fill();
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.font = 'bold 64px "Noto Sans KR", sans-serif';
    let t = text;
    while (g.measureText(t).width > c.width - 40 && t.length > 2) t = t.slice(0, -1);
    g.fillText(t === text ? t : t + '…', c.width / 2, sub ? 72 : c.height / 2 + 4);
    if (sub) {
      g.fillStyle = subColor;
      g.font = 'bold 48px "Noto Sans KR", sans-serif';
      g.fillText(sub, c.width / 2, 148);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, aspect: c.height / c.width };
  }, [text, sub, color, subColor]);
  return (
    <sprite position={position} scale={[width, width * texture.aspect, 1]} onClick={onClick}>
      <spriteMaterial map={texture.tex} transparent depthWrite={false} />
    </sprite>
  );
}
