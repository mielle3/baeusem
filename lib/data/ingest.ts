import { createHash } from 'node:crypto';
import { NORMALIZATION_VERSION, normalizeRow, type NeisRow } from './neis';
import type { Academy, Dataset, DatasetMeta } from './types';

/**
 * 수집 처리 (명세 8.3): 원문 → 검증 → 중복 확인 → 정규화 → 변경 비교 → 반영 판단.
 * 순수 함수만 둔다. 파일 읽기·쓰기는 scripts/ingest-neis.ts.
 */

export const DROP_HOLD_RATIO = 0.2; // 운영 제안값: 행 수 20% 이상 급감 시 자동 반영 보류

export function hashRows(rows: unknown[]): string {
  return createHash('sha256').update(JSON.stringify(rows)).digest('hex').slice(0, 16);
}

export interface NormalizeResult {
  academies: Academy[];
  warnings: string[];
}

export function normalizeRows(rows: NeisRow[], fetchedAt: string): NormalizeResult {
  const warnings: string[] = [];
  const byId = new Map<string, Academy>();
  for (const r of rows) {
    if (!r || !r.ATPT_OFCDC_SC_CODE || !r.ACA_ASNUM || !r.ACA_NM) {
      warnings.push('필수 식별 필드(교육청코드·학원지정번호·이름) 누락 행 제외');
      continue;
    }
    const a = normalizeRow(r, fetchedAt);
    const prev = byId.get(a.id);
    if (prev) {
      warnings.push(`중복 ID ${a.id}: 원천 적재일이 더 최근인 행 유지`);
      if ((prev.sourceAsOf ?? '') >= (a.sourceAsOf ?? '')) continue;
    }
    byId.set(a.id, a);
  }
  const academies = [...byId.values()].sort((x, y) => x.id.localeCompare(y.id));
  return { academies, warnings };
}

export interface ReleasePlan {
  action: 'apply' | 'hold';
  reasons: string[];
  added: string[];
  missing: string[];
  updated: string[];
  dataset: Dataset;
}

/**
 * 이전 정상 배치와 새 배치를 비교해 반영 여부를 정한다.
 * - 요청 실패·빈 배치·급감 → hold (이전 데이터 유지)
 * - 새 배치에 없는 학원은 폐원으로 바꾸지 않고 missingSince만 기록해 유지
 * - 같은 입력을 다시 넣어도 같은 결과 (ID 안정, 정렬 고정)
 */
export function planRelease(
  prev: Dataset | null,
  next: { meta: DatasetMeta; academies: Academy[] },
  opts: { fetchFailed?: boolean; partialScope?: boolean } = {},
): ReleasePlan {
  const reasons: string[] = [];
  if (opts.fetchFailed) reasons.push('원천 요청 실패');
  if (next.academies.length === 0) reasons.push('새 배치가 비어 있음');
  if (prev && prev.academies.length > 0 && !opts.partialScope) {
    const drop = 1 - next.academies.length / prev.academies.length;
    if (drop >= DROP_HOLD_RATIO) {
      reasons.push(`행 수 급감 ${prev.academies.length} → ${next.academies.length} (${Math.round(drop * 100)}%)`);
    }
  }

  const prevById = new Map((prev?.academies ?? []).map((a) => [a.id, a]));
  const nextById = new Map(next.academies.map((a) => [a.id, a]));
  const added = next.academies.filter((a) => !prevById.has(a.id)).map((a) => a.id);
  const updated = next.academies
    .filter((a) => {
      const p = prevById.get(a.id);
      return p && contentKey(p) !== contentKey(a);
    })
    .map((a) => a.id);
  const missing = [...prevById.keys()].filter((id) => !nextById.has(id));

  if (reasons.length > 0) {
    return { action: 'hold', reasons, added, missing, updated, dataset: prev ?? { meta: next.meta, academies: [] } };
  }

  const merged: Academy[] = [...next.academies.map((a) => ({ ...a, missingSince: null }))];
  for (const id of missing) {
    const p = prevById.get(id)!;
    // 한 번의 조회 누락을 폐원으로 해석하지 않는다 (명세 8.3)
    merged.push({ ...p, missingSince: p.missingSince ?? next.meta.fetchedAt });
  }
  merged.sort((x, y) => x.id.localeCompare(y.id));
  return { action: 'apply', reasons, added, missing, updated, dataset: { meta: next.meta, academies: merged } };
}

/** 수집 시각을 빼고 내용만으로 비교하는 키 */
function contentKey(a: Academy): string {
  const { fetchedAt: _f, missingSince: _m, ...rest } = a;
  return JSON.stringify(rest);
}

export { NORMALIZATION_VERSION };
