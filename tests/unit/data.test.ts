import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inferGradeBand, inferSubject, normalizeRow, parseFeeText, ymd, type NeisRow } from '@/lib/data/neis';
import { normalizeRows, planRelease } from '@/lib/data/ingest';
import type { Dataset } from '@/lib/data/types';

const raw = JSON.parse(readFileSync(join(__dirname, '../../data/raw/neis-sample-2026-11-16.json'), 'utf8'));
const rows: NeisRow[] = raw.rows;
const AT = '2026-11-16T07:44:15+09:00';

describe('NEIS 원문 파싱 (실제 표본)', () => {
  it('과정명:금액 목록', () => {
    const r = parseFeeText('파닉스(킨더과정):200000, 챔프(1~3과정):220000, 챔프(4~6과정):239000, 플러스(중등과정):260000');
    expect(r.items.map((i) => [i.name, i.amount])).toEqual([
      ['파닉스(킨더과정)', 200000],
      ['챔프(1~3과정)', 220000],
      ['챔프(4~6과정)', 239000],
      ['플러스(중등과정)', 260000],
    ]);
    expect(r.warnings).toEqual([]);
  });
  it('공백뿐인 원문은 과정 없음', () => {
    expect(parseFeeText(' ').items).toEqual([]);
    expect(parseFeeText(null).items).toEqual([]);
  });
  it('같은 이름의 과정도 별도 과정으로 보존', () => {
    expect(parseFeeText('영어:220000, 영어:250000, 영작:37000').items).toHaveLength(3);
  });
  it('해석하지 못한 조각은 경고', () => {
    expect(parseFeeText('상담 후 결정').warnings).toHaveLength(1);
  });
  it('날짜: 공백·99991231은 null', () => {
    expect(ymd('        ')).toBeNull();
    expect(ymd('99991231')).toBeNull();
    expect(ymd('20261108')).toBe('2026-11-08');
  });
  it('과목·학년대 추정', () => {
    expect(inferSubject('초등파닉스')).toBe('영어');
    expect(inferGradeBand('초등파닉스')).toBe('elementary');
    expect(inferGradeBand('(유아)영어')).toBe('preschool');
    expect(inferGradeBand('챔프(1~3과정)')).toBeNull();
    expect(inferGradeBand('중등 심화')).toBe('middle');
  });
  it('정규화: 기간·총교습시간은 원천에 없어 unknown/null', () => {
    const a = normalizeRow(rows.find((r) => r.ACA_NM === 'UNA영어교습소')!, AT);
    expect(a.id).toBe('J10-' + a.sourceId);
    expect(a.courses).toHaveLength(4);
    for (const c of a.courses) {
      expect(c.fee.period.unit).toBe('unknown');
      expect(c.fee.totalMinutes).toBeNull();
      expect(c.fee.extrasListed).toBe(false);
    }
    expect(a.courses[2]!.subjectStatus).toBe('from_academy_name');
  });
});

describe('수집 반영 안전장치', () => {
  const base = normalizeRows(rows, AT).academies;
  const meta = { runId: 'r1', normalizationVersion: 1, source: 't', sourceParams: {}, fetchedAt: AT, sampleOnly: true, note: '', coverage: [] };
  const prev: Dataset = { meta, academies: base };

  it('동일 배치 재실행 → 중복 생성 없음, 변경 없음', () => {
    const again = normalizeRows([...rows, ...rows], AT);
    expect(again.academies).toHaveLength(base.length);
    const plan = planRelease(prev, { meta, academies: again.academies });
    expect(plan.action).toBe('apply');
    expect(plan.added).toEqual([]);
    expect(plan.updated).toEqual([]);
    expect(plan.dataset.academies).toHaveLength(base.length);
  });

  it('행 수 20% 이상 급감 → 반영 보류, 이전 데이터 유지', () => {
    const plan = planRelease(prev, { meta, academies: base.slice(0, 7) });
    expect(plan.action).toBe('hold');
    expect(plan.dataset.academies).toHaveLength(base.length);
  });

  it('원천 요청 실패 → 보류', () => {
    expect(planRelease(prev, { meta, academies: base }, { fetchFailed: true }).action).toBe('hold');
  });

  it('빈 배치 → 보류', () => {
    expect(planRelease(prev, { meta, academies: [] }).action).toBe('hold');
  });

  it('한 배치에서 학원 누락 → 폐원 처리 금지, missingSince만 기록', () => {
    const next = base.slice(1);
    const plan = planRelease(prev, { meta: { ...meta, fetchedAt: '2026-11-17T00:00:00+09:00' }, academies: next });
    expect(plan.action).toBe('apply');
    const kept = plan.dataset.academies.find((a) => a.id === base[0]!.id)!;
    expect(kept).toBeDefined();
    expect(kept.status).toBe(base[0]!.status);
    expect(kept.missingSince).toBe('2026-11-17T00:00:00+09:00');
  });
});
