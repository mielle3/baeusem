/**
 * 전국 학원 분포 지도 (SVG). 지어낸 위치 없이, 주소를 좌표로 바꾼 학원만 격자에 세어 점 크기·진하기로 그린다.
 *   npx tsx scripts/build-density-map.ts
 * 결과: data/processed/academy-density.svg (정적 사이트 빌드가 /assets/academy-density.svg 로 복사)
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadGeoCache } from './geo-cache';

const ROOT = join(__dirname, '..');
const nw = join(ROOT, 'data/processed/nationwide');
const file = readdirSync(nw).filter((f) => f.startsWith('academies-')).sort().at(-1)!;
const ds = JSON.parse(readFileSync(join(nw, file), 'utf8')) as { academies: { address: { road: string | null } }[] };
const geo = loadGeoCache();

// 한반도 남쪽 범위 (제주 포함)
const LNG0 = 124.6, LNG1 = 130.0, LAT0 = 33.1, LAT1 = 38.65;
const CELL = 0.05; // 약 5~6km
const W = 540, H = Math.round(W * ((LAT1 - LAT0) / ((LNG1 - LNG0) * Math.cos((36 * Math.PI) / 180))));
const cols = Math.ceil((LNG1 - LNG0) / CELL);
const grid = new Map<number, number>();
let located = 0;
for (const a of ds.academies) {
  const p = a.address.road ? geo[a.address.road] : null;
  if (!p || p.lng < LNG0 || p.lng > LNG1 || p.lat < LAT0 || p.lat > LAT1) continue;
  located++;
  const k = Math.floor((p.lat - LAT0) / CELL) * cols + Math.floor((p.lng - LNG0) / CELL);
  grid.set(k, (grid.get(k) ?? 0) + 1);
}
const max = Math.max(...grid.values());
const x = (lng: number) => ((lng - LNG0) / (LNG1 - LNG0)) * W;
const y = (lat: number) => H - ((lat - LAT0) / (LAT1 - LAT0)) * H;
const step = (W / (LNG1 - LNG0)) * CELL;
const dots = [...grid.entries()]
  .sort(([, a], [, b]) => a - b)
  .map(([k, n]) => {
    const r = Math.floor(k / cols), c = k % cols;
    const cx = x(LNG0 + (c + 0.5) * CELL), cy = y(LAT0 + (r + 0.5) * CELL);
    const t = Math.log(n + 1) / Math.log(max + 1); // 0~1
    const rad = (0.22 + 0.5 * t) * step;
    const op = (0.35 + 0.65 * t).toFixed(2);
    return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rad.toFixed(2)}" fill-opacity="${op}"/>`;
  })
  .join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="전국 학원 분포: 좌표가 확인된 학원 ${located.toLocaleString('ko-KR')}곳을 약 6km 격자로 센 지도"><g fill="#4f5fc0">${dots}</g></svg>`;
writeFileSync(join(ROOT, 'data/processed/academy-density.svg'), svg);
writeFileSync(join(ROOT, 'data/processed/academy-density.json'), JSON.stringify({ located, cells: grid.size, max, cellDeg: CELL, builtFrom: file }));
console.log(`분포 지도: 학원 ${located.toLocaleString()}곳 · 격자 ${grid.size}칸 · 최다 ${max}곳 · ${(svg.length / 1024).toFixed(0)}KB`);
