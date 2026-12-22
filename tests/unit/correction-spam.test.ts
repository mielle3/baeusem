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

describe('정정 요청 판정 (2026-12-22 호규상 "이상한 광고인지 네가 판단해")', () => {
  it('낱말 목록에 없는 업종 광고도 글 모양으로 거른다', async () => {
    const { classifyCorrection } = await import('../../lib/correction.mjs');
    const body = '부평 ○○하우스 가격ㅣ010 2222 3333 처음 가는 분 안내\n' + '방문 전 상담에서 인원과 예산을 말해 주세요. 예약 문의는 문자로도 받습니다. 이용 안내와 가격 안내는 상담 때 드립니다. '.repeat(6) + '\n자주 묻는 질문\n처음인데 무엇부터 물어보면 되나요?';
    expect(classifyCorrection({ body })).toBe('spam');
  });
  it('광고·제휴 문의는 버리지 않고 표시한다', async () => {
    const { classifyCorrection } = await import('../../lib/correction.mjs');
    expect(classifyCorrection({ body: '배우셈에 학원 광고 배너 제휴를 문의드립니다.', contact: 'ad@example.com' })).toBe('ad');
  });
  it('보통 정정 요청은 그대로 받는다', async () => {
    const { classifyCorrection } = await import('../../lib/correction.mjs');
    expect(classifyCorrection({ body: '원장입니다. 초등 영어 교습비가 월 28만 원으로 바뀌었고 전화번호도 031-111-2222로 변경했습니다. 상담 문의가 많아 정정 부탁드립니다.', contact: '010-1234-5678' })).toBe('ok');
    expect(classifyCorrection({ body: '휴원 중입니다. 3월에 다시 엽니다.' })).toBe('ok');
  });
});
