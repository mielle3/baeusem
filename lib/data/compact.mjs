/**
 * 학원 자료(data/shards·data/a) 용량 줄이기: 늘 같은 값은 빼고 보내고, 읽을 때 되채운다. 정보는 잃지 않는다(기본값과 다른 값은 그대로 남김).
 *  - NEIS 과정: 기간 미표기·추가비 목록 없음
 *  - 교육청 교습비 파일 과정(feeSource 있음): 1개월·금액 표기·추가비 목록 있음·기준일은 파일 기준일, 과정 id는 순서대로 -f1, -f2…
 *    (2026-12-22 서울을 붙이니 강남구 조각이 26.9MB가 되어 Pages 파일 한도 25MB를 넘음)
 * 만드는 곳(preview/common.mjs)과 읽는 곳(preview/shims/repo.ts, lib/academy-page.mjs)이 이 파일 하나를 쓴다.
 */
const defaultsOf = (a) => ({
  sourceType: 'official', totalMinutes: null, components: [], raw: '',
  ...(a.feeSource
    ? { period: { value: 1, unit: 'month' }, extrasListed: true, amountStatus: 'stated', asOf: a.feeSource.asOf }
    : { period: { value: null, unit: 'unknown' }, extrasListed: false }),
});
const COURSE = { subject: null, subjectStatus: 'unknown', gradeBand: null, gradeStatus: 'unknown' };
const idOf = (a, i) => `${a.id}-f${i + 1}`;
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const without = (o, d) => Object.fromEntries(Object.entries(o).filter(([k, v]) => !(k in d && same(v, d[k]))));

export function compactAcademy(a) {
  const { parseWarnings, ...rest } = a;
  const d = defaultsOf(a);
  return {
    ...rest,
    ...(parseWarnings?.length ? { parseWarnings } : {}),
    courses: a.courses.map((c, i) => {
      const { id, fee, ...x } = c;
      return { ...(a.feeSource && id === idOf(a, i) ? {} : { id }), ...without(x, COURSE), fee: without(fee, d) };
    }),
  };
}

export function expandAcademy(x) {
  const d = defaultsOf(x);
  return {
    ...x,
    parseWarnings: x.parseWarnings ?? [],
    courses: (x.courses ?? []).map((c, i) => ({ ...(x.feeSource ? { id: idOf(x, i) } : {}), ...COURSE, ...c, fee: { ...structuredClone(d), ...c.fee } })),
  };
}
