import { describe, expect, it } from 'vitest';
import { isSpam } from '../../lib/correction.mjs';

describe('정정 요청 광고 거르기', () => {
  it('12/21 매직미러 광고를 거른다', () => {
    const body = '간석동 매직미러 가격ㅣ010 3492 5532 재방문많은 처음 가는 분 안내\n전화로 확인 010 3492 5532';
    expect(isSpam({ body, contact: '간석동 매직미러 가격ㅣ010 3492 5532' })).toBe(true);
  });
  it('같은 번호가 되풀이되면 거른다(낱말 없어도)', () => {
    expect(isSpam({ body: '상담 010-1234-5678 문의 010 1234 5678' })).toBe(true);
  });
  it('숨은 칸이 채워지면 거른다', () => {
    expect(isSpam({ website: 'x', body: '교습비가 다릅니다' })).toBe(true);
  });
  it('보통 정정은 통과한다', () => {
    expect(isSpam({ body: '교습비가 월 25만 원으로 바뀌었습니다. 학원 전화 010-1234-5678', contact: '010-1234-5678' })).toBe(false);
    expect(isSpam({ body: '주소가 이전했습니다. https://example.com/notice 참고' })).toBe(false);
  });
});
