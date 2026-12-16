import { realmGroupOf } from './realms';
import { inferSubject } from './neis';
import type { Academy, Dataset, GradeBand, Subject } from './types';

/** 데이터셋에 대한 순수 조회 함수. 서버(repo.ts)와 미리보기 빌드가 함께 쓴다 */

export function emptyDataset(): Dataset {
  return {
    meta: { runId: 'none', normalizationVersion: 0, source: '없음', sourceParams: {}, fetchedAt: '', sampleOnly: true, note: '수집된 데이터가 없습니다.', coverage: [] },
    academies: [],
  };
}

export function academySubjects(a: Academy): Subject[] {
  const set = new Set<Subject>();
  for (const c of a.courses) if (c.subject) set.add(c.subject);
  const n = inferSubject(a.name);
  if (n) set.add(n);
  return [...set];
}

export function academyGrades(a: Academy): GradeBand[] {
  return [...new Set(a.courses.map((c) => c.gradeBand).filter((g): g is GradeBand => !!g))];
}

export interface SearchQuery {
  /** 'B10' (시도 전체) 또는 'J10|시흥시' (시군구) */
  area?: string;
  zone?: string;
  subject?: string;
  grade?: string;
  q?: string;
  fee?: 'disclosed' | 'all';
  /** 읍·면·동 (도로명 주소에서 뽑음) */
  dong?: string;
  /** 분야 묶음 (lib/data/realms.ts) */
  realm?: string;
}

export function zonesOf(ds: Dataset): string[] {
  return [...new Set(ds.academies.map((a) => a.zone).filter((z): z is string => !!z))].sort();
}

/**
 * 도로명 주소에서 읍·면·동 이름을 뽑는다.
 * - 동 지역: 주소 끝 괄호의 첫 이름 (예: '…마들로 657 215호 (방학동, ○○상가)' → 방학동)
 * - 읍·면 지역: 주소 안의 ○○읍·○○면 (예: '경기도 화성시 남양읍 남양성지로 107' → 남양읍)
 * 리(里)는 도로명 주소에 나오지 않아 뽑지 못한다.
 */
export function dongOf(road: string | null | undefined): string | null {
  if (!road) return null;
  const tokens = road.replace(/\(.*$/, '').split(/\s+/);
  const eupmyeon = tokens.find((t, i) => i > 0 && /^[가-힣0-9]+(읍|면)$/.test(t));
  if (eupmyeon) return eupmyeon;
  const paren = road.match(/\(([^),]+)/)?.[1]?.trim();
  if (paren && (/^[가-힣]+[0-9.]*동$/.test(paren) || /^[가-힣]+\d+가$/.test(paren)) && !/(상가|아파트|빌딩|타워|프라자|플라자|센터|빌라|맨션)/.test(paren)) return paren;
  return null;
}

/** 학원 주소(도로명 + 상세)에서 읍·면·동 */
export const academyDong = (a: Pick<Academy, 'address'>) => dongOf([a.address.road, a.address.detail].filter(Boolean).join(' '));

export function searchIn(ds: Dataset, q: SearchQuery): Academy[] {
  const term = q.q?.trim().toLowerCase();
  const list = ds.academies.filter((a) => {
    if (q.zone && a.zone !== q.zone) return false;
    if (q.area) {
      const [office, zone] = q.area.split('|');
      if (a.sourceOffice !== office) return false;
      if (zone && a.zone !== zone) return false;
    }
    if (q.subject && !academySubjects(a).includes(q.subject as Subject)) return false;
    if (q.grade && !academyGrades(a).includes(q.grade as GradeBand)) return false;
    if (q.fee === 'disclosed' && !a.courses.some((c) => c.fee.amount != null)) return false;
    if (q.dong && academyDong(a) !== q.dong) return false;
    if (q.realm && realmGroupOf(a.realm) !== q.realm) return false;
    if (term && !a.name.toLowerCase().includes(term) && !(a.address.road ?? '').toLowerCase().includes(term)) return false;
    return true;
  });
  // 정렬: 검색어가 있으면 이름 시작 일치 우선, 그다음 이름순. 좌표가 없어 거리순은 제공하지 않는다
  return list.sort((x, y) => {
    if (term) {
      const ax = x.name.toLowerCase().startsWith(term) ? 0 : 1;
      const ay = y.name.toLowerCase().startsWith(term) ? 0 : 1;
      if (ax !== ay) return ax - ay;
    }
    return x.name.localeCompare(y.name, 'ko');
  });
}

/** 공개 API 응답. 증빙·메모 같은 비공개 필드는 애초에 모델에 없다 */
export function publicAcademy(a: Academy) {
  return { ...a, subjects: academySubjects(a), grades: academyGrades(a) };
}

/** 지역 선택지: 시도 → 시군구 (실제 반영된 학원이 있는 곳만) */
export function areasOf(ds: Dataset): { office: string; zones: { zone: string; count: number }[]; count: number }[] {
  const m = new Map<string, Map<string, number>>();
  for (const a of ds.academies) {
    if (!m.has(a.sourceOffice)) m.set(a.sourceOffice, new Map());
    const z = m.get(a.sourceOffice)!;
    const key = a.zone ?? '구역 미상';
    z.set(key, (z.get(key) ?? 0) + 1);
  }
  return [...m.entries()].map(([office, z]) => ({
    office,
    zones: [...z.entries()].map(([zone, count]) => ({ zone, count })).sort((x, y) => x.zone.localeCompare(y.zone, 'ko')),
    count: [...z.values()].reduce((s, n) => s + n, 0),
  }));
}
