import { describe, expect, it } from 'vitest';
import { filePeriod as period } from '../../lib/fees/file-period';
import { periodLabel } from '../../lib/fees/calc';

// 2026-12-22 미금컴퓨터보습학원: 경기 파일의 '0개월8일' 과정이 기간 없이(720분만) 보였다.
describe('교습비 파일 교습기간', () => {
  it('일 단위 단기 과정을 일로 읽는다', () => {
    expect(period('0개월8일')).toEqual({ value: 8, unit: 'days' });
    expect(periodLabel(period('0개월8일'))).toBe('8일');
  });
  it('7의 배수 일은 주, 개월은 개월', () => {
    expect(period('0개월14일')).toEqual({ value: 2, unit: 'weeks' });
    expect(period('1개월0일')).toEqual({ value: 1, unit: 'month' });
  });
});
