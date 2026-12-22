import { describe, expect, it } from 'vitest';
import { compactAcademy, expandAcademy } from '@/lib/data/compact.mjs';
import type { Academy } from '@/lib/data/types';

const fee = (o: object) => ({ sourceType: 'official', amount: 198000, amountStatus: 'stated', period: { value: 1, unit: 'month' }, totalMinutes: 660, components: [], extrasListed: true, asOf: '2026-01-01', raw: '', ...o });
const course = (n: number, o: object = {}, f: object = {}) => ({ id: `B10-1-f${n}`, rawName: `과정 ${n}`, subject: '국어·논술', subjectStatus: 'from_course_name', gradeBand: null, gradeStatus: 'unknown', ...o, fee: fee(f) });
const a = {
  id: 'B10-1', name: '가학원', parseWarnings: [], feeSource: { label: '서울특별시교육청 학원 교습비 공개 파일, 교육청 누리집', url: 'https://x', asOf: '2026-01-01' },
  courses: [course(1), course(2, { subject: null, subjectStatus: 'unknown' }, { amount: 0, amountStatus: 'zero_needs_check', period: { value: 8, unit: 'days' } }), { ...course(3), id: '다른 번호' }],
} as unknown as Academy;

// 2026-12-22 서울 교습비를 붙이니 강남구 조각이 26.9MB(Pages 한도 25MB)가 되어 줄여 보내고 되채운다
describe('학원 자료 줄이기', () => {
  it('줄였다 되채우면 그대로다', () => expect(expandAcademy(JSON.parse(JSON.stringify(compactAcademy(a))))).toEqual(a));
  it('교육청 파일의 흔한 값은 보내지 않는다', () => {
    expect((compactAcademy(a) as { courses: unknown[] }).courses[0]).toEqual({ rawName: '과정 1', subject: '국어·논술', subjectStatus: 'from_course_name', fee: { amount: 198000, totalMinutes: 660 } });
  });
});
