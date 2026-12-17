'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Beaker, DropperDrops, Label, LabScene, PouringBottle, nameLines } from './parts';

export const MIX_TIP = 2.35;
export const MIX_SURFACE = 0.02 + 1.6 * 0.55;

// 조금씩 섞기 3D: 지시약을 넣은 용액에 학생이 스포이트를 눌러 한 방울씩 떨어뜨림
// 준비하기: 두 시약병(이름표 붙음)이 함께 나타남 → 용액을 천천히 붓고(0.6~2.8초) → 지시약을 붓고(3.3~5.4초) → 색이 퍼짐
// 비커 이름표(용액 + 지시약)는 다 부은 뒤에 나타나, 붓기 전부터 섞인 것처럼 보이지 않게 함
export const PREP_SECONDS = 6.0;
const POUR_SOL = [0.6, 2.8];
const POUR_IND = [3.3, 5.4];

function AfterPrep({ prepAt, children }) {
  const g = useRef();
  useFrame(() => {
    if (g.current) g.current.visible = prepAt < 0 || (performance.now() - prepAt) / 1000 > POUR_IND[1];
  });
  return <group ref={g}>{children}</group>;
}

export default function MixingScene({ color, fill, presses, clouds, onSqueeze, canSqueeze, showDropper, startLabel, dropLabel, solLabel = '', indLabel = '', max, prepAt = -1, startLiquid = '#eef2f6' }) {
  return (
    <LabScene camera={[0, 3.6, 7.6]} target={[0, 1.85, 0]}>
      <Beaker radius={0.9} height={1.6} liquidColor={color} liquidOpacity={0.88} fill={fill} speed={0.7} />
      <PouringBottle x={1.75} mouthX={0.3} startAt={prepAt} from={POUR_SOL[0]} to={POUR_SOL[1]} liquid={startLiquid} surfaceY={MIX_SURFACE * 0.6} label={solLabel} />
      <PouringBottle x={-1.75} mouthX={-0.3} startAt={prepAt} from={POUR_IND[0]} to={POUR_IND[1]} liquid="#9370db" cap="#7c3aed" surfaceY={MIX_SURFACE} label={indLabel} />
      {showDropper && (
        <DropperDrops tipY={MIX_TIP} surfaceY={MIX_SURFACE} presses={presses} onSqueeze={onSqueeze} canSqueeze={canSqueeze} dropColor="rgba(240,248,255,0.6)" cloudColor={clouds} cloudOpacity={0.9} spread={0.32} max={max} />
      )}
      <AfterPrep prepAt={prepAt}>
        <Label {...nameLines(startLabel)} subColor="#334155" position={[-1.75, 1.2, 0]} width={1.9} />
      </AfterPrep>
      {showDropper && <Label {...nameLines(dropLabel)} subColor="#334155" position={[1.45, MIX_TIP + 0.9, 0]} width={1.7} color="#334155" />}
    </LabScene>
  );
}
