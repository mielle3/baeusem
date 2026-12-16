'use client';
import Link from 'next/link';
import { useMy } from './my/store';

export function NavCompare() {
  const { data, ready } = useMy();
  const n = ready ? data.compare.length : 0;
  return (
    <Link href="/compare" aria-label={`학원 비교, ${n}곳 담김`}>
      <span><span className="hide-m">학원 </span>비교</span> <span className="badge-count num" aria-hidden>{n}</span>
    </Link>
  );
}
