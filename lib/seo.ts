import { siteConfig } from './config';
import { UPCOMING } from './upcoming';
/**
 * 검색 노출 정책 (INDEXING_ENABLED=true 일 때만 의미가 있음. 그 전엔 레이아웃이 전부 noindex)
 * 모든 화면을 검색에 열던 방침(호규상 2026-12-15 "하나도 빠짐없어")은 2026-12-13 애드센스 거절 뒤 바뀌었다
 * (호규상 2026-12-20 "추정 원인부터 고쳐"): 보여 줄 내용이 적은 자동 생성 쪽과 준비 중 쪽만 뺀다. 쪽 자체는 그대로 열린다.
 * - 학원 상세: 신고 교습비가 있는 곳만 (lib/academy-page.mjs academyIndexable)
 * - 학교: 학사 일정이나 급식이 있는 곳만 (lib/school-page.mjs schoolIndexable)
 * - '추후 서비스 예정' 쪽: 안내를 숨긴 동안 (lib/upcoming.ts UPCOMING_ROBOTS)
 * 개인 화면(/my·/compare)은 허브 COMMON_RULES 17("개인 화면도 연다")대로 계속 연다.
 */
const ALL_STATIC = ['/', '/student', '/general', '/general/electric', '/regions', '/regions/streets', '/guides', '/news', '/guide', '/lifelong', '/institutions', '/open-lectures', '/connect', '/connect/educators', '/connect/tutors', '/upcoming', '/my', '/my/sync', '/compare', '/search', '/stages', '/universities', '/data-policy', '/review-policy', '/about', '/privacy', '/terms'];

export const INDEXABLE_STATIC = siteConfig.showUpcoming ? ALL_STATIC : ALL_STATIC.filter((p) => !UPCOMING.some((u) => u.href === p) && p !== '/upcoming');
