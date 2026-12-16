import type { ClassifyStatus, GradeBand, Subject } from './data/types';

export const GRADE_LABEL: Record<GradeBand, string> = {
  preschool: '유아',
  elementary: '초등',
  middle: '중등',
  high: '고등',
  adult: '성인',
};

export const SUBJECTS: Subject[] = ['영어', '수학', '국어·논술', '과학', '사회', '코딩', '예체능', '기타'];
export const GRADES: GradeBand[] = ['preschool', 'elementary', 'middle', 'high'];

export function subjectNote(s: ClassifyStatus): string | null {
  if (s === 'from_academy_name') return '학원명에서 추정';
  if (s === 'from_course_name') return '과정명에서 추정';
  return null;
}

export { fmtDate, fmtDateTime } from './date.mjs';
