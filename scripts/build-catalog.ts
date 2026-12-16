/**
 * 정규화 데이터셋 → 나눠 읽는 목록(catalog)·색인·시군구 조각.
 *   npx tsx scripts/build-catalog.ts --from data/processed/nationwide/academies-2026-11-17.json \
 *        --summary data/processed/nationwide-summary-2026-11-17.json --out data/processed/catalog-nationwide
 * 전국 수집(npm run data:ingest-nationwide)은 끝에 이 단계를 자동으로 실행한다.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { SourceTotals } from '../lib/data/catalog';
import { writeCatalog } from './catalog-files';
import { loadGeoCache } from './geo-cache';

const ROOT = join(__dirname, '..');
const argv = process.argv.slice(2);
const arg = (n: string) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : undefined);

const from = arg('--from') ?? 'data/processed/academies.json';
const out = arg('--out') ?? 'data/processed/catalog-nationwide';
const summaryPath = arg('--summary');
const ds = JSON.parse(readFileSync(join(ROOT, from), 'utf8'));
// 주소→좌표 캐시(scripts/geocode.ts)가 늘었으면 다시 붙인다
const geo = loadGeoCache();
const byIdPath = join(ROOT, 'data/geo/by-id.json');
const byId: Record<string, any> = existsSync(byIdPath) ? JSON.parse(readFileSync(byIdPath, 'utf8')) : {};
for (const a of ds.academies) a.location = (a.address?.road && geo[a.address.road]) || byId[a.id] || a.location || null;
let totals: SourceTotals | undefined;
if (summaryPath) {
  const s = JSON.parse(readFileSync(join(ROOT, summaryPath), 'utf8'));
  totals = { total: s.totals.sourceTotal, byOffice: Object.fromEntries(s.perOffice.map((p: any) => [p.office, p.sourceTotal])) };
}
const r = writeCatalog(ds, join(ROOT, out), totals);
console.log(`목록: ${out} · 학원 ${r.catalog.figures.academies.toLocaleString()}곳 · 지역 조각 ${r.files - 2}개 · ${(r.bytes / 1048576).toFixed(1)}MB`);
