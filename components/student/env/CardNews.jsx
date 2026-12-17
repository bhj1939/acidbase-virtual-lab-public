'use client';

import { useEffect, useRef, useState } from 'react';
import { useStudent } from '../StudentContext';

// 환경 조사 카드뉴스 6장 (조사표 내용으로 자동으로 만듦, 학생은 사진 한 장만 올림)
// 1 표지(사진) · 2 피해 정도(같은 사진) · 3 피해 원인 · 4 계속되면 예상되는 결과(고른 카드의 타임머신 '계속되면' 장면)
// 5 해결 방법 · 6 새롭게 알게 된 것 + 출처
// - 캔버스에 직접 그려서 화면에 보이는 그대로 그림 파일(PNG)로 저장할 수 있음
const W = 1080;
const H = 1350;
const NAVY = '#0B2A5B';
const MUTED = '#5B6B82';
// 장마다 다른 포인트 색 (같은 남색 글씨 위에서 장을 구분)
const THEME = [
  { accent: '#0066D6', soft: '#EAF3FF' },
  { accent: '#E8590C', soft: '#FFF1E6' },
  { accent: '#7048E8', soft: '#F1ECFF' },
  { accent: '#C2255C', soft: '#FFEDF3' },
  { accent: '#2B8A3E', soft: '#E9F7EC' },
  { accent: '#0C8599', soft: '#E6F7F9' },
];
export const SLIDES = 6;

function fontFamily() {
  if (typeof document === 'undefined') return 'sans-serif';
  return getComputedStyle(document.body).fontFamily || 'sans-serif';
}

// 글을 칸 너비에 맞게 줄바꿈 (띄어쓰기 단위, 너무 긴 낱말은 글자 단위)
function wrap(ctx, text, maxW) {
  const lines = [];
  String(text || '').split('\n').forEach((para) => {
    let line = '';
    para.split(/(\s+)/).forEach((tok) => {
      if (!tok) return;
      const next = line + tok;
      if (ctx.measureText(next).width <= maxW) {
        line = next;
        return;
      }
      if (line.trim()) lines.push(line.trimEnd());
      line = tok.trimStart();
      while (ctx.measureText(line).width > maxW) {
        let i = line.length;
        while (i > 1 && ctx.measureText(line.slice(0, i)).width > maxW) i--;
        lines.push(line.slice(0, i));
        line = line.slice(i);
      }
    });
    lines.push(line.trimEnd());
  });
  return lines;
}

// 칸 안에 다 들어가도록 글자 크기를 줄여 가며 맞춤 (가장 작은 크기에서도 넘치면 끝을 … 로)
function fitText(ctx, text, x, y, maxW, maxH, { max = 52, min = 28, weight = 600, color = NAVY, family }) {
  let size = max;
  let lines = [];
  for (; size >= min; size -= 2) {
    ctx.font = `${weight} ${size}px ${family}`;
    lines = wrap(ctx, text, maxW);
    if (lines.length * size * 1.5 <= maxH) break;
  }
  size = Math.max(size, min);
  ctx.font = `${weight} ${size}px ${family}`;
  const lh = size * 1.5;
  const fit = Math.max(1, Math.floor(maxH / lh));
  if (lines.length > fit) {
    lines = lines.slice(0, fit);
    lines[fit - 1] = lines[fit - 1].replace(/.{0,2}$/, '…');
  }
  ctx.fillStyle = color;
  ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
}

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

// 그림을 칸에 꽉 차게(넘치는 부분은 잘라서) 그림
function cover(ctx, img, x, y, w, h, r, focusY = 0.5) {
  ctx.save();
  rounded(ctx, x, y, w, h, r);
  ctx.clip();
  const s = Math.max(w / img.width, h / img.height);
  const dw = img.width * s;
  const dh = img.height * s;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) * focusY, dw, dh);
  ctx.restore();
}

function pill(ctx, text, x, y, { bg, color, size = 30, family, padX = 22, h = 54 }) {
  ctx.font = `800 ${size}px ${family}`;
  const w = ctx.measureText(text).width + padX * 2;
  ctx.fillStyle = bg;
  rounded(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + padX, y + h / 2 + 1);
  return w;
}

// 사진이 없을 때: 점선 칸 + 안내
function emptyPhoto(ctx, x, y, w, h, text, family) {
  ctx.fillStyle = '#F4F7FB';
  rounded(ctx, x, y, w, h, 36);
  ctx.fill();
  ctx.setLineDash([16, 12]);
  ctx.strokeStyle = '#B8C4D6';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = MUTED;
  ctx.font = `700 36px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2);
  ctx.textAlign = 'left';
}

// 장마다 공통: 바탕 · 위 띠 · 아래 띠
function frame(ctx, i, d, family) {
  const th = THEME[i];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, th.soft);
  g.addColorStop(0.55, '#FFFFFF');
  g.addColorStop(1, '#FFFFFF');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // 장식 동그라미 (지구·물방울 느낌, 글 뒤로 은은하게)
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = th.accent;
  ctx.beginPath();
  ctx.arc(W - 70, 90, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(60, H - 40, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  pill(ctx, d.labels.title, 60, 56, { bg: '#FFFFFF', color: NAVY, size: 26, family, h: 50 });
  ctx.font = `800 30px ${family}`;
  ctx.fillStyle = th.accent;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${i + 1} / ${SLIDES}`, W - 60, 82);
  // 아래 띠: 고른 카드 · 이름
  ctx.fillStyle = MUTED;
  ctx.font = `700 26px ${family}`;
  ctx.fillText(d.labels.brand, W - 60, H - 52);
  ctx.textAlign = 'left';
  ctx.fillStyle = NAVY;
  ctx.fillText(`${d.cardName} · ${d.name}`, 60, H - 52);
}

// 장 제목: 번호 동그라미 + 제목
function heading(ctx, i, n, title, family) {
  const th = THEME[i];
  ctx.fillStyle = th.accent;
  ctx.beginPath();
  ctx.arc(110, 190, 50, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 40px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(n).padStart(2, '0'), 110, 192);
  ctx.textAlign = 'left';
  ctx.fillStyle = NAVY;
  ctx.font = `900 64px ${family}`;
  ctx.fillText(title, 185, 192);
}

// 글 칸: 흰 카드 + 왼쪽 색 띠
function textCard(ctx, i, text, x, y, w, h, family, empty, opts = {}) {
  const th = THEME[i];
  ctx.save();
  ctx.shadowColor = 'rgba(11,42,91,0.10)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#FFFFFF';
  rounded(ctx, x, y, w, h, 36);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = th.accent;
  rounded(ctx, x, y + 36, 12, h - 72, 6);
  ctx.fill();
  const has = String(text || '').trim();
  fitText(ctx, has ? text : empty, x + 56, y + 48, w - 100, h - 96, { family, color: has ? NAVY : '#9AA8BD', ...opts });
}

function draw(ctx, i, d, img) {
  const family = fontFamily();
  ctx.clearRect(0, 0, W, H);
  frame(ctx, i, d, family);
  const L = d.labels;
  if (i === 0) {
    // 표지: 큰 사진 + 제목 + 우리가 조사한 산성화
    if (img.photo) cover(ctx, img.photo, 60, 140, W - 120, 690, 40);
    else emptyPhoto(ctx, 60, 140, W - 120, 690, L.noPhoto, family);
    pill(ctx, `🌏 ${d.topicName}`, 90, 760, { bg: 'rgba(255,255,255,0.94)', color: NAVY, size: 30, family });
    ctx.fillStyle = NAVY;
    ctx.font = `900 92px ${family}`;
    ctx.textBaseline = 'top';
    ctx.fillText(L.coverTop, 60, 880);
    ctx.fillStyle = THEME[0].accent;
    ctx.fillText(L.coverBottom, 60, 990);
    ctx.fillStyle = MUTED;
    ctx.font = `700 34px ${family}`;
    ctx.fillText(L.investigated, 60, 1125);
    ctx.fillStyle = NAVY;
    ctx.font = `900 50px ${family}`;
    ctx.fillText(d.cardName, 60, 1172);
    return;
  }
  const sec = [null, 'case', 'cause', 'impact', 'solution', 'learned'][i];
  heading(ctx, i, i, L.sec[sec], family);
  if (i === 1) {
    if (img.photo) cover(ctx, img.photo, 60, 270, W - 120, 560, 36);
    else emptyPhoto(ctx, 60, 270, W - 120, 560, L.noPhoto, family);
    textCard(ctx, i, d.sheet.case, 60, 870, W - 120, 380, family, L.empty, { max: 46 });
  } else if (i === 3) {
    // 계속되면: 고른 카드의 타임머신 '계속되면' 장면
    if (img.future) cover(ctx, img.future, 60, 270, W - 120, 560, 36, d.focusY);
    pill(ctx, `⏳ ${L.future}`, 90, 760, { bg: 'rgba(11,42,91,0.85)', color: '#FFFFFF', size: 28, family });
    textCard(ctx, i, d.sheet.impact, 60, 870, W - 120, 380, family, L.empty, { max: 46 });
  } else if (i === 5) {
    textCard(ctx, i, d.sheet.learned, 60, 270, W - 120, 560, family, L.empty, { max: 54 });
    // 출처
    ctx.fillStyle = '#F4F7FB';
    rounded(ctx, 60, 870, W - 120, 380, 36);
    ctx.fill();
    ctx.fillStyle = NAVY;
    ctx.font = `900 40px ${family}`;
    ctx.textBaseline = 'top';
    ctx.fillText(`📚 ${L.source}`, 100, 905);
    fitText(ctx, d.sheet.source || L.empty, 100, 970, W - 200, 250, { family, max: 34, min: 24, weight: 600, color: MUTED });
  } else if (i === 2) {
    // 피해 원인 + 관련된 산·염기의 성질 (1차시 가상실험과 잇기)
    textCard(ctx, i, d.sheet.cause, 60, 270, W - 120, 560, family, L.empty, { max: 54 });
    ctx.fillStyle = '#F4F7FB';
    rounded(ctx, 60, 870, W - 120, 380, 36);
    ctx.fill();
    ctx.fillStyle = NAVY;
    ctx.font = `900 40px ${family}`;
    ctx.textBaseline = 'top';
    ctx.fillText(`🧪 ${L.property}`, 100, 905);
    fitText(ctx, d.sheet.property || L.empty, 100, 970, W - 200, 250, { family, max: 40, min: 26, weight: 700 });
  } else {
    // 해결 방법: 글을 크게 + 아래쪽에 은은한 그림 (산성비 · 새싹)
    textCard(ctx, i, d.sheet[sec], 60, 270, W - 120, 980, family, L.empty, { max: 60, min: 32 });
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.font = `260px ${family}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('🌱', W - 110, 1220);
    ctx.restore();
  }
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = src;
  });
}

// sheet: 조사표, card: lib/envCards의 카드, photo: 올린 사진 주소, name: 만든 학생
export default function CardNews({ sheet, card, photo, name, compact = false }) {
  const { t } = useStudent();
  const refs = useRef([]);
  const [idx, setIdx] = useState(0);
  const [imgs, setImgs] = useState({ photo: null, future: null });
  const cardName = t(`env_cards.${card.id}`);
  const labels = {
    title: t('cn.title'),
    brand: t('cn.brand'),
    coverTop: t('cn.cover_top'),
    coverBottom: t('cn.cover_bottom'),
    investigated: t('cn.investigated'),
    noPhoto: t('cn.no_photo'),
    future: t('cn.future'),
    source: t('env_field.source'),
    empty: t('cn.empty'),
    sec: { case: t('env_field.case'), cause: t('env_field.cause'), impact: t('env_field.impact'), solution: t('env_field.solution'), learned: t('cn.learned') },
    property: t('env_field.property'),
  };

  useEffect(() => {
    let alive = true;
    Promise.all([loadImage(photo), loadImage(`/env-tm/${card.id}-2.webp`)]).then(([p, f]) => alive && setImgs({ photo: p, future: f }));
    return () => {
      alive = false;
    };
  }, [photo, card.id]);

  // 글자가 바뀌면 다시 그림 (글꼴을 다 받은 뒤에)
  const key = JSON.stringify([sheet.case, sheet.cause, sheet.property, sheet.impact, sheet.solution, sheet.learned, sheet.source, name, cardName, labels.title]);
  useEffect(() => {
    let alive = true;
    const run = () => {
      if (!alive) return;
      const d = { sheet, cardName, topicName: t(`env_topic.${card.topic}.name`), name, labels, focusY: card.focus ? 0.12 : 0.5 };
      refs.current.forEach((c, i) => c && draw(c.getContext('2d'), i, d, imgs));
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(run);
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, imgs]);

  function save(i) {
    const c = refs.current[i];
    if (!c) return;
    c.toBlob((b) => {
      if (!b) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = `${t('cn.title')}-${cardName}-${i + 1}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, 'image/png');
  }
  async function saveAll() {
    for (let i = 0; i < SLIDES; i++) {
      save(i);
      await new Promise((r) => setTimeout(r, 400));
    }
  }

  return (
    <div className={compact ? '' : 'rounded-3xl bg-white border border-line p-4 md:p-5'}>
      <div className="relative mx-auto max-w-[26rem]" role="group" aria-roledescription="carousel" aria-label={t('cn.title')}>
        {Array.from({ length: SLIDES }, (_, i) => (
          <canvas key={i} ref={(el) => (refs.current[i] = el)} width={W} height={H} role="img" aria-label={t('cn.slide', { n: i + 1 })}
            className={`w-full h-auto rounded-2xl shadow-[var(--shadow-2)] bg-white ${i === idx ? 'block' : 'hidden'}`} />
        ))}
        <button type="button" onClick={() => setIdx((v) => (v + SLIDES - 1) % SLIDES)} aria-label={t('prev')}
          className="absolute left-2 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 shadow text-xl font-black text-ink">‹</button>
        <button type="button" onClick={() => setIdx((v) => (v + 1) % SLIDES)} aria-label={t('next')}
          className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 shadow text-xl font-black text-ink">›</button>
      </div>
      <div className="mt-3 flex justify-center gap-1.5" role="tablist" aria-label={t('cn.title')}>
        {Array.from({ length: SLIDES }, (_, i) => (
          <button key={i} type="button" role="tab" aria-selected={i === idx} aria-label={t('cn.slide', { n: i + 1 })} onClick={() => setIdx(i)}
            className={`h-3 rounded-full transition-all ${i === idx ? 'w-8 bg-accent' : 'w-3 bg-[#CBD5E1]'}`} />
        ))}
      </div>
      {!compact && (
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => save(idx)} className="min-h-11 px-4 rounded-xl border-2 border-line bg-white font-extrabold text-ink">⬇ {t('cn.save_one')}</button>
          <button type="button" onClick={saveAll} className="min-h-11 px-4 rounded-xl border-2 border-line bg-white font-extrabold text-ink">⬇ {t('cn.save_all')}</button>
        </div>
      )}
    </div>
  );
}
