import Link from 'next/link';

export const PAGE = 30;
type SP = Record<string, string | string[] | undefined>;

/** 목록을 처음엔 30개만 보이고 ‘더 보기’로 30개씩 늘린다 (긴 화면·느린 휴대폰 방지). 주소의 n 값으로 유지 */
export function shownCount(sp: SP, available: number): number {
  const raw = Array.isArray(sp.n) ? sp.n[0] : sp.n;
  const n = Math.max(PAGE, Math.floor(Number(raw) / PAGE) * PAGE || PAGE);
  return Math.min(available, n);
}

export function MoreLink({ path, sp, shown, available, total, unit }: { path: string; sp: SP; shown: number; available: number; total: number; unit: string }) {
  if (shown >= available) return null;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    const one = Array.isArray(v) ? v[0] : v;
    if (one && k !== 'n') params.set(k, one);
  }
  params.set('n', String(shown + PAGE));
  return (
    <p className="more-row">
      <Link className="btn" data-ic-end="next" href={`${path}?${params}`} scroll={false}>{PAGE}{unit} 더 보기</Link>
      <span className="small sub">{total.toLocaleString('ko-KR')}{unit} 중 {shown.toLocaleString('ko-KR')}{unit} 표시{available < total ? ` · 최대 ${available.toLocaleString('ko-KR')}${unit}까지 표시` : ''}</span>
    </p>
  );
}
