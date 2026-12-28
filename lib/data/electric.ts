/**
 * 전기 학원·자격 과정 요약 (/general/electric). 입력은 전국 학원 자료, 출력은 data/processed/electric.json (scripts/build-electric.ts).
 * 교육청 자료에는 ‘전기’라는 분류가 없어 과정 이름과 학원 이름의 글자로 찾는다. 그래서 화면에도 그렇게 적는다.
 */
export type Cert = 'tech' | 'eng' | 'con' | 'master';
export const CERT_LABEL: Record<Cert, string> = { tech: '전기기능사', eng: '전기기사·산업기사', con: '전기공사기사·산업기사', master: '전기기능장' };
const ORDER: Cert[] = ['tech', 'eng', 'con', 'master'];

type Raw = { id: string; name: string; kind: string; status: string; sourceOffice: string; zone?: string | null; realm?: string | null; sourceAsOf?: string | null; missingSince?: string | null; courses?: { rawName: string; fee?: { amount?: number | null; totalMinutes?: number | null } | null }[] };
export interface ElectricRange { p25: number; p50: number; p75: number }
export interface ElectricData {
  fetchedAt: string;
  academies: number;
  withCert: number;
  certs: { cert: Cert; academies: number; courses: number; fee: ElectricRange | null; hourly: ElectricRange | null; hourlyN: number }[];
  offices: { code: string; items: { id: string; name: string; zone: string; certs: Cert[] }[] }[];
}

/** 과정 이름 → 자격. ‘소방설비기사(전기)’·‘전기용접’·‘설비보전기사’처럼 다른 자격은 뺀다 */
export function certsOf(raw: string): Cert[] {
  const n = raw.replace(/\s+/g, '');
  if (/소방|용접|운전|철도|건축|자동차|통신/.test(n) || !/(?<![보안])전기/.test(n)) return [];
  const out = new Set<Cert>();
  if (/기능장/.test(n)) out.add('master');
  if (/기능사/.test(n)) out.add('tech');
  if (/전기공사\(?(산업)?\)?기사/.test(n)) out.add('con');
  else if (/전기\(?(산업)?\)?기사/.test(n)) out.add('eng');
  return ORDER.filter((c) => out.has(c));
}
/** 이름으로 전기 학원인지. ‘안전기술’·‘전기중장비’와 공장 자동화 교육장은 뺀다 */
const byName = (a: Raw) => /(?<![보안])전기/.test(a.name) && !/중장비|에프에이/.test(a.name) && a.kind === '학원';
const range = (v: number[]): ElectricRange | null => {
  if (v.length < 10) return null; // 표본이 적으면 적지 않는다
  const s = [...v].sort((x, y) => x - y);
  const q = (p: number) => { const i = (s.length - 1) * p; const lo = Math.floor(i); return Math.round(s[lo]! + (s[Math.ceil(i)]! - s[lo]!) * (i - lo)); };
  return { p25: q(0.25), p50: q(0.5), p75: q(0.75) };
};
/** 시간당 금액이 이보다 크면 총시간이 잘못 적힌 것으로 보고 계산에서 뺀다 */
const HOURLY_MAX = 100_000;

export function buildElectric(academies: Raw[], fetchedAt: string, officeOrder: string[]): ElectricData {
  const rows = academies
    .filter((a) => !a.missingSince && a.status === '개원' && !/입시|보습/.test(a.realm ?? ''))
    .map((a) => ({ a, courses: (a.courses ?? []).map((c) => ({ c, certs: certsOf(c.rawName) })).filter((x) => x.certs.length > 0) }))
    .filter((x) => x.courses.length > 0 || byName(x.a));
  const certs = ORDER.map((cert) => {
    const of = rows.flatMap((r) => r.courses.filter((x) => x.certs.includes(cert)).map((x) => ({ id: r.a.id, x })));
    // 금액은 그 자격만 가르치는 과정으로 계산한다
    const own = of.filter(({ x }) => x.certs.length === 1).map(({ x }) => x.c.fee).filter((f) => f && f.amount && f.amount > 0);
    const hourly = own.filter((f) => f!.totalMinutes && f!.totalMinutes >= 300).map((f) => (f!.amount! / f!.totalMinutes!) * 60).filter((v) => v <= HOURLY_MAX);
    return { cert, academies: new Set(of.map((o) => o.id)).size, courses: of.length, fee: range(own.map((f) => f!.amount!)), hourly: range(hourly), hourlyN: hourly.length };
  });
  const offices = officeOrder
    .map((code) => ({
      code,
      items: rows.filter((r) => r.a.sourceOffice === code)
        .map((r) => ({ id: r.a.id, name: r.a.name, zone: r.a.zone ?? '', certs: ORDER.filter((c) => r.courses.some((x) => x.certs.includes(c))) }))
        .sort((x, y) => x.zone.localeCompare(y.zone, 'ko') || x.name.localeCompare(y.name, 'ko')),
    }))
    .filter((o) => o.items.length > 0);
  return { fetchedAt, academies: rows.length, withCert: rows.filter((r) => r.courses.length > 0).length, certs, offices };
}
