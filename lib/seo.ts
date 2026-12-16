/**
 * 검색 노출 정책 (INDEXING_ENABLED=true 일 때만 의미가 있음. 그 전엔 레이아웃이 전부 noindex)
 * 모든 화면을 검색에 연다(호규상 2026-12-15 "애드센스건 나발이건 다 검색 가능하도록 해", "하나도 빠짐없어", 허브 COMMON_RULES 17).
 * 빼는 것은 없는 주소(404)뿐. 학원 상세는 서버 함수(functions/academies/[id].ts)가 그리고 사이트맵 sitemap-academies-*.xml에 들어간다.
 */
export const INDEXABLE_STATIC = ['/', '/regions', '/guides', '/news', '/guide', '/lifelong', '/institutions', '/open-lectures', '/connect', '/connect/educators', '/connect/tutors', '/upcoming', '/my', '/my/sync', '/compare', '/search', '/stages', '/universities', '/data-policy', '/review-policy', '/about', '/privacy', '/terms'];
