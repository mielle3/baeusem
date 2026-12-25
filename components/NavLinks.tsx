'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { sectionOf } from './SectionTabs';
import { NavCompare } from './NavCompare';

/** 상단 메뉴: 홈 · 학생 · 일반 · 안내 · 소식 · 비교함 · 학습 기록. 휴대폰에서는 소식·비교만 남기고 나머지는 아래 탭 막대(TabBar)로 */
export function NavLinks() {
  const path = usePathname() ?? '/';
  const cur = sectionOf(path, useSearchParams()?.get('realm'));
  const at = (s: string) => (cur === s ? 'page' : undefined);
  return (
    <nav className="nav" aria-label="주요 메뉴">
      <Link href="/" className="m-hide" aria-current={path === '/' ? 'page' : undefined}>홈</Link>
      <Link href="/student" className="m-hide" aria-current={at('student')}>학생</Link>
      <Link href="/general" className="m-hide" aria-current={at('general')}>일반</Link>
      <Link href="/guides" className="m-hide" aria-current={at('guide')}>안내</Link>
      <Link href="/news" aria-current={at('news')}><span className="hide-m">교육 </span>소식</Link>
      <NavCompare />
      <Link href="/my" className="my m-hide" aria-current={at('my')}>학습 기록</Link>
    </nav>
  );
}
