import 'server-only';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { RegionStats } from './regions';

let cache: RegionStats | null | undefined;
/** data/processed/region-stats.json (npx tsx scripts/build-regions.ts). 없으면 null */
export function getRegionStats(): RegionStats | null {
  if (cache !== undefined && process.env.NODE_ENV === 'production') return cache;
  try {
    cache = JSON.parse(readFileSync(join(process.cwd(), 'data/processed/region-stats.json'), 'utf8'));
  } catch {
    cache = null;
  }
  return cache ?? null;
}
