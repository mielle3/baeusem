import 'server-only';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { InstitutionQuery, InstitutionSet, Program, ProgramCatalog, ProgramQuery } from './lifelong';
import { searchInstitutionsIn, searchLecturesIn, searchProgramsIn, type LifelongSource } from './lifelong-store';
import type { LectureCatalog, LectureQuery, OpenLecture } from './open-lectures';

/**
 * 강좌: data/processed/lifelong/catalog/ (npm run data:ingest-lifelong 로 만듦, git 제외). 없으면 ‘수집 전’ 안내.
 * 기관: data/processed/institutions.json (커밋됨).
 */
const dir = () => join(process.cwd(), 'data/processed/lifelong/catalog');
let src: LifelongSource | null = null;

function source(): LifelongSource {
  if (src && process.env.NODE_ENV === 'production') return src;
  const catalog: ProgramCatalog | null = existsSync(join(dir(), 'catalog.json')) ? JSON.parse(readFileSync(join(dir(), 'catalog.json'), 'utf8')) : null;
  const shards = new Map<string, Program[]>();
  let inst: InstitutionSet | null | undefined;
  const lecDir = join(process.cwd(), 'data/processed/open-lectures');
  const lectures: LectureCatalog | null = existsSync(join(lecDir, 'catalog.json')) ? JSON.parse(readFileSync(join(lecDir, 'catalog.json'), 'utf8')) : null;
  const lecShards = new Map<string, OpenLecture[]>();
  return (src = {
    catalog,
    lectures,
    loadLectureShard: async (k) => {
      if (!lecShards.has(k)) {
        try {
          lecShards.set(k, JSON.parse(readFileSync(join(lecDir, 'shards', `${k}.json`), 'utf8')));
        } catch {
          lecShards.set(k, []);
        }
      }
      return lecShards.get(k)!;
    },
    loadShard: async (k) => {
      if (!shards.has(k)) {
        try {
          shards.set(k, JSON.parse(readFileSync(join(dir(), 'shards', `${k}.json`), 'utf8')));
        } catch {
          shards.set(k, []);
        }
      }
      return shards.get(k)!;
    },
    loadInstitutions: async () => {
      if (inst === undefined) {
        try {
          inst = JSON.parse(readFileSync(join(process.cwd(), 'data/processed/institutions.json'), 'utf8'));
        } catch {
          inst = null;
        }
      }
      return inst ?? null;
    },
  });
}

export const getProgramCatalog = () => source().catalog;
export const searchPrograms = (q: ProgramQuery) => searchProgramsIn(source(), q);
export const searchInstitutions = (q: InstitutionQuery) => searchInstitutionsIn(source(), q);
export const getInstitutionSet = () => source().loadInstitutions();
export const getLectureCatalog = () => source().lectures;
export const searchLectures = (q: LectureQuery) => searchLecturesIn(source(), q);

/** 홈 숫자용 (동기). 기관 파일에서 종류별 수와 지역 한정 범위만 */
export function getInstitutionSummary(): { total: number; counts: InstitutionSet['counts']; coverage: InstitutionSet['coverage'] } | null {
  try {
    const set: InstitutionSet = JSON.parse(readFileSync(join(process.cwd(), 'data/processed/institutions.json'), 'utf8'));
    return { total: set.institutions.length, counts: set.counts, coverage: set.coverage };
  } catch {
    return null;
  }
}
