/** 시도교육청 코드 (NEIS ATPT_OFCDC_SC_CODE). 2026-11-16 실제 응답으로 각 코드 확인 */
export const OFFICES: { code: string; name: string; short: string }[] = [
  { code: 'B10', name: '서울특별시교육청', short: '서울' },
  { code: 'C10', name: '부산광역시교육청', short: '부산' },
  { code: 'D10', name: '대구광역시교육청', short: '대구' },
  { code: 'E10', name: '인천광역시교육청', short: '인천' },
  { code: 'F10', name: '광주광역시교육청', short: '광주' },
  { code: 'G10', name: '대전광역시교육청', short: '대전' },
  { code: 'H10', name: '울산광역시교육청', short: '울산' },
  { code: 'I10', name: '세종특별자치시교육청', short: '세종' },
  { code: 'J10', name: '경기도교육청', short: '경기' },
  { code: 'K10', name: '강원특별자치도교육청', short: '강원' },
  { code: 'M10', name: '충청북도교육청', short: '충북' },
  { code: 'N10', name: '충청남도교육청', short: '충남' },
  { code: 'P10', name: '전북특별자치도교육청', short: '전북' },
  { code: 'Q10', name: '전라남도교육청', short: '전남' },
  { code: 'R10', name: '경상북도교육청', short: '경북' },
  { code: 'S10', name: '경상남도교육청', short: '경남' },
  { code: 'T10', name: '제주특별자치도교육청', short: '제주' },
];
export const officeShort = (code: string) => OFFICES.find((o) => o.code === code)?.short ?? code;
