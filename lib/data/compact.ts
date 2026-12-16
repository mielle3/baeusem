import type { Academy } from './types';

/**
 * 미리보기 용량 줄이기: NEIS 원천에서 항상 같은 값(기간 미표기·추가비 목록 없음 등)은 빼고 보내고, 읽을 때 되채운다.
 * 정보는 잃지 않는다 (기본값과 다른 값은 그대로 남김).
 */
const FEE_DEFAULTS = { sourceType: 'official', period: { value: null, unit: 'unknown' }, totalMinutes: null, components: [], extrasListed: false } as const;

export function compactAcademy(a: Academy): unknown {
  const { parseWarnings, ...rest } = a;
  return {
    ...rest,
    ...(parseWarnings.length ? { parseWarnings } : {}),
    courses: a.courses.map((c) => {
      const f: Record<string, unknown> = { ...c.fee };
      for (const [k, v] of Object.entries(FEE_DEFAULTS)) if (JSON.stringify(f[k]) === JSON.stringify(v)) delete f[k];
      return { ...c, fee: f };
    }),
  };
}

export function expandAcademy(x: any): Academy {
  return {
    ...x,
    parseWarnings: x.parseWarnings ?? [],
    courses: (x.courses ?? []).map((c: any) => ({ ...c, fee: { ...structuredClone(FEE_DEFAULTS), ...c.fee } })),
  } as Academy;
}
