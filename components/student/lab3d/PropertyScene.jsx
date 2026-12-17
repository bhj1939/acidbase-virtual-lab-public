'use client';

import { useRef } from 'react';
import { BackSide, Color, FrontSide } from 'three';
import { useFrame } from '@react-three/fiber';
import { Beaker, Bubbles, Label, LabScene, ease, nameLines } from './parts';

const R = 0.8;
const H = 1.5;
const SURFACE = 0.02 + H * 0.6;
const BOTTOM = 0.06;
const DROP_FROM = 2.3;
const FALL_END = 1.1; // 물질이 바닥에 닿는 시각(초)
const REACT = 3.0; // 화면 속 반응 시간(초) — 실제로는 훨씬 오래 걸림

// 가루: 작은 알갱이 여러 개가 바닥에 쌓여 작은 더미가 됨 (고정된 값 → 매번 같은 모양)
// 알갱이마다 밝기를 조금씩 달리하고 더미 아래쪽은 어둡게 해서, 연한 용액 속에서도 가루가 보이게 함
const GRAINS = Array.from({ length: 90 }, (_, i) => {
  const a = i * 2.399;
  const ring = Math.sqrt((i + 0.5) / 90);
  const r = 0.02 + ring * 0.36;
  const h = 0.12 * (1 - ring) ** 1.3; // 가운데가 볼록한 더미
  return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.015 + h + ((i * 7) % 5) * 0.004, delay: (i % 11) * 0.03, shade: 0.78 + ((i * 37) % 23) / 100, size: (0.026 + ((i * 13) % 6) * 0.003) * 1.35 };
});

// 달걀 껍데기 조각: 겉은 갈색, 안쪽은 흰 막 (구의 일부를 잘라 휜 조각을 만듦)
const SHARDS = [
  { pos: [0, 0, 0], rot: [0.3, 0, 0.2], phi: 1.4, theta: 0.9, r: 0.42 },
  { pos: [0.3, -0.02, 0.12], rot: [1.6, 0.8, -0.4], phi: 1.0, theta: 0.7, r: 0.34 },
  { pos: [-0.28, -0.03, -0.1], rot: [2.4, -0.6, 0.9], phi: 1.1, theta: 0.75, r: 0.32 },
];

function progress(startAt) {
  return startAt < 0 ? -1 : (performance.now() - startAt) / 1000;
}

// 공기 중에서는 빠르게, 용액 속에서는 천천히 가라앉음
function fallY(t, restY) {
  const airTime = 0.45;
  if (t <= 0) return DROP_FROM;
  if (t < airTime) return DROP_FROM - (DROP_FROM - SURFACE) * (t / airTime) ** 2;
  return Math.max(restY, SURFACE - (t - airTime) * 1.6);
}

function Powder({ color, grains, s, fade }) {
  return GRAINS.map((g, i) => {
    const c = new Color(color).multiplyScalar(g.shade * (0.75 + 0.25 * Math.min(1, g.y / 0.1 + 0.3)));
    return (
      <mesh key={i} ref={(el) => (grains.current[i] = el)} castShadow>
        <icosahedronGeometry args={[g.size, 0]} />
        <meshStandardMaterial color={c} roughness={0.95} transparent opacity={fade} />
      </mesh>
    );
  });
}

function Piece({ look, color, result, startAt }) {
  const group = useRef();
  const grains = useRef([]);
  const solid = useRef();
  const mats = useRef([]);
  useFrame(() => {
    const el = progress(startAt);
    if (!group.current) return;
    group.current.visible = el >= 0;
    if (el < 0) return;
    const r = Math.min(1, Math.max(0, (el - FALL_END) / REACT));
    // 크기 변화를 크게 보여 줌: 기포가 생기며 녹으면 거의 다 사라지고, 천천히 녹으면 1/3 정도 남음
    const target = result === 'bubble' ? 0.08 : result === 'slow' ? 0.35 : 1;
    const s = 1 - (1 - target) * ease(r);
    const fade = result === 'slow' ? 1 - 0.5 * ease(r) : result === 'bubble' ? 1 - 0.6 * ease(r) : 1;
    if (look === 'powder') {
      GRAINS.forEach((g, i) => {
        const m = grains.current[i];
        if (!m) return;
        m.position.set(g.x * (0.4 + s * 0.6), fallY(el - g.delay, BOTTOM + g.y * s), g.z * (0.4 + s * 0.6));
        m.scale.setScalar(Math.max(0.05, s));
        m.rotation.set(i, i * 0.7, 0);
        m.material.opacity = fade;
      });
    } else if (solid.current) {
      solid.current.position.y = fallY(el, BOTTOM + (look === 'shell' ? 0.13 : 0.27) * s);
      solid.current.scale.setScalar(s);
      solid.current.rotation.y = el * 0.2;
      mats.current.forEach((m) => m && (m.opacity = fade));
    }
  });
  const keep = (el) => el && !mats.current.includes(el) && mats.current.push(el);
  return (
    <group ref={group} visible={false} renderOrder={2}>
      {look === 'powder' && <Powder color={color} grains={grains} s={1} fade={1} />}
      {look === 'shell' && (
        <group ref={solid}>
          {SHARDS.map((sh, i) => (
            <group key={i} position={sh.pos} rotation={sh.rot}>
              <mesh castShadow>
                <sphereGeometry args={[sh.r, 20, 14, 0, sh.phi, 0, sh.theta]} />
                <meshStandardMaterial ref={keep} color={color} roughness={0.75} transparent side={FrontSide} />
              </mesh>
              <mesh scale={0.97}>
                <sphereGeometry args={[sh.r, 20, 14, 0, sh.phi, 0, sh.theta]} />
                <meshStandardMaterial ref={keep} color="#f8f4ec" roughness={0.6} transparent side={BackSide} />
              </mesh>
            </group>
          ))}
        </group>
      )}
      {look === 'chunk' && (
        <group ref={solid}>
          {/* 삶은 달걀흰자: 매끈하고 반짝이는 흰 덩어리 (살짝 비치는 느낌) */}
          <mesh castShadow scale={[1.25, 0.78, 1]}>
            <sphereGeometry args={[0.37, 32, 24]} />
            <meshPhysicalMaterial ref={keep} color={color} roughness={0.25} clearcoat={0.8} clearcoatRoughness={0.2} sheen={0.6} sheenColor="#fff7e6" transparent />
          </mesh>
          <mesh position={[0.22, 0.06, 0.15]} scale={[0.7, 0.5, 0.6]} castShadow>
            <sphereGeometry args={[0.29, 28, 20]} />
            <meshPhysicalMaterial ref={keep} color={color} roughness={0.25} clearcoat={0.8} clearcoatRoughness={0.2} sheen={0.6} sheenColor="#fff7e6" transparent />
          </mesh>
        </group>
      )}
    </group>
  );
}

function ReactionBubbles({ startAt, on }) {
  const g = useRef();
  useFrame(() => {
    const r = (progress(startAt) - FALL_END) / REACT;
    if (g.current) g.current.visible = on && r > 0 && r < 1.1;
  });
  return (
    <group ref={g} visible={false}>
      <Bubbles bottomY={BOTTOM + 0.08} surfaceY={SURFACE} active={on} />
    </group>
  );
}

// 활동 B 3D: 같은 물질을 두 비커에 함께 넣고 비교
export { FALL_END, REACT };

export default function PropertyScene({ material, truth, startAt, acidLabel, baseLabel }) {
  return (
    <LabScene camera={[0, 2.6, 5.3]} target={[0, 0.75, 0]}>
      {[['acid', -1.45, '#b9d6f2', acidLabel], ['base', 1.45, '#b9d6f2', baseLabel]].map(([side, x, liquid, label]) => (
        <group key={side} position={[x, 0, 0]}>
          <Beaker radius={R} height={H} liquidColor={liquid} liquidOpacity={0.35} fill={0.6} />
          {material && (
            <group key={material.id + startAt}>
              <Piece look={material.look} color={material.color} result={truth[side]} startAt={startAt} />
              <ReactionBubbles startAt={startAt} on={truth[side] === 'bubble'} />
            </group>
          )}
          <Label {...nameLines(label)} subColor="#334155" position={[0, H + 0.5, 0]} width={1.7} color="#334155" />
        </group>
      ))}
    </LabScene>
  );
}
