import type { Academy, ClassifyStatus, Course, GradeBand, Subject } from './types';

/** NEIS acaInsTiInfo 응답 행. 필드 이름은 2026-11-16 실제 응답에서 확인한 것만 둔다 (docs/DATA_MAPPING.md) */
export interface NeisRow {
  ATPT_OFCDC_SC_CODE: string;
  ATPT_OFCDC_SC_NM?: string | null;
  ADMST_ZONE_NM?: string | null;
  ACA_INSTI_SC_NM?: string | null;
  ACA_ASNUM: string;
  ACA_NM: string;
  ESTBL_YMD?: string | null;
  REG_YMD?: string | null;
  REG_STTUS_NM?: string | null;
  CAA_BEGIN_YMD?: string | null;
  CAA_END_YMD?: string | null;
  TOFOR_SMTOT?: number | null;
  DTM_RCPTN_ABLTY_NMPR_SMTOT?: number | null;
  REALM_SC_NM?: string | null;
  LE_ORD_NM?: string | null;
  LE_CRSE_LIST_NM?: string | null;
  LE_CRSE_NM?: string | null;
  PSNBY_THCC_CNTNT?: string | null;
  THCC_OTHBC_YN?: string | null;
  BRHS_ACA_YN?: string | null;
  FA_RDNMA?: string | null;
  FA_RDNDA?: string | null;
  FA_RDNZC?: string | null;
  FA_TELNO?: string | null;
  LOAD_DTM?: string | null;
}

export const NORMALIZATION_VERSION = 1;

/** 공백뿐인 문자열·null → null */
export function clean(v: string | null | undefined): string | null {
  if (v == null) return null;
  const t = String(v).trim();
  // NEIS는 빈 값을 글자 ‘null’로 주기도 한다(2026-11-17 수집분 전화번호 12,328곳)
  return t.length && !/^null$/i.test(t) ? t : null;
}

/** YYYYMMDD → YYYY-MM-DD. 99991231 같은 무기한 표기나 형식 오류는 null */
export function ymd(v: string | null | undefined): string | null {
  const t = clean(v);
  if (!t || !/^\d{8}$/.test(t) || t === '99991231') return null;
  return `${t.slice(0, 4)}-${t.slice(4, 6)}-${t.slice(6, 8)}`;
}

export interface ParsedFee {
  name: string;
  amount: number | null;
  raw: string;
}

/**
 * PSNBY_THCC_CNTNT("과정명:금액, 과정명:금액") 파싱.
 * 금액은 원 단위 정수로 표기됨(실제 응답 확인). 기간 단위는 원문에 없다.
 */
export function parseFeeText(text: string | null | undefined): { items: ParsedFee[]; warnings: string[] } {
  const t = clean(text);
  if (!t) return { items: [], warnings: [] };
  const items: ParsedFee[] = [];
  const warnings: string[] = [];
  // 과정명 안의 쉼표를 고려해 "이름:숫자" 덩어리를 찾는다
  const re = /([^:]+?)\s*:\s*([0-9][0-9,]*)\s*(?:,|$)/g;
  let consumed = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t)) !== null) {
    if (m.index !== consumed && t.slice(consumed, m.index).trim()) {
      warnings.push(`해석하지 못한 교습비 원문: "${t.slice(consumed, m.index).trim()}"`);
    }
    consumed = re.lastIndex;
    const name = m[1]!.replace(/^[,\s]+/, '').trim();
    const digits = m[2]!.replace(/,/g, '');
    const amount = digits.length ? Number(digits) : null;
    items.push({ name, amount: Number.isFinite(amount) ? amount : null, raw: m[0].replace(/,\s*$/, '').trim() });
  }
  const rest = t.slice(consumed).trim();
  if (rest) warnings.push(`해석하지 못한 교습비 원문: "${rest}"`);
  return { items, warnings };
}

const SUBJECT_RULES: [RegExp, Subject][] = [
  [/영어|영작|파닉스|리더스|english|토플|토익/i, '영어'],
  [/수학|연산|math|수리논술/i, '수학'],
  [/국어|논술|독서(?!실)|글쓰기/, '국어·논술'],
  [/과학|물리|화학|생명|지구/, '과학'],
  [/사회|역사|한국사/, '사회'],
  [/코딩|소프트웨어|컴퓨터/, '코딩'],
  [/피아노|미술|음악|태권|체육|발레|무용/, '예체능'],
];

export function inferSubject(text: string | null | undefined): Subject | null {
  const t = clean(text);
  if (!t) return null;
  for (const [re, s] of SUBJECT_RULES) if (re.test(t)) return s;
  return null;
}

/** 넓은 학년대 추정. 한 글자 '초/중/고'는 오탐이 많아 쓰지 않는다 */
export function inferGradeBand(text: string | null | undefined): GradeBand | null {
  const t = clean(text);
  if (!t) return null;
  if (/유아|킨더|유치/.test(t)) return 'preschool';
  if (/초등|초[1-6](?!\d)/.test(t)) return 'elementary';
  if (/중등|중학|중[1-3](?!\d)/.test(t)) return 'middle';
  if (/고등|고교|고[1-3](?!\d)/.test(t)) return 'high';
  if (/성인|일반인|직장인/.test(t)) return 'adult';
  return null;
}

export function academyId(office: string, asnum: string): string {
  return `${office.trim()}-${asnum.trim()}`;
}

export function normalizeRow(row: NeisRow, fetchedAt: string): Academy {
  const id = academyId(row.ATPT_OFCDC_SC_CODE, row.ACA_ASNUM);
  const asOf = ymd(row.LOAD_DTM);
  const { items, warnings } = parseFeeText(row.PSNBY_THCC_CNTNT);
  const nameSubject = inferSubject(row.ACA_NM);
  const courses: Course[] = items.map((it, i) => {
    const fromCourse = inferSubject(it.name);
    const subject = fromCourse ?? nameSubject;
    const subjectStatus: ClassifyStatus = fromCourse ? 'from_course_name' : nameSubject ? 'from_academy_name' : 'unknown';
    const gradeBand = inferGradeBand(it.name);
    return {
      id: `${id}-c${i + 1}`,
      rawName: it.name,
      subject,
      subjectStatus,
      gradeBand,
      gradeStatus: gradeBand ? 'from_course_name' : 'unknown',
      fee: {
        sourceType: 'official',
        amount: it.amount,
        amountStatus: it.amount == null ? 'missing' : it.amount === 0 ? 'zero_needs_check' : 'stated',
        period: { value: null, unit: 'unknown' },
        totalMinutes: null,
        components: [],
        extrasListed: false,
        asOf,
        raw: it.raw,
      },
    };
  });
  const detail = clean(row.FA_RDNDA)?.replace(/^,\s*/, '') ?? null;
  return {
    id,
    sourceOffice: row.ATPT_OFCDC_SC_CODE.trim(),
    sourceId: row.ACA_ASNUM.trim(),
    name: row.ACA_NM.trim(),
    kind: clean(row.ACA_INSTI_SC_NM) ?? '구분 미확인',
    status: clean(row.REG_STTUS_NM),
    officeName: clean(row.ATPT_OFCDC_SC_NM),
    zone: clean(row.ADMST_ZONE_NM),
    address: { road: clean(row.FA_RDNMA), detail: detail && detail.length ? detail : null, zip: clean(row.FA_RDNZC) },
    phone: clean(row.FA_TELNO),
    realm: clean(row.REALM_SC_NM),
    feeDisclosedFlag: clean(row.THCC_OTHBC_YN),
    capacityTotal: typeof row.TOFOR_SMTOT === 'number' ? row.TOFOR_SMTOT : null,
    establishedOn: ymd(row.ESTBL_YMD),
    courses,
    sourceAsOf: asOf,
    fetchedAt,
    missingSince: null,
    parseWarnings: warnings,
  };
}
