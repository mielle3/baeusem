import Link from 'next/link';
import { SchoolSearchForm } from '@/components/SchoolSearchForm';
import { siteConfig } from '@/lib/config';
import { areas, getCatalog } from '@/lib/data/repo';
import { SUBJECTS, fmtDateTime } from '@/lib/labels';
import { NewsLatest } from '@/components/NewsList';
import type { NewsFeed } from '@/lib/news';
import latestNews from '@/data/news/latest.json';
import { OFFICES } from '@/lib/data/offices';
const OFFICE_ORDER = OFFICES.map((o) => o.code);
import { LifeStageExplorer } from '@/components/LifeStageExplorer';
import { UpcomingCards } from '@/components/Upcoming';
import { UPCOMING } from '@/lib/upcoming';
import { getInstitutionSummary, getProgramCatalog } from '@/lib/data/lifelong-repo';
import { getRegionStats } from '@/lib/data/regions-repo';
import { GRADE_FEE_GRADES, type ArtFeeStat, type GradeFeeStat } from '@/lib/data/regions';
import { ASK_SUBJECTS, FeeAsk, type AskStats, type FeeAskOffice, type GradeTriple } from '@/components/FeeAsk';

/** 학년별 [초·중·고] 중간값·교습소 수 */
const triple = (list: GradeFeeStat[], subject: string): GradeTriple => {
  const xs = GRADE_FEE_GRADES.map((g) => list.find((x) => x.subject === subject && x.grade === g));
  return { v: xs.map((x) => x?.fee?.p50 ?? null), n: xs.map((x) => x?.fee?.academies ?? 0) };
};
const single = (list: ArtFeeStat[] | undefined, kind: string): GradeTriple => {
  const x = (list ?? []).find((a) => a.kind === kind);
  return { v: [x?.fee?.p50 ?? null], n: [x?.fee?.academies ?? 0] };
};
/** 첫 화면 과목 전부의 값 (학년 과목은 초·중·고, 예체능은 하나) */
const askStats = (g: GradeFeeStat[] | undefined, art: ArtFeeStat[] | undefined): AskStats =>
  Object.fromEntries(ASK_SUBJECTS.map((s) => [s.key, s.graded ? triple(g ?? [], s.key) : single(art, s.key)]));
const man = (v: number) => `${(v / 10000).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}만 원`;



export default async function Home() {
  const cat = getCatalog();
  const ds = cat;
  const f = cat.figures;
  const n = (v: number) => v.toLocaleString('ko-KR');
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 1000) / 10}%` : '—');
  const life = getProgramCatalog();
  const inst = getInstitutionSummary();
  const rs = getRegionStats();
  // 첫 화면 질문: 시·군·구 → 시·도 → 전국 순으로 값을 쓰므로 모든 시·군·구를 싣는다
  const askOffices: FeeAskOffice[] = rs
    ? OFFICES.map((o) => {
        const off = rs.offices.find((x) => x.office === o.code);
        return {
          code: o.code,
          short: o.short,
          s: askStats(off?.gradeFees, off?.artFees),
          zones: rs.regions.filter((r) => r.office === o.code && r.zone !== '구역 미상').map((r) => ({ id: r.id, zone: r.zone, s: askStats(r.gradeFees, r.artFees) })),
        };
      }).filter((o) => o.zones.length)
    : [];
  const askNation = rs ? askStats(rs.nation.gradeFees, rs.nation.artFees) : null;
  const nm = askNation?.수학?.v;
  // 숫자 3개: 교습비 공개(모두 교습소) · 고등 수학 지역 차 · 초→고 배수
  const hagwon = rs?.nation.hagwon ?? 0;
  const highMath = rs ? rs.regions.map((r) => ({ name: `${r.regionShort} ${r.zone}`, v: r.gradeFees?.find((g) => g.subject === '수학' && g.grade === 'high')?.fee?.p50 })).filter((x): x is { name: string; v: number } => x.v != null).sort((a, b) => b.v - a.v) : [];

  return (
    <div className="home">
      {/* 01 — 첫 화면: 우리 동네 교습비 질문 + 학원 찾기 */}
      <section className="mast" aria-labelledby="mast-h">
        <div className="wrap">
          <h1 id="mast-h" className="sr-only">배우셈 · 우리 동네 교습비 비교와 학원 찾기</h1>
          {askOffices.length > 0 && askNation && <FeeAsk offices={askOffices} nation={askNation} fallback={{ o: 'B10', z: '강남구' }} />}
        </div>
      </section>
      {rs && highMath.length > 1 && nm?.[0] && nm[2] && (
        <section className="facts-band" aria-label="공개 자료로 본 숫자">
          <div className="wrap"><div className="facts">
            <div><p className="facts-k">교습비가 공개된 곳</p><p className="facts-n num"><em>{n(rs.nation.feeDisclosed)}</em>곳</p><p className="small sub">교습소 {n(rs.nation.feeDisclosed - rs.nation.hagwonFeeDisclosed)}곳, 학원 {n(rs.nation.hagwonFeeDisclosed)}곳(시도교육청 공개 파일). 교습비 통계는 교습소 기준입니다.</p></div>
            <div><p className="facts-k">고등 수학, 지역 간 차이</p><p className="facts-n num"><em>{(highMath[0]!.v / highMath.at(-1)!.v).toFixed(1).replace(/\.0$/, '')}</em>배</p><p className="small sub">{highMath[0]!.name} {man(highMath[0]!.v)} · {highMath.at(-1)!.name} {man(highMath.at(-1)!.v)}</p></div>
            <div><p className="facts-k">초등→고등 수학 교습비</p><p className="facts-n num"><em>{(nm[2] / nm[0]).toFixed(1)}</em>배</p><p className="small sub">전국 중간값 {man(nm[0])} → {man(nm[2])}</p></div>
          </div></div>
        </section>
      )}

      <div className="wrap">

        <LifeStageExplorer areas={[...areas()].sort((x, y) => OFFICE_ORDER.indexOf(x.office) - OFFICE_ORDER.indexOf(y.office)).map((a) => ({ office: a.office, zones: a.zones.map((z) => z.zone).filter((z) => z !== '구역 미상') }))} />

        {/* 학교 찾기: 초·중·고 학교 쪽(/schools/:code)으로 들어가는 길 */}
        <section className="band" aria-labelledby="sch-h">
          <header className="sec-head">
            <div><h2 id="sch-h">학교 찾기</h2><p className="sub small">전국 초·중·고의 주소, 개교기념일, 홈페이지, 다가오는 방학·시험 일정, 이번 주 점심 급식과 그 동네 학년별 학원비를 학교나 지역 이름으로 찾아봅니다.</p></div>
          </header>
          <SchoolSearchForm idp="home-" />
        </section>

        {/* 평생교육: 학원과 다른 별도 서비스. 소개 + 대표 수치 + 검색 진입 */}
        <section className="band home-ll" aria-labelledby="ll-h">
          <header className="sec-head">
            <div><h2 id="ll-h">평생교육 강좌 찾기</h2><p className="sub small">학원과 별도로, 지자체·도서관·평생학습관·복지관 등 공공기관이 운영하는 강좌와 교육기관을 검색합니다.</p></div>
          </header>
          <div className="ll-row">
            {life && (
              <dl className="ll-figs">
                <div><dt>운영 기간 중인 강좌</dt><dd className="num">{n(life.figures.current)}<small>개</small></dd></div>
                <div><dt>그중 무료 강좌</dt><dd className="num">{n(life.figures.freeCurrent)}<small>개</small></dd></div>
                {inst && <div><dt>교육기관</dt><dd className="num">{n(inst.total)}<small>곳</small></dd></div>}
              </dl>
            )}
            <div className="ll-go">
              <Link className="btn primary" href="/lifelong">평생교육 강좌 검색</Link>
              <Link className="btn" href="/institutions">교육기관 찾기</Link>
              <Link className="btn" href="/open-lectures">대학 공개강의</Link>
            </div>
          </div>
        </section>

        <section className="band" id="my" aria-labelledby="my-h">
          <header className="sec-head">
            <div><h2 id="my-h">학습 기록</h2><p className="sub small">다니는 학원의 시간표·상담 내용·교육비를 아이별로 기록합니다. 로그인 없이 이 기기에 저장되며, 원하면 구글 드라이브로 휴대폰·PC에서 함께 볼 수 있습니다.</p></div>
          </header>
          <div className="my-go">
            {[
              ['classes', '수업·시간표', '다니는 학원과 요일별 시간표, 겹치는 시간', '수업 추가'],
              ['consult', '상담 기록', '상담에서 안내받은 교습비·교재비·차량비', '상담 기록 추가'],
              ['school', '학교생활', '학년·반·번호, 담임, 돌봄·방과후 수업', '학교생활 입력'],
              ['home', '월 교육비', '아이별·월별 교육비 합계와 학년도별 로드맵', '교육비 보기'],
            ].map(([tab, t, d, act]) => (
              <Link key={tab} href={`/my?tab=${tab}`} className="my-go-card">
                <span className="my-go-t">{t}</span>
                <span className="my-go-d">{d}</span>
                <span className="my-go-a">{act}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="band" id="news" aria-labelledby="news-h">
          <header className="sec-head">
            <div><h2 id="news-h">교육 소식</h2><p className="sub small">교육부 발표와 학원·입시·돌봄·평생교육 관련 보도입니다. 제목을 누르면 원문이 새 창으로 열립니다.</p></div>
            <Link className="btn sm" href="/news">전체 소식</Link>
          </header>
          <NewsLatest initial={latestNews as NewsFeed} />
        </section>

        {/* 보조 정보: 자료 출처와 이용 안내 (작게) */}
        <section className="home-note" aria-labelledby="note-h">
          <h2 id="note-h">학원 정보 이용 안내</h2>
          <p>교육청 공개 자료(나이스 학원교습소정보, {fmtDateTime(ds.meta.fetchedAt)} 수집)를 기준으로 학원·교습소 {n(f.academies)}곳의 정보를 모았습니다. 교습비 금액이 공개된 학원은 {pct(f.academiesWithAmount, f.academies)}입니다. 표시된 교습비는 신고 금액이며 교재비·차량비는 포함되지 않습니다. 거리는 직선거리입니다. 실제 내용은 학원에 확인해 주세요.</p>
          <p className="home-note-links"><Link href="/data-policy">자료 출처 및 기준</Link><Link href="/guides/read-tuition">교습비 안내</Link><Link href="/regions">지역별 현황</Link><Link href="/guides/refund-rules">환불 기준</Link></p>
        </section>

        {/* 09 — 준비 중인 서비스 (심사 기간에는 SHOW_UPCOMING=false 로 숨김) */}
        {siteConfig.showUpcoming && <section className="band" aria-labelledby="soon-h">
          <header className="sec-head">
            <div><h2 id="soon-h">준비 중인 서비스</h2><p className="sub small">준비가 끝나면 차례로 엽니다. 지금은 등록·접수를 받지 않습니다.</p></div>
            <Link href="/upcoming" className="small more">모두 보기</Link>
          </header>
          <UpcomingCards list={UPCOMING} />
        </section>}
      </div>
    </div>
  );
}
