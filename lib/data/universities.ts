/**
 * 대학 정보 (교육부 대학알리미 공시, 공공데이터포털 파일). 4년제(대학) 공시만 있다.
 * 만드는 법: scripts/ingest-universities.ts → data/processed/universities/
 */
export interface UnivSummary {
  code: string;
  name: string;
  campus: string;
  /** 학교종류: 대학교·교육대학·산업대학·사이버대학(대학) 등 */
  type: string;
  /** 설립구분: 국립·공립·사립·국립대법인 등 */
  founder: string;
  region: string;
  /** 소재지유형: 수도권·비수도권 */
  capital: string;
  status: string;
  admission: { year: number; quota: number; recruit: number; applicants: number; entrants: number; fillRate: number | null; competition: number | null } | null;
  trend: { year: number; fillRate: number | null; competition: number | null }[];
  enrolled: { year: number; total: number } | null;
  dropout: { year: number; baseYear: number; count: number; enrolled: number; rate: number | null } | null;
  departments: number;
}

export interface UnivDept {
  name: string;
  college: string;
  field: string;
  dayNight: string;
  quota: number;
  recruit: number;
  applicants: number;
  entrants: number;
  fillRate: number | null;
  competition: number | null;
  enrolled: number | null;
  dropoutRate: number | null;
}

export interface UnivSource { pk: string; label: string; title: string; page: string; portalUpdated: string; fetchedAt: string }

export interface UnivIndex {
  version: 1;
  builtAt: string;
  latestYear: number;
  years: number[];
  sources: Record<'admission' | 'enrolled' | 'dropout', UnivSource>;
  schools: UnivSummary[];
}

export type UnivSort = 'name' | 'fill' | 'comp' | 'drop' | 'size';
export type SortDir = 'asc' | 'desc';
export interface UnivQuery { region?: string; founder?: string; type?: string; q?: string; sort?: UnivSort; dir?: SortDir }
/** 항목마다 처음 눌렀을 때의 방향 (좋은 쪽이 위로: 충원율·경쟁률·재학생은 높은 순, 중도탈락률은 낮은 순) */
export const UNIV_SORT_DEFAULT_DIR: Record<UnivSort, SortDir> = { name: 'asc', fill: 'desc', comp: 'desc', drop: 'asc', size: 'desc' };
/** 숫자 비교: 값 없는 것은 방향과 관계없이 늘 맨 아래 */
export function byNumber<T>(get: (x: T) => number | null | undefined, dir: SortDir) {
  return (a: T, b: T) => {
    const x = get(a);
    const y = get(b);
    if (x == null || y == null) return x == null && y == null ? 0 : x == null ? 1 : -1;
    return dir === 'asc' ? x - y : y - x;
  };
}

/** 설립 묶음: 국공립 / 사립 / 특별법 */
export const founderGroup = (f: string) => (/사립/.test(f) ? '사립' : /특별법/.test(f) ? '특별법' : '국공립');
/** 학교종류 묶음 */
export const typeGroup = (t: string) => (t === '대학교' ? '대학교' : t === '교육대학' ? '교육대학' : /사이버|방송통신/.test(t) ? '원격(사이버·방송통신)' : '기타');
/**
 * 공시 자료의 ‘제2캠퍼스’ 같은 번호 대신 널리 쓰는 캠퍼스 이름. 학교가 공식적으로 쓰는 이름 중 위치가 분명한 것만 넣었다.
 * 여기에 없으면 소재 시·도를 붙이고(본교와 시·도가 다를 때), 그래도 구분이 안 되면 공시 표기를 그대로 둔다.
 */
const CAMPUS_NAME: Record<string, string> = {
  '가톨릭대학교|제2캠퍼스': '성의교정',
  '가톨릭대학교|제3캠퍼스': '성신교정',
  '건양대학교|제2캠퍼스': '대전메디컬캠퍼스',
  '경기대학교|제2캠퍼스': '서울캠퍼스',
  '경인교육대학교|제2캠퍼스': '경기캠퍼스',
  '단국대학교|제2캠퍼스': '천안캠퍼스',
  '상명대학교|제2캠퍼스': '천안캠퍼스',
  '안양대학교|제2캠퍼스': '강화캠퍼스',
  '인제대학교|제2캠퍼스': '부산캠퍼스',
  '전남대학교|제2캠퍼스': '여수캠퍼스',
  '중앙대학교|제2캠퍼스': '안성캠퍼스',
  '홍익대학교|제2캠퍼스': '세종캠퍼스',
};
let mainRegion: Map<string, string> | null = null;
/** 같은 학교의 분교가 같은 시·도에 둘 이상이면 시·도만으로는 구분이 안 되므로 공시 표기를 함께 쓴다 */
let sharedRegion = new Set<string>();
/** 본교 시·도 (캠퍼스 이름 대신 시·도를 붙일지 판단용) — setUnivMainRegions 로 목록을 넘겨 둔다 */
export function setUnivMainRegions(list: Pick<UnivSummary, 'name' | 'campus' | 'region'>[]) {
  mainRegion = new Map(list.filter((u) => u.campus === '본교').map((u) => [u.name, u.region]));
  const seen = new Map<string, number>();
  for (const u of list) if (u.campus && u.campus !== '본교') seen.set(`${u.name}|${u.region}`, (seen.get(`${u.name}|${u.region}`) ?? 0) + 1);
  sharedRegion = new Set([...seen].filter(([, n]) => n > 1).map(([k]) => k));
}
export const univLabel = (u: Pick<UnivSummary, 'name' | 'campus'> & { region?: string }) => {
  if (!u.campus || u.campus === '본교' || u.name.includes('(')) return u.name;
  const named = CAMPUS_NAME[`${u.name}|${u.campus}`];
  if (named) return `${u.name} (${named})`;
  const main = mainRegion?.get(u.name);
  if (u.region && main && main !== u.region) return sharedRegion.has(`${u.name}|${u.region}`) ? `${u.name} (${u.region} ${u.campus})` : `${u.name} (${u.region}캠퍼스)`;
  return `${u.name} (${u.campus})`;
};

/** 검색어가 든 학과 이름 (대학 이름에 없고 학과에만 있을 때 목록에 보여 준다) */
export const deptHits = (code: string, term: string | undefined, deptNames?: Record<string, string[]> | null) =>
  term ? (deptNames?.[code] ?? []).filter((d) => d.includes(term)) : [];

/** 대학 이름 칸의 검색어는 대학 이름과 학과 이름(deptNames가 있으면) 둘 다에서 찾는다 */
export function filterUniversities(list: UnivSummary[], q: UnivQuery, deptNames?: Record<string, string[]> | null): UnivSummary[] {
  const term = q.q?.trim();
  const out = list.filter(
    (u) =>
      (!q.region || u.region === q.region) &&
      (!q.founder || founderGroup(u.founder) === q.founder) &&
      (!q.type || typeGroup(u.type) === q.type) &&
      (!term || u.name.includes(term) || deptHits(u.code, term, deptNames).length > 0),
  );
  const s = q.sort ?? 'name';
  const dir = q.dir ?? UNIV_SORT_DEFAULT_DIR[s];
  const get: Record<Exclude<UnivSort, 'name'>, (u: UnivSummary) => number | null | undefined> = {
    fill: (u) => u.admission?.fillRate,
    comp: (u) => u.admission?.competition,
    drop: (u) => u.dropout?.rate,
    size: (u) => u.enrolled?.total,
  };
  const cmp = s === 'name' ? (a: UnivSummary, b: UnivSummary) => (dir === 'asc' ? 1 : -1) * a.name.localeCompare(b.name, 'ko') : byNumber(get[s], dir);
  return out.sort((a, b) => cmp(a, b) || a.name.localeCompare(b.name, 'ko'));
}

/** 대학별 장학금 (scripts/ingest-univ-scholarship.ts → data/processed/univ-scholarship.json) */
export type UnivScholarship = { total: number; inside: number | null; outside: number | null; national: number | null };
export type UnivScholarshipFile = { source: { pk: string; title: string; page: string; fetchedAt: string }; year: number; schools: Record<string, UnivScholarship> };

/** 대학 연혁 (scripts/fetch-univ-history.ts → data/processed/univ-history.json, 위키데이터 CC0) */
export type UnivHistory = { item: string; founded: number | null; prev: string[]; names: { name: string; from: number }[]; homepage: string | null };
export type UnivGalleryPhoto = { title: string; thumb: string; full: string; w: number; h: number; page: string; credit: string; license: string };
/** 위키미디어 공용 사진 모음: items 는 위키데이터 항목별, codes 는 학교코드 → 항목 */
export type UnivGalleryFile = { source: string; fetchedAt: string; items: Record<string, { category: string; search?: string; photos: UnivGalleryPhoto[] }>; codes: Record<string, string> };
export type UnivHistoryFile = { source: { title: string; page: string }; fetchedAt: string; schools: Record<string, UnivHistory> };

/**
 * 비슷한 대학: 같은 학교 종류(대학교·전문대학 등)에서 재학생 규모가 가까운 순. 같은 시도면 더 가깝게 본다(규모 차이 약 1.6배만큼).
 * 신입생·재학생 공시가 있는 학교만 (비교할 숫자가 없으면 빼고), 자기 자신과 같은 이름의 다른 캠퍼스는 뺀다.
 */
export function similarUnivs(u: UnivSummary, all: UnivSummary[], k = 5): UnivSummary[] {
  if (!u.enrolled?.total) return [];
  const base = u.name.replace(/\(.*\)$/, '');
  const size = Math.log(u.enrolled.total);
  return all
    .filter((x) => x.code !== u.code && x.type === u.type && x.admission && x.enrolled?.total && x.name.replace(/\(.*\)$/, '') !== base)
    .map((x) => ({ x, d: (x.region === u.region ? 0 : 0.5) + Math.abs(Math.log(x.enrolled!.total) - size) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, k)
    .map((t) => t.x);
}
