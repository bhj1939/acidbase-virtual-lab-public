import koBase from './ko';
import enBase from './en';
import viBase from './vi';
import zhBase from './zh';
import koV3 from './v3/ko';
import enV3 from './v3/en';
import viV3 from './v3/vi';
import zhV3 from './v3/zh';
import koV4 from './v4/ko';
import enV4 from './v4/en';
import viV4 from './v4/vi';
import zhV4 from './v4/zh';
import koV5 from './v5/ko';
import enV5 from './v5/en';
import viV5 from './v5/vi';
import zhV5 from './v5/zh';
import koV6 from './v6/ko';
import enV6 from './v6/en';
import viV6 from './v6/vi';
import zhV6 from './v6/zh';
import koV7 from './v7/ko';
import enV7 from './v7/en';
import viV7 from './v7/vi';
import zhV7 from './v7/zh';
import koV8 from './v8/ko';
import enV8 from './v8/en';
import viV8 from './v8/vi';
import zhV8 from './v8/zh';

// 객체는 합치고, 글자·배열은 새 문구로 바꿈
function deepMerge(base, extra) {
  const out = { ...base };
  Object.entries(extra).forEach(([k, v]) => {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) ? deepMerge(base[k], v) : v;
  });
  return out;
}

// 제목에는 이모지를 붙이지 않음 (디자인 시스템: 아이콘은 화면에서 일관되게 그림)
const TITLE_KEY = /(^|_)title$|^(home_map|home_tools|ind_tray|prop_tray|ind_records|report_my_records|pb_table|mc_log|mc_compare|quiz_review|life_cases_title)$/;
const LEAD_EMOJI = /^(?:\p{Extended_Pictographic}|\uFE0F|\u200D|\p{Emoji_Modifier})+\s*/u;
function plainTitles(dict) {
  const out = { ...dict };
  Object.keys(out).forEach((k) => {
    if (TITLE_KEY.test(k) && typeof out[k] === 'string') out[k] = out[k].replace(LEAD_EMOJI, '');
  });
  return out;
}

const ko = plainTitles(deepMerge(deepMerge(deepMerge(deepMerge(deepMerge(deepMerge(koBase, koV3), koV4), koV5), koV6), koV7), koV8));
export const DICTS = {
  ko,
  en: plainTitles(deepMerge(deepMerge(deepMerge(deepMerge(deepMerge(deepMerge(enBase, enV3), enV4), enV5), enV6), enV7), enV8)),
  vi: plainTitles(deepMerge(deepMerge(deepMerge(deepMerge(deepMerge(deepMerge(viBase, viV3), viV4), viV5), viV6), viV7), viV8)),
  zh: plainTitles(deepMerge(deepMerge(deepMerge(deepMerge(deepMerge(deepMerge(zhBase, zhV3), zhV4), zhV5), zhV6), zhV7), zhV8)),
};

export const LANGS = [
  { id: 'ko', label: '한국어', voice: 'ko-KR' },
  { id: 'en', label: 'English', voice: 'en-US' },
  { id: 'vi', label: 'Tiếng Việt', voice: 'vi-VN' },
  { id: 'zh', label: '中文', voice: 'zh-CN' },
];

function lookup(dict, key) {
  return key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), dict);
}

// t('sol.vinegar'), t('home_hello', { name }) — 번역이 없으면 한국어로 대체
export function translate(lang, key, vars) {
  let v = lookup(DICTS[lang] || ko, key);
  if (v === undefined) v = lookup(ko, key);
  if (v === undefined) return key;
  if (vars && typeof v === 'string') {
    v = v.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
  }
  return v;
}
