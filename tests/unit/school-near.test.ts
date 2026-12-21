import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { schoolBody, schoolBucket, schoolBundles } from '../../lib/school-page.mjs';

const stats = JSON.parse(readFileSync('data/processed/region-stats.json', 'utf8'));
const school = { code: '7010057', name: '가락고등학교', kind: '고등학교', office: 'B10', officeName: '서울특별시교육청', found: '공립', addr: '서울특별시 송파구 송이로 42', addr2: '(송파동,가락고등학교)', region: 'B10-19' };

describe('학교 쪽 같은 동 학원 수', () => {
  it('catalog 동별 수를 학교에 붙이고 문장·단추에 보인다', () => {
    const { buckets } = schoolBundles({ fetchedAt: '2026-12-22T00:00:00Z', schools: [school] as never }, stats, null, null, new Map([['B10-19', new Map([['송파동', 124]])]]));
    const b = buckets[schoolBucket('7010057')]!;
    const s = b.s['7010057']!;
    expect(s.near).toBe(124);
    const html = schoolBody(s, b.areas['B10-19'], b.nation, {});
    expect(html).toContain('학교와 같은 송파동에는 124곳이 있습니다.');
    expect(html).toContain('송파동 학원 124곳 보기');
  });
  it('수가 없으면 문장을 빼고 단추는 그대로', () => {
    const { buckets } = schoolBundles({ fetchedAt: '2026-12-22T00:00:00Z', schools: [school] as never }, stats, null, null);
    const b = buckets[schoolBucket('7010057')]!;
    const html = schoolBody(b.s['7010057']!, b.areas['B10-19'], b.nation, {});
    expect(html).not.toContain('학교와 같은');
    expect(html).toContain('송파동 학원 찾기');
  });
});
