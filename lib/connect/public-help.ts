/**
 * 연결 1단계: 공공 상담 창구 안내.
 * EduStep은 직접 상담하지 않고, 공공 창구로 연결만 한다.
 * 모든 항목은 2026-11-17 웹 검색으로 확인한 출처를 함께 적는다. 확인하지 못한 번호는 넣지 않는다.
 * 운영 시간·번호는 바뀔 수 있음 → 화면에 확인 날짜를 표시하고 공식 누리집 확인을 안내.
 */
export type HelpTopic = '진학·진로' | '청소년·학교 밖' | '학부모' | '다문화' | '특수교육' | '학비·장학' | '성인 직업훈련';

export interface HelpChannel {
  id: string;
  topic: HelpTopic;
  name: string;
  org: string;
  /** 무엇을 물어볼 수 있나 */
  what: string;
  /** 누가 이용하나 */
  who: string;
  phone?: string;
  hours?: string;
  online?: { label: string; url: string };
  /** 번호 없이 지역 기관을 찾아가야 하는 경우의 안내 */
  howToFind?: string;
  note?: string;
  sources: { label: string; url: string }[];
  checked: string;
}

const C = '2026-11-17';

export const HELP_CHANNELS: HelpChannel[] = [
  {
    id: 'kcue-admission',
    topic: '진학·진로',
    name: '대입상담센터',
    org: '한국대학교육협의회',
    what: '대학 입시 전형, 지원 전략, 학생부 등 대입 1:1 상담',
    who: '수험생·학부모 누구나 (무료)',
    phone: '1600-1615',
    hours: '평일 09:00~22:00 · 토 09:00~13:00 (일요일·공휴일 쉼)',
    online: { label: '대입정보포털 어디가 ‘대입상담’ (글 상담, 상시)', url: 'https://www.adiga.kr' },
    note: '시·도교육청이 추천한 현직 진로진학 교사들이 상담합니다.',
    sources: [{ label: '어디가 전화상담 안내', url: 'https://www.adiga.kr/uve/tcg/telConseGuideView.do?menuId=PCUVECGC1000' }, { label: '대교협 보도자료(2026-04)', url: 'https://www.kcue.or.kr/_upload/news/2026/04/07/application_0c40638a97bb0498e2603cccafab38a7.pdf' }],
    checked: C,
  },
  {
    id: 'careernet',
    topic: '진학·진로',
    name: '커리어넷 진로상담',
    org: '교육부 · 한국직업능력연구원',
    what: '진로 탐색, 학과·직업 정보, 온라인 진로상담',
    who: '청소년·학부모·대학생·성인',
    online: { label: '커리어넷 (회원 가입 후 온라인 상담 신청)', url: 'https://www.career.go.kr' },
    sources: [{ label: '복지로: 온라인으로 진로상담 받는 법', url: 'https://www.bokjiro.go.kr/ssis-tbu/cms/pc/news/promotion/1305087_1118.html' }, { label: '정책브리핑', url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148925351' }],
    checked: C,
  },
  {
    id: 'youth-1388',
    topic: '청소년·학교 밖',
    name: '청소년상담 1388',
    org: '성평등가족부 · 청소년상담복지센터',
    what: '학업·진로·친구·가족·학교폭력 등 청소년 고민 상담, 가까운 센터 연결',
    who: '만 9~24세 청소년, 보호자도 가능',
    phone: '1388 (휴대전화는 지역번호 + 1388)',
    hours: '365일 24시간',
    online: { label: '청소년상담1388', url: 'https://www.1388.go.kr' },
    sources: [{ label: '성평등가족부 청소년 상담 안내', url: 'https://www.mogef.go.kr/sp/yth/sp_yth_f018.do' }],
    checked: C,
  },
  {
    id: 'kdream',
    topic: '청소년·학교 밖',
    name: '학교밖청소년지원센터 꿈드림',
    org: '성평등가족부',
    what: '학교를 그만뒀거나 고민 중인 청소년의 학업(검정고시)·진로·자립 지원',
    who: '학교 밖 청소년과 보호자',
    howToFind: '꿈드림 누리집에서 지역 센터를 찾거나, 1388로 전화해 가까운 센터를 안내받습니다.',
    online: { label: '꿈드림 (지역 센터 찾기)', url: 'https://www.kdream.or.kr' },
    sources: [{ label: '학교밖청소년 지원 안내', url: 'https://studygov.kr/blog/0833-school-teenager-consult-support/' }],
    checked: C,
  },
  {
    id: 'wee',
    topic: '학부모',
    name: 'Wee클래스 · Wee센터',
    org: '학교 · 교육지원청',
    what: '학교생활 적응, 정서·관계 고민 등 학생 상담 (자녀 관련 학부모 상담 연계)',
    who: '학생, 자녀 문제로 상담이 필요한 보호자',
    howToFind: '먼저 자녀 학교의 Wee클래스(상담실)에 묻고, 필요하면 관할 교육지원청 Wee센터로 연결됩니다.',
    sources: [{ label: '한국교육신문: Wee센터 구조', url: 'https://www.hangyo.com/mobile/article.html?no=90336' }],
    checked: C,
  },
  {
    id: 'parents-center',
    topic: '학부모',
    name: '학부모지원센터',
    org: '시·도교육청',
    what: '학부모 교육, 자녀 양육·교육 고민, 학부모 마음 회복 지원',
    who: '학부모',
    howToFind: '전국 통합 누리집에서 거주 시·도 학부모지원센터를 찾습니다.',
    online: { label: '학부모지원센터 전국 통합', url: 'https://www.allparents.go.kr' },
    sources: [{ label: '경기도교육청 학부모지원센터', url: 'https://www.gne.go.kr/parents/' }],
    checked: C,
  },
  {
    id: 'danuri',
    topic: '다문화',
    name: '다누리콜센터',
    org: '성평등가족부',
    what: '다문화가족·결혼이민자 생활 정보, 가족 갈등, 긴급 상담, 지역 가족센터 연결',
    who: '다문화가족, 결혼이민자와 가족',
    phone: '1577-1366',
    hours: '365일 24시간 · 여러 언어',
    online: { label: '다누리 포털', url: 'https://www.liveinkorea.kr' },
    note: '위급한 상황이면 112·119를 먼저 이용하세요.',
    sources: [{ label: '정책브리핑 다누리콜센터 안내', url: 'https://www.korea.kr/news/policyNewsView.do?newsId=148939047' }, { label: '성평등가족부 안내', url: 'https://www.mogef.go.kr/cc/dcc/cc_dcc_f001.do' }],
    checked: C,
  },
  {
    id: 'special-ed',
    topic: '특수교육',
    name: '특수교육지원센터',
    org: '시·도교육청 · 교육지원청',
    what: '특수교육대상자 선정·배치, 진단·평가, 치료지원, 가족지원 상담',
    who: '장애가 있거나 발달이 걱정되는 영유아·학생의 보호자',
    howToFind: '거주지 관할 교육지원청의 특수교육지원센터에 전화하거나 방문 상담을 신청합니다. (서울은 권역별 센터)',
    sources: [{ label: '서울시교육청 특수교육 안내', url: 'https://www.sen.go.kr/www/eduinfo/specialedu/specialinfo/specialinfo_2.jsp' }],
    checked: C,
  },
  {
    id: 'kosaf',
    topic: '학비·장학',
    name: '한국장학재단 고객상담센터',
    org: '한국장학재단',
    what: '국가장학금, 학자금 대출, 신청 서류 문의',
    who: '대학생·예비 대학생과 보호자',
    phone: '1599-2000',
    hours: '평일 09:00~18:00 (대학 공지 기준)',
    online: { label: '한국장학재단', url: 'https://www.kosaf.go.kr' },
    note: '국가근로장학은 학생 콜센터 1599-2290으로 안내됩니다.',
    sources: [{ label: '서울대 공지 (2025-2학기)', url: 'https://cse.snu.ac.kr/en/community/notice/23956' }],
    checked: C,
  },
  {
    id: 'moel-1350',
    topic: '성인 직업훈련',
    name: '고용노동부 고객상담센터',
    org: '고용노동부',
    what: '국민내일배움카드, 직업훈련 과정, 고용 관련 기본 문의',
    who: '구직자·재직자·자영업자 등 성인',
    phone: '1350 (국번 없음)',
    online: { label: '고용24 (훈련 과정 검색)', url: 'https://www.work24.go.kr' },
    note: '개인별 지원 현황은 관할 고용센터 직업능력개발팀에 묻는 편이 정확합니다.',
    sources: [{ label: '고용24 국민내일배움카드 안내', url: 'https://m.work24.go.kr/hr/h/a/1100/selectIssuGudn.do' }],
    checked: C,
  },
];

export const HELP_TOPICS: HelpTopic[] = ['진학·진로', '청소년·학교 밖', '학부모', '다문화', '특수교육', '학비·장학', '성인 직업훈련'];
