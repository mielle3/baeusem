import { describe, expect, it } from 'vitest';
import { GUIDES, guideSides, guidesFor } from '@/lib/guides';
import { STAGES, stagesOf } from '@/lib/stages';
import { sectionOf } from '@/components/SectionTabs';

// 첫 구분 학생/일반 (호규상 2026-12-25, docs/COPY_GUIDE.md 「첫 구분」)
describe('학생과 일반', () => {
  it('안내 글은 읽는 사람에 맞는 쪽에 있고, 빠지는 글이 없다', () => {
    const side = (slug: string) => guideSides(GUIDES.find((g) => g.slug === slug)!);
    expect(side('jeongsi-2027')).toEqual(['student']);
    expect(side('grade-fee')).toEqual(['student']);
    expect(side('senior-college')).toEqual(['general']);
    expect(side('naeil-card-vs-lifelong')).toEqual(['general']);
    expect(side('refund-rules')).toEqual(['student', 'general']);
    expect(new Set([...guidesFor('student'), ...guidesFor('general')]).size).toBe(GUIDES.length);
  });
  it('나이 단계는 두 쪽에 겹치지 않게 나뉜다', () => {
    expect(stagesOf('student').at(-1)!.id).toBe('high');
    expect(stagesOf('student').length + stagesOf('general').length).toBe(STAGES.length);
  });
  it('메뉴의 지금 위치: 직업기술로 찾으면 일반, 그 밖의 학원 찾기는 학생', () => {
    expect(sectionOf('/search', 'vocational')).toBe('general');
    expect(sectionOf('/search')).toBe('student');
    expect(sectionOf('/universities/123')).toBe('student');
    expect(sectionOf('/lifelong')).toBe('general');
    expect(sectionOf('/guides')).toBe('guide');
  });
});
