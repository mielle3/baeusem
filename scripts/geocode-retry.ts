/**
 * 좌표 보완: 1차 변환(scripts/geocode.ts)에서 ‘결과 없음’이 된 주소와 주소가 없는 학원을 다른 방법으로 다시 찾는다.
 *   1) 주소 정리 후 재조회: 층·호수·쉼표 뒤 설명·닫히지 않은 괄호 제거, ‘전남광주통합특별시’ → 광주광역시/전라남도
 *   2) 도로명만으로 조회 (건물번호 제외) → precision 'street' (도로 위치 기준, 오차 가능)
 *   3) 학원 이름 + 시·군·구로 카카오 장소 검색 → 같은 시·군·구 결과만 채택 (provider 'kakao-place')
 * 주소로 찾은 결과는 data/geo/cache.json(주소 키), 주소가 없어 이름으로만 찾은 결과는 data/geo/by-id.json(학원 ID 키)에 쌓인다.
 *   KAKAO_REST_API_KEY=… NODE_USE_ENV_PROXY=1 npx tsx scripts/geocode-retry.ts
 * 1차 변환이 돌고 있는 동안에는 실행하지 않는다 (같은 캐시 파일을 덮어씀).
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Academy, GeoPoint } from '../lib/data/types';
import { inKorea } from '../lib/geo';
import { loadGeoCache, saveGeoCache } from './geo-cache';

const ROOT = join(__dirname, '..');
const BY_ID = join(ROOT, 'data/geo/by-id.json');
const KEY = process.env.KAKAO_REST_API_KEY;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date(Date.now() + 9 * 3600e3).toISOString().replace(/\.\d{3}Z$/, '+09:00');
const GWANGJU_GU = ['동구', '서구', '남구', '북구', '광산구'];

async function kakao(path: string, q: Record<string, string>) {
  const u = new URL(`https://dapi.kakao.com/v2/local/search/${path}.json`);
  u.search = new URLSearchParams(q).toString();
  for (let i = 0; i < 3; i++) {
    const res = await fetch(u, { headers: { Authorization: `KakaoAK ${KEY}` }, signal: AbortSignal.timeout(20000) }).catch(() => null);
    if (res?.ok) return ((await res.json()) as any).documents as any[];
    if (res && [401, 403, 429].includes(res.status)) throw new Error(`HTTP ${res.status}`);
    await sleep(800 * (i + 1));
  }
  return [];
}

/** 주소 정리: 괄호·층·호수·쉼표 뒤 설명 제거, 통합 광역시 이름 보정 */
export function deepClean(road: string, zone: string | null): string {
  // 시·도 이름 앞에 붙은 잡음 제거 (예: '2층울산광역시 동구 …')
  const lead = road.search(/(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충청|충북|충남|전라|전북|전남|경상|경북|경남|제주)\S*(특별시|광역시|특별자치시|특별자치도|도)\s/);
  if (lead > 0) road = road.slice(lead);
  let s = road.replace(/\(.*?\)/g, ' ').replace(/\(.*$/, ' ');
  s = s.replace(/,.*$/, ' ');
  // 건물번호 뒤에 붙은 층·호·동 표기 (예: '14  1-3층', '23 14/3', '35 7/5', '2층', 'B1')
  s = s.replace(/(\d+(?:-\d+)?)\s+.*$/, (m, num, off, str) => (/(로|길)\s*\d/.test(str.slice(0, off + num.length)) ? num : m));
  s = s.replace(/\s+/g, ' ').trim();
  if (s.startsWith('전남광주통합특별시')) {
    const gu = GWANGJU_GU.some((g) => (zone ?? '').startsWith(g) || s.includes(` ${g} `));
    s = s.replace('전남광주통합특별시', gu ? '광주광역시' : '전라남도');
  }
  return s;
}
/** 도로명까지만 (건물번호 제외) */
function roadOnly(clean: string): string | null {
  const m = clean.match(/^(.*?(?:로|길))(?:\s*\d+(?:-\d+)?)?$/);
  return m?.[1] && m[1] !== clean ? m[1] : null;
}

async function byAddress(addr: string): Promise<Omit<GeoPoint, 'geocodedAt'> | null> {
  const doc = (await kakao('address', { query: addr }))[0];
  return doc ? { lat: Number(doc.y), lng: Number(doc.x), provider: 'kakao', precision: doc.road_address ? 'building' : 'area' } : null;
}
const norm = (x: string) => x.replace(/\s|\(.*?\)|교습소|학원|[^가-힣A-Za-z0-9]/g, '').toLowerCase();
async function byName(a: Academy): Promise<Omit<GeoPoint, 'geocodedAt'> | null> {
  // 옛 연기군은 세종특별자치시로 바뀌어 장소 주소에 ‘연기군’이 나오지 않는다
  const zone = a.zone === '연기군' ? '세종특별자치시' : a.zone ?? '';
  const docs = await kakao('keyword', { query: `${zone} ${a.name}`.trim(), size: '5' });
  const want = norm(a.name);
  for (const d of docs) {
    const addr = `${d.road_address_name ?? ''} ${d.address_name ?? ''}`;
    const sameZone = zone ? addr.includes(zone.split(' ')[0]!) : true;
    const n = norm(d.place_name ?? '');
    const sameName = want.length >= 2 && (n.includes(want) || want.includes(n));
    if (sameZone && sameName) return { lat: Number(d.y), lng: Number(d.x), provider: 'kakao-place', precision: 'building' };
  }
  return null;
}

async function main() {
  if (!KEY) { console.error('KAKAO_REST_API_KEY 가 필요합니다'); process.exit(2); }
  const nw = join(ROOT, 'data/processed/nationwide');
  const file = readdirSync(nw).filter((f) => f.startsWith('academies-')).sort().at(-1)!;
  const academies: Academy[] = JSON.parse(readFileSync(join(nw, file), 'utf8')).academies;
  const cache = loadGeoCache();
  const byId: Record<string, GeoPoint> = existsSync(BY_ID) ? JSON.parse(readFileSync(BY_ID, 'utf8')) : {};
  const stats = { 정리후주소: 0, 도로명만: 0, 이름검색: 0, 주소없음_이름검색: 0, 실패: 0 };
  // 주소별 대표 학원 (이름 검색용)
  const firstByRoad = new Map<string, Academy>();
  for (const a of academies) if (a.address.road && !firstByRoad.has(a.address.road)) firstByRoad.set(a.address.road, a);
  const misses = [...firstByRoad.keys()].filter((r) => r in cache && cache[r] === null);
  const noRoad = academies.filter((a) => !a.address.road && !byId[a.id]);
  console.log(`보완 대상: 결과 없던 주소 ${misses.length}개, 주소 없는 학원 ${noRoad.length}곳`);
  for (const road of misses) {
    const a = firstByRoad.get(road)!;
    const clean = deepClean(road, a.zone);
    let p = clean && clean !== road ? await byAddress(clean) : null;
    if (p && inKorea(p)) stats.정리후주소++;
    else {
      const ro = roadOnly(clean);
      p = ro ? await byAddress(ro) : null;
      if (p && inKorea(p)) { p = { ...p, precision: 'street' }; stats.도로명만++; }
      else { p = await byName(a); if (p && inKorea(p)) stats.이름검색++; else p = null; }
    }
    if (p) cache[road] = { ...p, geocodedAt: now() }; else stats.실패++;
    await sleep(120);
  }
  saveGeoCache(cache);
  for (const a of noRoad) {
    const p = await byName(a);
    if (p && inKorea(p)) { byId[a.id] = { ...p, geocodedAt: now() }; stats.주소없음_이름검색++; } else stats.실패++;
    await sleep(120);
  }
  writeFileSync(BY_ID, JSON.stringify(byId, null, 1));
  console.log('좌표 보완 결과', stats);
}
if (require.main === module) main();
