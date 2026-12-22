import { PERIOD_LABEL } from '@/lib/fees/calc';
import type { Enrollment } from './schema';

/**
 * 월별 교육비 요약. 1개월 단위로 입력된 비용만 월 합계에 넣는다.
 * 4주·회차·학기 단위는 자동 환산하지 않고 따로 보여준다 (명세 9.1).
 */

export interface MonthSummary {
  month: string; // YYYY-MM
  monthlyTotal: number;
  monthlyItems: { name: string; amount: number }[];
  otherPeriodItems: { name: string; amount: number | null; period: string }[];
  unknownFeeItems: string[];
}

function activeIn(e: Enrollment, month: string): boolean {
  const first = `${month}-01`;
  const last = `${month}-31`;
  if (e.startOn && e.startOn > last) return false;
  if (e.endOn && e.endOn < first) return false;
  return true;
}

export function monthSummary(enrollments: Enrollment[], month: string): MonthSummary {
  const s: MonthSummary = { month, monthlyTotal: 0, monthlyItems: [], otherPeriodItems: [], unknownFeeItems: [] };
  for (const e of enrollments) {
    if (!activeIn(e, month)) continue;
    if (e.fee == null) {
      s.unknownFeeItems.push(e.name);
      continue;
    }
    const amount = e.fee + (e.extraFees ?? 0);
    if (e.feePeriod.unit === 'month' && e.feePeriod.value === 1) {
      s.monthlyTotal += amount;
      s.monthlyItems.push({ name: e.name, amount });
    } else {
      const p = e.feePeriod;
      const label = p.unit === 'unknown' ? '기간 미입력' : `${p.value ?? '?'}${(p.unit === 'course' ? '' : PERIOD_LABEL[p.unit])}${p.unit === 'course' ? '전체 과정' : ''}`;
      s.otherPeriodItems.push({ name: e.name, amount, period: label });
    }
  }
  return s;
}

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
export function dayLabel(d: number): string {
  return DAYS[d] ?? '?';
}

/** 요일별 일정 (시작 시각 순). 겹치는 일정 표시 */
export function weekSchedule(enrollments: Enrollment[]): { day: number; items: { name: string; start: string; end: string; overlaps: boolean }[] }[] {
  return DAYS.map((_, day) => {
    const items = enrollments
      .flatMap((e) => e.sessions.filter((s) => s.day === day).map((s) => ({ name: e.name, start: s.start, end: s.end, overlaps: false })))
      .sort((a, b) => a.start.localeCompare(b.start));
    for (let i = 1; i < items.length; i++) {
      if (items[i]!.start < items[i - 1]!.end) {
        items[i]!.overlaps = true;
        items[i - 1]!.overlaps = true;
      }
    }
    return { day, items };
  });
}
