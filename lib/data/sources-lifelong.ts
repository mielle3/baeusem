/**
 * 평생교육 기관·시설 원천 목록 (공공데이터포털 파일데이터).
 * 모두 2026-11-17 포털 상세 화면에서 제목·확장자(CSV)·수정일을 확인한 것만 넣는다.
 * 노인대학·노인교실은 전국 단일 자료가 없어(같은 날 검색 확인) 지자체가 올린 파일을 모은다 → 지역 범위를 화면에 그대로 표시.
 * 제외: 서울 노인여가복지시설(2021년, 서울 열린데이터광장으로만 연결), 울산 노인대학(2020년, 포털 다운로드 없음),
 *       보건복지부 노인복지 시설현황(전국이지만 한글 문서 HWPX — 표 추출 전), 인천 구별 노인대학 3개(인천 전체 목록과 중복)
 */
export type InstitutionKind =
  | 'lifelong_center' // 평생학습관·시도평생교육진흥원
  | 'university' // 대학(원) 부설 평생교육원
  | 'online' // 원격 평생교육시설
  | 'media' // 언론기관 부설
  | 'civic' // 시민사회단체 부설
  | 'workplace' // 사업장 부설
  | 'hrd' // 지식·인력개발 형태
  | 'school' // 초·중등학교 부설
  | 'disability' // 장애인 평생교육시설
  | 'senior_college' // 노인대학·노인교실
  | 'senior_center' // 노인복지관
  | 'literacy' // 성인 문해교육기관 (국가평생교육진흥원 지정)
  | 'library' // 공공·작은도서관 (강좌·독서 프로그램)
  | 'youth' // 청소년수련시설
  | 'museum' // 박물관·미술관 (교육 프로그램)
  | 'credit_bank'; // 학점은행제 교육훈련기관

export const KIND_LABEL: Record<InstitutionKind, string> = {
  lifelong_center: '평생학습관·진흥원',
  university: '대학 평생교육원',
  online: '원격(온라인) 평생교육',
  media: '언론기관 부설',
  civic: '시민사회단체 부설',
  workplace: '사업장 부설',
  hrd: '지식·인력개발',
  school: '초·중등학교 부설',
  disability: '장애인 평생교육시설',
  senior_college: '노인대학·노인교실',
  senior_center: '노인복지관',
  literacy: '성인 문해교육기관',
  library: '도서관',
  youth: '청소년수련시설',
  museum: '박물관·미술관',
  credit_bank: '학점은행제 교육기관',
};

/** 한국교육개발원 평생교육기관리스트 ‘기관유형대분류’ → 종류 */
export const KEDI_TYPE: Record<string, InstitutionKind> = {
  평생학습관: 'lifelong_center',
  시도평생교육진흥원: 'lifelong_center',
  '대학(원)부설': 'university',
  원격형태: 'online',
  언론기관부설: 'media',
  시민사회단체부설: 'civic',
  사업장부설: 'workplace',
  '지식·인력개발형태': 'hrd',
  '초·중등학교부설': 'school',
};

export interface FileSource {
  pk: string;
  title: string;
  /** 'kedi' | 'disability' 는 전국, 나머지는 지역 파일 */
  scope: 'national' | 'regional';
  /** 지역 파일의 범위 (화면 표시용) */
  region?: string;
  /** 고정 종류. 없으면 행의 값으로 판단 (kedi) */
  kind?: InstitutionKind;
  /** 서울·인천처럼 노인여가복지시설 전체 목록이면, 이 열의 값으로 노인복지관/노인교실만 고른다 */
  kindColumn?: { column: string[]; map: Record<string, InstitutionKind> };
  /** 공공데이터포털 ‘표준데이터’ (파일이 아니라 표준 다운로드 경로로 받음) */
  standard?: boolean;
  /** 주소 열에 시도·시군구가 빠진 파일: 앞에 붙일 시도명과 시군구 열 ('시'처럼 시군구가 아닌 값은 건너뜀) */
  addressPrefix?: { text: string; zoneColumn: string };
}

export const FILE_SOURCES: FileSource[] = [
  { pk: '15050130', title: '한국교육개발원_평생교육기관리스트', scope: 'national' },
  { pk: '3057850', title: '교육부 국립특수교육원 장애인평생교육기관현황', scope: 'national', kind: 'disability' },
  // 노인대학·노인교실 (지자체)
  { pk: '15065862', title: '부산광역시_노인교실 현황', scope: 'regional', region: '부산 전체', kind: 'senior_college' },
  { pk: '3040546', title: '대구광역시 달서구_노인대학 현황', scope: 'regional', region: '대구 달서구', kind: 'senior_college' },
  { pk: '15036611', title: '경기도 김포시_노인교실(대학)현황', scope: 'regional', region: '경기 김포시', kind: 'senior_college' },
  // 노인복지관 (지자체)
  { pk: '15042666', title: '부산광역시_노인복지관 현황', scope: 'regional', region: '부산 전체', kind: 'senior_center' },
  { pk: '3041908', title: '광주광역시_노인복지관 운영현황', scope: 'regional', region: '광주 전체', kind: 'senior_center' },
  { pk: '15028053', title: '대구광역시 북구_노인복지관', scope: 'regional', region: '대구 북구', kind: 'senior_center' },
  // 전국 표준데이터·국가평생교육진흥원 (2026-11-17 확인)
  { pk: '15013109', title: '전국도서관표준데이터', scope: 'national', kind: 'library', standard: true },
  { pk: '15129449', title: '전국청소년수련시설표준데이터', scope: 'national', kind: 'youth', standard: true },
  { pk: '15017323', title: '전국박물관미술관정보표준데이터', scope: 'national', kind: 'museum', standard: true },
  { pk: '15102853', title: '국가평생교육진흥원_전국 지정 문해교육기관 상세정보', scope: 'national', kind: 'literacy' },
  { pk: '15052852', title: '국가평생교육진흥원_학점은행제정보시스템_교육훈련기관', scope: 'national', kind: 'credit_bank' },
  // 2026-11-17 추가 검색분 (시도 전체 파일과 겹치는 구·군 파일은 제외)
  { pk: '15052031', title: '경상북도_노인여가 복지시설(노인교실) 현황', scope: 'regional', region: '경북 전체', kind: 'senior_college' },
  { pk: '15063203', title: '대전광역시_노인교실 현황', scope: 'regional', region: '대전 전체', kind: 'senior_college' },
  { pk: '3033794', title: '경기도 남양주시_노인교실 정보', scope: 'regional', region: '경기 남양주시', kind: 'senior_college' },
  { pk: '3079674', title: '경기도 부천시_노인교실 시설현황', scope: 'regional', region: '경기 부천시', kind: 'senior_college' },
  { pk: '15076284', title: '경기도 화성시_노인교실 현황', scope: 'regional', region: '경기 화성시', kind: 'senior_college' },
  { pk: '15053845', title: '대구광역시_서구_노인교실 현황', scope: 'regional', region: '대구 서구', kind: 'senior_college' },
  { pk: '15055293', title: '서울특별시 강북구 노인교실 현황', scope: 'regional', region: '서울 강북구', kind: 'senior_college' },
  { pk: '15055440', title: '서울특별시 서대문구_노인교실 현황', scope: 'regional', region: '서울 서대문구', kind: 'senior_college' },
  { pk: '15101039', title: '경상남도 남해군_노인대학현황', scope: 'regional', region: '경남 남해군', kind: 'senior_college' },
  { pk: '15133521', title: '경상북도 안동시_노인대학현황', scope: 'regional', region: '경북 안동시', kind: 'senior_college' },
  { pk: '15134268', title: '경상북도 예천군_노인대학', scope: 'regional', region: '경북 예천군', kind: 'senior_college' },
  { pk: '15149501', title: '충청북도 청주시_노인대학', scope: 'regional', region: '충북 청주시', kind: 'senior_college' },
  { pk: '15054173', title: '울산광역시_노인대학 현황', scope: 'regional', region: '울산 전체', kind: 'senior_college' },
  { pk: '15063205', title: '대전광역시_노인복지관 현황', scope: 'regional', region: '대전 전체', kind: 'senior_center' },
  { pk: '15053043', title: '경상남도_노인복지관 현황', scope: 'regional', region: '경남 전체', kind: 'senior_center' },
  { pk: '15055608', title: '전북특별자치도_노인복지관 현황', scope: 'regional', region: '전북 전체', kind: 'senior_center' },
  { pk: '15044625', title: '충청남도 노인복지관 현황', scope: 'regional', region: '충남 전체', kind: 'senior_center' },
  { pk: '15054172', title: '울산광역시_노인복지관현황', scope: 'regional', region: '울산 전체', kind: 'senior_center' },
  { pk: '15074350', title: '강원특별자치도 춘천시_노인복지관', scope: 'regional', region: '강원 춘천시', kind: 'senior_center' },
  // 노인여가복지시설 전체 목록 → 복지관·노인교실만
  {
    pk: '15064875',
    title: '인천광역시_노인여가복지시설 현황',
    scope: 'regional',
    region: '인천 전체',
    kindColumn: { column: ['비고'], map: { 노인복지관: 'senior_center', 노인대학: 'senior_college' } },
    addressPrefix: { text: '인천광역시', zoneColumn: '군구명' },
  },
];
