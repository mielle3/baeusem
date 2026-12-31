/**
 * 학습 길잡이(2026-12-25 호규상 "학습 길잡이 / 과목별 학습 길잡이", "철저히 내가 / 인간이 쓴 것처럼", "전문적인 리포트처럼 프린트도 가능하게").
 * 학년 하나, 과목 하나가 한 쪽이다. 배우는 내용은 교육과정 고시, 막히는 까닭은 연구·공공 자료 원문에서 확인한 것만 쓴다.
 * 없는 경험담·사례를 만들지 않고, 성적이 오른다고 쓰지 않는다. 글 속 분수는 {1/3}으로 적으면 세로 분수로 그린다.
 */
import { MATH3, MATH4, MATH5, MATH6 } from './study-units';

/** strips: 길이가 같은 띠를 cells칸으로 나누고 앞의 on칸을 칠함 · line: 0과 1 사이의 분수 자리 */
export type StudyFigure = { kind: 'strips'; rows: { cells: number; on: number; label: string }[] } | { kind: 'line' };
export interface StudySection {
  h: string;
  p?: string[];
  table?: { head: string[]; rows: string[][] };
  fig?: StudyFigure & { caption: string };
  steps?: { h: string; p: string }[];
  after?: string[];
}
/** 교육과정 단원 하나: 배우는 것·막히는 곳·공부하는 법·학교 평가·앞뒤 단원 */
export interface StudyUnit {
  term: string;
  name: string;
  when: string;
  learn: string;
  stuck: string;
  how: string;
  test: string;
  prev: string[];
  next: string[];
  fig?: StudyFigure & { caption: string };
}
export interface Study {
  slug: string;
  grade: string;
  subject: string;
  title: string;
  summary: string;
  lead: string[];
  /** 글 꼴(초3 첫 쪽). 단원 꼴이면 units를 쓴다 */
  sections?: StudySection[];
  /** 단원 꼴. 확인 문제는 단원마다 하나씩, 같은 순서로 낸다 */
  units?: StudyUnit[];
  /** 단원 표의 근거. dated면 when이 평가 시기(월)이고, 아니면 수업 시간이라 단원마다 ‘확인할 것’으로 적는다 */
  unitPlan?: { dated: boolean; note: string };
  sheet: { title: string; note: string; items: { q: string; a: string }[]; review?: { nums: string; where: string }[] };
  sources: { label: string; url?: string }[];
  related: { label: string; href: string }[];
  updated: string;
}

export const STUDIES: Study[] = [
  {
    slug: 'elementary-3-math',
    grade: '초등 3학년',
    subject: '수학',
    title: '초등 3학년 수학, 나눗셈과 분수가 처음 나오는 해',
    summary: '초등 3학년 수학 12개 단원을 학기 순서로 놓고 배우는 것, 막히는 곳, 공부하는 법, 확인할 것을 적었습니다. 단원마다 한 문제씩 A4로 인쇄할 수 있습니다.',
    lead: [
      '3학년 수학에는 처음 보는 것이 둘 나옵니다. 나눗셈과 분수입니다. 2학년까지는 세고 더하면 어떻게든 답이 나왔습니다. 이제는 ‘똑같이 나눈다’는 말을 알아들어야 문제가 풀립니다.',
      '문제집을 한 권 더 사기 전에 아래 단원을 하나씩 짚어 보세요. 막히는 곳이 3학년 것인지 2학년 곱셈구구인지 먼저 가려 두면 무엇을 다시 볼지가 분명해집니다.',
    ],
    units: MATH3,
    unitPlan: { dated: false, note: '비상교육 교사용 지도서의 학기별 지도 계획을 따랐습니다. 시간은 단원 도입과 마무리를 넣은 수업 차시입니다. 교과서는 여러 출판사에서 나오고 순서가 조금씩 다르니 아이 책의 차례를 먼저 펴 보세요.' },
    sheet: {
      title: '3학년 확인 문제',
      note: '문제 번호가 단원 번호입니다. 7번부터는 2학기 내용이니 아직 배우지 않았으면 6번까지만 푸세요. 시간을 재지 않습니다.',
      items: [
        { q: '302 − 158 = ', a: '144' },
        { q: '네 각이 모두 직각이고 네 변의 길이가 같은 사각형의 이름을 쓰세요.', a: '정사각형' },
        { q: '사탕 12개를 3명이 똑같이 나누면 한 명이 몇 개를 가질까요?', a: '4개' },
        { q: '23 × 4 = ', a: '92' },
        { q: '1분 50초 + 20초 = ', a: '2분 10초' },
        { q: '{1/3}과 {1/8} 가운데 더 큰 수에 ○표 하고, 까닭을 쓰세요.', a: '{1/3}. 똑같은 것을 셋으로 나눈 한 칸이 여덟으로 나눈 한 칸보다 크기 때문입니다.' },
        { q: '36 × 24 = ', a: '864' },
        { q: '47 ÷ 5의 몫과 나머지를 구하세요.', a: '몫 9, 나머지 2' },
        { q: '반지름이 4cm인 원의 지름은 몇 cm일까요?', a: '8cm' },
        { q: '12의 {1/3}은 얼마일까요?', a: '4' },
        { q: '1L 200mL는 몇 mL일까요?', a: '1200mL' },
        { q: '큰 그림 하나가 10명, 작은 그림 하나가 1명입니다. 큰 그림 2개와 작은 그림 3개는 몇 명일까요?', a: '23명' },
      ],
    },
    sources: [
      { label: '교육부 고시 제2022-33호 [별책 8] 수학과 교육과정, 초등학교 3~4학년 성취기준과 해설 17~24쪽', url: 'https://ncic.re.kr/inv/org/download.do?year=2022&seq=10003559&orgType=ogi4' },
      { label: '단원 이름·순서·수업 시간: 비상교육 초등 수학 3-1 학기별 지도 계획', url: 'https://dn22.vivasam.com/VS/ES/MAT/106393/promo_library/ref_common/%EC%B4%88%EB%93%B1_%EC%88%98%ED%95%99%203-1_%ED%95%99%EA%B8%B0%EB%B3%84%20%EC%A7%80%EB%8F%84%20%EA%B3%84%ED%9A%8D.pdf' },
      { label: '단원 이름·순서·수업 시간: 비상교육 초등 수학 3-2 학기별 지도 계획', url: 'https://dn22.vivasam.com/VS/ES/MAT/106394/promo_library/ref_common/%EC%B4%88%EB%93%B1_%EC%88%98%ED%95%99%203-2_%ED%95%99%EA%B8%B0%EB%B3%84%20%EC%A7%80%EB%8F%84%20%EA%B3%84%ED%9A%8D.pdf' },
      { label: '분수 지도 안내서: Siegler 외, Developing Effective Fractions Instruction for Kindergarten Through 8th Grade(NCEE 2010-4039), 미국 교육부 교육과학연구소, 2010', url: 'https://ies.ed.gov/ncee/wwc/Docs/PracticeGuide/fractions_pg_093010.pdf' },
    ],
    related: [
      { label: '초등 4학년 수학', href: '/study/elementary-4-math' },
      { label: '학년별 교습비', href: '/guides/grade-fee' },
      { label: '우리 동네 수학 학원 찾기', href: '/search?subject=%EC%88%98%ED%95%99' },
    ],
    updated: '2027-01-01',
  },
  {
    slug: 'elementary-4-math',
    grade: '초등 4학년',
    subject: '수학',
    title: '초등 4학년 수학, 두 자리 수로 나누고 분수를 더하는 해',
    summary: '초등 4학년 수학 12개 단원을 학기 순서로 놓고 배우는 것, 막히는 곳, 공부하는 법, 확인할 것을 적었습니다. 단원마다 한 문제씩 A4로 인쇄할 수 있습니다.',
    lead: [
      '4학년이 되면 계산이 길어집니다. 157 ÷ 21 같은 문제는 한 번에 답이 나오지 않습니다. 몫을 짐작해서 곱해 보고, 넘치면 줄여서 다시 해야 합니다. 틀렸다고 지우개부터 드는 아이에게는 이 과정이 꽤 고됩니다.',
      '분수와 소수도 이제 더하고 뺍니다. 3학년 때 크기 비교를 대강 넘겼다면 여기서 표가 납니다. 막히면 앞 단원으로 돌아가 보세요. 단원마다 3학년 어디를 다시 보면 되는지 적어 두었습니다.',
    ],
    units: MATH4,
    unitPlan: { dated: false, note: '비상교육 교사용 지도서의 학기별 지도 계획을 따랐습니다. 시간은 단원 도입과 마무리를 넣은 수업 차시입니다. 교과서는 여러 출판사에서 나오고 순서가 조금씩 다르니 아이 책의 차례를 먼저 펴 보세요.' },
    sheet: {
      title: '4학년 확인 문제',
      note: '문제 번호가 단원 번호입니다. 7번부터는 2학기 내용이니 아직 배우지 않았으면 6번까지만 푸세요.',
      items: [
        { q: '‘삼억 오백만’을 숫자로 쓰세요.', a: '305,000,000' },
        { q: '삼각형의 두 각이 50°와 60°입니다. 나머지 한 각은 몇 도일까요?', a: '70°' },
        { q: '157 ÷ 21의 몫과 나머지를 구하세요.', a: '몫 7, 나머지 10' },
        { q: '두 변의 길이가 같고 한 각이 직각인 삼각형은 어떤 삼각형일까요? 두 가지 이름을 모두 쓰세요.', a: '이등변삼각형, 직각삼각형' },
        { q: '막대그래프의 세로 눈금 한 칸이 2명입니다. 막대가 7칸이면 몇 명일까요?', a: '14명' },
        { q: '35 + 18 = □ + 20일 때 □에 들어갈 수는?', a: '33' },
        { q: '{2/4} + {5/4} = ', a: '{7/4} 또는 1{3/4}' },
        { q: '마주 보는 두 쌍의 변이 평행한 사각형을 무엇이라고 할까요?', a: '평행사변형' },
        { q: '1.25 + 0.8 = ', a: '2.05' },
        { q: '정육각형에는 대각선이 모두 몇 개일까요?', a: '9개' },
        { q: '하루 동안 기온이 어떻게 바뀌었는지 보려면 막대그래프와 꺾은선그래프 가운데 무엇이 알맞을까요?', a: '꺾은선그래프' },
        { q: '점을 오른쪽으로 3칸, 위로 2칸 옮겼습니다. 처음 자리로 돌아오려면 어떻게 옮겨야 할까요?', a: '왼쪽으로 3칸, 아래로 2칸' },
      ],
    },
    sources: [
      { label: '교육부 고시 제2022-33호 [별책 8] 수학과 교육과정, 초등학교 3~4학년 성취기준과 해설 17~24쪽', url: 'https://ncic.re.kr/inv/org/download.do?year=2022&seq=10003559&orgType=ogi4' },
      { label: '단원 이름·순서·수업 시간: 비상교육 초등 수학 4-1 학기별 지도 계획', url: 'https://dn22.vivasam.com/VS/ES/MAT/106395/promo_library/ref_common/%EC%B4%88%EB%93%B1_%EC%88%98%ED%95%99%204-1_%ED%95%99%EA%B8%B0%EB%B3%84%20%EC%A7%80%EB%8F%84%20%EA%B3%84%ED%9A%8D.pdf' },
      { label: '단원 이름·순서·수업 시간: 비상교육 초등 수학 4-2 학기별 지도 계획', url: 'https://dn22.vivasam.com/VS/ES/MAT/106396/promo_library/ref_common/%EC%B4%88%EB%93%B1_%EC%88%98%ED%95%99%204-2_%ED%95%99%EA%B8%B0%EB%B3%84%20%EC%A7%80%EB%8F%84%20%EA%B3%84%ED%9A%8D.pdf' },
      { label: '분수 지도 안내서: Siegler 외, Developing Effective Fractions Instruction for Kindergarten Through 8th Grade(NCEE 2010-4039), 미국 교육부 교육과학연구소, 2010', url: 'https://ies.ed.gov/ncee/wwc/Docs/PracticeGuide/fractions_pg_093010.pdf' },
    ],
    related: [
      { label: '초등 3학년 수학', href: '/study/elementary-3-math' },
      { label: '초등 5학년 수학', href: '/study/elementary-5-math' },
      { label: '우리 동네 수학 학원 찾기', href: '/search?subject=%EC%88%98%ED%95%99' },
    ],
    updated: '2027-01-01',
  },
  {
    slug: 'elementary-5-math',
    grade: '초등 5학년',
    subject: '수학',
    title: '초등 5학년 수학, 분모가 다른 분수를 만나는 해',
    summary: '초등 5학년 수학 12개 단원을 학기 순서로 놓고 배우는 것, 막히는 곳, 공부하는 법, 학교 평가를 적었습니다. 단원마다 한 문제씩 A4로 인쇄할 수 있습니다.',
    lead: [
      '5학년 1학기 수학은 단원이 줄줄이 이어집니다. 배수를 모르면 통분을 못 하고, 통분을 못 하면 분모가 다른 분수를 더할 수 없습니다. 그래서 막힌 단원을 붙들고 있기보다 바로 앞 단원을 먼저 보는 편이 빠릅니다.',
      '단원마다 어디로 돌아가면 되는지 ‘앞 단원’에 적어 두었습니다. 맨 뒤 확인 문제는 단원 순서대로 하나씩이니, 틀린 번호의 단원부터 보시면 됩니다.',
    ],
    units: MATH5,
    unitPlan: { dated: true, note: '경기도교육청 예시 자료를 따랐습니다. 학교와 교과서에 따라 순서와 시기가 다를 수 있습니다.' },
    sheet: {
      title: '5학년 확인 문제',
      note: '문제 번호가 단원 번호입니다. 7번부터는 2학기 내용이니 아직 배우지 않았으면 6번까지만 푸세요.',
      items: [
        { q: '20 − (4 + 2) × 3 = ', a: '2' },
        { q: '12와 18의 최대공약수와 최소공배수를 구하세요.', a: '최대공약수 6, 최소공배수 36' },
        { q: '세발자전거가 □대이고 바퀴가 △개입니다. □와 △의 관계를 식으로 쓰세요.', a: '△ = □ × 3' },
        { q: '{3/4}과 {5/7} 가운데 더 큰 수에 ○표 하고, 까닭을 쓰세요.', a: '{3/4}. 통분하면 {21/28}과 {20/28}이기 때문입니다.' },
        { q: '{1/2} + {1/5} = ', a: '{7/10}' },
        { q: '밑변이 8cm, 높이가 5cm인 삼각형의 넓이는 몇 cm²일까요?', a: '20cm²' },
        { q: '‘키 120cm 이상만 탈 수 있음’이라고 적힌 놀이기구가 있습니다. 키가 꼭 120cm인 아이는 탈 수 있을까요?', a: '탈 수 있습니다. 120 이상에는 120이 들어갑니다.' },
        { q: '{2/3} × {3/5} = ', a: '{6/15} 또는 {2/5}' },
        { q: '정사각형을 접어서 꼭 겹치게 하는 선은 모두 몇 개일까요?', a: '4개' },
        { q: '0.8 × 0.9 = ', a: '0.72' },
        { q: '직육면체의 면, 모서리, 꼭짓점은 각각 몇 개일까요?', a: '면 6개, 모서리 12개, 꼭짓점 8개' },
        { q: '세 번 본 시험 점수가 70점, 90점, 80점입니다. 평균은 몇 점일까요?', a: '80점' },
      ],
    },
    sources: [
      { label: '교육부 고시 제2022-33호 [별책 8] 수학과 교육과정, 초등학교 5~6학년 성취기준 25~31쪽', url: 'https://ncic.re.kr/inv/org/download.do?year=2022&seq=10003559&orgType=ogi4' },
      { label: '단원·평가 시기와 방법: 경기도교육청, 2026학년도 초등학교 5~6학년 1~2학기 수업-평가 계획 예시자료 15~18쪽, 37~42쪽, 64~69쪽', url: 'https://www.goe.go.kr/resource/goe/na/bbs_2675/2026/02/116dc7a4-254a-44fe-9e77-3e908ecc5ff3.pdf' },
      { label: '분수 지도 안내서: Siegler 외, Developing Effective Fractions Instruction for Kindergarten Through 8th Grade(NCEE 2010-4039), 미국 교육부 교육과학연구소, 2010', url: 'https://ies.ed.gov/ncee/wwc/Docs/PracticeGuide/fractions_pg_093010.pdf' },
    ],
    related: [
      { label: '초등 6학년 수학', href: '/study/elementary-6-math' },
      { label: '학년별 교습비', href: '/guides/grade-fee' },
      { label: '우리 동네 수학 학원 찾기', href: '/search?subject=%EC%88%98%ED%95%99' },
    ],
    updated: '2026-12-25',
  },
  {
    slug: 'elementary-6-math',
    grade: '초등 6학년',
    subject: '수학',
    title: '초등 6학년 수학, 분수로 나누고 비율로 견주는 해',
    summary: '초등 6학년 수학 12개 단원을 학기 순서로 놓고 배우는 것, 막히는 곳, 공부하는 법, 학교 평가를 적었습니다. 단원마다 한 문제씩 A4로 인쇄할 수 있습니다.',
    lead: [
      '분수의 나눗셈은 뒤집어서 곱하면 답이 나옵니다. 그래서 다 안 것처럼 보입니다. 왜 뒤집느냐고 물으면 어른도 선뜻 답하기 어렵습니다. 6학년 수학에는 이렇게 답은 맞는데 뜻은 모르고 넘어가기 쉬운 단원이 여럿 있습니다.',
      '중학교 1학년은 이 분수 계산에 음수를 얹어 시작합니다. 선행을 얼마나 할지 정하기 전에 아래 단원부터 하나씩 확인해 보세요.',
    ],
    units: MATH6,
    unitPlan: { dated: true, note: '경기도교육청 예시 자료를 따랐습니다. 학교와 교과서에 따라 순서와 시기가 다를 수 있습니다.' },
    sheet: {
      title: '6학년 확인 문제',
      note: '문제 번호가 단원 번호입니다. 7번부터는 2학기 내용이니 아직 배우지 않았으면 6번까지만 푸세요.',
      items: [
        { q: '3 ÷ 4의 몫을 분수로 쓰세요.', a: '{3/4}' },
        { q: '삼각기둥의 면, 모서리, 꼭짓점은 각각 몇 개일까요?', a: '면 5개, 모서리 9개, 꼭짓점 6개' },
        { q: '6.12 ÷ 3 = ', a: '2.04' },
        { q: '남학생 12명, 여학생 15명입니다. 여학생 수에 대한 남학생 수의 비를 쓰세요.', a: '12 : 15 또는 4 : 5' },
        { q: '학생 200명을 조사한 원그래프에서 축구를 고른 학생이 35%입니다. 몇 명일까요?', a: '70명' },
        { q: '한 모서리가 3cm인 정육면체의 부피와 겉넓이를 구하세요.', a: '부피 27cm³, 겉넓이 54cm²' },
        { q: '{2/3} ÷ {4/5} = ', a: '{10/12} 또는 {5/6}' },
        { q: '위에서 본 모양이 네 칸이고, 칸마다 쌓인 층수가 3, 1, 2, 1입니다. 쌓기나무는 모두 몇 개일까요?', a: '7개' },
        { q: '7.2 ÷ 0.9 = ', a: '8' },
        { q: '10,000원을 형과 동생이 3 : 2로 나누면 형은 얼마를 가질까요?', a: '6,000원' },
        { q: '지름이 10cm인 원의 둘레와 넓이를 구하세요. (원주율 3.14)', a: '둘레 31.4cm, 넓이 78.5cm²' },
        { q: '밑면의 지름이 10cm인 원기둥의 전개도에서 옆면의 가로는 몇 cm일까요? (원주율 3.14)', a: '31.4cm' },
      ],
    },
    sources: [
      { label: '교육부 고시 제2022-33호 [별책 8] 수학과 교육과정, 초등학교 5~6학년 성취기준 25~31쪽', url: 'https://ncic.re.kr/inv/org/download.do?year=2022&seq=10003559&orgType=ogi4' },
      { label: '단원·평가 시기와 방법: 경기도교육청, 2026학년도 초등학교 5~6학년 1~2학기 수업-평가 계획 예시자료 15~18쪽, 93~98쪽, 121~125쪽', url: 'https://www.goe.go.kr/resource/goe/na/bbs_2675/2026/02/116dc7a4-254a-44fe-9e77-3e908ecc5ff3.pdf' },
      { label: '분수 지도 안내서: Siegler 외, Developing Effective Fractions Instruction for Kindergarten Through 8th Grade(NCEE 2010-4039), 미국 교육부 교육과학연구소, 2010', url: 'https://ies.ed.gov/ncee/wwc/Docs/PracticeGuide/fractions_pg_093010.pdf' },
    ],
    related: [
      { label: '초등 5학년 수학', href: '/study/elementary-5-math' },
      { label: '학년별 교습비', href: '/guides/grade-fee' },
      { label: '우리 동네 수학 학원 찾기', href: '/search?subject=%EC%88%98%ED%95%99' },
    ],
    updated: '2026-12-25',
  },
];
export const studyBySlug = (slug: string) => STUDIES.find((s) => s.slug === slug) ?? null;

/** ‘5학년 약분과 통분’ 같은 앞뒤 단원 이름 → 그 단원의 주소. 아직 쓰지 않은 학년이면 null */
export function unitHref(label: string): string | null {
  const m = /^(\d)학년 (?:(\d학기) )?(.+)$/.exec(label);
  const s = m && STUDIES.find((x) => x.units && x.grade === `초등 ${m[1]}학년`);
  const i = s ? s.units!.findIndex((u) => u.name.startsWith(m![3]!) && (!m![2] || u.term === m![2])) : -1;
  return i < 0 ? null : `/study/${s!.slug}#u${i + 1}`;
}
