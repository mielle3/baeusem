import type { FeeComponent, FeeObservation, Period } from '@/lib/data/types';

/**
 * 비용 계산 규칙 (명세 9장).
 * - null은 미확인, 0원과 다르다.
 * - 기간 단위를 자동 환산하지 않는다 (4주 ≠ 1개월).
 * - 표시 단계에서만 원 단위 반올림.
 */

/** 시간당 교습비 = 교습비 / 같은 기간 총교습시간(분) × 60. 교습비만의 환산값 */
export function hourlyTuition(amount: number | null, totalMinutes: number | null): number | null {
  if (amount == null || totalMinutes == null) return null;
  if (!Number.isFinite(amount) || !Number.isFinite(totalMinutes) || totalMinutes <= 0) return null;
  return (amount / totalMinutes) * 60;
}

export type TotalKind = 'complete' | 'partial' | 'user_quote' | 'none';

export interface TotalResult {
  kind: TotalKind;
  /** 확인된 필수 비용 합계 (교습비 + 중복되지 않는 확인된 필수 추가비). 교습비가 미확인이면 null */
  requiredTotal: number | null;
  /** 선택한 선택 비용까지 더한 값 */
  withSelected: number | null;
  /** 금액이나 부과 조건이 확인되지 않은 항목 */
  unknownItems: string[];
  title: string;
}

/** 다른 항목의 세부로 포함된 항목인지 (합계 항목이 존재할 때만 제외) */
function isNestedInExisting(c: FeeComponent, all: FeeComponent[]): boolean {
  return !!c.includedIn && all.some((p) => p.id === c.includedIn);
}

export function computeTotal(obs: FeeObservation, selectedOptionalIds: string[] = []): TotalResult {
  const unknownItems: string[] = [];
  if (obs.amount == null) {
    return {
      kind: 'none',
      requiredTotal: null,
      withSelected: null,
      unknownItems: ['교습비'],
      title: '교습비 미공개',
    };
  }
  if (obs.amountStatus === 'zero_needs_check') unknownItems.push('교습비 0원 표기 — 실제 무료인지 확인 필요');

  let required = obs.amount;
  let selected = 0;
  for (const c of obs.components) {
    if (isNestedInExisting(c, obs.components)) continue; // 합계 안의 세부 항목은 더하지 않는다
    if (c.amount == null) {
      unknownItems.push(`${c.label} 금액 미확인`);
      continue;
    }
    if (c.required === true) required += c.amount;
    else if (c.required === false) {
      if (selectedOptionalIds.includes(c.id)) selected += c.amount;
    } else {
      unknownItems.push(`${c.label} 부과 조건 미확인`);
    }
  }
  if (!obs.extrasListed) unknownItems.push('교재비·차량비 같은 추가 비용은 공개되지 않아 상담 때 확인해 주세요');

  const complete = unknownItems.length === 0;
  let kind: TotalKind = complete ? 'complete' : 'partial';
  let title = complete ? '확인된 해당 기간 총비용' : '확인된 비용 합계 — 추가 비용 확인 필요';
  if (obs.sourceType === 'user_quote') {
    kind = 'user_quote';
    title = '내가 입력한 상담 견적';
  }
  return { kind, requiredTotal: required, withSelected: required + selected, unknownItems, title };
}

export const PERIOD_LABEL: Record<Period['unit'], string> = {
  month: '개월',
  weeks: '주',
  days: '일',
  session: '회',
  term: '학기',
  course: '전체 과정',
  unknown: '기간 미표기',
};

export function periodLabel(p: Period): string {
  if (p.unit === 'unknown') return '적용 기간 미공개';
  if (p.unit === 'course') return '전체 과정';
  if (p.value == null) return `${PERIOD_LABEL[p.unit]} 단위(수 미확인)`;
  if (p.unit === 'month' && p.value === 1) return '1개월';
  return `${p.value}${PERIOD_LABEL[p.unit]}`;
}

/** 두 기간이 같은 단위·같은 값으로 확인되는가 */
export function samePeriod(a: Period, b: Period): boolean {
  return a.unit !== 'unknown' && b.unit !== 'unknown' && a.unit === b.unit && a.value != null && a.value === b.value;
}

/**
 * 비교함에 담긴 과정들의 금액을 직접 비교할 수 있는지와 그 이유.
 * 비교 불가를 숨기지 않는다 (명세 6.4).
 */
export function comparability(periods: Period[]): { comparable: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (periods.length < 2) return { comparable: false, reasons: ['비교하려면 2곳 이상을 담아 주세요.'] };
  if (periods.some((p) => p.unit === 'unknown')) {
    reasons.push('교습비 적용 기간이 공개 자료에 표기되지 않아 금액을 직접 비교하기 어렵습니다. 상담 때 기간(1개월/4주 등)과 수업 시간을 확인해 주세요.');
  } else {
    const first = periods[0]!;
    if (!periods.every((p) => samePeriod(p, first))) reasons.push('교습기간이 달라 금액을 직접 비교하기 어렵습니다.');
  }
  return { comparable: reasons.length === 0, reasons };
}

/** 표시용 원 단위 반올림 */
export function won(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return '—';
  return `${Math.round(n).toLocaleString('ko-KR')}원`;
}
