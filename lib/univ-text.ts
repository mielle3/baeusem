import { typeGroup, type UnivDept, type UnivSummary } from './data/universities';

/**
 * 대학 화면 설명 문장: 공시 수치를 같은 종류 대학(대학교·교육대학·원격대학)과 비교해 계산한 값만 쓴다.
 * 좋다·나쁘다 같은 평가는 하지 않고, 높다·낮다·몇 번째만 말한다.
 */
const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : Math.round(((s[m - 1]! + s[m]!) / 2) * 10) / 10;
};
const fmt = (x: number) => x.toLocaleString('ko-KR', { maximumFractionDigits: 1 });
/** 값이 큰 순서로 몇 번째인지 (같은 값은 같은 순위) */
const rankDesc = (v: number[], x: number) => 1 + v.filter((y) => y > x).length;
const cmp = (x: number, m: number, unit: string) => (x > m ? `보다 ${fmt(Math.round((x - m) * 10) / 10)}${unit} 높습니다` : x < m ? `보다 ${fmt(Math.round((m - x) * 10) / 10)}${unit} 낮습니다` : `과 같습니다`);
const GROUP_NAME: Record<string, string> = { 대학교: '4년제 대학교', 교육대학: '교육대학', '원격(사이버·방송통신)': '사이버·방송통신대학', 기타: '산업·기술대학 등' };

export function univSentences(u: UnivSummary, all: UnivSummary[], depts: UnivDept[]): string[] {
  const g = typeGroup(u.type);
  const peers = all.filter((x) => typeGroup(x.type) === g);
  const gName = GROUP_NAME[g] ?? '대학';
  const out: string[] = [];
  const a = u.admission;
  if (a?.competition != null) {
    const comps = peers.map((x) => x.admission?.competition).filter((x): x is number => x != null);
    const regional = peers.filter((x) => x.region === u.region).map((x) => x.admission?.competition).filter((x): x is number => x != null);
    if (comps.length >= 5) {
      const head = `${a.year}학년도 경쟁률 ${fmt(a.competition)} : 1은 공시가 있는 ${gName} ${comps.length}곳 가운데 ${rankDesc(comps, a.competition)}번째로 높`;
      const s = regional.length >= 3 ? `${head}고, ${u.region} ${gName} ${regional.length}곳 가운데서는 ${rankDesc(regional, a.competition)}번째입니다.` : `${head}습니다.`;
      out.push(s);
    }
  }
  if (a?.fillRate != null) {
    const fills = peers.map((x) => x.admission?.fillRate).filter((x): x is number => x != null);
    if (fills.length >= 5) {
      const m = median(fills);
      out.push(`신입생 충원율 ${fmt(a.fillRate)}%는 ${gName} 중간값(${fmt(m)}%)${cmp(a.fillRate, m, '%포인트')}.`);
    }
  }
  const d = u.dropout;
  if (d?.rate != null) {
    const drops = peers.map((x) => x.dropout?.rate).filter((x): x is number => x != null);
    if (drops.length >= 5) {
      const m = median(drops);
      out.push(`${d.baseYear}년 중도탈락률 ${fmt(d.rate)}%는 ${gName} 중간값(${fmt(m)}%)${cmp(d.rate, m, '%포인트')}.`);
    }
  }
  const t = u.trend.filter((x) => x.competition != null);
  if (t.length >= 5) {
    const first = t[0]!;
    const last = t.at(-1)!;
    const fillYears = u.trend.filter((x) => x.fillRate != null);
    const low = fillYears.reduce<(typeof fillYears)[number] | null>((m, x) => (!m || x.fillRate! < m.fillRate! ? x : m), null);
    let s = `경쟁률은 ${first.year}학년도 ${fmt(first.competition!)} : 1에서 ${last.year}학년도 ${fmt(last.competition!)} : 1로 ${last.competition! > first.competition! ? '올랐고' : last.competition! < first.competition! ? '내렸고' : '같고'}`;
    s += low ? `, 같은 기간 충원율이 가장 낮았던 해는 ${low.year}학년도(${fmt(low.fillRate!)}%)입니다.` : '습니다.';
    out.push(s);
  }
  // 학과: 모집 10명 이상인 학과만 (작은 학과의 극단값 제외)
  const big = depts.filter((x) => x.recruit >= 10);
  const topComp = big.filter((x) => x.competition != null).sort((x, y) => y.competition! - x.competition!)[0];
  const topDrop = big.filter((x) => x.dropoutRate != null).sort((x, y) => y.dropoutRate! - x.dropoutRate!)[0];
  if (topComp && topDrop && big.length >= 3) {
    out.push(`모집 10명 이상 학과 ${big.length}곳 중 경쟁률이 가장 높은 곳은 ${topComp.name}(${fmt(topComp.competition!)} : 1), 중도탈락률이 가장 높은 곳은 ${topDrop.name}(${fmt(topDrop.dropoutRate!)}%)입니다.`);
  }
  return out;
}
