/**
 * 대학 연혁 (위키데이터, CC0): 개교 연도·전신·이름 바뀐 해·공식 홈페이지.
 *   npx tsx scripts/fetch-univ-history.ts
 * 결과: data/processed/univ-history.json  { source, fetchedAt, schools: { 학교코드: {...} } }
 * 2026-12-19 호규상 "학교 모두 역사가 있잖아. 학교의 역사", "간략하게 클릭해서 볼 수 있으려면 홈페이지를 연결하는 쪽이 편하나?"
 *   → 학교 상세 안에 짧은 연혁과 학교 홈페이지 링크를 함께 둔다.
 * 짝짓기는 그림(scripts/fetch-univ-images.ts)과 같다: 한국어 이름이 대학 공시 학교명과 같고 위키데이터 항목이 하나일 때만.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(__dirname, '..');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const kstNow = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, '+09:00');

const SPARQL = `SELECT ?u ?ko ?inc ?prevKo ?nameKo ?nameStart ?web WHERE {
  ?u wdt:P17 wd:Q884 ; wdt:P31/wdt:P279* wd:Q38723 .
  ?u rdfs:label ?ko FILTER(lang(?ko)="ko")
  OPTIONAL { ?u wdt:P571 ?inc }
  OPTIONAL { ?u wdt:P1365 ?prev . ?prev rdfs:label ?prevKo FILTER(lang(?prevKo)="ko") }
  OPTIONAL { ?u p:P1448 ?ns . ?ns ps:P1448 ?nameKo FILTER(lang(?nameKo)="ko") OPTIONAL { ?ns pq:P580 ?nameStart } }
  OPTIONAL { ?u wdt:P856 ?web }
}`;

export type UnivHistory = { item: string; founded: number | null; prev: string[]; names: { name: string; from: number }[]; homepage: string | null };

async function query() {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch('https://query.wikidata.org/sparql', {
        method: 'POST',
        headers: { Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'baeusem-data/1.0' },
        body: new URLSearchParams({ query: SPARQL }),
        signal: AbortSignal.timeout(120000),
      });
      if (r.ok) return (await r.json()).results.bindings as Record<string, { value: string }>[];
    } catch {}
    await sleep(10000 * (i + 1));
  }
  throw new Error('위키데이터 받기 실패');
}

async function main() {
  const ix = JSON.parse(readFileSync(join(ROOT, 'data/processed/universities/index.json'), 'utf8')) as { schools: { code: string; name: string }[] };
  const byName = new Map<string, Map<string, { inc: Set<number>; prev: Set<string>; names: Map<string, number>; web: Set<string> }>>();
  for (const b of await query()) {
    const items = byName.get(b.ko!.value) ?? byName.set(b.ko!.value, new Map()).get(b.ko!.value)!;
    const it = items.get(b.u!.value) ?? items.set(b.u!.value, { inc: new Set(), prev: new Set(), names: new Map(), web: new Set() }).get(b.u!.value)!;
    if (b.inc && /^\d{4}/.test(b.inc.value)) it.inc.add(Number(b.inc.value.slice(0, 4)));
    if (b.prevKo) it.prev.add(b.prevKo.value);
    if (b.nameKo && b.nameStart && /^\d{4}/.test(b.nameStart.value)) it.names.set(b.nameKo.value, Number(b.nameStart.value.slice(0, 4)));
    if (b.web && /^https?:\/\//.test(b.web.value)) it.web.add(b.web.value);
  }
  const schools: Record<string, UnivHistory> = {};
  for (const s of ix.schools) {
    const items = byName.get(s.name);
    if (items?.size !== 1) continue;
    const [item, it] = [...items][0]!;
    // 개교 연도가 둘 이상 적혀 있으면 어느 것인지 몰라 싣지 않는다. 홈페이지도 하나일 때만
    const founded = it.inc.size === 1 ? [...it.inc][0]! : null;
    const names = [...it.names].map(([name, from]) => ({ name, from })).sort((a, b) => a.from - b.from);
    const h: UnivHistory = { item: item.replace('http://www.wikidata.org/entity/', ''), founded, prev: [...it.prev].sort((a, b) => a.localeCompare(b, 'ko')), names: names.length > 1 ? names : [], homepage: it.web.size === 1 ? [...it.web][0]! : null };
    if (h.founded || h.prev.length || h.names.length || h.homepage) schools[s.code] = h;
  }
  const out = { source: { title: '위키데이터 (CC0)', page: 'https://www.wikidata.org' }, fetchedAt: kstNow(), schools };
  writeFileSync(join(ROOT, 'data/processed/univ-history.json'), JSON.stringify(out));
  const v = Object.values(schools);
  console.log(`대학 ${ix.schools.length}곳 중 연혁 ${v.length}곳 (개교 연도 ${v.filter((x) => x.founded).length} · 전신 ${v.filter((x) => x.prev.length).length} · 이름 바뀜 ${v.filter((x) => x.names.length).length} · 홈페이지 ${v.filter((x) => x.homepage).length})`);
}

if (require.main === module) main();
