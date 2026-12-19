/**
 * 대학 사진 모음: 위키데이터 항목(univ-history.json 의 학교코드 → 항목)의 공용 분류(P373)에서 사진을 여러 장 고른다.
 *   NODE_USE_ENV_PROXY=1 npx tsx scripts/fetch-univ-gallery.ts
 * 결과: data/processed/univ-gallery.json (그림 파일은 받지 않고 위키미디어 공용의 축소본 주소와 저작자·이용 허락만 적는다)
 * 고르는 기준: 자유 이용 허락, JPEG, 가로 1000px 이상의 가로 사진, 로고·지도·문서·인물 사진으로 보이는 이름 제외.
 *   분류에 사진이 모자라면 하위 분류(건물·캠퍼스 등) 몇 개를 더 본다. 위키미디어 요청 제한(429)이면 알려 준 만큼 기다린다.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'data/processed/univ-gallery.json');
const UA = { 'User-Agent': 'baeusem-data/1.0 (https://baeusem.com; contact@baeusem.com)' };
const API = 'https://commons.wikimedia.org/w/api.php';
const MAX = 8;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const strip = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const SKIP = /logo|emblem|symbol|seal|map|flag|signature|uniform|card|ticket|document|certificate|diploma|portrait|president|poster|chart|graph|coat of arms|mascot|ceremony|festival|concert|protest|solidarity|rally|match|game|meeting|conference|seminar|forum|visit|mou|award|lecture|speech|interview|team|player|students|drill|torch|olympic|bus|hospital|candidate|festi|kakaotalk|medal|magazine|middle school|high school|rowing|model of|lg전자|interior|in museum|신입생|머신|anniversary|summer|입학식|병원|의료원|체험|훈련|메달|시월제|중학교|고등학교|내부|졸업식|축제|공연|시위|경기|선수|회의|세미나|포럼|방문|협약|체결|수상|강연|강의|로고|교표|상징|지도|휘장|포스터|총장|교수|초상|학생들/i;
// 건물·교정이 보이는 이름을 앞에 둔다
const GOOD = /campus|hall|building|library|gate|tower|center|centre|museum|chapel|church|dormitory|aerial|view|panorama|main|entrance|square|stadium|gym|lake|garden|캠퍼스|교정|전경|본관|관$|관 |회관|도서관|정문|박물관|기숙사|광장|호수|교회|성당|센터|타워/i;

async function get(url: string, init: RequestInit = {}): Promise<Response> {
  for (let i = 0; i < 8; i++) {
    const r = await fetch(url, { ...init, headers: { ...UA, ...(init.headers ?? {}) }, signal: AbortSignal.timeout(90000) }).catch(() => null);
    if (r?.ok) return r;
    if (r && r.status !== 429 && r.status < 500) throw new Error(`HTTP ${r.status}`);
    const wait = Number(r?.headers.get('retry-after') ?? 0) * 1000 || 15000 * (i + 1);
    await sleep(wait + 1000);
  }
  throw new Error('받기 실패');
}
const api = async (p: Record<string, string>) => (await get(`${API}?${new URLSearchParams({ format: 'json', formatversion: '2', ...p })}`)).json() as Promise<any>;

export interface GalleryPhoto { title: string; thumb: string; full: string; w: number; h: number; page: string; credit: string; license: string }
/** category: 공용 분류에서 고른 것, search: 분류가 없거나 모자라 학교 이름으로 공용 전체를 찾은 것(검색어) */
export interface GalleryFile { source: string; fetchedAt: string; items: Record<string, { category: string; search?: string; photos: GalleryPhoto[] }>; codes: Record<string, string> }

function pick(pages: any[]): GalleryPhoto[] {
  const out: GalleryPhoto[] = [];
  for (const p of pages ?? []) {
    const ii = p.imageinfo?.[0];
    if (!ii || ii.mime !== 'image/jpeg' || ii.width < 1000 || ii.width < ii.height || SKIP.test(p.title)) continue;
    const m = ii.extmetadata ?? {};
    const license = strip(m.LicenseShortName?.value ?? '');
    if (String(m.NonFree?.value ?? '').toLowerCase() === 'true' || !/CC|Public domain|PD|GFDL/i.test(license)) continue;
    const thumb: string = String(ii.thumburl ?? '').split('?')[0]!;
    if (!thumb?.includes('/500px-')) continue;
    out.push({ title: p.title.replace(/^File:/, '').replace(/\.jpe?g$/i, ''), thumb, full: ii.width > 1280 ? thumb.replace('/500px-', '/1280px-') : String(ii.url).split('?')[0]!, w: ii.width, h: ii.height, page: ii.descriptionurl, credit: (strip(m.Artist?.value ?? '') || '위키미디어 공용 기여자').slice(0, 120), license });
  }
  return out.sort((a, b) => Number(GOOD.test(b.title)) - Number(GOOD.test(a.title)));
}
// 거르기: 이름 규칙 + 같은 이름 연작(숫자만 다른 것)은 두 장까지 — 행사 사진이 연작으로 올라오는 일이 많다
const stem = (t: string) => t.toLowerCase().replace(/[\d\s_().,^\-]+/g, '');
// 사람이 한 장씩 보고 뺀 파일 (data/univ-gallery-exclude.txt)
const EXCLUDE = new Set(existsSync(join(ROOT, 'data/univ-gallery-exclude.txt')) ? readFileSync(join(ROOT, 'data/univ-gallery-exclude.txt'), 'utf8').split('\n').filter((l) => l && !l.startsWith('#')) : []);
export function clean(photos: GalleryPhoto[]): GalleryPhoto[] {
  const seen = new Set<string>(EXCLUDE), per = new Map<string, number>();
  return photos.filter((p) => {
    if (SKIP.test(p.title) || seen.has(p.page)) return false;
    seen.add(p.page);
    const k = stem(p.title), c = per.get(k) ?? 0;
    per.set(k, c + 1);
    return c < 2;
  }).sort((a, b) => Number(GOOD.test(b.title)) - Number(GOOD.test(a.title))).slice(0, MAX);
}
const files = async (cat: string) => pick((await api({ action: 'query', generator: 'categorymembers', gcmtitle: `Category:${cat}`, gcmtype: 'file', gcmlimit: '80', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '500', iiextmetadatafilter: 'LicenseShortName|Artist|NonFree' })).query?.pages);

// 이름으로 공용 전체 찾기: 사진이 4장 못 되는 학교만. 파일 이름에 학교 한글 이름이나 영어 이름(‘University’ 등 뺀 고유 부분)이 있는 것만 받는다
const squash = (t: string) => t.toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
const enCore = (en: string) => squash(en.replace(/\b(national|university|of|the|college|women'?s|korea|institute|science|and|technology|education)\b/gi, ''));
async function searchAll(res: GalleryFile) {
  const ix = JSON.parse(readFileSync(join(ROOT, 'data/processed/universities/index.json'), 'utf8')) as { schools: { code: string; name: string }[] };
  const items = [...new Set(Object.values(res.codes))];
  const q = `SELECT ?u ?en WHERE { VALUES ?u { ${items.map((x) => `wd:${x}`).join(' ')} } ?u rdfs:label ?en FILTER(lang(?en)="en") }`;
  const sp = await (await get('https://query.wikidata.org/sparql', { method: 'POST', headers: { Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ query: q }) })).json();
  const en = new Map<string, string>(sp.results.bindings.map((b: any) => [b.u.value.split('/').pop(), b.en.value]));
  const done = new Set<string>();
  for (const s of ix.schools) {
    const ko = s.name.replace(/\([^)]*\)/g, '').trim();
    const key = res.codes[s.code] ?? `name:${ko}`;
    res.codes[s.code] = key;
    const cur = res.items[key];
    if (done.has(key) || cur?.search || (cur?.photos.length ?? 0) >= 4) continue;
    done.add(key);
    const e = key.startsWith('Q') ? en.get(key) : undefined;
    const marks = [squash(ko), e && enCore(e).length >= 4 ? enCore(e) : null].filter(Boolean) as string[];
    let found: GalleryPhoto[] = [];
    for (const term of [ko, e].filter(Boolean) as string[]) {
      try {
        const j = await api({ action: 'query', generator: 'search', gsrsearch: `"${term}" filetype:bitmap`, gsrnamespace: '6', gsrlimit: '50', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '500', iiextmetadatafilter: 'LicenseShortName|Artist|NonFree' });
        found = found.concat(pick(j.query?.pages).filter((p) => marks.some((m) => squash(p.title).includes(m))));
      } catch (err) { console.error(`${ko} 찾기 실패: ${(err as Error).message}`); }
      await sleep(2500);
    }
    const photos = clean([...(cur?.photos ?? []), ...found]);
    res.items[key] = { category: cur?.category ?? '', search: [ko, e].filter(Boolean).join(' · '), photos };
    writeFileSync(OUT, JSON.stringify(res));
    console.log(`${ko}: ${cur?.photos.length ?? 0} → ${photos.length}장`);
  }
}

async function main() {
  if (process.argv.includes('--search')) {
    const f: GalleryFile = JSON.parse(readFileSync(OUT, 'utf8'));
    await searchAll(f);
    writeFileSync(OUT, JSON.stringify({ ...f, fetchedAt: new Date().toISOString() }));
    console.log(`사진 있는 학교코드 ${Object.values(f.codes).filter((k) => (f.items[k]?.photos.length ?? 0) > 0).length}/${Object.keys(f.codes).length}`);
    return;
  }
  // --clean: 받아 둔 목록을 지금 거르기 규칙으로 다시 거르기만 한다 (요청 없음)
  if (process.argv.includes('--clean')) {
    const f: GalleryFile = JSON.parse(readFileSync(OUT, 'utf8'));
    for (const v of Object.values(f.items)) v.photos = clean(v.photos);
    writeFileSync(OUT, JSON.stringify(f));
    console.log(`다시 거름: ${Object.values(f.items).reduce((n, v) => n + v.photos.length, 0)}장`);
    return;
  }
  const hist = JSON.parse(readFileSync(join(ROOT, 'data/processed/univ-history.json'), 'utf8')).schools as Record<string, { item: string }>;
  const items = [...new Set(Object.values(hist).map((x) => x.item))];
  const q = `SELECT ?u ?cat WHERE { VALUES ?u { ${items.map((x) => `wd:${x}`).join(' ')} } ?u wdt:P373 ?cat }`;
  const sp = await (await get('https://query.wikidata.org/sparql', { method: 'POST', headers: { Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ query: q }) })).json();
  const cats = new Map<string, string>(sp.results.bindings.map((b: any) => [b.u.value.split('/').pop(), b.cat.value]));
  // 이어받기: 이미 받은 항목은 둔다 (--refresh 면 처음부터)
  const prev: GalleryFile | null = existsSync(OUT) && !process.argv.includes('--refresh') ? JSON.parse(readFileSync(OUT, 'utf8')) : null;
  const res: GalleryFile = { source: '위키미디어 공용 (위키데이터 P373 분류)', fetchedAt: new Date().toISOString(), items: prev?.items ?? {}, codes: {} };
  for (const [code, h] of Object.entries(hist)) res.codes[code] = h.item;
  let n = 0;
  for (const item of items) {
    const cat = cats.get(item);
    if (!cat || res.items[item]) continue;
    try {
      let photos = await files(cat);
      await sleep(2500);
      if (photos.filter((p) => GOOD.test(p.title)).length < 4) {
        const subs = ((await api({ action: 'query', list: 'categorymembers', cmtitle: `Category:${cat}`, cmtype: 'subcat', cmlimit: '50' })).query?.categorymembers ?? []) as { title: string }[];
        await sleep(2500);
        const good = subs.map((s) => s.title.replace(/^Category:/, '')).filter((t) => /building|campus|hall|library|gate|view|aerial|캠퍼스|건물|도서관/i.test(t) && !SKIP.test(t)).slice(0, 3);
        for (const s of good) {
          if (photos.length >= MAX) break;
          photos = photos.concat(await files(s));
          await sleep(2500);
        }
      }
      photos = clean(photos);
      res.items[item] = { category: cat, photos };
      writeFileSync(OUT, JSON.stringify(res));
      n++;
      console.log(`${item} ${cat}: ${photos.length}장`);
    } catch (e) {
      console.error(`${item} ${cat} 실패: ${(e as Error).message}`);
    }
  }
  writeFileSync(OUT, JSON.stringify(res));
  const withPhotos = Object.entries(res.codes).filter(([, it]) => (res.items[it]?.photos.length ?? 0) > 0).length;
  console.log(`새로 본 항목 ${n} · 사진 있는 학교코드 ${withPhotos}/${Object.keys(res.codes).length}`);
}

if (require.main === module) main();
