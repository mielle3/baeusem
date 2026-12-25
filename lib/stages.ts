import type { RealmGroup } from './data/realms';
import type { GradeBand } from './data/types';

/**
 * 생애주기 단계. 홈 왼쪽 목록 → 오른쪽 상세.
 * '확인할 것'은 운영자가 만든 일반 질문 목록이며 제도·정책 주장이 아니다.
 * 공식 사이트 주소는 2026-11-16 기관 안내 기준, 이 환경에서 접속 확인은 못 함 (PLAN.md 6장 점검 항목).
 * 2026-11-17: 평생교육 강좌(전국평생학습강좌표준데이터)·기관(한국교육개발원 등) 반영 → 성인·어르신 단계도 이 사이트에서 찾기 제공.
 */
export interface Stage {
  id: string;
  group: '영유아' | '초등' | '중·고' | '성인' | '중장년·어르신';
  label: string;
  range: string;
  /** 학원 검색으로 이어질 때 쓰는 학년대 (없으면 검색 미제공) */
  gradeBand: GradeBand | null;
  /** 초1=1 … 고3=12 기준 해당 학년 범위. 아이 학년과 맞춰 '지금' 표시 */
  gradeIndex: [number, number] | null;
  status: 'live' | 'link';
  summary: string;
  institutions: string[];
  checks: string[];
  links: { label: string; url: string }[];
  /** 이 사이트 안의 평생교육 강좌·기관 찾기로 이어지는 바로가기 */
  lifelong?: { label: string; href: string }[];
  /** 관련 안내 글 slug (lib/guides.ts) */
  guides?: string[];
  /** 이 나이에 찾는 학원 묶음 (수는 지역별로 계산해 보여 줌) */
  picks?: StagePick[];
}
export interface StagePick { label: string; hint?: string; grade?: GradeBand; subject?: string; realm?: RealmGroup }
const sub = (...subjects: string[]): StagePick[] => subjects.map((x) => ({ label: x, subject: x }));
const R = { arts: { label: '예체능', hint: '음악·미술·무용·체육', realm: 'arts' }, lang: { label: '외국어', hint: '어학·실용외국어', realm: 'lang' }, reading: { label: '독서실', realm: 'reading' }, voc: { label: '직업기술', hint: '컴퓨터·미용·사무 등', realm: 'vocational' }, craft: { label: '기예', hint: '실용음악·댄스·요리 등', realm: 'craft' }, hum: { label: '인문사회', hint: '고시·자격시험', realm: 'humanities' }, it: { label: '정보', hint: '정보처리·코딩', realm: 'it' } } as const satisfies Record<string, StagePick>;

export const STAGES: Stage[] = [
  {
    id: 'toddler', group: '영유아', label: '유아', range: '3~5세', gradeBand: 'preschool', gradeIndex: null, status: 'link',
    summary: '3~5세 유치원·어린이집 정보는 공식 사이트에서 확인할 수 있습니다. 유아 대상 공공 강좌도 검색할 수 있습니다.',
    institutions: ['유치원', '어린이집', '유아 대상 학원·교습소'],
    checks: ['방과후 과정과 하원 시간', '특성화 프로그램 비용이 따로 드는지', '차량 운행 경로와 비용', '모집 일정과 추첨 방식'],
    links: [{ label: '유치원알리미', url: 'https://e-childschoolinfo.moe.go.kr' }, { label: '어린이집정보공개포털', url: 'https://info.childcare.go.kr' }],
    lifelong: [{ label: '유아 대상 공공 강좌', href: '/lifelong?audience=preschool' }],
    guides: [],
    picks: [R.arts, R.lang],
  },
  {
    id: 'pre', group: '영유아', label: '예비 초등', range: '6~7세', gradeBand: 'preschool', gradeIndex: [0, 0], status: 'live',
    summary: '초등학교 입학을 앞둔 보호자를 위한 학원 선택·등록 확인 안내입니다.',
    institutions: ['유치원 졸업반', '유아·초등 대상 학원·교습소'],
    checks: ['입학 후 하교 시간과 학원 시간이 맞는지', '학교에서 학원까지 이동 방법', '주 몇 회, 한 번에 몇 분 수업인지', '아이가 혼자 다닐 수 있는 거리인지'],
    links: [],
    guides: ['first-hagwon-elementary', 'check-registration'],
    picks: [R.arts, R.lang, ...sub('국어·논술', '수학')],
  },
  {
    id: 'elem-low', group: '초등', label: '초등 저학년', range: '1~3학년', gradeBand: 'elementary', gradeIndex: [1, 3], status: 'live',
    summary: '초등학교 1~3학년 대상 공공 강좌와 학원 선택·상담 안내입니다.',
    institutions: ['보습·영어·수학 학원', '교습소', '예체능 학원'],
    checks: ['교습비 적용 기간(1개월/4주)과 수업 횟수', '교재비·차량비 별도 여부', '학교·다른 학원과 시간 겹침', '숙제량과 보호자 안내 방식'],
    links: [],
    lifelong: [{ label: '어린이 강좌 검색', href: '/lifelong?audience=elementary' }, { label: '도서관', href: '/institutions?kind=library' }, { label: '박물관·미술관', href: '/institutions?kind=museum' }],
    guides: ['first-hagwon-elementary', 'first-consult', 'read-tuition'],
    picks: [...sub('수학', '영어', '국어·논술'), R.arts, R.lang, ...sub('코딩')],
  },
  {
    id: 'elem-high', group: '초등', label: '초등 고학년', range: '4~6학년', gradeBand: 'elementary', gradeIndex: [4, 6], status: 'live',
    summary: '초등학교 4~6학년 대상 공공 강좌와 레벨테스트·교습비 비교 안내입니다.',
    institutions: ['보습·영어·수학 학원', '교습소'],
    checks: ['레벨테스트 방식과 반 이동 기준', '반 인원', '선행·현행 진도 성향', '학기 중 교습비 변동 가능성'],
    links: [],
    guides: ['level-test', 'per-hour', 'extra-costs'],
    picks: [...sub('수학', '영어', '국어·논술', '과학'), R.arts, R.lang, ...sub('코딩')],
    lifelong: [{ label: '어린이 강좌 검색', href: '/lifelong?audience=elementary' }, { label: '도서관', href: '/institutions?kind=library' }, { label: '박물관·미술관', href: '/institutions?kind=museum' }],
  },
  {
    id: 'middle', group: '중·고', label: '중학생', range: '중1~3', gradeBand: 'middle', gradeIndex: [7, 9], status: 'live',
    summary: '중학생 대상 공공 강좌와 내신 대비 학원 선택·환불 기준 안내입니다.',
    institutions: ['보습·입시 학원', '교습소'],
    checks: ['시험 기간 보강·특강이 따로 청구되는지', '학교별 내신 대비 방식', '자습 공간·관리 시간', '교습비 외 모의고사·교재비'],
    links: [],
    lifelong: [{ label: '청소년 대상 공공 강좌', href: '/lifelong?audience=teen' }],
    guides: ['middle-school-naesin', 'refund-rules', 'extra-costs'],
    picks: [...sub('수학', '영어', '국어·논술', '과학', '사회'), R.arts, R.reading],
  },
  {
    id: 'high', group: '중·고', label: '고등학생', range: '고1~3', gradeBand: 'high', gradeIndex: [10, 12], status: 'live',
    summary: '고등학생을 위한 대학 정보(충원율·경쟁률), 대학 공개강의, 강좌별 학원 비교 안내입니다.',
    institutions: ['입시 학원', '교습소'],
    checks: ['강좌별 기간(월·주·회차)과 총 수업시간', '교재·모의고사·특강 비용', '결석·중도 포기 시 환불 기준', '야간 귀가 방법'],
    links: [],
    lifelong: [{ label: '대학 정보 (충원율·경쟁률)', href: '/universities' }, { label: '대학 공개강의', href: '/open-lectures' }],
    guides: ['high-school-courses', 'kocw'],
    picks: [...sub('수학', '영어', '국어·논술', '과학', '사회'), R.arts, R.reading],
  },
  {
    id: 'college', group: '성인', label: '청년', range: '19~29세', gradeBand: null, gradeIndex: null, status: 'live',
    summary: '어학·자격증·취업 관련 공공 강좌를 확인할 수 있습니다. 국비 직업훈련은 고용24에서 찾습니다.',
    institutions: ['어학원', '자격증 학원', '직업훈련 기관'],
    checks: ['국비 지원 대상 과정인지', '수업 시간 유연성', '수료 기준과 출석 요건'],
    links: [{ label: '고용24 (직업훈련)', url: 'https://www.work24.go.kr' }],
    lifelong: [{ label: '청년·직장인 강좌', href: '/lifelong?audience=young_adult' }, { label: '직업능력 강좌', href: '/lifelong?field=vocational' }],
    guides: ['credit-bank', 'naeil-card-vs-lifelong', 'kocw'],
    picks: [R.lang, R.voc, R.hum, R.it, R.reading],
  },
  {
    id: 'adult', group: '성인', label: '30·40대', range: '30~49세', gradeBand: null, gradeIndex: null, status: 'live',
    summary: '직무교육·자격증·교양·취미 강좌를 확인할 수 있습니다. 평생학습관, 대학 평생교육원, 도서관 강좌가 포함됩니다.',
    institutions: ['평생학습관·시도평생교육진흥원', '대학 평생교육원', '공공도서관 강좌', '원격(온라인) 평생교육'],
    checks: ['수강료 외 재료비가 따로 드는지', '야간·주말·온라인 수업이 있는지', '선착순인지 추첨인지, 거주지 우선 조건', '학점은행제·평생학습계좌제 인정 여부'],
    links: [{ label: '고용24 (직업훈련)', url: 'https://www.work24.go.kr' }],
    lifelong: [{ label: '성인 강좌 검색', href: '/lifelong?audience=adult' }, { label: '평생학습관·대학 평생교육원', href: '/institutions?kind=lifelong_center' }],
    guides: ['public-courses', 'credit-bank', 'lifelong-voucher'],
    picks: [R.voc, R.lang, R.craft, R.arts, R.it],
  },
  {
    id: 'senior-active', group: '중장년·어르신', label: '신중년', range: '50~64세', gradeBand: null, gradeIndex: null, status: 'live',
    summary: '재취업·자격증·디지털·건강 관련 평생교육 강좌를 확인할 수 있습니다.',
    institutions: ['평생학습관', '대학 평생교육원', '지자체 강좌'],
    checks: ['재취업·자격 과정이 실제 일자리와 이어지는지', '수강 대상 나이 조건', '무료 강좌의 거주지 요건'],
    links: [{ label: '고용24 (직업훈련)', url: 'https://www.work24.go.kr' }],
    lifelong: [{ label: '직업능력 강좌', href: '/lifelong?field=vocational&audience=adult' }, { label: '디지털·인문교양 강좌', href: '/lifelong?field=liberal' }],
    guides: ['naeil-card-vs-lifelong', 'lifelong-voucher', 'senior-digital'],
    picks: [R.voc, R.craft, R.lang, R.arts],
  },
  {
    id: 'senior', group: '중장년·어르신', label: '어르신', range: '65세 이상', gradeBand: null, gradeIndex: null, status: 'live',
    summary: '노인대학·노인교실, 노인복지관, 평생학습관의 어르신 강좌를 찾을 수 있습니다.',
    institutions: ['노인대학·노인교실', '노인복지관', '평생학습관 어르신 강좌', '성인 문해(한글) 교실'],
    checks: ['집에서 다니기 쉬운 거리와 계단·승강기', '수강료와 재료비, 점심 제공 여부', '접수 방법(방문·전화)과 대리 접수 가능 여부', '학기 단위인지 상시 모집인지'],
    links: [],
    lifelong: [{ label: '어르신 강좌 검색', href: '/lifelong?audience=senior' }, { label: '노인대학·노인교실', href: '/institutions?kind=senior_college' }, { label: '노인복지관', href: '/institutions?kind=senior_center' }, { label: '한글(문해) 교실', href: '/lifelong?field=literacy' }],
    guides: ['senior-college', 'senior-welfare-center', 'senior-digital', 'adult-literacy'],
    picks: [R.craft, R.arts],
  },
];

/** 첫 구분(학생/일반): 유아~고등학생은 학생, 그 뒤 나이는 일반 */
export const stagesOf = (side: 'student' | 'general') => STAGES.filter((s) => (['영유아', '초등', '중·고'].includes(s.group) ? 'student' : 'general') === side);

/** 아이 학년 순번(초1=1)으로 해당 단계 찾기 */
export function stageForGradeIndex(n: number): Stage | null {
  if (n <= 0) return STAGES.find((s) => s.id === 'pre') ?? null;
  return STAGES.find((s) => s.gradeIndex && n >= s.gradeIndex[0] && n <= s.gradeIndex[1]) ?? null;
}
