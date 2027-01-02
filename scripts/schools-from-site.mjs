// 나이스(open.neis.go.kr)가 멈추고 캐시에도 지난 학교 자료가 없을 때, 지금 배포된 사이트의 학교 묶음(data/s/<번호>.json)에서
// 학교 기본 정보(data/processed/schools/schools.json)를 되살린다. 묶음의 학교 칸은 schools.json의 학교를 그대로 펼친 것이라
// (lib/school-page.mjs schoolBundles) 학사 일정·급식·같은 동 수(sched·meals·near)만 빼면 같은 자료가 된다.
//   node scripts/schools-from-site.mjs [https://baeusem.com]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const site = (process.argv[2] ?? 'https://baeusem.com').replace(/\/$/, '');
const BUCKETS = 256;

const get = async (path) => {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(site + path).catch(() => null);
    if (r?.ok) return r.json();
    await new Promise((res) => setTimeout(res, 2000));
  }
  throw new Error(`${path}를 받지 못함`);
};

const index = await get('/data/schools-index.json');
const schools = [];
let at;
for (let n = 0; n < BUCKETS; n++) {
  const b = await get(`/data/s/${n}.json`);
  at ??= b.at;
  for (const sc of Object.values(b.s)) {
    const { sched, meals, near, ...school } = sc;
    schools.push(school);
  }
}
schools.sort((a, b) => a.code.localeCompare(b.code));
if (schools.length !== index.rows.length) throw new Error(`학교 수가 맞지 않음: 묶음 ${schools.length}, 목록 ${index.rows.length}`);
mkdirSync(join(process.cwd(), 'data/processed/schools'), { recursive: true });
writeFileSync(
  join(process.cwd(), 'data/processed/schools/schools.json'),
  JSON.stringify({ source: '나이스 교육정보 개방포털 학교기본정보(schoolInfo)', page: 'https://open.neis.go.kr', fetchedAt: at, total: schools.length, sample: false, restoredFrom: site, schools }),
);
console.log(`사이트 묶음에서 학교 ${schools.length}곳을 되살림 (자료 받은 때 ${at})`);
