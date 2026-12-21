// 미리보기(build.mjs)·정적 사이트(build-site.mjs) 공용: 별칭, 묶어 넣는 목록, 자료 파일 복사, CSS
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { schoolBundles } from '../lib/school-page.mjs';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const shim = (p) => join(root, 'preview/shims', p);
const lifelongDir = join(root, 'data/processed/lifelong/catalog');
const instFile = join(root, 'data/processed/institutions.json');
const lecDir = join(root, 'data/processed/open-lectures');

function lifelongEmbed() {
  const catalog = existsSync(join(lifelongDir, 'catalog.json')) ? JSON.parse(readFileSync(join(lifelongDir, 'catalog.json'), 'utf8')) : null;
  let inst = null;
  if (existsSync(instFile)) {
    const set = JSON.parse(readFileSync(instFile, 'utf8'));
    inst = { total: set.institutions.length, counts: set.counts, coverage: set.coverage };
  }
  const lectures = existsSync(join(lecDir, 'catalog.json')) ? JSON.parse(readFileSync(join(lecDir, 'catalog.json'), 'utf8')) : null;
  return JSON.stringify({ catalog, inst, lectures });
}

/** esbuild 별칭. site=true 이면 광고 실제 컴포넌트를 쓰고(미리보기는 광고 없음) */
export function aliasPlugin({ catalogDir, site = false }) {
  return {
    name: 'alias',
    setup(b) {
      b.onResolve({ filter: /^next\/link$/ }, () => ({ path: shim('next-link.tsx') }));
      b.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: shim('next-navigation.ts') }));
      b.onResolve({ filter: /^server-only$/ }, () => ({ path: shim('server-only.ts') }));
      b.onResolve({ filter: /^@\/lib\/data\/repo$/ }, () => ({ path: shim('repo.ts') }));
      b.onResolve({ filter: /^@\/lib\/data\/lifelong-repo$/ }, () => ({ path: shim('lifelong-repo.ts') }));
      b.onResolve({ filter: /^@\/lib\/data\/regions-repo$/ }, () => ({ path: shim('regions-repo.ts') }));
      b.onResolve({ filter: /^@\/lib\/data\/universities-repo$/ }, () => ({ path: shim('universities-repo.ts') }));
      b.onResolve({ filter: /^@\/lib\/data\/schools-repo$/ }, () => ({ path: shim('schools-repo.ts') }));
      if (!site) b.onResolve({ filter: /^@\/components\/Ad$/ }, () => ({ path: shim('ad.tsx') }));
      b.onResolve({ filter: /^edustep:(catalog|lifelong|sample)$/ }, (a) => ({ path: a.path.slice(8), namespace: 'edustep' }));
      b.onLoad({ filter: /.*/, namespace: 'edustep' }, (a) => ({
        contents: a.path === 'lifelong' ? lifelongEmbed() : a.path === 'sample' ? (catalogDir ? 'null' : readFileSync(join(root, 'data/processed/academies.json'), 'utf8')) : catalogDir ? readFileSync(join(catalogDir, 'catalog.json'), 'utf8') : 'null',
        loader: 'json',
      }));
      b.onResolve({ filter: /^@\// }, async (a) => {
        const r = await b.resolve('./' + a.path.slice(2), { resolveDir: root, kind: a.kind });
        return { path: r.path };
      });
    },
  };
}

export function cssText({ site = false } = {}) {
  return (
    readFileSync(join(root, 'node_modules/leaflet/dist/leaflet.css'), 'utf8') + '\n' +
    readFileSync(join(root, 'app/globals.css'), 'utf8') + '\n' +
    (site ? '' : readFileSync(join(root, 'preview/preview.css'), 'utf8'))
  );
}

/** 자료 파일을 dataRoot 아래로: 평생교육 조각·기관, 공개강의 조각, (catalogDir 이면) 학원 조각(기본값 생략)·색인 */
export function copyData(dataRoot, catalogDir) {
  rmSync(dataRoot, { recursive: true, force: true });
  mkdirSync(dataRoot, { recursive: true });
  const lo = join(dataRoot, 'lifelong');
  if (existsSync(join(lifelongDir, 'shards'))) cpSync(join(lifelongDir, 'shards'), join(lo, 'shards'), { recursive: true });
  if (existsSync(instFile)) { mkdirSync(lo, { recursive: true }); cpSync(instFile, join(lo, 'institutions.json')); }
  if (existsSync(join(lecDir, 'shards'))) cpSync(join(lecDir, 'shards'), join(dataRoot, 'lectures'), { recursive: true });
  const univDir = join(root, 'data/processed/universities');
  if (existsSync(join(univDir, 'index.json'))) cpSync(univDir, join(dataRoot, 'univ'), { recursive: true });
  // universities/ 폴더 밖에 두는 보탬 자료(대학 자료 갱신이 그 폴더를 통째로 다시 만들기 때문): 장학금·연혁·사진 모음
  for (const [src, name] of [['univ-scholarship.json', 'scholarship.json'], ['univ-history.json', 'history.json'], ['univ-gallery.json', 'gallery.json']]) {
    const f = join(root, 'data/processed', src);
    if (existsSync(f)) { mkdirSync(join(dataRoot, 'univ'), { recursive: true }); cpSync(f, join(dataRoot, 'univ', name)); }
  }
  // 학교 쪽 '같은 동 학원 수': 학원 목록(catalog.json)이 시군구마다 센 동별 수. 조각 'J10/07' = 지역 id 'J10-07'
  const dongCounts = () => {
    const f = catalogDir && join(catalogDir, 'catalog.json');
    if (!f || !existsSync(f)) return undefined;
    const m = new Map();
    for (const a of JSON.parse(readFileSync(f, 'utf8')).areas) for (const z of a.zones) m.set(z.shard.replace('/', '-'), new Map(z.dongs ?? []));
    return m;
  };
  // 초·중·고 학교(scripts/ingest-schools.ts): 학교 쪽 묶음 data/s/, 지역별 학교 목록 data/sr/
  const schoolsFile = join(root, 'data/processed/schools/schools.json');
  const schedFile = join(root, 'data/processed/schools/schedule.json');
  const mealsFile = join(root, 'data/processed/schools/meals.json');
  if (existsSync(schoolsFile)) {
    const { buckets, lists, index, fetchedAt, total, breaks } = schoolBundles(JSON.parse(readFileSync(schoolsFile, 'utf8')), JSON.parse(readFileSync(join(root, 'data/processed/region-stats.json'), 'utf8')), existsSync(schedFile) ? JSON.parse(readFileSync(schedFile, 'utf8')) : null, existsSync(mealsFile) ? JSON.parse(readFileSync(mealsFile, 'utf8')) : null, dongCounts());
    mkdirSync(join(dataRoot, 's'), { recursive: true });
    buckets.forEach((b, i) => writeFileSync(join(dataRoot, 's', `${i}.json`), JSON.stringify(b)));
    mkdirSync(join(dataRoot, 'sr'), { recursive: true });
    for (const [id, l] of Object.entries(lists)) writeFileSync(join(dataRoot, 'sr', `${id}.json`), JSON.stringify(l));
    writeFileSync(join(dataRoot, 'schools-index.json'), JSON.stringify({ fetchedAt, total, rows: index }));
    if (breaks) writeFileSync(join(dataRoot, 'school-breaks.json'), JSON.stringify(breaks));
  }
  if (catalogDir) {
    const FEE_DEFAULTS = { sourceType: 'official', period: { value: null, unit: 'unknown' }, totalMinutes: null, components: [], extrasListed: false };
    const compact = (a) => {
      const { parseWarnings, ...rest } = a;
      return { ...rest, ...(parseWarnings?.length ? { parseWarnings } : {}), courses: a.courses.map((c) => {
        const f = { ...c.fee };
        for (const [k, v] of Object.entries(FEE_DEFAULTS)) if (JSON.stringify(f[k]) === JSON.stringify(v)) delete f[k];
        return { ...c, fee: f };
      }) };
    };
    for (const office of readdirSync(join(catalogDir, 'shards'))) {
      mkdirSync(join(dataRoot, 'shards', office), { recursive: true });
      for (const f of readdirSync(join(catalogDir, 'shards', office))) {
        const list = JSON.parse(readFileSync(join(catalogDir, 'shards', office, f), 'utf8'));
        writeFileSync(join(dataRoot, 'shards', office, f), JSON.stringify(list.map(compact)));
      }
    }
    cpSync(join(catalogDir, 'index.json'), join(dataRoot, 'index.json'));
    if (existsSync(join(catalogDir, 'mix'))) cpSync(join(catalogDir, 'mix'), join(dataRoot, 'mix'), { recursive: true });
  }
}
