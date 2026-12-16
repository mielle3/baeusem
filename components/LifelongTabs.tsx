import Link from 'next/link';

/** 평생교육 세 화면(강좌·교육기관·대학 공개강의)을 잇는 작은 탭 */
export function LifelongTabs({ current }: { current: 'lifelong' | 'institutions' | 'open-lectures' }) {
  const items = [
    { id: 'lifelong', href: '/lifelong', label: '평생교육 강좌' },
    { id: 'institutions', href: '/institutions', label: '교육기관' },
    { id: 'open-lectures', href: '/open-lectures', label: '대학 공개강의' },
  ] as const;
  return (
    <nav className="seg life-tabs" aria-label="평생교육 메뉴">
      {items.map((i) => (
        <Link key={i.id} href={i.href} aria-current={current === i.id ? 'page' : undefined}>{i.label}</Link>
      ))}
    </nav>
  );
}
