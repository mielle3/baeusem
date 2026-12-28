/**
 * 전기 학원·자격 과정 요약 → data/processed/electric.json (커밋)
 *   npx tsx scripts/build-electric.ts [학원 조각 폴더]
 * 입력: 전국 학원(data/processed/nationwide/academies-*.json). 폴더를 주면 사이트에 실린 시군구 조각(json 배열)을 읽는다.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildElectric, CERT_LABEL } from '../lib/data/electric';
import { OFFICES } from '../lib/data/offices';

const ROOT = join(__dirname, '..');
const dir = process.argv[2];
const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
let list: any[];
let fetchedAt: string;
if (dir) {
  list = readdirSync(dir).filter((f) => f.endsWith('.json')).flatMap((f) => read(join(dir, f)));
  fetchedAt = list.map((a) => a.fetchedAt).filter(Boolean).sort().at(-1);
} else {
  const nw = join(ROOT, 'data/processed/nationwide');
  const file = existsSync(nw) ? readdirSync(nw).filter((f) => f.startsWith('academies-')).sort().at(-1) : undefined;
  if (!file) { console.log('전국 학원 자료가 없어 건너뜀 (앞 결과를 그대로 둠)'); process.exit(0); }
  const ds = read(join(nw, file));
  list = ds.academies; fetchedAt = ds.meta.fetchedAt;
}
const out = buildElectric(list, fetchedAt, OFFICES.map((o) => o.code));
if (out.academies < 50) { console.error(`전기 학원이 ${out.academies}곳뿐이라 저장하지 않음 (자료가 덜 들어옴)`); process.exit(1); }
writeFileSync(join(ROOT, 'data/processed/electric.json'), JSON.stringify(out));
console.log(`전기 학원 ${out.academies}곳 (자격 과정 있는 곳 ${out.withCert}곳), 받은 시각 ${fetchedAt}`);
for (const c of out.certs) console.log(` ${CERT_LABEL[c.cert]} 학원 ${c.academies} 과정 ${c.courses} 금액 ${JSON.stringify(c.fee)} 시간당 ${JSON.stringify(c.hourly)} n=${c.hourlyN}`);
