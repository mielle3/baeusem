'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { sectionOf } from './SectionTabs';

/** 휴대폰 아래 탭 막대 (떠나셈과 같은 애플식 틀). 넓은 화면에서는 CSS로 숨긴다 */
const I = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  student: <><path d="m2 9 10-5 10 5-10 5z" /><path d="M6 11.5V17c3.5 2.6 8.5 2.6 12 0v-5.5M22 9v6" /></>,
  general: <><rect x="3" y="7.5" width="18" height="12.5" rx="1.5" /><path d="M9 7.5V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2.5M3 13h18" /></>,
  guide: <><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>,
  my: <><path d="M16 3.5a2.1 2.1 0 0 1 3 3L8 17.5 4 19l1.5-4z" /><path d="M4 21h16" /></>,
};
const TABS: { key: keyof typeof I; href: string; label: string }[] = [
  { key: 'home', href: '/', label: '홈' },
  { key: 'student', href: '/student', label: '학생' },
  { key: 'general', href: '/general', label: '일반' },
  { key: 'guide', href: '/guides', label: '안내' },
  { key: 'my', href: '/my', label: '기록' },
];

export function TabBar() {
  const path = usePathname() ?? '/';
  const cur = sectionOf(path, useSearchParams()?.get('realm'));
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
