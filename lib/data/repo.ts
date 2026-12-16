import 'server-only';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { emptyDataset } from './query';
import { getAcademyFrom, zoneAcademiesFrom, memorySource, searchCatalog, type Catalog, type CatalogSource, type IndexRow } from './catalog';
import type { Academy, Dataset } from './types';
import type { SearchQuery } from './query';

export { academySubjects, academyGrades, publicAcademy, type SearchQuery } from './query';

/**
 * 읽는 순서
 *  1) data/processed/catalog-nationwide/ (전국 수집 → 시군구 조각) 가 있으면 그것
 *  2) 없으면 data/processed/academies.json (표본) 을 메모리에서 같은 방식으로
 * 파일이 하나도 없으면 빈 자료 + 안내 (지어낸 학원을 채우지 않는다)
 */
const DIR = () => join(process.cwd(), 'data/processed/catalog-nationwide');
let src: CatalogSource | null = null;

function fileSource(dir: string): CatalogSource {
  const catalog = JSON.parse(readFileSync(join(dir, 'catalog.json'), 'utf8')) as Catalog;
  const shards = new Map<string, Academy[]>();
  let index: IndexRow[] | null = null;
  return {
    catalog,
    loadShard: async (s) => {
      if (!shards.has(s)) {
        try {
          shards.set(s, JSON.parse(readFileSync(join(dir, 'shards', `${s}.json`), 'utf8')));
        } catch {
          shards.set(s, []);
        }
      }
      return shards.get(s)!;
    },
    loadIndex: async () => (index ??= JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'))),
  };
}

function source(): CatalogSource {
  if (src && process.env.NODE_ENV === 'production') return src;
  if (existsSync(join(DIR(), 'catalog.json'))) return (src = fileSource(DIR()));
  let ds: Dataset;
  try {
    ds = JSON.parse(readFileSync(join(process.cwd(), 'data/processed/academies.json'), 'utf8')) as Dataset;
  } catch {
    ds = emptyDataset();
  }
  return (src = memorySource(ds));
}

export const getCatalog = (): Catalog => source().catalog;
export const areas = () => source().catalog.areas;
export const search = (q: SearchQuery) => searchCatalog(source(), q);
export const getAcademy = (id: string) => getAcademyFrom(source(), id);
export const zoneAcademies = (area: string) => zoneAcademiesFrom(source(), area);
