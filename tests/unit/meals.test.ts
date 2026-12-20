import { describe, expect, it } from 'vitest';
import { dishes } from '../../scripts/ingest-school-meals';

describe('급식 메뉴 다듬기', () => {
  it('알레르기 번호·행사 꼬리표·원산지 괄호·학교 기호를 뺀다', () => {
    expect(dishes('[12월생일자의날] 칼슘강화찹쌀밥 <br/>굴미역국 (5.6.18)<br/>흰밥(경남-미)<br/>보쌈김치-S <br/>현미밥!<br/>-----<br/>오븐탕수육(2,5,6,10)&탕수육소스(5,6)')).toEqual(['칼슘강화찹쌀밥', '굴미역국', '흰밥', '보쌈김치', '현미밥', '오븐탕수육&탕수육소스']);
  });
  it('양을 적은 괄호는 남긴다', () => {
    expect(dishes('동지팥죽(1/2)<br/>아이스크림(팩)')).toEqual(['동지팥죽(1/2)', '아이스크림(팩)']);
  });
});
