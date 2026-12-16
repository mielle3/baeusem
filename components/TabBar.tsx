'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { sectionOf } from './SectionTabs';

/** 휴대폰 아래 탭 막대 (떠나셈과 같은 애플식 틀). 넓은 화면에서는 CSS로 숨긴다 */
const I = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  academy: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  lifelong: <><path d="M2 5h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z" /><path d="M22 5h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z" /></>,
  univ: <><path d="M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10" /><path d="m2 10 10-6 10 6z" /></>,
  guide: <><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>,
  my: <><path d="M16 3.5a2.1 2.1 0 0 1 3 3L8 17.5 4 19l1.5-4z" /><path d="M4 21h16" /></>,
};
const TABS: { key: keyof typeof I; href: string; label: string }[] = [
  { key: 'home', href: '/', label: '홈' },
  { key: 'academy', href: '/search', label: '학원' },
  { key: 'lifelong', href: '/lifelong', label: '평생교육' },
  { key: 'univ', href: '/universities', label: '대학' },
  { key: 'guide', href: '/guides', label: '안내' },
  { key: 'my', href: '/my', label: '기록' },
];

export function TabBar() {
  const path = usePathname() ?? '/';
  const cur = sectionOf(path);
  const on = (k: string) => (k === 'home' ? path === '/' : cur === k);
  return (
    <nav className="tabbar" aria-label="아래 메뉴">
      {TABS.map((t) => (
        <Link key={t.key} href={t.href} aria-current={on(t.key) ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{I[t.key]}</svg>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
