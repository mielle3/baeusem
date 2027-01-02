import Link from 'next/link';
import { pct, won } from '@/lib/region-text';
import type { StreetStat } from '@/lib/data/regions';

/** 학원가 표 한 줄: 동 이름 칸에 쓸 것과 학원 목록으로 잇는 지역(교육청|시군구) */
export interface StreetRow extends StreetStat { label: string; area: string; regionId?: string }

/**
 * 학원가(학원·교습소가 많은 읍·면·동) 표. 지역 화면(/regions/:id)과 전국 순위(/regions/streets)가 같이 쓴다.
 * 수학 교습비는 교습소 신고 금액의 가운데 값(lib/data/regions.ts streetStats, 10곳 미만이면 —)
 */
export function StreetTable({ rows, rank = false, caption }: { rows: StreetRow[]; rank?: boolean; caption: string }) {
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label={caption}>
      <table>
        <thead>
          <tr>
            {rank && <th scope="col" className="n">순위</th>}
            <th scope="col">동네</th>
            <th scope="col" className="n">학원·교습소</th>
            <th scope="col" className="n">입시·보습 비율</th>
            <th scope="col" className="n">수학 교습비 중간값</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((x, i) => (
            <tr key={`${x.area}|${x.dong}`}>
              {rank && <td className="n">{i + 1}</td>}
              <th scope="row">
                <Link href={`/search?${new URLSearchParams({ area: x.area, dong: x.dong, view: 'list' })}`}>{x.label}</Link>
              </th>
              <td className="n">{x.academies.toLocaleString('ko-KR')}곳</td>
              <td className="n">{pct(x.tutoring, x.academies)}</td>
              <td className="n">{x.mathFee ? <>{won(x.mathFee.p50)} <span className="sub">{x.mathFee.academies}곳</span></> : <span className="sub">—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
