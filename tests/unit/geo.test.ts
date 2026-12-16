import { describe, expect, it } from 'vitest';
import { distanceKm, fmtKm, inKorea } from '@/lib/geo';
import { searchIn, areasOf } from '@/lib/data/query';
import { stageForGradeIndex } from '@/lib/stages';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('거리', () => {
  it('서울시청–부산시청 직선거리 약 325km', () => {
    const d = distanceKm({ lat: 37.5663, lng: 126.9779 }, { lat: 35.1798, lng: 129.075 });
    expect(d).toBeGreaterThan(315);
    expect(d).toBeLessThan(335);
  });
  it('같은 점 0, 표시 단위', () => {
    expect(distanceKm({ lat: 37, lng: 127 }, { lat: 37, lng: 127 })).toBe(0);
    expect(fmtKm(0.42)).toBe('420m');
    expect(fmtKm(2.345)).toBe('2.3km');
  });
  it('한국 밖 좌표는 이상치', () => {
    expect(inKorea({ lat: 37.5, lng: 127 })).toBe(true);
    expect(inKorea({ lat: 0, lng: 0 })).toBe(false);
  });
});

describe('지역·단계', () => {
  const ds = JSON.parse(readFileSync(join(__dirname, '../../data/processed/academies.json'), 'utf8'));
  it('시도·시군구 필터', () => {
    const all = searchIn(ds, { area: 'J10' });
    expect(all.every((a) => a.sourceOffice === 'J10')).toBe(true);
    const sh = searchIn(ds, { area: 'J10|시흥시' });
    expect(sh.length).toBeGreaterThan(0);
    expect(sh.every((a) => a.zone === '시흥시')).toBe(true);
    expect(areasOf(ds).length).toBe(17);
  });
  it('학년 순번 → 단계', () => {
    expect(stageForGradeIndex(1)!.id).toBe('elem-low');
    expect(stageForGradeIndex(5)!.id).toBe('elem-high');
    expect(stageForGradeIndex(8)!.id).toBe('middle');
    expect(stageForGradeIndex(0)!.id).toBe('pre');
  });
});
