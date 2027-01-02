import Link from 'next/link';
import { SectionTabs } from '@/components/SectionTabs';
import type { Metadata } from 'next';
import { getRegionStats } from '@/lib/data/regions-repo';
import { pct, won } from '@/lib/region-text';
import { fmtDate } from '@/lib/labels';
import { OfficeTabs } from '@/components/OfficeTabs';

export const metadata: Metadata = { title: '지역별 학원·평생교육 현황', description: '교육청 등록 학원·교습소 13.8만 곳과 공공 평생학습 강좌로 계산한 시군구별 학원 수, 교습비 공개율, 과목별 신고 교습비 범위.' };

export default function RegionsPage() {
  const s = getRegionStats();
  if (!s) return <div className="wrap"><p className="empty">지역별 현황 자료가 아직 없습니다.</p></div>;
  const by = new Map(s.regions.map((r) => [r.id, r]));
  const nat = (subj: string) => s.nation.subjects.find((x) => x.subject === subj)?.fee;
  return (
    <div className="wrap search-page regions-page">
      <header className="page-head">
        <SectionTabs section="student" current="/regions" />
        <h1>지역별 학원 현황</h1>
        <p className="sub">교육청에 등록된 학원·교습소 전체를 기준으로 계산했습니다. 시·군·구를 선택하면 과목별 교습비 범위(공개 자료에 금액이 실린 교습소 기준)를 볼 수 있습니다.</p>
      </header>
      <dl className="figures">
        <div><dt>전국 학원·교습소</dt><dd className="num">{s.nation.academies.toLocaleString('ko-KR')}<small>곳</small></dd><dd className="fnote">17개 시도교육청</dd></div>
        <div><dt>교습비 금액 공개</dt><dd className="num">{pct(s.nation.feeDisclosed, s.nation.academies)}</dd><dd className="fnote">{s.nation.feeDisclosed.toLocaleString('ko-KR')}곳</dd></div>
        <div><dt>수학 교습비 중간값</dt><dd className="num">{nat('수학') ? won(nat('수학')!.p50) : '—'}</dd><dd className="fnote">교습소 신고 금액</dd></div>
        <div><dt>영어 교습비 중간값</dt><dd className="num">{nat('영어') ? won(nat('영어')!.p50) : '—'}</dd><dd className="fnote">교습소 신고 금액</dd></div>
      </dl>
      <p className="ref-note">학원·교습소 수는 모든 분야를 더한 값입니다. 금액 공개에 들지 않은 곳은 공개 자료에 금액이 없는 곳이고, 중간값은 전국 교습소가 교육청에 신고한 금액으로 계산했습니다.</p>
      <p className="row go-row"><Link className="btn primary" href="/regions/streets">전국 학원가 순위</Link></p>
      <OfficeTabs labels={s.offices.map((o) => o.short)}>
      {s.offices.map((o) => (
        <section key={o.office} className="band region-office" aria-labelledby={`o-${o.office}`}>
          <header className="sec-head">
            <div><h2 id={`o-${o.office}`}>{o.short} · {o.academies.toLocaleString('ko-KR')}곳</h2><p className="sub small">교습비 공개 {pct(o.feeDisclosed, o.academies)} · 시군구 {o.zones.length}곳</p></div>
          </header>
          <div className="table-wrap" tabIndex={0} role="region" aria-label="표">
            <table className="region-table">
              <thead><tr><th scope="col">시군구</th><th scope="col" className="n">학원·교습소</th><th scope="col" className="n">교습비 공개</th><th scope="col" className="n">수학 중간값</th><th scope="col" className="n">영어 중간값</th><th scope="col" className="n">모집 중 공공강좌</th><th scope="col" className="n">도서관</th></tr></thead>
              <tbody>
                {o.zones.filter((z) => !/\(폐지\)/.test(z.zone)).map((z) => {
                  const r = by.get(z.id)!;
                  const f = (sub: string) => r.subjects.find((x) => x.subject === sub)?.fee;
                  return (
                    <tr key={z.id}>
                      <th scope="row"><Link href={`/regions/${z.id}`}>{z.zone}</Link></th>
                      <td className="n">{r.academies.toLocaleString('ko-KR')}</td>
                      <td className="n">{pct(r.feeDisclosed, r.academies)}</td>
                      <td className="n">{f('수학') ? won(f('수학')!.p50) : <span className="sub">—</span>}</td>
                      <td className="n">{f('영어') ? won(f('영어')!.p50) : <span className="sub">—</span>}</td>
                      <td className="n">{r.lifelong ? r.lifelong.current.toLocaleString('ko-KR') : '—'}</td>
                      <td className="n">{(r.institutions.library ?? 0).toLocaleString('ko-KR')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      </OfficeTabs>
      <aside className="notice info small page-note">
        <strong>계산 방법.</strong> 교습비 숫자는 모두 교습소 기준입니다. 나이스 학원 정보에는 교습소의 과정별 금액만 있고 학원은 비어 있습니다. 학원 금액은 일부 시도교육청 공개 파일에서 받아 학원 상세 화면에만 보이고, 시도마다 기준일이 달라 통계에는 넣지 않았습니다. 교습비는 교육청에 신고된 금액이며 적용 기간(1개월·4주 등)이 공개 자료에 없어 서로 다른 기간이 섞여 있습니다. 그래서 평균 대신 중간값(교습소마다 그 과목 금액의 가운데 값을 뽑아 다시 가운데를 구한 값)을 쓰고, 금액이 적힌 교습소가 30곳 이상일 때만 표시합니다(‘—’는 30곳 미만). 0원 표기는 뺐고, 주소에 시군구가 없는 곳은 시군구 표에서 뺐습니다. 학원 자료 받은 날 {fmtDate(s.regions[0]?.fetchedAt)} · 계산 {fmtDate(s.builtAt)}.
      </aside>
    </div>
  );
}
