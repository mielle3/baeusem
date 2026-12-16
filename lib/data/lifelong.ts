import { KEDI_TYPE, type FileSource, type InstitutionKind } from './sources-lifelong';

/**
 * 평생교육 강좌·기관 정리 규칙.
 * 원칙: 원문 값을 함께 남기고, 원천에 없는 분류(분야·대상 묶음)는 ‘강좌명·대상 글자로 추정’이라고 표시한다.
 */

// ───── 지역 ─────
export const REGIONS = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '전남광주', '경북', '경남', '제주'] as const;
export type Region = (typeof REGIONS)[number] | '온라인·주소 없음';
export const REGION_ORDER: Region[] = [...REGIONS, '온라인·주소 없음'];

const REGION_PREFIX: [RegExp, Region][] = [
  [/^서울/, '서울'], [/^부산/, '부산'], [/^대구/, '대구'], [/^인천/, '인천'], [/^광주/, '광주'], [/^대전/, '대전'], [/^울산/, '울산'], [/^세종/, '세종'],
  [/^경기/, '경기'], [/^강원/, '강원'], [/^충청북도|^충북/, '충북'], [/^충청남도|^충남/, '충남'], [/^전라북도|^전북/, '전북'],
  // 2026년 원천에 ‘전남광주통합특별시’ 표기가 함께 나온다. 행정구역 사실관계를 추정하지 않고 원천 표기대로 따로 둔다
  [/^전남광주/, '전남광주'], [/^전라남도|^전남/, '전남'], [/^경상북도|^경북/, '경북'], [/^경상남도|^경남/, '경남'], [/^제주/, '제주'],
];

/** 주소 → 시도 (첫 낱말 기준). 못 읽으면 '온라인·주소 없음' */
export function regionOf(address: string | null | undefined): Region {
  const t = (address ?? '').trim();
  for (const [re, r] of REGION_PREFIX) if (re.test(t)) return r;
  return '온라인·주소 없음';
}

/** 시도 짧은 이름 → 주소에 쓰는 정식 이름 (시도가 빠진 지자체 파일 주소 앞에 붙임) */
export const REGION_FULL: Partial<Record<Region, string>> = {
  서울: '서울특별시', 부산: '부산광역시', 대구: '대구광역시', 인천: '인천광역시', 광주: '광주광역시', 대전: '대전광역시', 울산: '울산광역시',
  세종: '세종특별자치시', 경기: '경기도', 강원: '강원특별자치도', 충북: '충청북도', 충남: '충청남도', 전북: '전북특별자치도', 전남: '전라남도',
  경북: '경상북도', 경남: '경상남도', 제주: '제주특별자치도',
};

/** 주소 → 시군구. 시도로 시작하면 두 번째 낱말, 시도 없이 시작하면 첫 낱말 (‘시·군·구’로 끝날 때만) */
export function zoneOf(address: string | null | undefined): string | null {
  const parts = (address ?? '').trim().split(/\s+/);
  const z = regionOf(address) === '온라인·주소 없음' ? parts[0] : parts[1];
  return z && /(시|군|구)$/.test(z) ? z : null;
}

// ───── 대상 ─────
export type Audience = 'preschool' | 'elementary' | 'teen' | 'young_adult' | 'adult' | 'senior' | 'disability' | 'multicultural' | 'parent' | 'everyone';
export const AUDIENCE_LABEL: Record<Audience, string> = {
  preschool: '유아',
  elementary: '어린이(초등)',
  teen: '청소년',
  young_adult: '청년·직장인',
  adult: '성인',
  senior: '어르신',
  disability: '장애인',
  multicultural: '외국인·다문화',
  parent: '학부모·가족',
  everyone: '누구나(지역 주민)',
};
export const AUDIENCES = Object.keys(AUDIENCE_LABEL) as Audience[];

const AUD_RULES: [RegExp, Audience][] = [
  [/유아|영유아|미취학|유치/, 'preschool'],
  [/초등|초[1-6]|아동|어린이|키즈/, 'elementary'],
  [/청소년|중학|고등학|중등|고등|학생/, 'teen'],
  [/청년|직장인|대학생|취준/, 'young_adult'],
  [/성인|일반인|^일반$|어른/, 'adult'],
  [/어르신|노인|시니어|실버|경로|노년|6[05]세/, 'senior'],
  [/장애/, 'disability'],
  [/외국인|다문화|이주|결혼이민/, 'multicultural'],
  [/학부모|부모|가족|보호자|엄마|아빠/, 'parent'],
  [/주민|시민|군민|구민|도민|누구나|전체|제한\s*없|모두|일반/, 'everyone'],
];

/**
 * 교육대상구분 원문 → 대상 묶음. 강좌명에 ‘어르신·시니어·실버’가 있으면 어르신을 더한다(추정 표시).
 * 아무것도 못 읽으면 빈 배열(= 대상 미확인).
 */
export function audiencesOf(target: string | null | undefined, title: string | null | undefined): { audiences: Audience[]; fromTitle: Audience[] } {
  const set = new Set<Audience>();
  for (const tok of (target ?? '').split(/[+,/·、\s]+/).map((s) => s.trim()).filter(Boolean)) {
    for (const [re, a] of AUD_RULES) if (re.test(tok)) set.add(a);
  }
  const fromTitle: Audience[] = [];
  if (!set.has('senior') && /어르신|시니어|실버|노인/.test(title ?? '')) fromTitle.push('senior');
  return { audiences: [...set, ...fromTitle], fromTitle };
}

// ───── 분야 (평생교육 6대 영역, 강좌명·내용 글자로 추정) ─────
export type Field = 'literacy' | 'academic' | 'vocational' | 'civic' | 'arts' | 'liberal' | 'unknown';
export const FIELD_LABEL: Record<Field, string> = {
  literacy: '성인 문해(한글)',
  academic: '학력 보완',
  vocational: '직업능력',
  civic: '시민참여',
  arts: '문화예술·건강',
  liberal: '인문교양·디지털',
  unknown: '분류 안 됨',
};
export const FIELDS = Object.keys(FIELD_LABEL) as Field[];

const FIELD_RULES: [RegExp, Field][] = [
  [/문해|한글\s*(교실|학교|배움|공부|기초)|한글을|글자\s*배우|성인\s*한글/, 'literacy'],
  [/검정고시|학점은행|학력\s*인정|학위|중학\s*과정|고등\s*과정/, 'academic'],
  [/자격증|자격\s*과정|취업|창업|직업|바리스타|요양보호|조리사|제과|제빵|ITQ|컴활|컴퓨터\s*활용|엑셀|회계|세무|강사\s*양성|지도사|전문가\s*과정|드론|공인|부동산|재취업|인턴|일자리|마케팅/i, 'vocational'],
  [/시민|마을|공동체|주민자치|봉사|환경|기후|인권|민주|리더십|활동가|평화|통일|안전교육|선거/, 'civic'],
  [/미술|그림|드로잉|수채화|한국화|유화|서예|캘리|노래|음악|합창|악기|기타\s*교실|우쿨렐레|피아노|오카리나|하모니카|칼림바|난타|댄스|춤|무용|발레|공예|도예|뜨개|퀼트|가죽|목공|사진|영상|연극|민요|판소리|국악|요가|필라테스|체조|스트레칭|건강|탁구|배드민턴|걷기|명상|플라워|꽃꽂이|원예|요리|베이킹|커피|만들기|통기타|클래식기타|바이올린|첼로|플루트|색소폰|드럼|해금|가야금|장구|고고장구|홈패션|자수|스케치|민화|문인화|아크릴|도자기|천아트|한복|디저트|아로마|바둑|등반|체육|클래식|마술|소품|공방|전시|박물관|미술관|공연|힐링|테라피|태권도|무술|검도|수영|골프|당구|라인댄스|트롯|에어로빅|줌바|체력|풍물|사물놀이|헬스|서양화|동양화|예체능|스포츠|운동|레크|웃음|문화강좌|취미/, 'arts'],
  [/인문|역사|철학|문학|독서|책|글쓰기|논술|강연|특강|영어|일본어|중국어|외국어|회화|한자|스마트폰|디지털|키오스크|컴퓨터|인공지능|AI|코딩|유튜브|SNS|경제|재테크|심리|부모교육|교양|과학|스피치|하브루타|토론|한국사|수학|타로|역학|풍수|여행|반려동물|정리수납|수납|건축|로봇|보드게임|세계문화|창의|자녀|학부모|대화|고전|한문/i, 'liberal'],
];

export function fieldOf(title: string | null | undefined, content: string | null | undefined): Field {
  const t = `${title ?? ''} ${content ?? ''}`;
  // 제목을 먼저 보고, 제목으로 못 정하면 내용까지
  for (const src of [title ?? '', t]) for (const [re, f] of FIELD_RULES) if (re.test(src)) return f;
  return 'unknown';
}

// ───── 강좌 ─────
export interface LectureRow {
  LCTRE_NM?: string; INSTRCTR_NM?: string; EDC_START_DAY?: string; EDC_END_DAY?: string; EDC_START_TIME?: string; EDC_COLSE_TIME?: string;
  LCTRE_CO?: string; EDC_TRGET_TYPE?: string; EDC_MTH_TYPE?: string; OPER_DAY?: string; EDC_PLACE?: string; PSNCPA?: string; LCTRE_COST?: string;
  EDC_RDNMADR?: string; OPER_INSTITUTION_NM?: string; OPER_PHONE_NUMBER?: string; RCEPT_START_DATE?: string; RCEPT_END_DATE?: string;
  RCEPT_MTH_TYPE?: string; SLCTN_MTH_TYPE?: string; HOMEPAGE_URL?: string; OADT_CT_LCTRE_YN?: string; PNT_BANK_ACKEST_YN?: string;
  LRN_ACNUT_ACKEST_YN?: string; REFERENCE_DATE?: string; INSTT_CODE?: string; INSTT_NM?: string;
}

export type ProgramStatus = 'recruiting' | 'ongoing' | 'upcoming' | 'ended' | 'unknown';
export const STATUS_LABEL: Record<ProgramStatus, string> = { recruiting: '접수 중', ongoing: '진행 중', upcoming: '시작 전', ended: '끝남', unknown: '기간 미확인' };

export interface Program {
  id: string;
  title: string;
  content: string | null;
  instructor: string | null;
  org: string | null;
  provider: string | null;
  region: Region;
  zone: string | null;
  address: string | null;
  place: string | null;
  phone: string | null;
  homepage: string | null;
  start: string | null;
  end: string | null;
  time: string | null;
  days: string | null;
  method: string | null;
  online: boolean;
  /** 원 단위. null = 미확인 */
  fee: number | null;
  capacity: number | null;
  receipt: { start: string | null; end: string | null; how: string | null; select: string | null };
  targetRaw: string | null;
  audiences: Audience[];
  /** 대상 원문에는 없고 강좌명에서 추정한 대상 */
  audiencesFromTitle: Audience[];
  field: Field;
  credits: { creditBank: boolean; learningAccount: boolean; trainingSupport: boolean };
  status: ProgramStatus;
  referenceDate: string | null;
}

const c = (v: string | null | undefined) => {
  // 원천에 깨진 글자(U+FFFD)가 섞여 있어 지운다
  const t = (v ?? '').replace(/\uFFFD/g, '').trim();
  return t ? t : null;
};
const day = (v: string | null | undefined) => {
  const t = c(v);
  return t && /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
};
const int = (v: string | null | undefined) => {
  const t = c(v)?.replace(/,/g, '');
  return t && /^\d+$/.test(t) ? Number(t) : null;
};

export function statusOf(p: { start: string | null; end: string | null; receipt: { start: string | null; end: string | null } }, today: string): ProgramStatus {
  if (p.receipt.start && p.receipt.end && p.receipt.start <= today && today <= p.receipt.end) return 'recruiting';
  if (!p.end && !p.start) return 'unknown';
  if (p.end && p.end < today) return 'ended';
  if (p.start && p.start > today) return 'upcoming';
  return 'ongoing';
}

/** 원문 한 행 → 강좌. 강좌명이 없으면 null */
export function normalizeLecture(r: LectureRow, i: number, _fetchedAt: string, today: string): Program | null {
  const title = c(r.LCTRE_NM);
  if (!title) return null;
  const address = c(r.EDC_RDNMADR);
  const method = c(r.EDC_MTH_TYPE);
  const { audiences, fromTitle } = audiencesOf(r.EDC_TRGET_TYPE, title);
  const st = c(r.EDC_START_TIME);
  const et = c(r.EDC_COLSE_TIME);
  const base = {
    receipt: { start: day(r.RCEPT_START_DATE), end: day(r.RCEPT_END_DATE), how: c(r.RCEPT_MTH_TYPE), select: c(r.SLCTN_MTH_TYPE) },
    start: day(r.EDC_START_DAY),
    end: day(r.EDC_END_DAY),
  };
  return {
    // 원천에 강좌 고유번호가 없다 → 제공기관코드 + 받은 순번. 다음 수집 때 바뀔 수 있어 즐겨찾기 등에 쓰지 않는다
    id: `${c(r.INSTT_CODE) ?? 'x'}-${i}`,
    title,
    content: c(r.LCTRE_CO),
    instructor: c(r.INSTRCTR_NM),
    org: c(r.OPER_INSTITUTION_NM),
    provider: c(r.INSTT_NM),
    region: regionOf(address),
    zone: zoneOf(address),
    address,
    place: c(r.EDC_PLACE),
    phone: c(r.OPER_PHONE_NUMBER),
    homepage: c(r.HOMEPAGE_URL),
    ...base,
    time: st || et ? `${st ?? '?'}~${et ?? '?'}` : null,
    days: c(r.OPER_DAY),
    method,
    online: !!method && /온라인|모바일/.test(method) && !/오프라인|혼합|방문/.test(method),
    fee: int(r.LCTRE_COST),
    capacity: int(r.PSNCPA),
    targetRaw: c(r.EDC_TRGET_TYPE),
    audiences,
    audiencesFromTitle: fromTitle,
    field: fieldOf(title, r.LCTRE_CO),
    credits: { creditBank: r.PNT_BANK_ACKEST_YN === 'Y', learningAccount: r.LRN_ACNUT_ACKEST_YN === 'Y', trainingSupport: r.OADT_CT_LCTRE_YN === 'Y' },
    status: statusOf(base, today),
    referenceDate: day(r.REFERENCE_DATE),
  };
}

export const isCurrent = (p: Program) => p.status === 'recruiting' || p.status === 'ongoing' || p.status === 'upcoming';

export interface ProgramFigures {
  total: number;
  current: number;
  recruiting: number;
  free: number;
  freeCurrent: number;
  online: number;
  providers: number;
  byAudience: Partial<Record<Audience, number>>;
  byAudienceCurrent: Partial<Record<Audience, number>>;
  byField: Partial<Record<Field, number>>;
  referenceRange: [string, string];
}

export interface ProgramCatalog {
  version: 1;
  meta: { source: string; page: string; fetchedAt: string; sourceTotal: number; today: string; note: string };
  figures: ProgramFigures;
  regions: { region: Region; count: number; current: number; shard: string }[];
}

const SHARD_KEY: Record<Region, string> = Object.fromEntries(REGION_ORDER.map((r, i) => [r, `r${String(i + 1).padStart(2, '0')}`])) as Record<Region, string>;

export function buildProgramCatalog(programs: Program[], meta: { fetchedAt: string; sourceTotal: number; source: string; page: string }) {
  const today = meta.fetchedAt.slice(0, 10);
  const shards = new Map<string, Program[]>();
  const by = new Map<Region, Program[]>();
  for (const p of programs) {
    if (!by.has(p.region)) by.set(p.region, []);
    by.get(p.region)!.push(p);
  }
  // 지역을 고르지 않은 조회용: 운영 기간 중인 강좌만 모은 조각
  shards.set('current', programs.filter(isCurrent).sort(sortPrograms));
  const regions = REGION_ORDER.filter((r) => by.has(r)).map((r) => {
    const list = by.get(r)!.sort(sortPrograms);
    shards.set(SHARD_KEY[r], list);
    return { region: r, count: list.length, current: list.filter(isCurrent).length, shard: SHARD_KEY[r] };
  });
  const count = <K extends string>(list: Program[], key: (p: Program) => K[]) => {
    const o: Partial<Record<K, number>> = {};
    for (const p of list) for (const k of key(p)) o[k] = (o[k] ?? 0) + 1;
    return o;
  };
  const current = programs.filter(isCurrent);
  const refs = programs.map((p) => p.referenceDate).filter((d): d is string => !!d).sort();
  const catalog: ProgramCatalog = {
    version: 1,
    meta: { ...meta, today, note: '대상 묶음과 분야는 원문 글자로 추정한 값입니다. 강좌 고유번호가 공개 자료에 없습니다.' },
    figures: {
      total: programs.length,
      current: current.length,
      recruiting: programs.filter((p) => p.status === 'recruiting').length,
      free: programs.filter((p) => p.fee === 0).length,
      freeCurrent: current.filter((p) => p.fee === 0).length,
      online: programs.filter((p) => p.online).length,
      providers: new Set(programs.map((p) => p.provider ?? p.org)).size,
      byAudience: count(programs, (p) => p.audiences),
      byAudienceCurrent: count(current, (p) => p.audiences),
      byField: count(programs, (p) => [p.field]),
      referenceRange: [refs[0] ?? '', refs.at(-1) ?? ''],
    },
    regions,
  };
  return { catalog, shards };
}

/** 정렬: 진행 상태(접수 중 → 진행 중 → 시작 전 → 끝남) → 시작일 가까운 순 */
const STATUS_RANK: Record<ProgramStatus, number> = { recruiting: 0, ongoing: 1, upcoming: 2, unknown: 3, ended: 4 };
function sortPrograms(a: Program, b: Program) {
  const s = STATUS_RANK[a.status] - STATUS_RANK[b.status];
  if (s) return s;
  if (a.status === 'ended') return (b.end ?? '').localeCompare(a.end ?? '');
  return (a.start ?? '9999').localeCompare(b.start ?? '9999');
}

export interface ProgramQuery {
  region?: string;
  /** 시·군·구 */
  zone?: string;
  audience?: string;
  field?: string;
  q?: string;
  free?: boolean;
  online?: 'online' | 'offline' | '';
  /** 끝난 강좌도 포함 */
  past?: boolean;
}

export function filterPrograms(list: Program[], q: ProgramQuery): Program[] {
  const term = q.q?.trim().toLowerCase();
  return list.filter((p) => {
    if (!q.past && !isCurrent(p)) return false;
    if (q.zone && p.zone !== q.zone) return false;
    if (q.audience && !p.audiences.includes(q.audience as Audience)) return false;
    if (q.field && p.field !== q.field) return false;
    if (q.free && p.fee !== 0) return false;
    if (q.online === 'online' && !p.online) return false;
    if (q.online === 'offline' && p.online) return false;
    if (term && ![p.title, p.org, p.content, p.address, p.zone].some((v) => (v ?? '').toLowerCase().includes(term))) return false;
    return true;
  });
}

// ───── 기관 ─────
export interface Institution {
  id: string;
  name: string;
  kind: InstitutionKind;
  /** 원천의 유형 원문 */
  kindRaw: string | null;
  region: Region;
  zone: string | null;
  address: string | null;
  phone: string | null;
  homepage: string | null;
  /** 운영 프로그램·운영기관 등 원천에 있는 추가 설명 */
  notes: string[];
  location: { lat: number; lng: number } | null;
  source: { pk: string; title: string; asOf: string | null };
}

export interface RawFile {
  meta: { pk: string; title: string; page: string; portalUpdated: string; fetched_at: string };
  header: string[];
  rows: string[][];
}

const SHORT_REGION: Record<string, Region> = Object.fromEntries(REGIONS.map((r) => [r, r])) as Record<string, Region>;

const normHead = (h: string) => h.replace(/\(필수\)/g, '').replace(/\s/g, '');
function pick(header: string[], row: string[], names: string[]): string | null {
  for (const n of names) {
    const i = header.findIndex((h) => normHead(h) === normHead(n));
    if (i >= 0 && c(row[i])) return c(row[i]);
  }
  return null;
}

/** 파일 하나 → 기관 목록. 열 이름은 파일마다 달라 후보 이름으로 찾는다 */
export function normalizeInstitutions(src: FileSource, file: RawFile): Institution[] {
  const { header } = file;
  const out: Institution[] = [];
  const asOf = file.meta.title.match(/_(\d{8})$/)?.[1]?.replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3') ?? null;
  file.rows.forEach((row, i) => {
    const name = pick(header, row, ['기관명', '시설명', '노인교실명', '노인교실', '교실명', '노인대학명', '노인복지관명', '복지관명', '대학명', '명칭', '도서관명', '시설명칭', '센터명', '구분']);
    if (!name) return;
    let kind = src.kind;
    let kindRaw: string | null = null;
    if (src.pk === '15050130') {
      kindRaw = pick(header, row, ['기관유형대분류']);
      kind = kindRaw ? KEDI_TYPE[kindRaw] : undefined;
    } else if (src.kindColumn) {
      kindRaw = pick(header, row, src.kindColumn.column);
      kind = kindRaw ? src.kindColumn.map[kindRaw] : undefined;
    } else kindRaw = pick(header, row, ['도서관유형', '박물관미술관구분', '기관유형', '기관종류', '시설종류', '구분']);
    if (!kind) return; // 경로당 등 범위 밖
    // 도서관 표준데이터의 휴관일에 ‘폐관’이 적힌 곳은 문을 닫은 곳 → 넣지 않는다
    if (/^폐관|폐관\s*$|운영\s*중단/.test(pick(header, row, ['휴관일', '휴관정보']) ?? '')) return;
    let address = [pick(header, row, ['기관주소1', '도로명주소', '소재지도로명주소', '소재지_도로명주소', '소재지(도로명)', '상세주소', '주소', '소재지', '시설소재지', '운영장소', '소재지지번주소', '지번주소']), pick(header, row, ['기관주소2'])].filter(Boolean).join(' ') || null;
    if (src.addressPrefix && address && !address.startsWith(src.addressPrefix.text)) {
      const z = pick(header, row, [src.addressPrefix.zoneColumn]);
      address = [src.addressPrefix.text, z && z !== '시' ? z : null, address].filter(Boolean).join(' ');
    }
    const regionCol = pick(header, row, ['시도', '지역', '시도명']);
    // 주소에 시도가 없으면 파일의 수록 지역(예: '경북 전체')에서 시도를 가져온다
    const fromSource = src.region ? SHORT_REGION[src.region.split(' ')[0]!] : undefined;
    let region: Region = (regionCol && (SHORT_REGION[regionCol] ?? (regionOf(regionCol) !== '온라인·주소 없음' ? regionOf(regionCol) : undefined))) || regionOf(address);
    if (region === '온라인·주소 없음' && fromSource) {
      region = fromSource;
      if (address && REGION_FULL[fromSource] && !/^\(?대한노인회/.test(address)) address = `${REGION_FULL[fromSource]} ${address}`;
    }
    const lat = Number(pick(header, row, ['위도']));
    const lng = Number(pick(header, row, ['경도']));
    const notes = [
      ['운영기관', pick(header, row, ['운영기관명', '운영기관', '운영단체명', '운영단체', '운영주체', '운영자', '운영체', '위탁기관', '수탁법인', '수행기관', '법인명', '설치주체'])],
      ['프로그램', pick(header, row, ['운영프로그램', '프로그램명', '주요사업', '강좌', '과정'])],
      ['운영', [pick(header, row, ['운영요일', '요일', '주기', '운영횟수']), pick(header, row, ['운영시간', '강의시간']), pick(header, row, ['운영기간', '기간'])].filter(Boolean).join(' · ') || null],
      ['대상', pick(header, row, ['대상'])],
      ['평일', ((a, b) => (a && b && !(a === '00:00' && b === '00:00') ? `${a}~${b}` : null))(pick(header, row, ['평일운영시작시각', '평일관람시작시각']), pick(header, row, ['평일운영종료시각', '평일관람종료시각']))],
      ['쉬는 날', pick(header, row, ['휴관일', '휴관정보'])],
      ['관람료(어른)', ((v) => (v == null ? null : v === '0' ? '무료' : `${Number(v).toLocaleString('ko-KR')}원`))(pick(header, row, ['어른관람료']))],
      ['장서', ((v) => (v && v !== '0' ? `${Number(v).toLocaleString('ko-KR')}권` : null))(pick(header, row, ['자료수(도서)']))],
      ['주요 시설', pick(header, row, ['주요시설'])],
      ['소개', ((v) => (v ? (v.length > 140 ? `${v.slice(0, 140)}…` : v) : null))(pick(header, row, ['박물관미술관소개']))],
      // 국가평생교육진흥원 지정 문해교육기관: 학력인정 과정 여부(Y/N)
      ['학력인정 과정', ['초등', '중학'].filter((k) => pick(header, row, [k]) === 'Y').join('·') || null],
      ['정원·인원', pick(header, row, ['이용정원_명', '이용정원', '정원', '등록인원', '학생수', '수강(명)', '인원', '이용자', '이용인원', '등록회원수', '1일평균이용인원'])],
    ]
      .filter(([, v]) => v && !/^0+(명)?$/.test(v.trim()))
      .map(([k, v]) => `${k}: ${v}`);
    out.push({
      id: `${src.pk}-${i + 1}`,
      name,
      kind,
      kindRaw,
      region,
      zone: (src.pk === '15050130' ? pick(header, row, ['지역']) : null) ?? zoneOf(address) ?? zoneFromColumn(pick(header, row, ['시군구명', '시군구', '시군', '군구명'])) ?? (src.region && !src.region.endsWith('전체') ? src.region.split(' ')[1] ?? null : null),
      address,
      phone: pick(header, row, ['기관대표 전화번호', '대표전화번호', '전화번호', '도서관전화번호', '운영기관전화번호', '연락처', '전화번호(FAX)', '문의']),
      homepage: pick(header, row, ['누리집', '홈페이지 주소', '홈페이지주소', '홈페이지', '운영홈페이지']),
      notes,
      location: Number.isFinite(lat) && Number.isFinite(lng) && lat > 30 && lng > 120 ? { lat, lng } : null,
      source: { pk: src.pk, title: file.meta.title, asOf: pick(header, row, ['기준일자', '데이터기준일자']) ?? asOf },
    });
  });
  return out;
}

const zoneFromColumn = (v: string | null) => (v && /(시|군|구)$/.test(v) && v !== '시' ? v : null);

export interface InstitutionQuery {
  kind?: string;
  region?: string;
  zone?: string;
  q?: string;
}
export function filterInstitutions(list: Institution[], q: InstitutionQuery): Institution[] {
  const term = q.q?.trim().toLowerCase();
  return list
    .filter((x) => (!q.kind || x.kind === q.kind) && (!q.region || x.region === q.region) && (!q.zone || x.zone === q.zone) && (!term || [x.name, x.address, x.zone].some((v) => (v ?? '').toLowerCase().includes(term))))
    .sort((a, b) => a.region.localeCompare(b.region, 'ko') || a.name.localeCompare(b.name, 'ko'));
}

export interface InstitutionSet {
  version: 1;
  builtAt: string;
  sources: { pk: string; title: string; scope: string; region: string | null; kind: string | null; rows: number; kept: number; portalUpdated: string; fetchedAt: string; page: string }[];
  /** 노인대학·노인복지관처럼 일부 지역만 있는 종류의 수록 지역 */
  coverage: Partial<Record<InstitutionKind, string[]>>;
  counts: Partial<Record<InstitutionKind, number>>;
  institutions: Institution[];
}
