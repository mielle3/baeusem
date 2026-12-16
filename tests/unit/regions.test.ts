import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildRegionStats, FEE_MIN_ACADEMIES, gradeFeeStats, quantile, subjectStats } from '@/lib/data/regions';
import { regionSentences } from '@/lib/region-text';
import type { Academy, Dataset } from '@/lib/data/types';

const sample: Dataset = JSON.parse(readFileSync(join(__dirname, '../../data/processed/academies.json'), 'utf8'));
const withFee = sample.academies.find((a) => a.courses.some((c) => c.subject === '수학' && c.fee.amount))!;

function clone(a: Academy, i: number, amount: number): Academy {
  return { ...a, id: `${a.id}-${i}`, courses: [{ ...a.courses[0]!, subject: '수학', fee: { ...a.courses[0]!.fee, amount } }] };
}

describe('지역 요약 계산', () => {
  it('사분위 값 (선형 보간)', () => {
    expect(quantile([100, 200, 300, 400], 0.5)).toBe(250);
    expect(quantile([100, 200, 300, 400], 0.25)).toBe(175);
    expect(quantile([5], 0.75)).toBe(5);
  });

  it('학원 30곳 미만이면 범위를 내지 않고, 30곳부터 낸다 (0원은 제외)', () => {
    const few = Array.from({ length: FEE_MIN_ACADEMIES - 1 }, (_, i) => clone(withFee, i, 100000 + i * 1000));
    expect(subjectStats(few).find((s) => s.subject === '수학')!.fee).toBeNull();
    const many = [...few, clone(withFee, 99, 200000), clone(withFee, 100, 0)];
    const st = subjectStats(many).find((s) => s.subject === '수학')!;
    expect(st.academies).toBe(31);
    expect(st.fee!.academies).toBe(30); // 0원 학원은 범위 계산에서 빠짐
    expect(st.fee!.p25).toBeLessThanOrEqual(st.fee!.p50);
    expect(st.fee!.p50).toBeLessThanOrEqual(st.fee!.p75);
  });

  it('학년별: 과정명에 학년이 적힌 과정만, 학원 30곳부터', () => {
    const g = (i: number, amount: number, gradeBand: 'elementary' | 'high' | null): Academy => ({ ...withFee, id: `g${i}-${gradeBand}`, courses: [{ ...withFee.courses[0]!, subject: '수학', gradeBand, fee: { ...withFee.courses[0]!.fee, amount } }] });
    const list = [...Array.from({ length: 30 }, (_, i) => g(i, 300000, 'high')), ...Array.from({ length: 29 }, (_, i) => g(i, 200000, 'elementary')), ...Array.from({ length: 40 }, (_, i) => g(i, 999000, null))];
    const st = gradeFeeStats(list);
    const high = st.find((x) => x.subject === '수학' && x.grade === 'high')!;
    expect(high.fee!.p50).toBe(300000); // 학년 없는 999,000원 과정은 섞이지 않음
    expect(high.fee!.academies).toBe(30);
    expect(st.find((x) => x.subject === '수학' && x.grade === 'elementary')!.fee).toBeNull();
    expect(st.find((x) => x.subject === '수학' && x.grade === 'elementary')!.academies).toBe(29);
  });

  it('한 학원이 과정을 많이 가져도 학원당 한 값만 들어간다', () => {
    const big: Academy = { ...withFee, id: 'big', courses: Array.from({ length: 50 }, (_, i) => ({ ...withFee.courses[0]!, id: `c${i}`, subject: '수학' as const, fee: { ...withFee.courses[0]!.fee, amount: 900000 } })) };
    const base = Array.from({ length: 30 }, (_, i) => clone(withFee, i, 200000));
    expect(subjectStats([...base, big]).find((s) => s.subject === '수학')!.fee!.p50).toBe(200000);
  });

  it('표본으로 만든 요약: 시군구 합계 = 전체, 설명 문장은 계산 값만 담음', () => {
    const s = buildRegionStats({ academies: sample.academies, fetchedAt: sample.meta.fetchedAt, today: '2026-11-17', zoneIds: new Map() });
    expect(s.regions.reduce((a, r) => a + r.academies, 0)).toBe(sample.academies.filter((a) => a.zone).length);
    const r = s.regions[0]!;
    const text = regionSentences(r, s).join(' ');
    expect(text).toContain(`${r.academies.toLocaleString('ko-KR')}곳`);
  });
});
