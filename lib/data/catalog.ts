import { academyDong } from './query';
import { realmGroupOf, type RealmGroup } from './realms';
import { searchIn, academyGrades, type SearchQuery } from './query';
import type { Academy, Dataset, DatasetMeta, GradeBand } from './types';

/**
 * 전국 규모 자료를 나눠 읽기 위한 목록(catalog) + 시군구 조각(shard).
 *
 * 7.8만 곳을 파일 하나로 읽지 않도록 (docs/PLAN.md 7.3)
 *   catalog.json  숫자·지역 목록 (작음, 항상 읽음)
 *   index.json    [id, 이름, 교육청, 조각, 도로명주소] (이름·주소 검색과 상세 찾기용)
 *   shards/<교육청>/<번호>.json  시군구별 학원 전체
 * 서버는 파일에서, 미리보기는 같은 경로를 fetch 로 읽는다. 조각 파일이 없으면 메모리 자료로 같은 동작을 한다.
 */

export const ZONE_UNKNOWN = '구역 미상';

export interface ZoneEntry {
  zone: string;
  count: number;
  /** 조각 경로 (shards/ 아래). 예: 'J10/07' */
  shard: string;
  /** 읍·면·동별 학원 수 [이름, 수] (도로명 주소에서 뽑은 것만) */
  dongs?: [string, number][];
}
export interface AreaEntry {
  office: string;
  count: number;
  /** 원천이 보고한 이 교육청의 건수 (전국 수집 요약이 있을 때) */
  sourceTotal: number | null;
  /** 분야 묶음별 학원 수 (lib/data/realms.ts). 분야만 고르고 지역을 안 고른 화면이 이 수를 보여 준다 */
  byRealm?: Partial<Record<RealmGroup, number>>;
  zones: ZoneEntry[];
}

export interface Figures {
  /** 원천 보고 건수 합 (교육청별 list_total_count 합). 없으면 null */
  sourceTotal: number | null;
  academies: number;
  located: number;
  offices: number;
  courses: number;
  coursesWithAmount: number;
  academiesWithAmount: number;
  byGrade: Partial<Record<GradeBand, number>>;
}

export interface Catalog {
  version: 1;
  meta: DatasetMeta;
  figures: Figures;
  areas: AreaEntry[];
}

/** [id, 이름, 교육청코드, 조각, 도로명주소] */
export type IndexRow = [string, string, string, string, string];

export interface CatalogSource {
  catalog: Catalog;
  loadShard(shard: string): Promise<Academy[]>;
  loadIndex(): Promise<IndexRow[]>;
}

/** 전국 수집 요약(scripts/ingest-nationwide.ts)에서 가져오는 원천 건수 */
export interface SourceTotals {
  total: number | null;
  byOffice: Record<string, number | null>;
}

export function sourceTotalsFromMeta(meta: DatasetMeta): SourceTotals {
  const byOffice: Record<string, number | null> = {};
  let total: number | null = null;
  for (const c of meta.coverage) {
    if (!c.zone.endsWith('전체')) continue;
    byOffice[c.zone.replace(/\s*전체$/, '')] = c.sourceTotal;
    total = (total ?? 0) + (c.sourceTotal ?? 0);
  }
  return { total, byOffice };
}

/** 데이터셋 → 목록 + 조각 묶음 */
export function buildCatalog(ds: Dataset, totals?: SourceTotals): { catalog: Catalog; shards: Map<string, Academy[]>; index: IndexRow[] } {
  const t = totals ?? sourceTotalsFromMeta(ds.meta);
  const byOffice = new Map<string, Map<string, Academy[]>>();
  for (const a of ds.academies) {
    const z = a.zone ?? ZONE_UNKNOWN;
    if (!byOffice.has(a.sourceOffice)) byOffice.set(a.sourceOffice, new Map());
    const m = byOffice.get(a.sourceOffice)!;
    if (!m.has(z)) m.set(z, []);
    m.get(z)!.push(a);
  }
  const shards = new Map<string, Academy[]>();
  const index: IndexRow[] = [];
  const areas: AreaEntry[] = [];
  for (const [office, zm] of [...byOffice.entries()].sort(([x], [y]) => x.localeCompare(y))) {
    const zones: ZoneEntry[] = [];
    [...zm.keys()].sort((x, y) => x.localeCompare(y, 'ko')).forEach((zone, i) => {
      const shard = `${office}/${String(i + 1).padStart(2, '0')}`;
      const list = zm.get(zone)!.sort((x, y) => x.name.localeCompare(y.name, 'ko'));
      shards.set(shard, list);
      const dc = new Map<string, number>();
      for (const a of list) { const d = academyDong(a); if (d) dc.set(d, (dc.get(d) ?? 0) + 1); }
      zones.push({ zone, count: list.length, shard, dongs: [...dc.entries()].sort(([x], [y]) => x.localeCompare(y, 'ko')) });
      for (const a of list) index.push([a.id, a.name, office, shard, a.address.road ?? '']);
    });
    const byRealm: Partial<Record<RealmGroup, number>> = {};
    for (const list of zm.values()) for (const a of list) { const g = realmGroupOf(a.realm); byRealm[g] = (byRealm[g] ?? 0) + 1; }
    areas.push({ office, count: zones.reduce((s, z) => s + z.count, 0), sourceTotal: t.byOffice[office] ?? null, byRealm, zones });
  }
  const byGrade: Partial<Record<GradeBand, number>> = {};
  let courses = 0;
  let coursesWithAmount = 0;
  let academiesWithAmount = 0;
  for (const a of ds.academies) {
    for (const g of academyGrades(a)) byGrade[g] = (byGrade[g] ?? 0) + 1;
    courses += a.courses.length;
    const n = a.courses.filter((c) => c.fee.amount != null).length;
    coursesWithAmount += n;
    if (n) academiesWithAmount++;
  }
  const catalog: Catalog = {
    version: 1,
    meta: ds.meta,
    figures: {
      sourceTotal: t.total,
      academies: ds.academies.length,
      located: ds.academies.filter((a) => a.location).length,
      offices: areas.length,
      courses,
      coursesWithAmount,
      academiesWithAmount,
      byGrade,
    },
    areas,
  };
  return { catalog, shards, index };
}

/** 조각 파일 없이 메모리 자료로 같은 동작 (표본·테스트용) */
export function memorySource(ds: Dataset, totals?: SourceTotals): CatalogSource {
  const { catalog, shards, index } = buildCatalog(ds, totals);
  return { catalog, loadShard: async (s) => shards.get(s) ?? [], loadIndex: async () => index };
}

/** 지역을 고르지 않아도 한 번에 다 읽는 규모 상한 */
export const LOAD_ALL_LIMIT = 3000;
/** 한 번에 보여 주는 결과 상한 (지도 점·목록). 넘으면 지역·조건을 좁히도록 안내 */
export const RESULT_LIMIT = 500;
/** 이름·주소 검색이 걸쳐 읽을 수 있는 조각 수 상한 */
const SHARD_SCAN_LIMIT = 60;

export interface SearchOutcome {
  results: Academy[];
  /** 조건에 맞는 전체 수 (results 는 RESULT_LIMIT 까지만) */
  total: number;
  /** 지역을 먼저 골라야 하는 경우 (전국 규모에서 지역·검색어 없이 조회) */
  needArea: boolean;
  /** 이름 검색이 너무 넓어 일부 지역만 읽은 경우 */
  partial: boolean;
}

function shardsForArea(cat: Catalog, area: string): string[] {
  const [office, zone] = area.split('|');
  const a = cat.areas.find((x) => x.office === office);
  if (!a) return [];
  return (zone ? a.zones.filter((z) => z.zone === zone) : a.zones).map((z) => z.shard);
}

/** 한 시·군·구 학원 전체 (자르지 않음). 동네 비교 계산용 */
export async function zoneAcademiesFrom(src: CatalogSource, area: string): Promise<Academy[]> {
  return (await Promise.all(shardsForArea(src.catalog, area).map((s) => src.loadShard(s)))).flat();
}

export async function searchCatalog(src: CatalogSource, q: SearchQuery): Promise<SearchOutcome> {
  const cat = src.catalog;
  const term = q.q?.trim().toLowerCase();
  let shardList: string[];
  let partial = false;
  if (q.area) shardList = shardsForArea(cat, q.area);
  else if (cat.figures.academies <= LOAD_ALL_LIMIT) shardList = cat.areas.flatMap((a) => a.zones.map((z) => z.shard));
  else if (term) {
    const hit = new Set<string>();
    for (const [, name, , shard, road] of await src.loadIndex()) {
      if (name.toLowerCase().includes(term) || road.toLowerCase().includes(term)) hit.add(shard);
    }
    shardList = [...hit];
    if (shardList.length > SHARD_SCAN_LIMIT) {
      shardList = shardList.slice(0, SHARD_SCAN_LIMIT);
      partial = true;
    }
  } else return { results: [], total: 0, needArea: true, partial: false };

  const academies = (await Promise.all(shardList.map((s) => src.loadShard(s)))).flat();
  const all = searchIn({ meta: cat.meta, academies }, q);
  return { results: all.slice(0, RESULT_LIMIT), total: all.length, needArea: false, partial };
}

export async function getAcademyFrom(src: CatalogSource, id: string): Promise<Academy | null> {
  const office = id.split('-')[0];
  const area = src.catalog.areas.find((a) => a.office === office);
  if (!area) return null;
  // 교육청 조각이 몇 개 안 되면 바로 찾고, 많으면 색인으로 조각을 찾는다
  const shards = area.zones.length <= 3 ? area.zones.map((z) => z.shard) : [(await src.loadIndex()).find((r) => r[0] === id)?.[3]].filter((s): s is string => !!s);
  for (const s of shards) {
    const a = (await src.loadShard(s)).find((x) => x.id === id);
    if (a) return a;
  }
  return null;
}
