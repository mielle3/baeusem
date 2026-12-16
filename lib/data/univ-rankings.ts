/**
 * 언론사 대학 평가 — '참고 자료'로만 싣는다 (호규상 결정 2026-11-29).
 * 배우셈은 순위를 매기거나 해석하지 않는다. 순위·점수는 발표처가 낸 값을 옮겨 적고 출처와 확인 시각을 밝힌다.
 * 순위표 그림은 싣지 않고 표를 새로 만든다. 서울캠퍼스와 분교·제2캠퍼스는 발표처 표기대로 구분한다.
 */
export interface RankRow {
  rank: number;
  /** 전년 순위 (발표처 표기) */
  prev: number | null;
  /** 발표처 표기 그대로 */
  name: string;
  score: number;
  /** 배우셈 대학 공시 화면 코드 (대학알리미 공시, 본교·분교 구분) */
  code: string | null;
}

export interface RankingRelease {
  slug: string;
  title: string;
  publisher: string;
  /** 원문 게재 시각 (KST) */
  published: string;
  url: string;
  methodUrl: string;
  /** 원문 대조 날짜 (KST). 통합 운영(허브)이 원문을 열어 대조함. 이 사이트 빌드 환경에서는 원문 서버에 닿지 않아 시각은 적지 않는다 */
  checked: string;
  scope: string;
  maxScore: number;
  prevMaxScore: number;
  parts: { name: string; indicators: number; points: number }[];
  tieRule: string;
  rows: RankRow[];
  /** 표에 없는 범위 */
  missing: string;
}

export const JOONGANG_2026: RankingRelease = {
  slug: 'joongang-2026',
  title: '2026 중앙일보 대학평가 종합평가',
  publisher: '중앙일보',
  published: '2026-11-24 05:00',
  url: 'https://www.joongang.co.kr/article/25481319',
  methodUrl: 'https://www.joongang.co.kr/article/25481316',
  checked: '2026-11-29',
  scope: '인문·사회·자연과학·공학 계열을 고루 갖춘 전국 4년제 55개 대학',
  maxScore: 240,
  prevMaxScore: 290,
  parts: [
    { name: '교수연구', indicators: 10, points: 80 },
    { name: '교육여건', indicators: 8, points: 55 },
    { name: '학생성과', indicators: 10, points: 75 },
    { name: '평판도', indicators: 4, points: 30 },
  ],
  tieRule: '소수점 첫째 자리에서 반올림한 점수가 같으면 공동 순위이며, 표에서는 가나다순으로 적습니다.',
  rows: [
    { rank: 1, prev: 4, name: '고려대(서울)', score: 183, code: '69' },
    { rank: 1, prev: 2, name: '연세대(서울)', score: 183, code: '149' },
    { rank: 3, prev: 1, name: '서울대', score: 181, code: '19' },
    { rank: 4, prev: 5, name: '성균관대', score: 178, code: '133' },
    { rank: 5, prev: 3, name: '한양대(서울)', score: 174, code: '203' },
    { rank: 6, prev: 8, name: '건국대(서울)', score: 150, code: '52' },
    { rank: 7, prev: 6, name: '경희대', score: 148, code: '66' },
    { rank: 8, prev: 6, name: '이화여대', score: 146, code: '163' },
    { rank: 9, prev: 8, name: '동국대(서울)', score: 144, code: '100' },
    { rank: 10, prev: 11, name: '서강대', score: 143, code: '120' },
    { rank: 11, prev: 8, name: '중앙대', score: 138, code: '175' },
    { rank: 12, prev: 15, name: '아주대', score: 131, code: '146' },
    { rank: 13, prev: 12, name: '인하대', score: 130, code: '169' },
    { rank: 14, prev: 16, name: '서울시립대', score: 128, code: '40' },
    { rank: 15, prev: 13, name: '한양대(ERICA)', score: 127, code: '204' },
    { rank: 16, prev: 14, name: '국민대', score: 125, code: '78' },
    { rank: 17, prev: 18, name: '서울과학기술대', score: 117, code: '36' },
    { rank: 18, prev: 17, name: '한국외국어대', score: 115, code: '192' },
    { rank: 19, prev: 21, name: '경북대', score: 114, code: '5' },
    { rank: 19, prev: 21, name: '부산대', score: 114, code: '14' },
    { rank: 21, prev: 27, name: '인천대', score: 107, code: '2660' },
    { rank: 22, prev: 26, name: '전북대', score: 106, code: '25' },
    { rank: 23, prev: 30, name: '전남대', score: 104, code: '23' },
    { rank: 24, prev: 23, name: '광운대', score: 103, code: '74' },
    { rank: 24, prev: 20, name: '숙명여대', score: 103, code: '141' },
    { rank: 26, prev: 28, name: '충남대', score: 102, code: '29' },
    { rank: 27, prev: 19, name: '세종대', score: 100, code: '138' },
    { rank: 27, prev: 29, name: '숭실대', score: 100, code: '143' },
    { rank: 29, prev: 25, name: '가천대', score: 97, code: '63' },
    { rank: 29, prev: 31, name: '홍익대', score: 97, code: '212' },
  ],
  missing: '31위 이하 25개 대학은 원문 순위표에서 확인하지 못해 싣지 않았습니다.',
};
