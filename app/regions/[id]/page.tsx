import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getRegionStats } from '@/lib/data/regions-repo';
import { getRegionSchools, getSchoolBreaks } from '@/lib/data/schools-repo';
import { BreakCell } from '@/components/BreakCell';
import { pct, regionSentences, won } from '@/lib/region-text';
import { GRADE_LABEL, fmtDate } from '@/lib/labels';
import { KIND_LABEL, type InstitutionKind } from '@/lib/data/sources-lifelong';
import type { GradeBand } from '@/lib/data/types';
import { GRADE_FEE_GRADES, GRADE_FEE_SUBJECTS, type GradeFeeStat } from '@/lib/data/regions';
import { Ad } from '@/components/Ad';
import { StreetTable } from '@/components/StreetTable';
import { STREET_MIN } from '@/lib/data/regions';

/** 시·도별 교습비 비교 안내 글 (지역 상세 → 같은 시·도 전체 비교로 이어 보기) */
const PROVINCE_GUIDE: Record<string, [string, string]> = {
  B10: ['seoul-district-fee', '서울 25개 구 수학·영어 교습비 비교'],
  J10: ['gyeonggi-city-fee', '경기 시·군별 수학·영어 교습비 비교'],
  C10: ['busan-district-fee', '부산 구·군별 수학·영어 교습비 비교'],
  D10: ['daegu-district-fee', '대구 구·군별 수학·영어 교습비 비교'],
  E10: ['incheon-district-fee', '인천 구·군별 수학·영어 교습비 비교'],
};

type P = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const id = decodeURIComponent((await params).id);
  const r = getRegionStats()?.regions.find((x) => x.id === id);
  if (!r) return { title: '지역을 찾을 수 없음' };
  return { title: `${r.regionShort} ${r.zone} 학원 ${r.academies.toLocaleString('ko-KR')}곳 · 교습비 범위와 평생교육`, description: `${r.regionShort} ${r.zone}의 학원·교습소 수, 교습비 공개율, 과목별 신고 교습비 범위, 공공 평생학습 강좌와 교육기관.` };
}

const KINDS: InstitutionKind[] = ['library', 'lifelong_center', 'university', 'senior_college', 'senior_center', 'literacy', 'museum', 'youth', 'disability'];
const SCHOOL_GROUPS: [string, (kind: string) => boolean][] = [
  ['초등학교', (k) => /초등/.test(k)], ['중학교', (k) => /중학/.test(k)], ['고등학교', (k) => /고등/.test(k)],
  ['그 밖의 학교', (k) => !/초등|중학|고등/.test(k)],
];
const GRADES: GradeBand[] = ['preschool', 'elementary', 'middle', 'high', 'adult'];

export default async function RegionPage({ params }: { params: P }) {
  const id = decodeURIComponent((await params).id);
  const s = getRegionStats();
  const r = s?.regions.find((x) => x.id === id);
  if (!s || !r) notFound();
  const nat = new Map(s.nation.subjects.map((x) => [x.subject, x.fee]));
  const gf = (list: GradeFeeStat[] | undefined, subject: string, grade: GradeBand) => list?.find((x) => x.subject === subject && x.grade === grade);
  const hasGradeFee = (r.gradeFees ?? []).some((x) => x.fee);
  const area = `${r.office}|${r.zone}`;
  const lifelongRegion = r.regionShort;
  // 이 시군구 주소의 초·중·고 (학교 쪽 /schools/:code 로 잇는다)
  const schools = (await getRegionSchools(id)) ?? [];
  const brk = (await getSchoolBreaks())?.regions[id];
  const schoolGroups = SCHOOL_GROUPS.map(([label, test]) => [label, schools.filter((x) => test(x[2]))] as const).filter(([, l]) => l.length);
  return (
    <div className="wrap search-page region-page">
      <header className="page-head">
        <p className="kicker"><Link href="/regions">지역별 현황</Link> · {r.regionShort}</p>
        <h1>{r.regionShort} {r.zone}</h1>
        <div className="region-lead">{regionSentences(r, s).map((t) => <p key={t}>{t}</p>)}</div>
      </header>
      <dl className="figures">
        <div><dt>학원·교습소</dt><dd className="num">{r.academies.toLocaleString('ko-KR')}<small>곳</small></dd><dd className="fnote">학원 {r.hagwon.toLocaleString('ko-KR')} · 교습소 {r.gyoseupso.toLocaleString('ko-KR')}</dd></div>
        <div><dt>교습비 금액 공개</dt><dd className="num">{pct(r.feeDisclosed, r.academies)}</dd><dd className="fnote">{r.feeDisclosed.toLocaleString('ko-KR')}곳 · 전국 {pct(s.nation.feeDisclosed, s.nation.academies)}</dd></div>
        {r.lifelong && r.lifelong.current > 0 ? (
          <div><dt>운영 기간 중인 강좌</dt><dd className="num">{r.lifelong.current.toLocaleString('ko-KR')}<small>개</small></dd><dd className="fnote">무료 {r.lifelong.free.toLocaleString('ko-KR')} · 어르신 대상 {r.lifelong.senior.toLocaleString('ko-KR')}</dd></div>
        ) : r.lifelong && r.lifelong.total > 0 ? (
          <div><dt>공공 강좌</dt><dd className="num">{r.lifelong.total.toLocaleString('ko-KR')}<small>개</small></dd><dd className="fnote">모두 끝난 강좌</dd></div>
        ) : (
          <div><dt>공공 강좌 자료</dt><dd className="num">없음</dd><dd className="fnote">올라온 강좌 0개</dd></div>
        )}
        <div><dt>교육기관</dt><dd className="num">{Object.values(r.institutions).reduce((a, b) => a + (b ?? 0), 0).toLocaleString('ko-KR')}<small>곳</small></dd><dd className="fnote">도서관 {r.institutions.library ?? 0} · 평생학습관 {r.institutions.lifelong_center ?? 0}</dd></div>
      </dl>
      {!(r.lifelong && r.lifelong.current > 0) && (
        <p className="ref-note">{r.lifelong && r.lifelong.total > 0 ? '지금 접수 중인 공공 강좌는 자료에 없습니다. 지난 강좌를 보면 어떤 강좌가 열리는지 알 수 있습니다.' : '전국 평생학습강좌 표준데이터에 이 시·군·구 강좌가 올라와 있지 않습니다. 구청·도서관 누리집에서 확인해 주세요.'}</p>
      )}

      <section className="band" aria-labelledby="fee-h">
        <header className="sec-head"><div><h2 id="fee-h">과목별 신고 교습비</h2><p className="sub small">교습소 기준(학원 금액은 일부 시도 교육청 파일에만 있어 통계에서 뺌) · 적용 기간 미표기 · 30곳 미만 과목은 범위를 보이지 않음</p></div></header>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="표">
          <table>
            <thead><tr><th scope="col">과목</th><th scope="col" className="n">교습소 수</th><th scope="col" className="n">하위 25%</th><th scope="col" className="n">중간값</th><th scope="col" className="n">상위 25%</th><th scope="col" className="n">전국 중간값</th></tr></thead>
            <tbody>
              {r.subjects.map((x) => (
                <tr key={x.subject}>
                  <th scope="row">{x.subject}</th>
                  <td className="n">{x.academies.toLocaleString('ko-KR')}</td>
                  {x.fee ? <><td className="n">{won(x.fee.p25)}</td><td className="n"><strong>{won(x.fee.p50)}</strong></td><td className="n">{won(x.fee.p75)}</td></> : <td className="n sub" colSpan={3}>30곳 미만이라 범위 표시 안 함</td>}
                  <td className="n">{nat.get(x.subject) ? won(nat.get(x.subject)!.p50) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="row go-row">
          <Link className="btn primary" data-ic="list" href={`/search?${new URLSearchParams({ area, view: 'list' })}`}>{r.zone} 학원 목록</Link>
          <Link className="btn" href={`/search?${new URLSearchParams({ area, fee: 'disclosed', view: 'list' })}`}>교습비 적힌 곳만</Link>
        </p>
      </section>

      {r.streets && r.streets.length > 0 && (
        <section className="band" aria-labelledby="street-h">
          <header className="sec-head"><div><h2 id="street-h">{r.zone} 학원가</h2><p className="sub small">학원·교습소가 {STREET_MIN}곳 이상 모인 동네 · 도로명 주소의 동 기준</p></div></header>
          <StreetTable caption={`${r.zone} 학원가`} rows={r.streets.map((x) => ({ ...x, label: x.dong, area }))} />
          <p className="ref-note">수학 교습비 중간값은 그 동네 교습소가 교육청에 신고한 수학 과정 금액의 가운데 값입니다. 적용 기간(1개월·4주 등)이 섞여 있고, 신고한 교습소가 10곳보다 적으면 비워 둡니다.</p>
          <p className="row go-row"><Link className="btn" href="/regions/streets">전국 학원가 순위</Link></p>
        </section>
      )}

      {hasGradeFee && (
        <section className="band" aria-labelledby="gfee-h">
          <header className="sec-head"><div><h2 id="gfee-h">학년별 수학·영어·국어 신고 교습비</h2><p className="sub small">과정명에 초등·중등·고등이 적힌 과정만 · 교습소 기준 · 30곳 미만이면 표시 안 함</p></div></header>
          <div className="gbar-pair">
            {GRADE_FEE_SUBJECTS.map((sub) => {
              const rows = GRADE_FEE_GRADES.map((g) => ({ g, x: gf(r.gradeFees, sub, g), n: gf(s.nation.gradeFees, sub, g) }));
              const max = Math.max(1, ...rows.map((t) => Math.max(t.x?.fee?.p50 ?? 0, t.n?.fee?.p50 ?? 0)));
              return (
                <figure className="gfee" key={sub}>
                  <figcaption>{sub}</figcaption>
                  {rows.map(({ g, x, n }) => (
                    <div className="gbar on" key={g}>
                      <span className="gbar-k">{GRADE_LABEL[g]}</span>
                      <span className="gbar-b" aria-hidden>
                        <i className="me" style={{ width: x?.fee ? `${(x.fee.p50 / max) * 100}%` : 0 }} />
                        <i className="nat" style={{ width: n?.fee ? `${(n.fee.p50 / max) * 100}%` : 0 }} />
                      </span>
                      <span className="gbar-v num">{x?.fee ? <>{won(x.fee.p50)} <span className="gbar-n">{x.fee.academies}곳</span></> : <span className="sub">—</span>}</span>
                    </div>
                  ))}
                  <p className="gbar-legend small"><span><i className="me" />{r.zone}</span><span><i className="nat" />전국 ({rows.map((t) => (t.n?.fee ? won(t.n.fee.p50).replace(' 원', '') : '—')).join('·')} 원)</span></p>
                </figure>
              );
            })}
          </div>
          <p className="sub small fig-note">빈칸(—)은 그 학년 금액이 적힌 교습소가 30곳보다 적은 경우입니다. ‘수학1’, ‘수학A’처럼 학년이 적히지 않은 과정은 빠져, 위 과목별 표보다 교습소 수가 적습니다. 금액의 적용 기간(1개월·4주 등)은 공개 자료에 없습니다.</p>
          <p className="row go-row"><Link className="btn" href="/guides/grade-fee">전국·시도 학년별 교습비</Link></p>
        </section>
      )}

      <div className="region-cols">
        <section className="band" aria-labelledby="grade-h">
          <header className="sec-head"><div><h2 id="grade-h">학년대</h2><p className="sub small">과정명에 학년대가 적힌 교습소 수</p></div></header>
          <div className="table-wrap" tabIndex={0} role="region" aria-label="표">
            <table><tbody>{GRADES.filter((g) => r.grades[g]).map((g) => <tr key={g}><th scope="row">{GRADE_LABEL[g]}</th><td className="n">{r.grades[g]!.toLocaleString('ko-KR')}곳</td></tr>)}</tbody></table>
          </div>
        </section>
        <section className="band" aria-labelledby="inst-h">
          <header className="sec-head"><div><h2 id="inst-h">교육기관</h2><p className="sub small">이 시군구 주소의 기관 수</p></div></header>
          <div className="table-wrap" tabIndex={0} role="region" aria-label="표">
            <table><tbody>{KINDS.filter((k) => r.institutions[k]).map((k) => <tr key={k}><th scope="row"><Link href={`/institutions?${new URLSearchParams({ kind: k, region: lifelongRegion, q: r.zone })}`}>{KIND_LABEL[k]}</Link></th><td className="n">{r.institutions[k]!.toLocaleString('ko-KR')}곳</td></tr>)}</tbody></table>
          </div>
          {r.lifelong && r.lifelong.total > 0 && <p className="row go-row"><Link className="btn" href={`/lifelong?${new URLSearchParams({ region: lifelongRegion, q: r.zone, ...(r.lifelong.current > 0 ? {} : { past: '1' }) })}`}>{r.zone} 평생학습 강좌{r.lifelong.current > 0 ? '' : ' (지난 강좌)'}</Link></p>}
        </section>
      </div>

      {schoolGroups.length > 0 && (
        <section className="band" aria-labelledby="school-h">
          <header className="sec-head"><div><h2 id="school-h">{r.zone} 학교 ({schools.length.toLocaleString('ko-KR')}곳)</h2><p className="sub small">눌러서 주소·개교기념일·방학 일정·급식과 그 학년 학원비 보기</p></div></header>
          {brk && (
            <dl className="brk-line">
              <dt>겨울방학 시작</dt>
              {(['초등', '중학', '고등'] as const).filter((k) => brk[k]).map((k) => <dd key={k}><span>{k}</span> <BreakCell b={brk[k]} /></dd>)}
            </dl>
          )}
          {schoolGroups.map(([label, list]) => (
            <div className="school-group" key={label}>
              <h3>{label} <span className="sub">{list.length}곳</span></h3>
              <ul className="row school-chips">{list.map(([code, name]) => <li key={code}><Link className="chip" href={`/schools/${code}`}>{name}</Link></li>)}</ul>
            </div>
          ))}
        </section>
      )}

      {PROVINCE_GUIDE[r.office] && (
        <p className="region-guide-link"><Link className="btn" href={`/guides/${PROVINCE_GUIDE[r.office]![0]}`}>{PROVINCE_GUIDE[r.office]![1]}</Link></p>
      )}
      <Ad />
      <aside className="notice info small page-note">
        출처: 교육부 나이스(NEIS) 교육정보 개방포털 학원교습소정보(받은 날 {fmtDate(r.fetchedAt)}), {schools.length > 0 && '학교기본정보, '}공공데이터포털 전국평생학습강좌표준데이터·전국도서관표준데이터 등. 수치는 배우셈이 공개 자료로 직접 계산했습니다. 교습비는 신고 금액이며 실제 수강료·교재비·기간과 다를 수 있습니다. <Link href="/data-policy">계산 기준</Link>
      </aside>
    </div>
  );
}
