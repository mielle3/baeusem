import { filterLectures, type LectureCatalog, type LectureQuery, type OpenLecture } from './open-lectures';
import { filterInstitutions, filterPrograms, type InstitutionQuery, type InstitutionSet, type Program, type ProgramCatalog, type ProgramQuery } from './lifelong';

/** 평생교육 자료 읽기. 서버(파일)와 미리보기(fetch)가 같은 조회 규칙을 쓴다 */
export interface LifelongSource {
  catalog: ProgramCatalog | null;
  loadShard(key: string): Promise<Program[]>;
  loadInstitutions(): Promise<InstitutionSet | null>;
  lectures: LectureCatalog | null;
  loadLectureShard(key: string): Promise<OpenLecture[]>;
}

export const PROGRAM_LIMIT = 300;

export interface ProgramSearch {
  results: Program[];
  total: number;
  /** 지난 강좌까지 전국에서 찾으려면 지역을 골라야 함 */
  needRegion: boolean;
  /** 고른 시·도 안의 시·군·구 [이름, 수] (시·도를 골랐을 때만) */
  zones: [string, number][];
}

/** 목록에서 시·군·구별 수 */
export function zoneCounts<T extends { zone: string | null }>(list: T[]): [string, number][] {
  const m = new Map<string, number>();
  for (const x of list) if (x.zone) m.set(x.zone, (m.get(x.zone) ?? 0) + 1);
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b, 'ko'));
}

export async function searchProgramsIn(src: LifelongSource, q: ProgramQuery): Promise<ProgramSearch> {
  const cat = src.catalog;
  if (!cat) return { results: [], total: 0, needRegion: false, zones: [] };
  let list: Program[];
  if (q.region) {
    const r = cat.regions.find((x) => x.region === q.region);
    list = r ? await src.loadShard(r.shard) : [];
  } else if (!q.past) list = await src.loadShard('current');
  else return { results: [], total: 0, needRegion: true, zones: [] };
  const zones = q.region ? zoneCounts(filterPrograms(list, { ...q, zone: undefined })) : [];
  const zq = q.zone && zones.some(([z]) => z === q.zone) ? q.zone : undefined;
  const all = filterPrograms(list, { ...q, zone: zq });
  return { results: all.slice(0, PROGRAM_LIMIT), total: all.length, needRegion: false, zones };
}

export async function searchInstitutionsIn(src: LifelongSource, q: InstitutionQuery) {
  const set = await src.loadInstitutions();
  if (!set) return { set: null, results: [], total: 0, zones: [] as [string, number][] };
  const zones = q.region ? zoneCounts(filterInstitutions(set.institutions, { ...q, zone: undefined })) : [];
  const zq = q.zone && zones.some(([z]) => z === q.zone) ? q.zone : undefined;
  const all = filterInstitutions(set.institutions, { ...q, zone: zq });
  return { set, results: all.slice(0, PROGRAM_LIMIT), total: all.length, zones };
}

/** 대학 공개강의: 분야를 고르면 그 조각, 검색어만 있으면 전체 조각, 둘 다 없으면 분야를 먼저 고르게 */
export async function searchLecturesIn(src: LifelongSource, q: LectureQuery) {
  const cat = src.lectures;
  if (!cat) return { results: [] as OpenLecture[], total: 0, needCategory: false };
  let shards: string[];
  if (q.category) shards = cat.categories.filter((c) => c.name === q.category).map((c) => c.shard);
  else if (q.q?.trim()) shards = cat.categories.map((c) => c.shard);
  else return { results: [], total: 0, needCategory: true };
  const all = filterLectures((await Promise.all(shards.map((k) => src.loadLectureShard(k)))).flat(), q);
  return { results: all.slice(0, PROGRAM_LIMIT), total: all.length, needCategory: false };
}
