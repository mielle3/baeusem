/**
 * 공개 학원정보 데이터 모델 (명세 12.1을 P0 파일 저장 형태로 축소).
 * 원칙: null = 미확인. 0과 다르다. 원문 값과 정규화 값을 함께 보존한다.
 */

export type Subject = '영어' | '수학' | '국어·논술' | '과학' | '사회' | '코딩' | '예체능' | '기타';
export type GradeBand = 'preschool' | 'elementary' | 'middle' | 'high' | 'adult';
export type ClassifyStatus = 'from_course_name' | 'from_academy_name' | 'unknown';

/** 교습비 적용 기간. NEIS 학원교습소정보 API에는 기간 필드가 없다(2026-11-16 실제 응답 확인) → unknown */
export type PeriodUnit = 'month' | 'weeks' | 'days' | 'session' | 'term' | 'course' | 'unknown';
export interface Period {
  value: number | null;
  unit: PeriodUnit;
}

export type AmountStatus = 'stated' | 'zero_needs_check' | 'missing';

export type ComponentType = 'textbook' | 'material' | 'transport' | 'meal' | 'mock_exam' | 'other' | 'other_total';
export interface FeeComponent {
  id: string;
  type: ComponentType;
  label: string;
  /** null = 금액 미확인 */
  amount: number | null;
  /** true 필수 / false 선택 / null 부과 조건 미확인 */
  required: boolean | null;
  /** 이 항목이 포함되는 합계 항목 id (예: 기타경비 합계 안의 교재비). 중복 합산 방지용 */
  includedIn?: string;
}

export type FeeSourceType = 'official' | 'academy_provided' | 'user_quote';

export interface FeeObservation {
  sourceType: FeeSourceType;
  amount: number | null;
  amountStatus: AmountStatus;
  period: Period;
  /** 같은 기간의 총교습시간(분). 없으면 null → 시간당 교습비 계산 안 함 */
  totalMinutes: number | null;
  components: FeeComponent[];
  /** 원천이 추가 비용 전체 목록을 제공하는가. NEIS API는 제공하지 않음 → false */
  extrasListed: boolean;
  /** 원천 기준일 (YYYY-MM-DD) */
  asOf: string | null;
  /** 원문 조각 */
  raw: string;
}

export interface Course {
  id: string;
  rawName: string;
  subject: Subject | null;
  subjectStatus: ClassifyStatus;
  gradeBand: GradeBand | null;
  gradeStatus: ClassifyStatus;
  fee: FeeObservation;
}

export interface Academy {
  /** 안정 ID = 교육청코드-학원지정번호 */
  id: string;
  sourceOffice: string;
  sourceId: string;
  name: string;
  kind: string;
  /** 원천 등록상태 원문 (개원/휴원/폐원 등). 수집 누락으로 바꾸지 않는다 */
  status: string | null;
  officeName: string | null;
  zone: string | null;
  address: { road: string | null; detail: string | null; zip: string | null };
  phone: string | null;
  realm: string | null;
  /** 원천 교습비 공개 여부 원문 */
  feeDisclosedFlag: string | null;
  capacityTotal: number | null;
  establishedOn: string | null;
  courses: Course[];
  /** 과정·교습비를 NEIS가 아닌 시도교육청 공개 파일에서 붙였을 때 그 출처 (학원만, scripts/ingest-fees.ts). 없으면 NEIS 원천 */
  feeSource?: { label: string; url: string; asOf: string | null } | null;
  /** 원천 적재일(LOAD_DTM) */
  sourceAsOf: string | null;
  fetchedAt: string;
  /** 지도 좌표. 원천(NEIS)에는 없음 → 주소를 좌표로 바꾼 결과. 없으면 null (지도·반경 검색에서 제외하고 그 사실을 표시) */
  location?: GeoPoint | null;
  /** 최근 배치에서 보이지 않은 경우 처음 누락된 수집 시각. 폐원 처리 아님 */
  missingSince?: string | null;
  parseWarnings: string[];
}

export interface GeoPoint {
  lat: number;
  lng: number;
  /** 좌표 출처: 개발용 OSM / 카카오 / 브이월드 */
  provider: 'osm-dev' | 'kakao' | 'vworld' | 'kakao-place';
  /** building = 건물 위치, street = 도로(길) 위치까지만 확인 → 거리 오차 가능 */
  precision: 'building' | 'street' | 'area';
  geocodedAt: string;
}

export interface ZoneCoverage {
  zone: string;
  /** 원천이 보고한 해당 조건 전체 건수 */
  sourceTotal: number | null;
  /** 실제 반영 건수 */
  included: number;
}

export interface DatasetMeta {
  runId: string;
  normalizationVersion: number;
  source: string;
  sourceParams: Record<string, unknown>;
  fetchedAt: string;
  sampleOnly: boolean;
  note: string;
  coverage: ZoneCoverage[];
}

export interface Dataset {
  meta: DatasetMeta;
  academies: Academy[];
}
