import Link from 'next/link';
import type { Metadata } from 'next';
import { getUnivIndex } from '@/lib/data/universities-repo';
import { setUnivMainRegions, univLabel } from '@/lib/data/universities';
import { JOONGANG_2026 as R } from '@/lib/data/univ-rankings';

export const metadata: Metadata = {
  title: '2026 중앙일보 대학평가 종합 순위와 대학 공시 현황',
  description: '2026 중앙일보 대학평가 종합 1~30위를 발표처 표기 그대로 옮기고, 같은 대학의 신입생 충원율·중도탈락률 공시를 나란히 놓았습니다. 순위는 중앙일보가 매긴 것입니다.',
  alternates: { canonical: '/universities/joongang-2026' },
};

/** 공공문서 표기: 2026-11-24 05:00 → 2026. 11. 24. 05:00 */
const dot = (s: string) => {
  const [d, t] = s.split(' ');
  const [y, m, dd] = d!.split('-').map(Number);
  return `${y}. ${m}. ${dd}.${t ? ` ${t}` : ''}`;
};
const num1 = (v: number | null | undefined) => (v == null ? '—' : v.toFixed(1));

export default async function Joongang2026Page() {
  const idx = await getUnivIndex();
  if (idx) setUnivMainRegions(idx.schools);
  const byCode = new Map((idx?.schools ?? []).map((u) => [u.code, u]));
  const admYear = idx?.schools.find((u) => u.admission)?.admission?.year;
  const dropYear = idx?.schools.find((u) => u.dropout)?.dropout?.baseYear;
  const dropPub = idx?.schools.find((u) => u.dropout)?.dropout?.year;
  const src = idx?.sources;
  const pubDate = dot(R.published.slice(0, 10));
  return (
    <div className="wrap search-page univ-page">
      <header className="page-head">
        <p className="kicker"><Link href="/universities">대학 정보</Link> · 참고 자료</p>
        <h1>2026 중앙일보 대학평가 종합 순위와 대학 공시 현황</h1>
        <p className="sub">중앙일보가 {pubDate} 발표한 종합평가 순위를 옮기고, 같은 대학의 대학알리미 공시 값을 옆에 놓았습니다.</p>
      </header>

      <aside className="notice info rank-note">
        <strong>이 순위는 중앙일보가 매긴 것입니다.</strong> 배우셈은 순위를 매기거나 해석하지 않습니다. 대학을 고를 때는 학과별 공시 자료(충원율·경쟁률·중도탈락률)와 모집요강을 함께 확인하세요.
        <br />자료: <a href={R.url} target="_blank" rel="noopener noreferrer">중앙일보 「2026 대학평가」 종합평가 기사</a>(게재 {dot(R.published)}) · 중앙일보 원문 대조: {dot(R.checked)}(통합 운영 확인)
      </aside>

      <section className="band" aria-labelledby="how-h">
        <header className="sec-head"><div><h2 id="how-h">평가 기준과 배점</h2><p className="sub small">평가 대상 · 부문별 배점 · 공동 순위 기준</p></div></header>
        <div className="rank-how">
          <dl className="rank-facts">
            <div><dt>평가 대상</dt><dd>{R.scope}</dd></div>
            <div><dt>만점</dt><dd className="num">{R.maxScore}점 <span className="sub small">(지난해 {R.prevMaxScore}점 만점이라 두 해 점수는 견줄 수 없음)</span></dd></div>
            <div><dt>공동 순위</dt><dd>{R.tieRule}</dd></div>
          </dl>
          <div>
            <p className="small sub tbl-unit">(단위: 개, 점)</p>
            <div className="table-wrap rank-parts" tabIndex={0} role="region" aria-label="부문별 지표 수와 배점">
              <table>
                <thead><tr><th scope="col">부문</th><th scope="col" className="n">지표 수</th><th scope="col" className="n">배점</th></tr></thead>
                <tbody>
                  {R.parts.map((p) => <tr key={p.name}><th scope="row">{p.name}</th><td className="n">{p.indicators}</td><td className="n">{p.points}</td></tr>)}
                  <tr className="sum"><th scope="row">합계</th><td className="n">{R.parts.reduce((s, p) => s + p.indicators, 0)}</td><td className="n">{R.parts.reduce((s, p) => s + p.points, 0)}</td></tr>
                </tbody>
              </table>
            </div>
            <p className="small sub fig-note">자료: <a href={R.methodUrl} target="_blank" rel="noopener noreferrer">중앙일보 「어떻게 평가했나」</a>({pubDate})</p>
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="rank-h">
        <header className="sec-head"><div><h2 id="rank-h">종합 순위(1~30위)와 공시 자료</h2><p className="sub small">순위·전년 순위·점수: 중앙일보 발표 · 충원율·중도탈락률: 대학알리미 공시</p></div></header>
        <p className="small sub tbl-unit">(단위: 위, 점, %)</p>
        <div className="table-wrap univ-table rank-table" tabIndex={0} role="region" aria-label="종합 순위와 공시 현황 표">
          <table>
            <thead>
              <tr>
                <th scope="col" className="n">순위</th>
                <th scope="col" className="n">전년 순위</th>
                <th scope="col">대학</th>
                <th scope="col" className="n">점수</th>
                <th scope="col" className="n">신입생 충원율{admYear ? `(${admYear}년 공시)` : ''}</th>
                <th scope="col" className="n">중도탈락률{dropPub ? `(${dropPub}년 공시)` : ''}</th>
              </tr>
            </thead>
            <tbody>
              {R.rows.map((r) => {
                const u = r.code ? byCode.get(r.code) : undefined;
                return (
                  <tr key={r.name}>
                    <td className="n">{r.rank}</td>
                    <td className="n sub">{r.prev ?? '—'}</td>
                    <th scope="row">{u ? <Link href={`/universities/${u.code}`} title={`${univLabel(u)} 공시 자료`}>{r.name}</Link> : r.name}</th>
                    <td className="n">{r.score}</td>
                    <td className="n">{num1(u?.admission?.fillRate)}</td>
                    <td className="n">{num1(u?.dropout?.rate)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="small sub fig-note">자료: 중앙일보({pubDate}) · 교육부 대학알리미 공시(공공데이터포털 {src ? <><a href={src.admission.page} target="_blank" rel="noopener noreferrer">신입생 충원 현황</a>(포털 갱신 {dot(src.admission.portalUpdated)})·<a href={src.dropout.page} target="_blank" rel="noopener noreferrer">중도탈락 학생 현황</a>(포털 갱신 {dot(src.dropout.portalUpdated)}), 배우셈 수집 {dot(src.admission.fetchedAt.slice(0, 10))}</> : null})</p>
        <ul className="small sub rank-notes">
          <li>{R.missing}</li>
          <li>대학 이름은 발표처 표기 그대로입니다. ‘(서울)’, ‘(ERICA)’처럼 캠퍼스가 적힌 대학은 발표처가 캠퍼스를 나눠 평가한 것입니다. 캠퍼스 표기가 없는 대학의 공시 값은 대학알리미의 본교 자료입니다.</li>
          <li>신입생 충원율은 {admYear}학년도 입학 기준(정원 내), 중도탈락률은 {dropYear}년 기준입니다.</li>
          <li>대학 이름을 누르면 학과별 충원율·경쟁률·중도탈락률 공시를 볼 수 있습니다.</li>
        </ul>
      </section>

      <section className="band" aria-labelledby="next-h">
        <header className="sec-head"><div><h2 id="next-h">관련 공식 자료</h2></div></header>
        <ul className="rank-links">
          <li><Link href="/universities">대학 정보: 전국 4년제 대학 공시 비교</Link><span className="sub small">신입생 충원율·경쟁률·중도탈락률·재학생 규모</span></li>
          <li><a href="https://www.academyinfo.go.kr" target="_blank" rel="noopener noreferrer">대학알리미 정보공시</a><span className="sub small">교육부·한국대학교육협의회 · 취업률·등록금·장학금·교원 수</span></li>
          <li><a href="https://www.adiga.kr" target="_blank" rel="noopener noreferrer">대입정보포털 어디가</a><span className="sub small">한국대학교육협의회 · 모집요강·전년도 입시 결과</span></li>
        </ul>
      </section>

      <aside className="notice info small page-note">
        자료 출처: 순위·전년 순위·점수·평가 방법은 중앙일보({R.url}, {R.methodUrl}, 게재 {dot(R.published)}). 표는 배우셈이 원문을 옮겨 새로 만들었으며 순위표 그림은 싣지 않았습니다. 충원율·중도탈락률은 교육부 대학알리미 공시(공공데이터포털).
      </aside>
    </div>
  );
}
