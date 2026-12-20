import { describe, expect, it } from 'vitest';
import { academyIndexable, academyMeta, renderAcademyPage } from '@/lib/academy-page.mjs';

const shell = '<html><head><title>x</title><meta name="description" content="x"><meta name="robots" content="noindex, follow"><meta property="og:title" content="x"><meta property="og:description" content="x"><meta property="og:url" content="x"></head><body><!--ACADEMY--></body></html>';
const base = { id: 'B10-1', name: '가나학원', kind: '학원', zone: '송파구', address: { road: '서울 송파구 (가락동)' } };

describe('학원 쪽 검색 노출 (애드센스 거절 뒤 2026-12-20)', () => {
  it('신고 교습비가 있는 곳만 노출한다', () => {
    expect(academyIndexable({ ...base, courses: [{ fee: { amount: 300000 } }] })).toBe(true);
    expect(academyIndexable({ ...base, courses: [] })).toBe(false);
    expect(academyIndexable({ ...base, courses: [{ rawName: '수학', fee: { amount: null } }] })).toBe(false);
  });
  it('서버 화면과 앱 화면이 같은 값을 쓴다', () => {
    expect(academyMeta({ ...base, courses: [] }).robots).toEqual({ index: false, follow: true });
    expect(renderAcademyPage(shell, { ...base, courses: [] }, { siteUrl: 'https://baeusem.com', brand: '배우셈' })).toContain('content="noindex, follow"');
    expect(renderAcademyPage(shell, { ...base, courses: [{ rawName: '수학', fee: { amount: 300000 } }] }, { siteUrl: 'https://baeusem.com', brand: '배우셈' })).toContain('content="index, follow"');
  });
});

describe('학교 쪽 검색 노출', () => {
  it('학사 일정이나 급식이 있는 학교만 노출한다', async () => {
    const { schoolIndexable, schoolMeta } = await import('@/lib/school-page.mjs');
    const s = { code: '7010057', name: '가락고등학교', kind: '고등학교', office: 'B10', officeName: '서울특별시교육청' };
    expect(schoolIndexable(s)).toBe(false);
    expect(schoolIndexable({ ...s, sched: [['2027-01-01', '2027-02-02', '겨울방학']] })).toBe(true);
    expect(schoolMeta({ ...s, meals: [['2099-01-01', ['밥'], '']] }).robots.index).toBe(true);
  });
});
