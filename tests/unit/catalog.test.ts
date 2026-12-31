import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildCatalog, getAcademyFrom, LOAD_ALL_LIMIT, memorySource, RESULT_LIMIT, searchCatalog } from '@/lib/data/catalog';
import { searchIn } from '@/lib/data/query';
import type { Academy, Dataset } from '@/lib/data/types';

const sample: Dataset = JSON.parse(readFileSync(join(__dirname, '../../data/processed/academies.json'), 'utf8'));

/** 표본을 복제해 전국 규모처럼 만든다 (id·이름만 바꿔 중복을 피함) */
function scaled(times: number): Dataset {
  const academies: Academy[] = [];
  for (let i = 0; i < times; i++) for (const a of sample.academies) academies.push({ ...a, id: `${a.id}x${i}`, name: `${a.name} ${i}` });
  return { meta: { ...sample.meta, sampleOnly: false }, academies };
}

describe('목록·조각 (catalog)', () => {
  it('모든 학원이 정확히 한 조각에 들어가고, 지역 수 합이 전체와 같다', () => {
    const { catalog, shards, index } = buildCatalog(sample);
    const inShards = [...shards.values()].flat();
    expect(inShards).toHaveLength(sample.academies.length);
    expect(new Set(inShards.map((a) => a.id)).size).toBe(sample.academies.length);
    expect(catalog.areas.reduce((s, a) => s + a.count, 0)).toBe(sample.academies.length);
    expect(index).toHaveLength(sample.academies.length);
    expect(catalog.figures.academies).toBe(sample.academies.length);
  });

  it('지역마다 분야별 수의 합이 그 지역 학원 수와 같다 (분야만 고른 지역 고르기 화면용)', () => {
    const { catalog } = buildCatalog(sample);
    for (const a of catalog.areas) expect(Object.values(a.byRealm ?? {}).reduce((s, n) => s + n, 0)).toBe(a.count);
  });
  it('원천 건수는 표본 메타의 교육청 집계에서 가져온다 (지어내지 않음)', () => {
    const { catalog } = buildCatalog(sample);
    const expected = sample.meta.coverage.filter((c) => c.zone.endsWith('전체')).reduce((s, c) => s + (c.sourceTotal ?? 0), 0);
    expect(catalog.figures.sourceTotal).toBe(expected);
  });

  it('작은 자료: 조각 검색 결과가 기존 전체 검색과 같다', async () => {
    const src = memorySource(sample);
    for (const q of [{}, { area: 'J10' }, { area: 'J10|시흥시' }, { subject: '영어' }, { q: '수학' }, { fee: 'disclosed' as const }]) {
      const out = await searchCatalog(src, q);
      expect(out.results.map((a) => a.id)).toEqual(searchIn(sample, q).map((a) => a.id));
      expect(out.needArea).toBe(false);
    }
  });

  it('상세 찾기: 모든 id 를 찾고, 없는 id 는 null', async () => {
    const src = memorySource(sample);
    for (const a of sample.academies.slice(0, 20)) expect((await getAcademyFrom(src, a.id))?.id).toBe(a.id);
    expect(await getAcademyFrom(src, 'J10-없음')).toBeNull();
    expect(await getAcademyFrom(src, 'Z99-1')).toBeNull();
  });

  it('전국 규모: 지역·검색어 없이는 지역을 먼저 고르게 하고, 결과는 상한까지만', async () => {
    const big = scaled(Math.ceil((LOAD_ALL_LIMIT + 1) / sample.academies.length) + 5);
    const src = memorySource(big);
    expect((await searchCatalog(src, {})).needArea).toBe(true);
    const gyeonggi = await searchCatalog(src, { area: 'J10' });
    expect(gyeonggi.needArea).toBe(false);
    expect(gyeonggi.total).toBe(big.academies.filter((a) => a.sourceOffice === 'J10').length);
    expect(gyeonggi.results.length).toBe(Math.min(gyeonggi.total, RESULT_LIMIT));
    // 검색어만 있으면 색인으로 해당 조각만 읽는다
    const name = sample.academies[0]!.name;
    const byName = await searchCatalog(src, { q: name });
    expect(byName.total).toBe(big.academies.filter((a) => a.name.toLowerCase().includes(name.toLowerCase()) || (a.address.road ?? '').toLowerCase().includes(name.toLowerCase())).length);
    const deep = big.academies.at(-1)!;
    expect((await getAcademyFrom(src, deep.id))?.name).toBe(deep.name);
  });
});

import { compactAcademy, expandAcademy } from '@/lib/data/compact.mjs';
describe('미리보기 용량 줄이기', () => {
  it('줄였다 되채우면 원래와 같다', () => {
    for (const a of sample.academies) expect(expandAcademy(JSON.parse(JSON.stringify(compactAcademy(a))))).toEqual(a);
    const before = JSON.stringify(sample.academies).length;
    const after = JSON.stringify(sample.academies.map(compactAcademy)).length;
    expect(after).toBeLessThan(before * 0.8);
  });
});
