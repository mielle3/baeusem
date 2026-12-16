/**
 * 학년 계산. 정책 주장이 아니라 산술이다:
 * 한국 학년도는 3월 1일 시작. 일반적으로 만 6세가 되는 해의 다음 해 3월에 초등학교 1학년 입학
 * (예: 2019년생 → 2026학년도 초1). 조기·유예 입학은 offset(-1, 0, +1)으로 사용자가 직접 맞춘다.
 */

export type SchoolStage = 'preschool' | 'elementary' | 'middle' | 'high' | 'adult';

export interface GradeInfo {
  schoolYear: number;
  stage: SchoolStage;
  /** 해당 학교급 안의 학년. 취학 전·성인은 null */
  grade: number | null;
  label: string;
}

/** 날짜가 속한 학년도 (1~2월은 전년도 학년도) */
export function schoolYearOf(date: Date): number {
  const y = date.getFullYear();
  return date.getMonth() < 2 ? y - 1 : y;
}

export function gradeFor(birthYear: number, schoolYear: number, offset = 0): GradeInfo {
  // 초1 기준 몇 번째 학년인지 (1 = 초1, 7 = 중1, 10 = 고1)
  const n = schoolYear - birthYear - 6 - offset;
  if (n <= 0) {
    const yearsLeft = 1 - n;
    return { schoolYear, stage: 'preschool', grade: null, label: yearsLeft === 1 ? '취학 전 (내년 초등 입학 예정)' : `취학 전 (초등 입학까지 ${yearsLeft}년)` };
  }
  if (n <= 6) return { schoolYear, stage: 'elementary', grade: n, label: `초등 ${n}학년` };
  if (n <= 9) return { schoolYear, stage: 'middle', grade: n - 6, label: `중학교 ${n - 6}학년` };
  if (n <= 12) return { schoolYear, stage: 'high', grade: n - 9, label: `고등학교 ${n - 9}학년` };
  return { schoolYear, stage: 'adult', grade: null, label: '고교 졸업 이후' };
}

/** 초1부터 고3까지 학년도별 일정표 */
export function schoolRoadmap(birthYear: number, offset = 0): GradeInfo[] {
  const start = birthYear + 7 + offset;
  return Array.from({ length: 12 }, (_, i) => gradeFor(birthYear, start + i, offset));
}

export const STAGE_LABEL: Record<SchoolStage, string> = {
  preschool: '영유아',
  elementary: '초등',
  middle: '중등',
  high: '고등',
  adult: '성인',
};
