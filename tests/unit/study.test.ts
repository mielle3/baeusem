import { describe, expect, it } from 'vitest';
import { STUDIES } from '../../lib/study';
import { guideBySlug } from '../../lib/guides';

describe('학습 길잡이', () => {
  for (const s of STUDIES) {
    it(`${s.slug}: 문제마다 다시 볼 곳이 있고, 근거와 이어지는 글이 살아 있다`, () => {
      const nums = s.sheet.review.flatMap((r) => (r.nums.match(/\d+/g) ?? []).map(Number)).sort((a, b) => a - b);
      expect(nums).toEqual(s.sheet.items.map((_, i) => i + 1));
      expect(s.sources.some((x) => x.url?.startsWith('https://'))).toBe(true);
      for (const r of s.related) if (r.href.startsWith('/guides/')) expect(guideBySlug(r.href.slice(8))).toBeTruthy();
    });
    it(`${s.slug}: 분수 표기가 맞고 성적을 약속하지 않는다`, () => {
      const all = JSON.stringify([s.lead, s.sections, s.sheet]);
      expect(all.replace(/\{\d+\/\d+\}/g, '')).not.toMatch(/\{\d|\d\}/);
      expect(all).not.toMatch(/성적이 오|성적을 올|1등급/);
    });
  }
});
