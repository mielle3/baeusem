/**
 * 시군구 요약 수치 → data/processed/region-stats.json (커밋, 수백 KB)
 *   npx tsx scripts/build-regions.ts
 * 입력: 전국 학원(data/processed/nationwide/academies-*.json), 평생학습 강좌, 기관 목록. 없으면 표본 학원으로.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildRegionStats } from '../lib/data/regions';

const ROOT = join(__dirname, '..');
const nw = join(ROOT, 'data/processed/nationwide');
const file = existsSync(nw) ? readdirSync(nw).filter((f) => f.startsWith('academies-')).sort().at(-1) : undefined;
const ds = JSON.parse(readFileSync(file ? join(nw, file) : join(ROOT, 'data/processed/academies.json'), 'utf8'));
const catPath = join(ROOT, 'data/processed/catalog-nationwide/catalog.json');
const zoneIds = new Map<string, string>();
if (existsSync(catPath)) {
  for (const a of JSON.parse(readFileSync(catPath, 'utf8')).areas) for (const z of a.zones) zoneIds.set(`${a.office}|${z.zone}`, z.shard.replace('/', '-'));
}
const progPath = join(ROOT, 'data/processed/lifelong/programs.json');
const programs = existsSync(progPath) ? JSON.parse(readFileSync(progPath, 'utf8')).programs : null;
const instPath = join(ROOT, 'data/processed/institutions.json');
const institutions = existsSync(instPath) ? JSON.parse(readFileSync(instPath, 'utf8')).institutions : null;
const today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
const stats = buildRegionStats({ academies: ds.academies, fetchedAt: ds.meta.fetchedAt, programs, institutions, today, zoneIds });
writeFileSync(join(ROOT, 'data/processed/region-stats.json'), JSON.stringify(stats));
const withFee = stats.regions.filter((r) => r.subjects.some((s) => s.fee)).length;
console.log(`시군구 ${stats.regions.length}곳 · 교습비 범위를 보일 수 있는 곳 ${withFee}곳 · 전국 공개율 ${((stats.nation.feeDisclosed / stats.nation.academies) * 100).toFixed(1)}%`);
console.log('전국 과목별:', stats.nation.subjects.map((s) => `${s.subject} ${s.academies}곳${s.fee ? ` (중간 ${s.fee.p50.toLocaleString()}원, ${s.fee.p25.toLocaleString()}~${s.fee.p75.toLocaleString()}, n=${s.fee.academies})` : ''}`).join(' / '));
