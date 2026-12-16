// 미리보기용 평생교육 저장소: 목록·기관 요약은 묶어 넣고, 강좌 조각·기관 목록은 미리보기 파일(data/lifelong/)에서 받아 온다
// 미리보기는 상대 경로(''), 정적 사이트는 루트('/')에서 자료를 읽는다
declare const __DATA_BASE__: string;
const DATA_BASE = typeof __DATA_BASE__ !== 'undefined' ? __DATA_BASE__ : '';
import embedded from 'edustep:lifelong';
import type { InstitutionQuery, InstitutionSet, Program, ProgramCatalog, ProgramQuery } from '@/lib/data/lifelong';
import { searchInstitutionsIn, searchLecturesIn, searchProgramsIn, type LifelongSource } from '@/lib/data/lifelong-store';
import type { LectureCatalog, LectureQuery, OpenLecture } from '@/lib/data/open-lectures';

type Embedded = { lectures: LectureCatalog | null; catalog: ProgramCatalog | null; inst: { total: number; counts: InstitutionSet['counts']; coverage: InstitutionSet['coverage'] } | null } | null;
const e = embedded as Embedded;
const get = (p: string) => fetch(p).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
const shards = new Map<string, Promise<Program[]>>();
let inst: Promise<InstitutionSet | null> | null = null;
const lec = new Map<string, Promise<OpenLecture[]>>();
const src: LifelongSource = {
  catalog: e?.catalog ?? null,
  lectures: e?.lectures ?? null,
  loadLectureShard: (k) => {
    if (!lec.has(k)) lec.set(k, get(`${DATA_BASE}data/lectures/${k}.json`).catch(() => []));
    return lec.get(k)!;
  },
  loadShard: (k) => {
    if (!shards.has(k)) shards.set(k, get(`${DATA_BASE}data/lifelong/shards/${k}.json`).catch(() => []));
    return shards.get(k)!;
  },
  loadInstitutions: () => (inst ??= get(`${DATA_BASE}data/lifelong/institutions.json`).catch(() => null)),
};
export const getProgramCatalog = () => src.catalog;
export const searchPrograms = (q: ProgramQuery) => searchProgramsIn(src, q);
export const searchInstitutions = (q: InstitutionQuery) => searchInstitutionsIn(src, q);
export const getInstitutionSet = () => src.loadInstitutions();
export const getInstitutionSummary = () => e?.inst ?? null;
export const getLectureCatalog = () => src.lectures;
export const searchLectures = (q: LectureQuery) => searchLecturesIn(src, q);
