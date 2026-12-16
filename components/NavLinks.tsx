'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { sectionOf } from './SectionTabs';
import { NavCompare } from './NavCompare';

/** 상단 메뉴: 묶음 5개 + 비교함. 휴대폰에서는 소식·비교만 남기고 나머지는 아래 탭 막대(TabBar)로 */
export function NavLinks() {
  const path = usePathname() ?? '/';
  const cur = sectionOf(path);
  const at = (s: string) => (cur === s ? 'page' : undefined);
  return (
    <nav className="nav" aria-label="주요 메뉴">
      <Link href="/" className="m-hide" aria-current={path === '/' ? 'page' : undefined}>홈</Link>
      <Link href="/search" className="m-hide" aria-current={at('academy')}>학원</Link>
      <Link href="/lifelong" className="m-hide" aria-current={at('lifelong')}>평생교육</Link>
      <Link href="/universities" className="m-hide" aria-current={at('univ')}>대학</Link>
      <Link href="/guides" className="m-hide" aria-current={at('guide')}>안내</Link>
      <Link href="/news" aria-current={at('news')}><span className="hide-m">교육 </span>소식</Link>
      <NavCompare />
      <Link href="/my" className="my m-hide" aria-current={at('my')}>학습 기록</Link>
    </nav>
  );
}
