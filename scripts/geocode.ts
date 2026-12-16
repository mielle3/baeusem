/**
 * 도로명 주소 → 지도 좌표. 결과는 data/geo/cache.json 에 쌓이고, 다음 조각 만들기(build-catalog·build-institutions) 때 자동으로 붙는다.
 * 대상: 전국 학원(수집했으면, 아니면 표본) + 배울 곳(좌표 없는 곳). --source academies|institutions 로 좁힐 수 있다.
 * 같은 주소는 다시 조회하지 않는다 → 끊겨도 다시 실행하면 이어서. 키 오류(401/403)·한도 초과(429)면 멈춘다.
 * 카카오 로컬 API는 이 환경 네트워크에서 dapi.kakao.com 접속 허용이 필요하다 (docs/INTEGRATIONS.md).
 *
 *   KAKAO_REST_API_KEY=… npx tsx scripts/geocode.ts            # 카카오 로컬 API (운영용, 건물 단위)
 *   VWORLD_API_KEY=…     npx tsx scripts/geocode.ts            # 브이월드 지오코더 (운영용, 건물 단위)
 *   npx tsx scripts/geocode.ts --provider osm-dev --limit 120  # 개발용: OpenStreetMap Nominatim, 1초 1건, 소량만
 *
 * Nominatim 이용 정책상 대량(전국) 변환에는 쓰지 않는다. 키는 환경 변수로만 둔다.
 * Node 내장 fetch가 프록시를 쓰도록 이 환경에서는 NODE_USE_ENV_PROXY=1 을 붙여 실행.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Dataset, GeoPoint } from '../lib/data/types';
import { inKorea } from '../lib/geo';
import { loadGeoCache, saveGeoCache } from './geo-cache';

const arg = (n: string) => {
  const i = process.argv.indexOf(n);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date(Date.now() + 9 * 3600e3).toISOString().replace(/\.\d{3}Z$/, '+09:00');

type Provider = (address: string) => Promise<Omit<GeoPoint, 'geocodedAt'> | null>;

const osmDev: Provider = async (address) => {
  const u = new URL('https://nominatim.openstreetmap.org/search');
  u.search = new URLSearchParams({ q: address, format: 'jsonv2', limit: '1', countrycodes: 'kr', 'accept-language': 'ko' }).toString();
  const res = await fetch(u, { headers: { 'User-Agent': 'EduStep-dev/0.1 (development preview)' }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const [hit] = (await res.json()) as any[];
  if (!hit) return null;
  const precision = hit.category === 'building' || hit.addresstype === 'building' || hit.type === 'house' ? 'building' : hit.category === 'highway' ? 'street' : 'area';
  return { lat: Number(hit.lat), lng: Number(hit.lon), provider: 'osm-dev', precision };
};

const kakao: Provider = async (address) => {
  const u = new URL('https://dapi.kakao.com/v2/local/search/address.json');
  u.search = new URLSearchParams({ query: address }).toString();
  const res = await fetch(u, { headers: { Authorization: `KakaoAK ${process.env.KAKAO_REST_API_KEY}` }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const doc = ((await res.json()) as any).documents?.[0];
  if (!doc) return null;
  return { lat: Number(doc.y), lng: Number(doc.x), provider: 'kakao', precision: doc.road_address ? 'building' : 'area' };
};

const vworld: Provider = async (address) => {
  const u = new URL('https://api.vworld.kr/req/address');
  u.search = new URLSearchParams({ service: 'address', request: 'getcoord', version: '2.0', crs: 'epsg:4326', type: 'road', format: 'json', address, key: process.env.VWORLD_API_KEY! }).toString();
  const res = await fetch(u, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const r = ((await res.json()) as any).response;
  if (r?.status !== 'OK') return null;
  return { lat: Number(r.result.point.y), lng: Number(r.result.point.x), provider: 'vworld', precision: 'building' };
};

/** "경기도 시흥시 ○○로 72" — 괄호 속 동 이름 등은 빼고 조회 */
export function cleanAddress(road: string): string {
  return road.replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
}

async function main() {
  const name = arg('--provider') ?? (process.env.KAKAO_REST_API_KEY ? 'kakao' : process.env.VWORLD_API_KEY ? 'vworld' : '');
  const provider = ({ 'osm-dev': osmDev, kakao, vworld } as Record<string, Provider>)[name];
  if (!provider) {
    console.error('좌표 변환 공급자가 없습니다. KAKAO_REST_API_KEY 또는 VWORLD_API_KEY를 넣거나, 개발용 소량은 --provider osm-dev');
    process.exit(2);
  }
  const limit = Number(arg('--limit') ?? (name === 'osm-dev' ? 150 : 100000));
  if (name === 'osm-dev' && limit > 200) {
    console.error('OSM Nominatim은 소량 개발용으로만 씁니다 (최대 200건).');
    process.exit(2);
  }
  const gap = name === 'osm-dev' ? 1100 : Number(arg('--gap') ?? 120);
  const root = join(__dirname, '..');
  const source = arg('--source') ?? 'all';
  const addresses: string[] = [];
  if (source === 'all' || source === 'academies') {
    const nw = join(root, 'data/processed/nationwide');
    const file = existsSync(nw) ? readdirSync(nw).filter((f) => f.startsWith('academies-')).sort().at(-1) : undefined;
    const ds: Dataset = JSON.parse(readFileSync(file ? join(nw, file) : join(root, 'data/processed/academies.json'), 'utf8'));
    for (const a of ds.academies) if (a.address.road) addresses.push(a.address.road);
  }
  if (source === 'all' || source === 'institutions') {
    const p = join(root, 'data/processed/institutions.json');
    if (existsSync(p)) addresses.push(...JSON.parse(readFileSync(p, 'utf8')).institutions.filter((x: any) => !x.location && x.address).map((x: any) => x.address as string));
  }
  const cache = loadGeoCache();
  const todo = [...new Set(addresses.filter((r) => !(r in cache)))].slice(0, limit);
  console.log(`좌표 변환 대상 ${todo.length.toLocaleString()}건 (이미 캐시 ${Object.keys(cache).length.toLocaleString()}건)`);
  let ok = 0, miss = 0, bad = 0;
  for (const road of todo) {
    try {
      const p = await provider(cleanAddress(road));
      if (p && inKorea(p)) { cache[road] = { ...p, geocodedAt: now() }; ok++; }
      else if (p) { bad++; } // 이상치 좌표는 저장하지 않음 (다시 시도 가능)
      else { cache[road] = null; miss++; }
    } catch (e) {
      console.error(road, (e as Error).message);
      if (/HTTP 4(01|03|29)/.test((e as Error).message)) break; // 키 오류·한도 초과 시 중단
    }
    if ((ok + miss) % 20 === 0) saveGeoCache(cache);
    await sleep(gap);
  }
  saveGeoCache(cache);
  console.log(`좌표 변환 (${name}): 성공 ${ok}, 결과 없음 ${miss}, 이상치 ${bad}, 남은 주소 ${Math.max(0, todo.length - ok - miss - bad)}`);
}
main();
