/** 대학 공개강의(KOCW) — 무료 온라인 대학 강의 목록 */
export interface OpenLecture {
  id: string;
  title: string;
  description: string | null;
  university: string | null;
  professor: string | null;
  category: string;
  subcategory: string | null;
  term: string | null;
  registered: string | null;
  url: string | null;
  referenceDate: string | null;
}

const c = (v: unknown) => {
  // 원천에 깨진 글자(U+FFFD)가 섞여 있어 지운다
  const t = v == null ? '' : String(v).replace(/\uFFFD/g, '').trim();
  return t ? t : null;
};

/** 표준데이터 행(열 코드 이름이 바뀌어도 되도록 값의 열 이름 후보로 찾음) */
export function normalizeOpenLecture(r: Record<string, unknown>, i: number): OpenLecture | null {
  const get = (...keys: string[]) => {
    for (const k of keys) if (c(r[k])) return c(r[k]);
    return null;
  };
  const title = get('RLS_LCTRE_NM', 'OPEN_LCTRE_NM', 'LCTRE_NM');
  if (!title) return null;
  const desc = get('RLS_LCTRE_EXPLN', 'OPEN_LCTRE_DC', 'LCTRE_DC');
  return {
    id: `kocw-${i}`,
    title,
    description: desc && desc.length > 220 ? `${desc.slice(0, 220)}…` : desc,
    university: get('PVSN_UNIV_NM', 'UNIV_NM'),
    professor: get('PROSFR_NM', 'PROFSR_NM', 'PRFSR_NM'),
    category: get('EDU_LCLSF_NM', 'EDC_LCLAS_NM') ?? '기타',
    subcategory: get('EDU_MCLSF_NM', 'EDC_MLSFC_NM'),
    term: get('LCTRE_SMR', 'LCTRE_SEMSTR', 'LCTRE_SMSTR'),
    registered: get('REG_YMD', 'REGIST_DE'),
    url: get('LCTRE_URL_ADDR', 'LCTRE_URL'),
    referenceDate: get('REFERENCE_DATE', 'CRTR_YMD'),
  };
}

export interface LectureCatalog {
  version: 1;
  meta: { source: string; page: string; fetchedAt: string; sourceTotal: number };
  total: number;
  universities: number;
  categories: { name: string; count: number; shard: string; subcategories: { name: string; count: number }[] }[];
}

export function buildLectureCatalog(list: OpenLecture[], meta: { fetchedAt: string; sourceTotal: number; page: string }) {
  const by = new Map<string, OpenLecture[]>();
  for (const l of list) (by.get(l.category) ?? by.set(l.category, []).get(l.category)!).push(l);
  const shards = new Map<string, OpenLecture[]>();
  const categories = [...by.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .map(([name, items], i) => {
      const shard = `c${String(i + 1).padStart(2, '0')}`;
      items.sort((a, b) => (b.registered ?? '').localeCompare(a.registered ?? '') || a.title.localeCompare(b.title, 'ko'));
      shards.set(shard, items);
      const sub = new Map<string, number>();
      for (const it of items) if (it.subcategory) sub.set(it.subcategory, (sub.get(it.subcategory) ?? 0) + 1);
      return { name, count: items.length, shard, subcategories: [...sub.entries()].sort((a, b) => b[1] - a[1]).map(([n, k]) => ({ name: n, count: k })) };
    });
  const catalog: LectureCatalog = {
    version: 1,
    meta: { source: '공공데이터포털 전국대학공개강의서비스정보(KOCW) 표준데이터', page: meta.page, fetchedAt: meta.fetchedAt, sourceTotal: meta.sourceTotal },
    total: list.length,
    universities: new Set(list.map((l) => l.university).filter(Boolean)).size,
    categories,
  };
  return { catalog, shards };
}

export interface LectureQuery {
  category?: string;
  sub?: string;
  q?: string;
}
export function filterLectures(list: OpenLecture[], q: LectureQuery) {
  const term = q.q?.trim().toLowerCase();
  return list.filter((l) => (!q.sub || l.subcategory === q.sub) && (!term || [l.title, l.university, l.professor, l.description].some((v) => (v ?? '').toLowerCase().includes(term))));
}
