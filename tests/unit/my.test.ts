import { describe, expect, it } from 'vitest';
import { gradeFor, schoolRoadmap, schoolYearOf } from '@/lib/my/school';
import { monthSummary, weekSchedule } from '@/lib/my/summary';
import { emptyData, parseImport, type Enrollment } from '@/lib/my/schema';

describe('학년 계산', () => {
  it('2019년생 → 2026학년도 초1', () => {
    expect(gradeFor(2019, 2026).label).toBe('초등 1학년');
  });
  it('1~2월은 전년도 학년도', () => {
    expect(schoolYearOf(new Date(2027, 1, 15))).toBe(2026);
    expect(schoolYearOf(new Date(2027, 2, 2))).toBe(2027);
  });
  it('중1·고3·졸업 이후', () => {
    expect(gradeFor(2019, 2032).label).toBe('중학교 1학년');
    expect(gradeFor(2019, 2037).label).toBe('고등학교 3학년');
    expect(gradeFor(2019, 2038).stage).toBe('adult');
  });
  it('취학 전과 유예 입학', () => {
    expect(gradeFor(2020, 2026).stage).toBe('preschool');
    expect(gradeFor(2019, 2026, 1).stage).toBe('preschool');
  });
  it('로드맵 12년', () => {
    const r = schoolRoadmap(2019);
    expect(r).toHaveLength(12);
    expect(r[0]!.schoolYear).toBe(2026);
    expect(r[11]!.label).toBe('고등학교 3학년');
  });
});

const e = (p: Partial<Enrollment>): Enrollment => ({
  id: 'x', academyId: null, name: '테스트 수업', subject: '영어', fee: 200000, feePeriod: { value: 1, unit: 'month' }, extraFees: null,
  startOn: null, endOn: null, sessions: [], memo: '', ...p,
});

describe('월 교육비 요약', () => {
  it('1개월 단위만 월 합계, 4주 단위는 따로', () => {
    const s = monthSummary([e({ name: 'A' }), e({ name: 'B', fee: 100000, feePeriod: { value: 4, unit: 'weeks' } }), e({ name: 'C', fee: null })], '2026-11');
    expect(s.monthlyTotal).toBe(200000);
    expect(s.otherPeriodItems.map((i) => i.name)).toEqual(['B']);
    expect(s.unknownFeeItems).toEqual(['C']);
  });
  it('기간 밖 수업 제외', () => {
    expect(monthSummary([e({ endOn: '2026-10-31' })], '2026-11').monthlyTotal).toBe(0);
    expect(monthSummary([e({ startOn: '2026-12-01' })], '2026-11').monthlyTotal).toBe(0);
  });
  it('추가비 포함', () => {
    expect(monthSummary([e({ extraFees: 20000 })], '2026-11').monthlyTotal).toBe(220000);
  });
});

describe('주간 일정', () => {
  it('겹침 표시', () => {
    const w = weekSchedule([
      e({ name: 'A', sessions: [{ day: 0, start: '15:00', end: '16:00' }] }),
      e({ name: 'B', sessions: [{ day: 0, start: '15:30', end: '16:30' }] }),
    ]);
    expect(w[0]!.items.every((i) => i.overlaps)).toBe(true);
  });
});

describe('가져오기 검증', () => {
  it('내보낸 형식은 통과', () => {
    expect(parseImport(JSON.stringify(emptyData())).ok).toBe(true);
  });
  it('잘못된 파일은 거부', () => {
    expect(parseImport('{').ok).toBe(false);
    expect(parseImport('{"version":2}').ok).toBe(false);
  });
});
