import { describe, expect, it } from 'vitest';
import { comparability, computeTotal, hourlyTuition, won } from '@/lib/fees/calc';
import type { FeeObservation } from '@/lib/data/types';

/** 명세 17.1 계산 테스트. 테스트 전용 값이며 실제 학원 자료가 아님 */
function obs(p: Partial<FeeObservation>): FeeObservation {
  return {
    sourceType: 'academy_provided',
    amount: 200000,
    amountStatus: 'stated',
    period: { value: 1, unit: 'month' },
    totalMinutes: null,
    components: [],
    extrasListed: true,
    asOf: '2026-11-01',
    raw: 'test',
    ...p,
  };
}

describe('시간당 교습비', () => {
  it('240,000원 / 960분 → 15,000원', () => {
    expect(hourlyTuition(240000, 960)).toBe(15000);
  });
  it('총교습시간 0 또는 누락이면 계산하지 않음 (NaN·Infinity 금지)', () => {
    expect(hourlyTuition(240000, 0)).toBeNull();
    expect(hourlyTuition(240000, null)).toBeNull();
    expect(hourlyTuition(null, 960)).toBeNull();
    expect(won(hourlyTuition(240000, 0))).toBe('—');
  });
});

describe('총액', () => {
  it('교재비 null → 200,000원은 확인된 합계, 완전한 총액 표시 금지', () => {
    const r = computeTotal(obs({ components: [{ id: 'b', type: 'textbook', label: '교재비', amount: null, required: true }] }));
    expect(r.requiredTotal).toBe(200000);
    expect(r.kind).toBe('partial');
    expect(r.title).toContain('추가 비용 확인 필요');
  });

  it('필수 교재 20,000 + 선택 차량 30,000 → 필수 220,000, 차량 선택 시 250,000', () => {
    const o = obs({
      components: [
        { id: 'book', type: 'textbook', label: '교재비', amount: 20000, required: true },
        { id: 'bus', type: 'transport', label: '차량비', amount: 30000, required: false },
      ],
    });
    expect(computeTotal(o).requiredTotal).toBe(220000);
    expect(computeTotal(o).withSelected).toBe(220000);
    expect(computeTotal(o, ['bus']).withSelected).toBe(250000);
    expect(computeTotal(o).kind).toBe('complete');
    expect(computeTotal(o).title).toBe('확인된 해당 기간 총비용');
  });

  it('기타경비 합계 30,000 안의 교재 20,000·재료 10,000 → 30,000만 합산', () => {
    const r = computeTotal(
      obs({
        components: [
          { id: 'etc', type: 'other_total', label: '기타경비 합계', amount: 30000, required: true },
          { id: 'book', type: 'textbook', label: '교재비', amount: 20000, required: true, includedIn: 'etc' },
          { id: 'mat', type: 'material', label: '재료비', amount: 10000, required: true, includedIn: 'etc' },
        ],
      }),
    );
    expect(r.requiredTotal).toBe(230000);
  });

  it('부과 조건 미확인 항목은 더하지 않고 표시', () => {
    const r = computeTotal(obs({ components: [{ id: 'x', type: 'mock_exam', label: '모의고사비', amount: 15000, required: null }] }));
    expect(r.requiredTotal).toBe(200000);
    expect(r.unknownItems).toContain('모의고사비 부과 조건 미확인');
  });

  it('원천이 추가 비용 목록을 주지 않으면(NEIS) 완전한 총액이 아님', () => {
    const r = computeTotal(obs({ sourceType: 'official', extrasListed: false }));
    expect(r.kind).toBe('partial');
  });

  it('0원 표기는 확인 필요', () => {
    const r = computeTotal(obs({ amount: 0, amountStatus: 'zero_needs_check' }));
    expect(r.kind).toBe('partial');
    expect(r.unknownItems[0]).toContain('0원');
  });

  it('교습비 미공개', () => {
    const r = computeTotal(obs({ amount: null, amountStatus: 'missing' }));
    expect(r.kind).toBe('none');
    expect(r.requiredTotal).toBeNull();
  });

  it('사용자 입력 견적 제목', () => {
    expect(computeTotal(obs({ sourceType: 'user_quote' })).title).toBe('내가 입력한 상담 견적');
  });
});

describe('기간 비교', () => {
  it('4주 과정과 1개월 과정 → 기간 불일치, 자동 비교 금지', () => {
    const r = comparability([{ value: 4, unit: 'weeks' }, { value: 1, unit: 'month' }]);
    expect(r.comparable).toBe(false);
    expect(r.reasons[0]).toContain('교습기간이 달라');
  });
  it('기간 미표기(NEIS)도 비교 불가 사유 표시', () => {
    const r = comparability([{ value: null, unit: 'unknown' }, { value: 1, unit: 'month' }]);
    expect(r.comparable).toBe(false);
    expect(r.reasons[0]).toContain('표기되지 않아');
  });
  it('같은 1개월끼리는 비교 가능', () => {
    expect(comparability([{ value: 1, unit: 'month' }, { value: 1, unit: 'month' }]).comparable).toBe(true);
  });
});
