import { describe, expect, it } from 'vitest';
import { dishes } from '../../scripts/ingest-school-meals';

describe('급식 메뉴 다듬기', () => {
  it('알레르기 번호·행사 꼬리표·원산지 괄호·학교 기호를 뺀다', () => {
    expect(dishes('[12월생일자의날] 칼슘강화찹쌀밥 <br/>굴미역국 (5.6.18)<br/>흰밥(경남-미)<br/>보쌈김치-S <br/>현미밥!<br/>-----<br/>오븐탕수육(2,5,6,10)&탕수육소스(5,6)')).toEqual(['칼슘강화찹쌀밥', '굴미역국', '흰밥', '보쌈김치', '현미밥', '오븐탕수육&탕수육소스']);
  });
  it('학교마다 붙인 표시를 뺀다 (2026-12-20 전국 자료에서 본 예)', () => {
    const one = (x: string) => dishes(x).join('|');
    expect(one('한방갈비탕-u')).toBe('한방갈비탕');
    expect(one('@쫄면무침')).toBe('쫄면무침');
    expect(one('흑미밥 ★')).toBe('흑미밥');
    expect(one('ㅁ가바찹쌀밥')).toBe('가바찹쌀밥');
    expect(one('미니단팥죽(ㅇㅁ)')).toBe('미니단팥죽');
    expect(one('<자율>참나물무침')).toBe('참나물무침');
    expect(one('㉠한우콩나물밥&양념간장')).toBe('한우콩나물밥&양념간장');
    expect(one('떡갈비(매운맛,ㄱ)')).toBe('떡갈비(매운맛)');
    expect(one('만두국(v.t.s.)')).toBe('만두국');
    expect(one('차조밥-중')).toBe('차조밥');
    expect(one('배추김치-자율')).toBe('배추김치');
    expect(one('현미밥-1')).toBe('현미밥');
    expect(one('X-mas케이크')).toBe('X-mas케이크');
    // 원문은 알레르기 번호가 꼬리 뒤에 붙어 온다: 번호를 지운 뒤 남는 공백까지 보고 꼬리를 뺀다
    expect(dishes('배추김치-자율 (9.13)<br/>배추김치/-중 (9)<br/>딸기-1 ')).toEqual(['배추김치', '배추김치', '딸기']);
    expect(one('단팥죽~전통식문화의날(동지)')).toBe('단팥죽');
    expect(one('상추.깻잎쌈')).toBe('상추, 깻잎쌈');
    expect(one('고구마줄기고추볶음(김)./')).toBe('고구마줄기고추볶음(김)');
  });
  it('양을 적은 괄호는 남긴다', () => {
    expect(dishes('동지팥죽(1/2)<br/>아이스크림(팩)<br/>현미밥(50%)')).toEqual(['동지팥죽(1/2)', '아이스크림(팩)', '현미밥(50%)']);
  });
});
