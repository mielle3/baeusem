import { describe, expect, it } from 'vitest';
import { STUDIES, studyBySlug, unitHref } from '../../lib/study';
import { STUDY_DRAFTS } from '../../lib/study-drafts';
import { guideBySlug } from '../../lib/guides';

describe('학습 길잡이', () => {
  for (const s of [...STUDIES, ...STUDY_DRAFTS]) {
    it(`${s.slug}: 문제마다 다시 볼 곳이 있고, 근거와 이어지는 글이 살아 있다`, () => {
      if (s.units) expect(s.sheet.items.length).toBe(s.units.length);
      const nums = (s.sheet.review ?? s.units!.map((_, i) => ({ nums: `${i + 1}번` }))).flatMap((r) => (r.nums.match(/\d+/g) ?? []).map(Number)).sort((a, b) => a - b);
      expect(nums).toEqual(s.sheet.items.map((_, i) => i + 1));
      expect(s.sources.some((x) => x.url?.startsWith('https://'))).toBe(true);
      for (const r of s.related) if (r.href.startsWith('/guides/')) expect(guideBySlug(r.href.slice(8))).toBeTruthy(); else if (r.href.startsWith('/study/')) expect(studyBySlug(r.href.slice(7)) ?? (STUDY_DRAFTS.includes(s) && STUDY_DRAFTS.find((d) => d.slug === r.href.slice(7)))).toBeTruthy();
    });
    it(`${s.slug}: 분수 표기가 맞고 성적을 약속하지 않는다`, () => {
      const all = JSON.stringify([s.lead, s.sections, s.units, s.sheet]);
      expect(all.replace(/\{\d+\/\d+\}/g, '')).not.toMatch(/\{\d|\d\}/);
      expect(all).not.toMatch(/성적이 오|성적을 올|1등급/);
    });
  }
  it('5·6학년 앞뒤 단원 이름은 실제 단원으로 이어진다', () => {
    const names = STUDIES.flatMap((s) => (s.units ?? []).flatMap((u) => [...u.prev, ...u.next])).filter((n) => /^[56]학년/.test(n));
    expect(names.filter((n) => !unitHref(n))).toEqual([]);
  });
});
