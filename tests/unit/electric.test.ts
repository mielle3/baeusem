import { describe, expect, it } from 'vitest';
import { buildElectric, certsOf } from '@/lib/data/electric';

describe('전기 자격 과정 찾기', () => {
  it('과정 이름에서 자격을 가른다', () => {
    expect(certsOf('전기기능사 실기')).toEqual(['tech']);
    expect(certsOf('전기(산업)기사필기')).toEqual(['eng']);
    expect(certsOf('전기 공사기사/산업기사 필기')).toEqual(['con']);
    expect(certsOf('전기기사 필기')).toEqual(['eng']);
    expect(certsOf('전기기능장(사)실습')).toEqual(['master']);
  });
  it('다른 자격은 전기로 세지 않는다', () => {
    for (const n of ['건설안전기사', '설비보전기능사', '소방설비기사(전기분야)', '전기용접기능사', '굴착기운전기능사', '건축전기설비기술사', '자동차정비기능사(전기)']) expect(certsOf(n)).toEqual([]);
  });
  it('안전기술학원·보습학원·닫은 곳은 빼고, 시간당 금액의 잘못된 값도 뺀다', () => {
    const base = { kind: '학원', status: '개원', sourceOffice: 'B10', zone: '중구', realm: '직업기술' };
    const fee = (amount: number, totalMinutes: number) => ({ amount, totalMinutes });
    const d = buildElectric([
      { ...base, id: '1', name: '가전기학원', courses: [...Array.from({ length: 10 }, () => ({ rawName: '전기기능사', fee: fee(600000, 3600) })), { rawName: '전기기능사', fee: fee(4374000, 600) }] },
      { ...base, id: '2', name: '한국안전기술학원' }, { ...base, id: '3', name: '전기수학', realm: '입시.검정 및 보습' }, { ...base, id: '4', name: '나전기학원', status: '폐원' }, { ...base, id: '5', name: '다전기학원' },
    ], '2026-12-19', ['B10']);
    expect(d.academies).toBe(2);
    expect(d.withCert).toBe(1);
    expect(d.certs[0]!.hourly!.p75).toBe(10000);
    expect(d.certs[0]!.hourlyN).toBe(10);
  });
});
