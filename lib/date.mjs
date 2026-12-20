/** 날짜 표기의 원천 하나: 2026. 11. 17. (한글 맞춤법 문장 부호 규정, docs/COPY_GUIDE.md 「문장 부호」). 서버 함수·빌드·화면이 함께 쓴다 */
export function fmtDate(iso) {
  if (!iso) return '미확인';
  const m = String(iso).match(/^(\d{4})[-.]?(\d{2})[-.]?(\d{2})/);
  return m ? `${m[1]}. ${+m[2]}. ${+m[3]}.` : String(iso);
}
export function fmtDateTime(iso) {
  if (!iso) return '미확인';
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  return m ? `${m[1]}. ${+m[2]}. ${+m[3]}. ${m[4]}:${m[5]}` : String(iso);
}
/** 월·일만: 1. 7. (같은 해 안의 날짜를 짧게) */
export function fmtMonthDay(iso) {
  const m = String(iso ?? '').match(/^\d{4}-(\d{2})-(\d{2})/);
  return m ? `${+m[1]}. ${+m[2]}.` : '미확인';
}
