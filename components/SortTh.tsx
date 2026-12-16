import Link from 'next/link';

/**
 * 누르면 그 항목 순으로 정렬되는 표 머리. 같은 항목을 다시 누르면 방향이 바뀐다.
 * 정렬 상태는 주소(?sort=&dir=)에 담아 새로 고침·공유해도 같다.
 */
export function SortTh({ label, href, active, dir, className }: { label: string; href: string; active: boolean; dir: 'asc' | 'desc'; className?: string }) {
  return (
    <th scope="col" className={className} aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <Link className={`sort-th${active ? ' on' : ''}`} href={href} scroll={false}>
        {label}
        <span className="sort-mark" aria-hidden>{active ? (dir === 'asc' ? '▲' : '▼') : '↕'}</span>
      </Link>
    </th>
  );
}
