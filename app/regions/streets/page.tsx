import Link from 'next/link';
import type { Metadata } from 'next';
import { SectionTabs } from '@/components/SectionTabs';
import { StreetTable } from '@/components/StreetTable';
import { getRegionStats } from '@/lib/data/regions-repo';
import { NATION_STREET_TOP, STREET_MIN } from '@/lib/data/regions';
import { fmtDate } from '@/lib/labels';

/**
 * 전국 학원가 순위 (호규상 2027-01-02 "사람들은 학군이나 학생들의 유동인구 그에 따른 분석 등에 관심이 있을 듯", "학원가 분석 만들어").
 * 교육청 등록 학원·교습소를 도로명 주소의 읍·면·동으로 묶어 센 것(lib/data/regions.ts streetStats). 지어낸 순위·평가 없음.
 */
export const metadata: Metadata = {
  title: `전국 학원가 순위: 학원이 많은 동네 ${NATION_STREET_TOP}곳`,
  description: '교육청에 등록된 학원·교습소를 동네(읍·면·동)별로 세어, 학원이 가장 많이 모인 동네 순위와 입시·보습 비율, 교습소 수학 교습비 중간값을 보여 줍니다.',
};

export default function StreetsPage() {
  const s = getRegionStats();
  const rows = s?.streets ?? [];
  if (!s || !rows.length) return <div className="wrap"><p className="empty">학원가 자료가 아직 없습니다.</p></div>;
  const by = new Map(s.regions.map((r) => [r.id, r]));
  const [a, b, c] = rows;
  const inTop = (office: string) => rows.filter((x) => by.get(x.regionId)?.office === office).length;
  const fetchedAt = s.regions[0]?.fetchedAt;
  return (
    <div className="wrap search-page regions-page">
      <header className="page-head">
        <SectionTabs section="student" current="/regions" />
        <h1>전국 학원가 순위</h1>
        <div className="region-lead">
          <p>학원이 가장 많이 모인 동네는 {a!.regionShort} {a!.zone} {a!.dong}입니다. 교육청에 등록된 학원·교습소가 {a!.academies.toLocaleString('ko-KR')}곳입니다. 그다음은 {b!.regionShort} {b!.zone} {b!.dong} {b!.academies.toLocaleString('ko-KR')}곳, {c!.regionShort} {c!.zone} {c!.dong} {c!.academies.toLocaleString('ko-KR')}곳입니다.</p>
          <p>상위 {rows.length}곳 가운데 서울이 {inTop('B10')}곳, 경기가 {inTop('J10')}곳입니다. 동네 이름을 누르면 그 동네 학원 목록이 열립니다.</p>
        </div>
      </header>
      <StreetTable rank caption="전국 학원가 순위" rows={rows.map((x) => ({ ...x, label: `${x.regionShort} ${x.zone} ${x.dong}`, area: `${by.get(x.regionId)?.office ?? ''}|${x.zone}`, regionId: x.regionId }))} />
      <p className="ref-note">모든 분야(입시·보습, 예체능, 외국어, 독서실 등)를 더한 수입니다. 도로명 주소에서 동 이름을 읽을 수 있는 곳만 세고, {STREET_MIN}곳 이상 모인 동네만 순위에 넣었습니다. 수학 교습비 중간값은 그 동네 교습소가 신고한 수학 과정 금액의 가운데 값이며, 적용 기간이 섞여 있고 10곳보다 적으면 비워 둡니다.</p>
      <p className="row go-row"><Link className="btn" href="/regions">시·군·구별 현황</Link></p>
      <aside className="notice info small page-note">
        출처: 교육부 나이스(NEIS) 교육정보 개방포털 학원교습소정보{fetchedAt ? `(받은 날 ${fmtDate(fetchedAt)})` : ''}. 동네 묶음과 비율은 배우셈이 계산했습니다.
      </aside>
    </div>
  );
}
