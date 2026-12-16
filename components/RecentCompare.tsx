'use client';
import Link from 'next/link';
import { useMy } from './my/store';

/** 기기에 비교 기록이 있을 때만 노출 (명세 6.1) */
export function RecentCompare() {
  const { data, ready } = useMy();
  if (!ready || data.compare.length === 0) return null;
  return (
    <section aria-labelledby="recent">
      <h2 id="recent">최근 비교한 학원</h2>
      <div className="card row between">
        <span>{data.compare.map((c) => c.name).join(' · ')}</span>
        <Link className="btn primary sm" href="/compare">학원 비교 열기</Link>
      </div>
    </section>
  );
}
