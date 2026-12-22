// 미리보기 빌드용 저장소.
//  - 전국 목록을 넣어 빌드하면(EDUSTEP_CATALOG) 목록만 묶어 넣고, 시군구 조각·색인은 같은 미리보기의 파일에서 필요할 때 받아 온다
//  - 아니면 표본(academies.json)을 통째로 묶어 넣는다
// 미리보기는 상대 경로(''), 정적 사이트는 루트('/')에서 자료를 읽는다
declare const __DATA_BASE__: string;
const DATA_BASE = typeof __DATA_BASE__ !== 'undefined' ? __DATA_BASE__ : '';
import data from 'edustep:sample';
import catalogJson from 'edustep:catalog';
import { getAcademyFrom, zoneAcademiesFrom, memorySource, searchCatalog, type Catalog, type CatalogSource, type IndexRow } from '@/lib/data/catalog';
import type { Academy, Dataset } from '@/lib/data/types';
import { expandAcademy } from '@/lib/data/compact.mjs';
import type { SearchQuery } from '@/lib/data/query';

export { academySubjects, academyGrades, publicAcademy, type SearchQuery } from '@/lib/data/query';

function fetchSource(catalog: Catalog): CatalogSource {
  const shards = new Map<string, Promise<Academy[]>>();
  let index: Promise<IndexRow[]> | null = null;
  const get = (p: string) => fetch(p).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${p} ${r.status}`))));
  return {
    catalog,
    loadShard: (s) => {
      if (!shards.has(s)) shards.set(s, get(`${DATA_BASE}data/shards/${s}.json`).then((l: unknown[]) => l.map(expandAcademy)).catch(() => []));
      return shards.get(s)!;
    },
    loadIndex: () => (index ??= get(`${DATA_BASE}data/index.json`).catch(() => [])),
  };
}

const src: CatalogSource = catalogJson ? fetchSource(catalogJson as unknown as Catalog) : memorySource(data as unknown as Dataset);
export const getCatalog = () => src.catalog;
export const areas = () => src.catalog.areas;
export const search = (q: SearchQuery) => searchCatalog(src, q);
export const getAcademy = (id: string) => getAcademyFrom(src, id);
export const zoneAcademies = (area: string) => zoneAcademiesFrom(src, area);
