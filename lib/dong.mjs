// 학원(lib/data/query.ts)과 학교(lib/school-page.mjs)가 함께 쓰는 동 이름 뽑기. 서버 함수에서도 쓰므로 .mjs
/**
 * 도로명 주소에서 읍·면·동 이름을 뽑는다.
 * - 동 지역: 주소 끝 괄호의 첫 이름 (예: '…마들로 657 215호 (방학동, ○○상가)' → 방학동)
 * - 읍·면 지역: 주소 안의 ○○읍·○○면 (예: '경기도 화성시 남양읍 남양성지로 107' → 남양읍)
 * 리(里)는 도로명 주소에 나오지 않아 뽑지 못한다.
 */
export function dongOf(road) {
  if (!road) return null;
  const tokens = road.replace(/\(.*$/, '').split(/\s+/);
  const eupmyeon = tokens.find((t, i) => i > 0 && /^[가-힣0-9]+(읍|면)$/.test(t));
  if (eupmyeon) return eupmyeon;
  const paren = road.match(/\(([^),]+)/)?.[1]?.trim();
  if (paren && (/^[가-힣]+[0-9.]*동$/.test(paren) || /^[가-힣]+\d+가$/.test(paren)) && !/(상가|아파트|빌딩|타워|프라자|플라자|센터|빌라|맨션)/.test(paren)) return paren;
  return null;
}

