import type { Academy, GradeBand, Subject } from './types';
import type { Institution, Program } from './lifelong';
import type { InstitutionKind } from './sources-lifelong';
import { officeShort } from './offices';
import { academyDong } from './query';
import { realmGroupOf } from './realms';

/**
 * 시군구 요약: 받은 원천 자료로 직접 계산한 수치만 담는다 (지어낸 수치 없음).
 * 교습비는 원천에 적용 기간(1개월/4주 등)이 없어 서로 비교할 수 없는 값이 섞인다 →
 * 평균은 내지 않고, ‘학원별 대표값(그 과목 과정들의 가운데 값)’의 가운데 50% 범위만, 학원 30곳 이상일 때만 보인다.
 */
export const FEE_MIN_ACADEMIES = 30;

export interface FeeRange {
  /** 금액이 적힌 학원 수 */
  academies: number;
  p25: number;
  p50: number;
  p75: number;
}

export interface SubjectStat {
  subject: Subject;
  academies: number;
  /** 학원 30곳 미만이면 null (범위를 보이지 않음) */
  fee: FeeRange | null;
}

/** 학년별 교습비: 과정명에 학년이 적힌 과정만 (수학·영어·국어) */
export interface GradeFeeStat {
  subject: Subject;
  grade: GradeBand;
  /** 그 학년 과정 금액이 적힌 학원이 30곳 미만이면 null */
  fee: FeeRange | null;
  /** 그 학년 과정 금액이 적힌 학원 수 */
  academies: number;
}

export const GRADE_FEE_SUBJECTS: Subject[] = ['수학', '영어', '국어·논술', '과학'];

/**
 * 학년 구분 없이 보는 과목(예체능·외국어·기타): 과정 이름으로 묶는다 (교습소 신고 금액).
 * 전국에서 금액이 공개된 교습소가 30곳 넘는 것만 둔다(2026-12-15 셈: 보컬 332·한자 184·중국어 151·코딩 101·서예 99·바둑 68·컴퓨터 60·일본어 50·주산 49·스피치 38·발레·무용 31).
 * 태권도·합기도 등 무도는 학원이 아니라 체육시설법의 체육도장업이라 교육청 자료에 없다.
 */
/** group 이 없는 것은 첫 화면에 바로 보이는 대표 과목, 있는 것은 ‘기타’ 목록 안 묶음 */
export const ART_KINDS = [
  { key: '피아노', re: /피아노/ },
  { key: '미술', re: /미술|드로잉/ },
  { key: '악기', group: '음악', label: '그 외 악기', re: /바이올린|비올라|첼로|플루트|클라리넷|오보에|색소폰|트럼펫|트럼본|드럼|우쿨렐레|통기타|클래식\s*기타|일렉\s*기타|가야금|거문고|해금|대금|피리/ },
  { key: '보컬', group: '음악', label: '보컬·실용음악', re: /보컬|성악|노래|실용음악|작곡|미디/ },
  { key: '발레·무용', group: '미술·무용', re: /발레|무용/ },
  { key: '서예', group: '미술·무용', re: /서예|캘리/ },
  { key: '한자', group: '외국어', re: /한자/ },
  { key: '중국어', group: '외국어', re: /중국어|HSK/ },
  { key: '일본어', group: '외국어', re: /일본어|JLPT/ },
  { key: '바둑', group: '그 밖', re: /바둑/ },
  { key: '코딩', group: '그 밖', re: /코딩|프로그래밍|소프트웨어|파이썬|스크래치|로봇/ },
  { key: '컴퓨터', group: '그 밖', re: /컴퓨터|ITQ|엑셀|정보처리|포토샵/ },
  { key: '주산', group: '그 밖', label: '주산·암산', re: /주산|암산/ },
  { key: '스피치', group: '그 밖', label: '스피치·웅변', re: /스피치|웅변/ },
] as const;
export type ArtKind = (typeof ART_KINDS)[number]['key'];
export interface ArtFeeStat { kind: ArtKind; academies: number; fee: FeeRange | null }
export const GRADE_FEE_GRADES: GradeBand[] = ['elementary', 'middle', 'high'];

export interface RegionStat {
  id: string;
  office: string;
  regionShort: string;
  zone: string;
  academies: number;
  hagwon: number;
  gyoseupso: number;
  feeDisclosed: number;
  subjects: SubjectStat[];
  gradeFees: GradeFeeStat[];
  artFees: ArtFeeStat[];
  grades: Partial<Record<GradeBand, number>>;
  /** 교습비가 적힌 학원 중 과정 수가 많은 순 상위 (원천 이름·금액 그대로는 상세에서) */
  lifelong: { current: number; free: number; senior: number; total: number } | null;
  institutions: Partial<Record<InstitutionKind, number>>;
  /** 학원가: 학원·교습소가 많은 읍·면·동 순 (STREET_MIN 곳 이상, 상위 STREET_TOP곳) */
  streets?: StreetStat[];
  fetchedAt: string;
}

/** 읍·면·동 하나의 학원가 모습. 과목별 곳 수는 교육청마다 과정 정보가 고르지 않아 넣지 않는다(2027-01-02 인천·광주는 수학 과정이 있는 곳이 적게 잡힘) */
export interface StreetStat {
  dong: string;
  academies: number;
  /** 입시·보습 분야(lib/data/realms.ts tutoring) */
  tutoring: number;
  /** 수학 교습비(교습소 신고 금액) 범위. STREET_FEE_MIN곳 미만이면 null */
  mathFee: FeeRange | null;
}
/** 전국 학원가 순위 한 줄 */
export interface NationStreet extends StreetStat { regionId: string; regionShort: string; zone: string }
export const STREET_MIN = 20;
export const STREET_TOP = 10;
export const STREET_FEE_MIN = 10;
export const NATION_STREET_TOP = 50;

export interface NationStat {
  academies: number;
  hagwon: number;
  gyoseupso: number;
  feeDisclosed: number;
  /** 그중 학원 (시도교육청 공개 파일에서 붙인 금액) */
  hagwonFeeDisclosed: number;
  subjects: SubjectStat[];
  gradeFees: GradeFeeStat[];
  artFees: ArtFeeStat[];
}

export interface RegionStats {
  version: 1;
  builtAt: string;
  sources: { academies: string; programs: string | null; institutions: string | null };
  nation: NationStat;
  offices: { office: string; short: string; academies: number; feeDisclosed: number; gradeFees: GradeFeeStat[]; artFees: ArtFeeStat[]; zones: { id: string; zone: string; academies: number }[] }[];
  regions: RegionStat[];
  /** 전국에서 학원·교습소가 많은 읍·면·동 (NATION_STREET_TOP곳) */
  streets?: NationStreet[];
}

const SUBJECT_ORDER: Subject[] = ['수학', '영어', '국어·논술', '과학', '사회', '코딩', '예체능', '기타'];

export function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return NaN;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return Math.round(sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (pos - lo));
}

/** 과목별: 학원마다 그 과목 과정 금액의 가운데 값을 하나씩 → 학원들 사이 분포 */
export function subjectStats(list: Academy[]): SubjectStat[] {
  const count = new Map<Subject, number>();
  const perAcademy = new Map<Subject, number[]>();
  for (const a of list) {
    const bySubj = new Map<Subject, number[]>();
    for (const c of a.courses) {
      if (!c.subject) continue;
      if (!bySubj.has(c.subject)) bySubj.set(c.subject, []);
      // 0원은 ‘확인 필요’ 표기라 범위 계산에서 뺀다
      if (c.fee.amount != null && c.fee.amount > 0) bySubj.get(c.subject)!.push(c.fee.amount);
    }
    for (const [s, amts] of bySubj) {
      count.set(s, (count.get(s) ?? 0) + 1);
      if (amts.length) {
        const sorted = amts.sort((x, y) => x - y);
        (perAcademy.get(s) ?? perAcademy.set(s, []).get(s)!).push(quantile(sorted, 0.5));
      }
    }
  }
  return SUBJECT_ORDER.filter((s) => count.has(s)).map((s) => {
    const v = (perAcademy.get(s) ?? []).sort((x, y) => x - y);
    return { subject: s, academies: count.get(s)!, fee: v.length >= FEE_MIN_ACADEMIES ? { academies: v.length, p25: quantile(v, 0.25), p50: quantile(v, 0.5), p75: quantile(v, 0.75) } : null };
  });
}

/** 학년별: 학원마다 그 과목·학년 과정 금액의 가운데 값 → 학원들 사이 분포 (과정명에 학년이 적힌 과정만) */
export function gradeFeeStats(list: Academy[]): GradeFeeStat[] {
  const out: GradeFeeStat[] = [];
  for (const subject of GRADE_FEE_SUBJECTS) {
    for (const grade of GRADE_FEE_GRADES) {
      const per: number[] = [];
      for (const a of list) {
        const amts = a.courses.filter((c) => c.subject === subject && c.gradeBand === grade && c.fee.amount != null && c.fee.amount > 0).map((c) => c.fee.amount!).sort((x, y) => x - y);
        if (amts.length) per.push(quantile(amts, 0.5));
      }
      per.sort((x, y) => x - y);
      out.push({ subject, grade, academies: per.length, fee: per.length >= FEE_MIN_ACADEMIES ? { academies: per.length, p25: quantile(per, 0.25), p50: quantile(per, 0.5), p75: quantile(per, 0.75) } : null });
    }
  }
  return out;
}

/** 예체능 세부: 학원마다 그 종류 과정 금액의 가운데 값 → 학원들 사이 분포 */
export function artFeeStats(list: Academy[]): ArtFeeStat[] {
  return ART_KINDS.map(({ key, re }) => {
    const per: number[] = [];
    for (const a of list) {
      const amts = a.courses.filter((c) => re.test(c.rawName ?? '') && c.fee.amount != null && c.fee.amount > 0).map((c) => c.fee.amount!).sort((x, y) => x - y);
      if (amts.length) per.push(quantile(amts, 0.5));
    }
    per.sort((x, y) => x - y);
    return { kind: key, academies: per.length, fee: per.length >= FEE_MIN_ACADEMIES ? { academies: per.length, p25: quantile(per, 0.25), p50: quantile(per, 0.5), p75: quantile(per, 0.75) } : null };
  });
}

/** 읍·면·동별 학원가 모습. 주소에서 동을 뽑은 곳만 센다(lib/data/query.ts academyDong) */
export function streetStats(list: Academy[]): StreetStat[] {
  const byDong = new Map<string, Academy[]>();
  for (const a of list) {
    const d = academyDong(a);
    if (d) (byDong.get(d) ?? byDong.set(d, []).get(d)!).push(a);
  }
  return [...byDong.entries()]
    .filter(([, l]) => l.length >= STREET_MIN)
    .sort(([x, a], [y, b]) => b.length - a.length || x.localeCompare(y, 'ko'))
    .map(([dong, l]) => {
      const per: number[] = [];
      for (const a of feePool(l)) {
        const amts = a.courses.filter((c) => c.subject === '수학' && c.fee.amount != null && c.fee.amount > 0).map((c) => c.fee.amount!).sort((x, y) => x - y);
        if (amts.length) per.push(quantile(amts, 0.5));
      }
      per.sort((x, y) => x - y);
      return {
        dong,
        academies: l.length,
        tutoring: l.filter((a) => realmGroupOf(a.realm) === 'tutoring').length,
        mathFee: per.length >= STREET_FEE_MIN ? { academies: per.length, p25: quantile(per, 0.25), p50: quantile(per, 0.5), p75: quantile(per, 0.75) } : null,
      };
    });
}

const disclosed = (a: Academy) => a.courses.some((c) => c.fee.amount != null);
/** 교습비 통계는 교습소 기준(NEIS에 모든 시도 교습소 금액이 있음). 학원 금액은 일부 시도 교육청 파일에만 있어 통계에 섞지 않는다 */
const feePool = (list: Academy[]) => list.filter((a) => a.kind === '교습소');

/** 평생교육 자료의 시도 짧은 이름이 학원 교육청과 같은 곳인지 (원천에 ‘전남광주’ 표기가 함께 있음) */
function sameRegion(programRegion: string, office: string) {
  const short = officeShort(office);
  if (programRegion === short) return true;
  return programRegion === '전남광주' && (short === '광주' || short === '전남');
}

export function buildRegionStats(input: { academies: Academy[]; fetchedAt: string; programs?: Program[] | null; institutions?: Institution[] | null; today: string; zoneIds: Map<string, string> }): RegionStats {
  const { academies, programs, institutions } = input;
  const byZone = new Map<string, Academy[]>();
  for (const a of academies) {
    if (!a.zone) continue;
    const k = `${a.sourceOffice}|${a.zone}`;
    (byZone.get(k) ?? byZone.set(k, []).get(k)!).push(a);
  }
  const current = (p: Program) => p.status === 'recruiting' || p.status === 'ongoing' || p.status === 'upcoming';
  const regions: RegionStat[] = [];
  for (const [k, list] of [...byZone.entries()].sort(([a], [b]) => a.localeCompare(b, 'ko'))) {
    const [office, zone] = k.split('|') as [string, string];
    const id = input.zoneIds.get(k) ?? `${office}-${zone}`;
    const grades: Partial<Record<GradeBand, number>> = {};
    for (const a of list) for (const g of new Set(a.courses.map((c) => c.gradeBand).filter((x): x is GradeBand => !!x))) grades[g] = (grades[g] ?? 0) + 1;
    const ps = programs?.filter((p) => p.zone === zone && sameRegion(p.region, office)) ?? null;
    const inst: Partial<Record<InstitutionKind, number>> = {};
    for (const x of institutions ?? []) if (x.zone === zone && sameRegion(x.region, office)) inst[x.kind] = (inst[x.kind] ?? 0) + 1;
    regions.push({
      id,
      office,
      regionShort: officeShort(office),
      zone,
      academies: list.length,
      hagwon: list.filter((a) => a.kind === '학원').length,
      gyoseupso: list.filter((a) => a.kind === '교습소').length,
      feeDisclosed: list.filter(disclosed).length,
      subjects: subjectStats(feePool(list)),
      gradeFees: gradeFeeStats(feePool(list)),
      artFees: artFeeStats(feePool(list)),
      grades,
      lifelong: ps ? { total: ps.length, current: ps.filter(current).length, free: ps.filter((p) => current(p) && p.fee === 0).length, senior: ps.filter((p) => current(p) && p.audiences.includes('senior')).length } : null,
      institutions: inst,
      streets: streetStats(list),
      fetchedAt: input.fetchedAt,
    });
  }
  const offices = [...new Set(regions.map((r) => r.office))].map((office) => {
    const rs = regions.filter((r) => r.office === office);
    const all = academies.filter((a) => a.sourceOffice === office);
    return { office, short: officeShort(office), academies: rs.reduce((s, r) => s + r.academies, 0), feeDisclosed: rs.reduce((s, r) => s + r.feeDisclosed, 0), gradeFees: gradeFeeStats(feePool(all)), artFees: artFeeStats(feePool(all)), zones: rs.map((r) => ({ id: r.id, zone: r.zone, academies: r.academies })) };
  });
  return {
    version: 1,
    builtAt: input.today,
    sources: { academies: 'NEIS 교육정보 개방포털 학원교습소정보 (인증키 전체 수집)', programs: programs ? '전국평생학습강좌표준데이터' : null, institutions: institutions ? '평생교육기관·도서관·노인대학 등 (data/processed/institutions.json)' : null },
    nation: { academies: academies.length, hagwon: academies.filter((a) => a.kind === '학원').length, gyoseupso: academies.filter((a) => a.kind === '교습소').length, feeDisclosed: academies.filter(disclosed).length, hagwonFeeDisclosed: academies.filter((a) => a.kind === '학원' && disclosed(a)).length, subjects: subjectStats(feePool(academies)), gradeFees: gradeFeeStats(feePool(academies)), artFees: artFeeStats(feePool(academies)) },
    offices,
    regions: regions.map((r) => ({ ...r, streets: r.streets?.slice(0, STREET_TOP) })),
    streets: regions
      .flatMap((r) => (r.streets ?? []).map((x) => ({ ...x, regionId: r.id, regionShort: r.regionShort, zone: r.zone })))
      .sort((a, b) => b.academies - a.academies || a.dong.localeCompare(b.dong, 'ko'))
      .slice(0, NATION_STREET_TOP),
  };
}
