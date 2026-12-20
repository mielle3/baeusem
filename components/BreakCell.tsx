import { fmtMonthDay } from '@/lib/date.mjs';
import type { BreakStat } from '@/lib/school-page.mjs';

/** 겨울방학 시작일 한 칸: 가장 많은 날(굵게) + 이른 날~늦은 날 · 학교 수 */
export function BreakCell({ b }: { b?: BreakStat }) {
  if (!b) return <span className="sub">—</span>;
  const [mode, first, last, n] = b;
  return (
    <>
      <strong className="num">{fmtMonthDay(mode)}</strong>
      <span className="small sub brk-range">{first === last ? '' : `${fmtMonthDay(first)}~${fmtMonthDay(last)} · `}{n.toLocaleString('ko-KR')}곳</span>
    </>
  );
}
