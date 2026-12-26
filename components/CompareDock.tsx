'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { updateMy, useMy } from './my/store';

/**
 * 화면 아래 비교함: ‘+ 비교 담기’로 학원을 담으면 어느 화면에서든 아래에 떠서
 * 담은 학원(최대 3곳)을 보여 주고 바로 비교 화면으로 보낸다. 비교 화면에서는 숨긴다.
 */
export function CompareDock() {
  const { data, ready } = useMy();
  const path = usePathname() ?? '/';
  if (!ready || data.compare.length === 0 || path.startsWith('/compare') || path.startsWith('/my')) return null;
  const items = data.compare;
  const remove = (id: string) => updateMy((d) => ({ ...d, compare: d.compare.filter((c) => c.academyId !== id) }));
  return (
    <aside className="cmp-dock" aria-label="학원 비교">
      <div className="wrap cmp-dock-in">
        <p className="cmp-dock-h"><strong>학원 비교</strong> <span className="num">{items.length}/3</span></p>
        <ul className="cmp-dock-list">
          {[0, 1, 2].map((k) => {
            const c = items[k];
            return c ? (
              <li key={c.academyId} className="cmp-chip">
                <Link href={`/academies/${encodeURIComponent(c.academyId)}`}>{c.name}</Link>
                <button type="button" onClick={() => remove(c.academyId)} aria-label={`${c.name} 비교 목록에서 빼기`}>×</button>
              </li>
            ) : <li key={`e${k}`} className="cmp-chip empty" aria-hidden>빈 칸</li>;
          })}
        </ul>
        <Link className="btn primary sm cmp-dock-go" href="/compare">{items.length >= 2 ? '비교하기' : '1곳 더 담기'}</Link>
      </div>
    </aside>
  );
}
