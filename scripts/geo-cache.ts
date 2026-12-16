import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { GeoPoint } from '../lib/data/types';

/** 도로명 주소 → 좌표 캐시. 같은 주소를 다시 조회하지 않는다 (호출 한도·비용 절약) */
export const GEO_CACHE = join(__dirname, '../data/geo/cache.json');

export function loadGeoCache(): Record<string, GeoPoint | null> {
  return existsSync(GEO_CACHE) ? JSON.parse(readFileSync(GEO_CACHE, 'utf8')) : {};
}
export function saveGeoCache(c: Record<string, GeoPoint | null>) {
  mkdirSync(join(__dirname, '../data/geo'), { recursive: true });
  const sorted = Object.fromEntries(Object.keys(c).sort().map((k) => [k, c[k]!]));
  writeFileSync(GEO_CACHE, JSON.stringify(sorted, null, 1));
}
