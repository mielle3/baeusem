import { describe, expect, it } from 'vitest';
import { HELP_CHANNELS, HELP_TOPICS } from '@/lib/connect/public-help';

describe('공공 상담 창구 목록', () => {
  it('모든 창구에 출처·확인 날짜가 있고, 연락 방법이 하나 이상 있다', () => {
    for (const c of HELP_CHANNELS) {
      expect(c.sources.length, c.id).toBeGreaterThan(0);
      for (const s of c.sources) expect(s.url, c.id).toMatch(/^https?:\/\//);
      expect(c.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(!!(c.phone || c.online || c.howToFind), c.id).toBe(true);
      expect(HELP_TOPICS).toContain(c.topic);
    }
  });
  it('id가 겹치지 않고, 모든 주제에 창구가 있다', () => {
    expect(new Set(HELP_CHANNELS.map((c) => c.id)).size).toBe(HELP_CHANNELS.length);
    for (const t of HELP_TOPICS) expect(HELP_CHANNELS.some((c) => c.topic === t), t).toBe(true);
  });
});
