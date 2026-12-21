import { describe, expect, it } from 'vitest';
import { SCHOOL_CODE } from '../../lib/school-page.mjs';

describe('나이스 학교 코드', () => {
  it('숫자 7자리와 영문 한 자 + 숫자 6자리를 받는다', () => {
    for (const c of ['7010057', 'C035902', 'B552516']) expect(SCHOOL_CODE.test(c)).toBe(true);
  });
  it('그 밖은 받지 않는다', () => {
    for (const c of ['701005', 'c035902', 'CC35902', '7010057/', '../x']) expect(SCHOOL_CODE.test(c)).toBe(false);
  });
});
