import type { RegionStat, RegionStats, SubjectStat } from './data/regions';

export const won = (n: number) => (n >= 10000 ? `${(n / 10000).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}만 원` : `${n.toLocaleString('ko-KR')}원`);
export const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : '—');

/** 계산한 수치로 만든 설명 문장 (지어낸 평가 없이 비교만) */
export function regionSentences(r: RegionStat, s: RegionStats): string[] {
  const out: string[] = [];
  const name = `${r.regionShort} ${r.zone}`;
  out.push(`${name}에는 학원과 교습소가 ${r.academies.toLocaleString('ko-KR')}곳 등록되어 있습니다(학원 ${r.hagwon.toLocaleString('ko-KR')}, 교습소 ${r.gyoseupso.toLocaleString('ko-KR')}).`);
  const rate = r.feeDisclosed / r.academies;
  const nrate = s.nation.feeDisclosed / s.nation.academies;
  out.push(`이 중 교육청 자료에 교습비 금액이 적힌 곳은 ${r.feeDisclosed.toLocaleString('ko-KR')}곳(${pct(r.feeDisclosed, r.academies)})으로, 전국(${pct(s.nation.feeDisclosed, s.nation.academies)})보다 ${Math.abs(rate - nrate) < 0.02 ? '비슷합니다' : rate > nrate ? '높습니다' : '낮습니다'}. 교습소 금액은 나이스 자료, 학원 금액은 시도교육청 공개 파일(받은 시도만)에서 왔습니다.`);
  const nat = new Map(s.nation.subjects.map((x) => [x.subject, x]));
  const ranged = r.subjects.filter((x): x is SubjectStat & { fee: NonNullable<SubjectStat['fee']> } => !!x.fee);
  for (const x of ranged.slice(0, 2)) {
    const n = nat.get(x.subject)?.fee;
    if (!n) continue;
    const ratio = x.fee.p50 / n.p50;
    out.push(`${x.subject} 교습소 ${x.fee.academies}곳의 신고 교습비 중간값은 ${won(x.fee.p50)}으로, 전국 중간값(${won(n.p50)})의 ${ratio.toFixed(1)}배입니다.`);
  }
  if (!ranged.length) out.push(`교습비가 적힌 교습소가 과목마다 30곳이 안 되어, 이 지역의 교습비 범위는 보여 드리지 않습니다.`);
  if (r.lifelong && r.lifelong.current) out.push(`운영 기간 중인 공공 평생학습 강좌는 ${r.lifelong.current.toLocaleString('ko-KR')}개이고, 그중 무료가 ${r.lifelong.free.toLocaleString('ko-KR')}개입니다.`);
  return out;
}
