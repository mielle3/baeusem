/**
 * 평생교육 기관·시설 파일(data/raw/lifelong-files/) → data/processed/institutions.json (커밋, 약 2MB)
 *   npm run data:build-institutions
 * 먼저 npm run data:fetch-lifelong-files 로 원문을 받는다.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FILE_SOURCES } from '../lib/data/sources-lifelong';
import { normalizeInstitutions, type InstitutionSet, type RawFile } from '../lib/data/lifelong';
import { loadGeoCache } from './geo-cache';

const geo = loadGeoCache();

const ROOT = join(__dirname, '..');
const kstNow = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, '+09:00');

const set: InstitutionSet = { version: 1, builtAt: kstNow(), sources: [], coverage: {}, counts: {}, institutions: [] };
const seen = new Set<string>();
for (const s of FILE_SOURCES) {
  const p = join(ROOT, 'data/raw/lifelong-files', `${s.pk}.json`);
  if (!existsSync(p)) {
    console.warn(`  ${s.pk} 원문 없음 — 건너뜀`);
    continue;
  }
  const file: RawFile = JSON.parse(readFileSync(p, 'utf8'));
  const list = normalizeInstitutions(s, file);
  let kept = 0;
  for (const x of list) {
    // 같은 종류·이름·주소는 한 번만 (지자체 파일 사이 중복). 이름만 같은 다른 지점은 남긴다
    const key = `${x.kind}|${x.name.replace(/\s/g, '')}|${(x.address ?? '').replace(/\s/g, '').slice(0, 30)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (!x.location && x.address && geo[x.address]) x.location = { lat: geo[x.address]!.lat, lng: geo[x.address]!.lng };
    set.institutions.push(x);
    kept++;
    set.counts[x.kind] = (set.counts[x.kind] ?? 0) + 1;
    if (s.scope === 'regional' && s.region) {
      const cov = (set.coverage[x.kind] ??= []);
      if (!cov.includes(s.region)) cov.push(s.region);
    }
  }
  set.sources.push({ pk: s.pk, title: file.meta.title, scope: s.scope, region: s.region ?? null, kind: s.kind ?? null, rows: file.rows.length, kept, portalUpdated: file.meta.portalUpdated, fetchedAt: file.meta.fetched_at, page: file.meta.page });
  console.log(`  ${file.meta.title}: ${file.rows.length}행 → ${kept}곳`);
}
writeFileSync(join(ROOT, 'data/processed/institutions.json'), JSON.stringify(set));
console.log('\n종류별:', Object.entries(set.counts).map(([k, v]) => `${k} ${v}`).join(', '));
console.log('지역 한정 종류의 수록 지역:', JSON.stringify(set.coverage));
