/**
 * 대학 사진: 위키데이터의 대표 사진(P18)·로고(P154) → 위키미디어 공용에서 자유 이용 허락을 확인하고 내려받는다.
 *   NODE_USE_ENV_PROXY=1 npx tsx scripts/fetch-univ-images.ts
 * 결과: preview/static/img/univ/<학교코드>.<확장자> (화면 /assets/img/univ/…) + data/processed/images.json 의 univ 항목
 * 규칙: 사진은 본교에만(분교는 다른 캠퍼스 사진일 수 있어 로고만), 사진이 없으면 로고. 이용 허락이 자유가 아니면 쓰지 않는다.
 *       출처·저작자·이용 허락을 함께 저장해 화면에 표시한다.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { type EntityImage, readImages, writeImages } from './images-registry';

const ROOT = join(__dirname, '..');
const DIR = join(ROOT, 'preview/static/img/univ');
// 위키미디어 규칙: 자동 요청은 연락처가 담긴 User-Agent를 보낸다 (사이트 공개 문의 주소)
const UA = { 'User-Agent': 'baeusem-data/1.0 (https://baeusem.com; contact@baeusem.com)' };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const strip = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const norm = (s: string) => s.normalize('NFC').replace(/\([^)]*\)/g, '').replace(/^국립/, '').replace(/\s/g, '');

async function get(url: string, init: RequestInit = {}) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { ...init, headers: { ...UA, ...(init.headers ?? {}) }, signal: AbortSignal.timeout(90000) });
      if (r.ok) return r;
      if (r.status !== 429 && r.status < 500) throw new Error(`HTTP ${r.status}`);
    } catch (e) {
      if (i === 3) throw e;
    }
    await sleep(10000 * (i + 1));
  }
  throw new Error('받기 실패');
}

const SPARQL = `SELECT ?u ?ko ?img ?logo WHERE {
  ?u wdt:P17 wd:Q884 ; wdt:P31/wdt:P279* wd:Q38723 .
  ?u rdfs:label ?ko FILTER(lang(?ko)="ko")
  OPTIONAL { ?u wdt:P18 ?img }
  OPTIONAL { ?u wdt:P154 ?logo }
}`;

type Info = { thumb: string; page: string; license: string; artist: string; free: boolean };
async function fileInfo(commonsUrl: string): Promise<Info | null> {
  const name = decodeURIComponent(commonsUrl.split('/Special:FilePath/')[1] ?? '');
  if (!name) return null;
  const q = new URLSearchParams({ action: 'query', format: 'json', prop: 'imageinfo', titles: `File:${name}`, iiprop: 'url|extmetadata', iiurlwidth: '960' });
  const j = await (await get(`https://commons.wikimedia.org/w/api.php?${q}`)).json();
  const page = Object.values(j.query?.pages ?? {})[0] as any;
  const ii = page?.imageinfo?.[0];
  if (!ii) return null;
  const m = ii.extmetadata ?? {};
  const license = strip(m.LicenseShortName?.value ?? '');
  const nonFree = String(m.NonFree?.value ?? '').toLowerCase() === 'true';
  return { thumb: ii.thumburl ?? ii.url, page: ii.descriptionurl, license, artist: strip(m.Artist?.value ?? '') || '위키미디어 공용 기여자', free: !nonFree && /CC|Public domain|PD|GFDL|저작권 만료|퍼블릭/i.test(license) };
}

async function main() {
  const ix = JSON.parse(readFileSync(join(ROOT, 'data/processed/universities/index.json'), 'utf8')) as { schools: { code: string; name: string; campus: string }[] };
  const res = await (await get('https://query.wikidata.org/sparql', { method: 'POST', headers: { Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ query: SPARQL }) })).json();
  // 이름 → 사진·로고 (같은 이름이 둘 이상이면 어느 쪽인지 몰라 쓰지 않음)
  const byName = new Map<string, { img?: string; logo?: string; item: string }[]>();
  for (const b of res.results.bindings) {
    const k = norm(b.ko.value);
    const list = byName.get(k) ?? byName.set(k, []).get(k)!;
    if (!list.some((x) => x.item === b.u.value)) list.push({ img: b.img?.value, logo: b.logo?.value, item: b.u.value });
    else { const x = list.find((y) => y.item === b.u.value)!; x.img ??= b.img?.value; x.logo ??= b.logo?.value; }
  }
  // 이어받기: 이미 받은 그림은 두고 없는 것만 받는다(위키미디어가 잠시 막아도 다시 돌리면 이어서). --refresh 면 처음부터
  if (process.argv.includes('--refresh')) rmSync(DIR, { recursive: true, force: true });
  mkdirSync(DIR, { recursive: true });
  const reg = readImages();
  const out: Record<string, EntityImage> = Object.fromEntries(Object.entries(reg.univ ?? {}).filter(([, v]) => existsSync(join(ROOT, 'preview/static', v.src.replace('/assets/', '')))));
  let tried = 0;
  for (const s of ix.schools) {
    if (out[s.code]) continue;
    const cand = byName.get(norm(s.name));
    if (cand?.length !== 1) continue;
    const c = cand[0]!;
    const main = !s.campus || s.campus === '본교';
    const picks: [string | undefined, EntityImage['kind']][] = [[main ? c.img : undefined, 'photo'], [c.logo, 'logo']];
    for (const [url, kind] of picks) {
      if (!url) continue;
      tried++;
      const info = await fileInfo(url).catch(() => null);
      await sleep(1500);
      if (!info?.free) continue;
      const ext = (info.thumb.match(/\.(jpe?g|png|webp|svg)(?:\.png)?$/i)?.[1] ?? 'jpg').toLowerCase().replace('jpeg', 'jpg');
      const file = info.thumb.endsWith('.svg.png') ? `${s.code}.png` : `${s.code}.${ext === 'svg' ? 'png' : ext}`;
      const buf = await get(info.thumb).then(async (r) => Buffer.from(await r.arrayBuffer())).catch((e) => (console.error(`  ${s.name} 그림 받기 실패: ${(e as Error).message}`), null));
      if (!buf) continue;
      writeFileSync(join(DIR, file), buf);
      out[s.code] = { src: `/assets/img/univ/${file}`, kind, alt: `${s.name} ${kind === 'photo' ? '사진' : '로고'}`, credit: info.artist.slice(0, 120), license: info.license, sourceUrl: info.page, via: '위키미디어 공용' };
      reg.univ = out;
      writeImages(reg);
      await sleep(1500);
      break;
    }
  }
  reg.univ = out;
  writeImages(reg);
  const photos = Object.values(out).filter((x) => x.kind === 'photo').length;
  console.log(`대학 ${ix.schools.length}곳 중 그림 ${Object.keys(out).length}곳 (사진 ${photos} · 로고 ${Object.keys(out).length - photos}) · 확인한 파일 ${tried}개`);
}

if (require.main === module) main();
