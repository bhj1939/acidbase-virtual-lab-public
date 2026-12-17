// 발명품 생김새에 들어가면 좋은 다섯 가지 (화면의 ✓ 도움말 · 서버의 기본 설계 확인에서 같이 씀)
// 글자로만 짐작하므로 정확하지 않을 수 있음 → 도움말로만 쓰고, 다음 단계로 가는 조건에는 넣지 않음
export const LOOK_FACTORS = [
  ['shape', /모양|동그|둥근|둥글|네모|세모|원기둥|막대|알갱이|길쭉|납작|구슬|가루|패치|스티커|띠|병|컵|판|공처럼|shape|round|square|hình|形/i],
  ['size', /크기|만\s?한|만큼|정도|cm|센티|mm|밀리|작은|큰|손바닥|손가락|엄지|동전|모래알|쌀알|size|small|big|cỡ|nhỏ|lớn|大小|小|大/i],
  ['color', /색|하얀|흰|노란|빨간|파란|초록|검은|투명|분홍|보라|주황|회색|colou?r|white|yellow|màu|颜色|白|黄/i],
  ['material', /재료|재질|종이|플라스틱|유리|천으로|헝겊|고무|실리콘|나무|금속|비닐|스펀지|솜|젤리|젤|모래(?!알)|섬유|material|paper|plastic|glass|giấy|nhựa|材料|纸|塑料/i],
  ['place', /지시약[^.。]{0,15}(묻|붙|발라|바른|들어|넣|칠|코팅|스며|있|덮|달려|박혀)|(겉|안쪽|안에|끝|위|아래|가운데|면|표면|부분|곳|칸|가장자리)[^.。]{0,12}지시약|indicator|chất chỉ thị|指示剂/i],
];

export function lookFactors(text) {
  const t = String(text || '');
  return LOOK_FACTORS.filter(([, re]) => re.test(t)).map(([id]) => id);
}
