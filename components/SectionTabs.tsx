import Link from 'next/link';

/**
 * 묶음 안 이동 탭. 같은 묶음의 화면은 같은 자리의 같은 탭으로 오간다.
 *   학원: 학원 찾기 · 지역별 현황 · 학원 비교
 *   평생교육: 평생교육 강좌 · 교육기관 · 대학 공개강의
 *   안내: 안내 글 · 학습 길잡이 · 고르는 법 · 나이별 · 공공 상담 (다섯 칸이 휴대폰 한 줄에 들어가게 짧게)
 */
export const SECTIONS = {
  academy: { label: '학원', items: [{ href: '/search', label: '학원 찾기' }, { href: '/regions', label: '지역별 현황' }, { href: '/compare', label: '학원 비교' }] },
  lifelong: { label: '평생교육', items: [{ href: '/lifelong', label: '평생교육 강좌' }, { href: '/institutions', label: '교육기관' }, { href: '/open-lectures', label: '대학 공개강의' }] },
  guide: { label: '안내', items: [{ href: '/guides', label: '안내 글' }, { href: '/study', label: '학습 길잡이' }, { href: '/guide', label: '고르는 법' }, { href: '/stages', label: '나이별' }, { href: '/connect', label: '공공 상담' }] },
} as const;
export type SectionId = keyof typeof SECTIONS;

/** 경로 → 묶음 (메뉴의 현재 위치 표시용) */
export function sectionOf(path: string): SectionId | 'univ' | 'my' | 'news' | null {
  if (/^\/(search|regions|compare|academies)/.test(path)) return 'academy';
  if (/^\/(lifelong|institutions|open-lectures)/.test(path)) return 'lifelong';
  if (/^\/universities/.test(path)) return 'univ';
  if (/^\/(guides|guide|study|stages|connect)/.test(path)) return 'guide';
  if (/^\/my/.test(path)) return 'my';
  if (/^\/news/.test(path)) return 'news';
  return null;
}

export function SectionTabs({ section, current }: { section: SectionId; current: string }) {
  const s = SECTIONS[section];
  return (
    <nav className="seg section-tabs" aria-label={`${s.label} 메뉴`}>
      {s.items.map((i) => (
        <Link key={i.href} href={i.href} aria-current={current === i.href ? 'page' : undefined}>{i.label}</Link>
      ))}
    </nav>
  );
}
