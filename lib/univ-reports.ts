/**
 * 해마다 나오는 대학 평가·발표 모음. 기본은 발표처와 원문 링크만 둔다.
 * 예외: 언론 평가는 '참고 자료' 쪽(local)에서만 순위를 출처와 함께 옮긴다 (호규상 결정 2026-11-29, 순위는 배우셈이 매기지 않음).
 * 확인: 2026-11-17 검색. ‘최근 소식’은 보도 기사 링크이며 이 사이트의 판단이 아니다.
 */
export interface UnivReport {
  name: string;
  by: string;
  what: string;
  url: string;
  kind: '정부·공공' | '언론' | '해외';
  recent?: { label: string; url: string }[];
  /** 배우셈 안 참고 자료 쪽 */
  local?: { label: string; href: string };
}

export const UNIV_REPORTS: UnivReport[] = [
  {
    name: '대학알리미 정보공시',
    by: '교육부 · 한국대학교육협의회',
    what: '모든 대학이 법에 따라 공개하는 자료입니다. 신입생 충원율·재학생 충원율·중도탈락률·취업률·등록금·장학금·교원 수가 있고, 이 사이트의 대학 숫자도 여기서 왔습니다.',
    url: 'https://www.academyinfo.go.kr',
    kind: '정부·공공',
  },
  {
    name: '대입정보포털 어디가',
    by: '한국대학교육협의회',
    what: '대학별 모집요강, 전년도 입시 결과(경쟁률·충원), 학과 정보, 성적으로 보는 대학 찾기.',
    url: 'https://www.adiga.kr',
    kind: '정부·공공',
  },
  {
    name: '글로컬대학30 지정·성과평가',
    by: '교육부',
    what: '지역 대학 혁신 지원 사업. 지정 대학과 해마다 성과평가 등급(S~D)을 발표합니다.',
    url: 'https://www.moe.go.kr',
    kind: '정부·공공',
    recent: [{ label: '2026년 성과평가 결과 보도 (2026-06-29)', url: 'https://www.mt.co.kr/article/2026062913403134139' }],
  },
  {
    name: '대학기관평가인증',
    by: '한국대학교육협의회 한국대학평가원',
    what: '대학이 교육의 질을 갖췄는지 인증하는 평가. 결과는 ‘인증·조건부·불인증’으로 나옵니다.',
    url: 'https://www.kcue.or.kr',
    kind: '정부·공공',
    recent: [{ label: '2026 대학기관평가 결과 보도', url: 'https://dhnews.co.kr/news/view/1065590039337914' }],
  },
  {
    name: '중앙일보 대학평가',
    by: '중앙일보',
    what: '국내 언론사의 종합·계열별 대학 순위. 평가 대상과 지표는 해마다 바뀌니 기준을 함께 보세요.',
    url: 'https://www.joongang.co.kr',
    kind: '언론',
    local: { label: '2026 종합 순위(1~30위)와 공시 현황', href: '/universities/joongang-2026' },
  },
  {
    name: 'QS 세계대학순위',
    by: 'QS Quacquarelli Symonds',
    what: '평판 조사 비중이 큰 해외 순위. 학과별(분야별) 순위도 따로 냅니다.',
    url: 'https://www.topuniversities.com',
    kind: '해외',
    recent: [{ label: 'QS 2026 한국 대학 결과 보도', url: 'https://www.koreajoongangdaily.com/korea/qs-released-its-world-university-rankings-for-2026-how-will-this-affect-your-visa-chances/12328240' }],
  },
  {
    name: 'THE 세계대학순위',
    by: 'Times Higher Education',
    what: '연구·교육·국제화 지표 중심의 해외 순위. 아시아 대학 순위도 따로 냅니다.',
    url: 'https://www.timeshighereducation.com/world-university-rankings',
    kind: '해외',
  },
];
