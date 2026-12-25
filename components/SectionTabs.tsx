import Link from 'next/link';

/**
 * 묶음 안 이동 탭. 같은 묶음의 화면은 같은 자리의 같은 탭으로 오간다.
 * 첫 구분은 학생(유아·초·중·고·대학)과 일반(직업·자격·평생교육) (호규상 2026-12-25, docs/COPY_GUIDE.md 「첫 구분」)
 *   학생: 전체 · 학원 · 지역별 · 학교 · 대학
 *   일반: 전체 · 직업 학원 · 강좌 · 교육기관 · 공개강의
 *   안내: 안내 글 · 학습 길잡이 · 고르는 법 · 나이별 · 공공 상담 (다섯 칸이 휴대폰 한 줄에 들어가게 짧게)
 */
/** 직업기술 학원 찾기 (학원 찾기와 같은 화면, 분야만 미리 고름) */
export const VOC_SEARCH = '/search?realm=vocational';
export const SECTIONS = {
  student: { label: '학생', items: [{ href: '/student', label: '전체' }, { href: '/search', label: '학원' }, { href: '/regions', label: '지역별' }, { href: '/schools', label: '학교' }, { href: '/universities', label: '대학' }] },
  general: { label: '일반', items: [{ href: '/general', label: '전체' }, { href: VOC_SEARCH, label: '직업 학원' }, { href: '/lifelong', label: '강좌' }, { href: '/institutions', label: '교육기관' }, { href: '/open-lectures', label: '공개강의' }] },
  guide: { label: '안내', items: [{ href: '/guides', label: '안내 글' }, { href: '/study', label: '학습 길잡이' }, { href: '/guide', label: '고르는 법' }, { href: '/stages', label: '나이별' }, { href: '/connect', label: '공공 상담' }] },
} as const;
export type SectionId = keyof typeof SECTIONS;

/** 일반 쪽에서 찾는 학원 분야. 외국어는 자료에 대상 구분이 없어 어느 쪽으로도 정하지 않는다 */
const GENERAL_REALMS = new Set(['vocational', 'craft', 'humanities', 'it']);
export const searchSide = (realm: string | null | undefined): 'student' | 'general' => (GENERAL_REALMS.has(realm ?? '') ? 'general' : 'student');

/** 경로 → 묶음 (메뉴의 현재 위치 표시용). 학원 찾기는 고른 분야에 따라, 학원 상세·비교는 양쪽이 함께 써서 표시하지 않는다 */
export function sectionOf(path: string, realm?: string | null): SectionId | 'my' | 'news' | null {
  if (/^\/search/.test(path)) return searchSide(realm);
  if (/^\/(student|regions|schools|universities)/.test(path)) return 'student';
  if (/^\/(general|lifelong|institutions|open-lectures)/.test(path)) return 'general';
  if (/^\/(guides|guide|study|stages|connect)/.test(path)) return 'guide';
  if (/^\/my/.test(path)) return 'my';
  if (/^\/news/.test(path)) return 'news';
  return null;
}

export function SectionTabs({ section, current }: { section: SectionId; current: string }) {
  const s = SECTIONS[section];
  return (
    <nav className={`seg section-tabs ${section}`} aria-label={`${s.label} 메뉴`}>
      {s.items.map((i) => (
        <Link key={i.href} href={i.href} aria-current={current === i.href ? 'page' : undefined}>{i.label}</Link>
      ))}
    </nav>
  );
}
