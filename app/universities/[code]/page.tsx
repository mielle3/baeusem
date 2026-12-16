import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getUnivDepts, getUnivIndex } from '@/lib/data/universities-repo';
import { byNumber, setUnivMainRegions, univLabel, type SortDir, type UnivDept } from '@/lib/data/universities';
import { SortTh } from '@/components/SortTh';
import { EntityPhoto } from '@/components/EntityPhoto';
import { univImage } from '@/lib/images';
import { fmtDateTime } from '@/lib/labels';
import { univSentences } from '@/lib/univ-text';
import { correctionFormHtml } from '@/lib/correction.mjs';
import { siteConfig } from '@/lib/config';

type P = Promise<{ code: string }>;
type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
const n = (v: number | null | undefined) => (v == null ? '—' : v.toLocaleString('ko-KR'));
const p = (v: number | null | undefined) => (v == null ? '—' : `${v}%`);
const c = (v: number | null | undefined) => (v == null ? '—' : `${v} : 1`);

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const code = (await params).code;
  const ix = await getUnivIndex();
  if (ix) setUnivMainRegions(ix.schools);
  const u = ix?.schools.find((x) => x.code === code);
  if (!u) return { title: '대학을 찾을 수 없음', robots: { index: false, follow: false } };
  return {
    title: `${univLabel(u)}: 신입생 충원율·경쟁률·중도탈락률`,
    description: `${univLabel(u)}(${u.region}·${u.founder})의 신입생 충원율 ${p(u.admission?.fillRate)}, 경쟁률 ${c(u.admission?.competition)}, 중도탈락률 ${p(u.dropout?.rate)}. 학과별 수치와 연도별 추이 (대학알리미 공시).`,
  };
}

/** 학과 표 머리: [주소 값, 머리 글자, 처음 눌렀을 때 방향, 숫자(없으면 단과대학·학과 이름순), 칸 모양] */
const COLS: [string, string, SortDir, ((d: UnivDept) => number | null) | null, string | undefined][] = [
  ['college', '학과', 'asc', null, undefined],
  ['recruit', '모집', 'desc', (d) => d.recruit, 'n'],
  ['comp', '경쟁률', 'desc', (d) => d.competition, 'n'],
  ['fill', '충원율', 'desc', (d) => d.fillRate, 'n'],
  ['drop', '중도탈락률', 'desc', (d) => d.dropoutRate, 'n'],
];
const byCollege = (a: UnivDept, b: UnivDept) => a.college.localeCompare(b.college, 'ko') || a.name.localeCompare(b.name, 'ko');

export default async function UniversityPage({ params, searchParams }: { params: P; searchParams: SP }) {
  const code = (await params).code;
  const sp = await searchParams;
  const idx = await getUnivIndex();
  if (idx) setUnivMainRegions(idx.schools);
  const u = idx?.schools.find((x) => x.code === code);
  if (!idx || !u) notFound();
  const depts = (await getUnivDepts(code)) ?? [];
  const col = COLS.find(([k]) => k === one(sp.sort)) ?? COLS[0]!;
  const [sortKey, , defDir, get] = col;
  const dir: SortDir = one(sp.dir) === 'asc' || one(sp.dir) === 'desc' ? (one(sp.dir) as SortDir) : defDir;
  const sorted = [...depts].sort((a, b) => (get ? byNumber(get, dir)(a, b) : (dir === 'asc' ? 1 : -1) * byCollege(a, b)) || byCollege(a, b));
  // 같은 항목을 다시 누르면 방향만 바꿈
  const sortHref = ([k, , d0]: (typeof COLS)[number]) => {
    const d = k === sortKey ? (dir === 'asc' ? 'desc' : 'asc') : d0;
    const u = new URLSearchParams();
    if (k !== 'college') u.set('sort', k);
    if (d !== d0) u.set('dir', d);
    const s = u.toString();
    return `/universities/${code}${s ? `?${s}` : ''}#dept-h`;
  };
  const trend = u.trend.slice(-10);
  const maxComp = Math.max(1, ...trend.map((t) => t.competition ?? 0));
  return (
    <div className="wrap search-page univ-page">
      <header className="page-head">
        <p className="kicker"><Link href="/universities">대학 정보</Link> · {u.region}</p>
        <h1>{univLabel(u)}</h1>
        <p className="sub">{u.region} · {u.capital} · {u.founder} · {u.type}{u.status === '신설' ? ' · 신설' : ''}</p>
        <div className="region-lead">{univSentences(u, idx.schools, depts).map((t) => <p key={t}>{t}</p>)}</div>
      </header>
      <EntityPhoto img={univImage(code)} />
      <dl className="figures">
        <div><dt>신입생 충원율 ({u.admission?.year ?? '—'})</dt><dd className="num">{u.admission?.fillRate ?? '—'}<small>%</small></dd><dd className="fnote">모집 {n(u.admission?.recruit)}명 중 입학 {n(u.admission?.entrants)}명 (정원 내)</dd></div>
        <div><dt>경쟁률 ({u.admission?.year ?? '—'})</dt><dd className="num">{u.admission?.competition ?? '—'}<small> : 1</small></dd><dd className="fnote">지원자 {n(u.admission?.applicants)}명 (정원 내)</dd></div>
        <div><dt>중도탈락률 ({u.dropout?.baseYear ?? '—'})</dt><dd className="num">{u.dropout?.rate ?? '—'}<small>%</small></dd><dd className="fnote">재적 {n(u.dropout?.enrolled)}명 중 {n(u.dropout?.count)}명</dd></div>
        <div><dt>재학생 규모 ({u.enrolled?.year ?? '—'})</dt><dd className="num">{n(u.enrolled?.total)}<small>명</small></dd><dd className="fnote">재적 학생 (휴학 포함) · 학과 {u.departments}개</dd></div>
      </dl>

      {trend.length > 1 && (
        <section className="band" aria-labelledby="trend-h">
          <header className="sec-head"><div><h2 id="trend-h">최근 {trend.length}년 추이</h2><p className="sub small">학년도별 신입생 충원율과 경쟁률 (정원 내)</p></div></header>
          <div className="table-wrap trend-table" tabIndex={0} role="region" aria-label="연도별 추이 표">
            <table>
              <thead><tr><th scope="col">학년도</th><th scope="col" className="n">충원율</th><th scope="col">경쟁률</th></tr></thead>
              <tbody>
                {[...trend].reverse().map((t) => (
                  <tr key={t.year}>
                    <th scope="row" className="num">{t.year}</th>
                    <td className="n num">{p(t.fillRate)}</td>
                    <td><span className="bar-cell"><span className="bar" style={{ width: `${((t.competition ?? 0) / maxComp) * 100}%` }} aria-hidden /><span className="num">{c(t.competition)}</span></span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="band" aria-labelledby="dept-h">
        <header className="sec-head"><div><h2 id="dept-h">학과별 ({depts.length}개)</h2><p className="sub small">{[u.admission?.year ? `신입생 ${u.admission.year}학년도` : null, u.dropout?.baseYear ? `중도탈락 ${u.dropout.baseYear}년` : null, '모집인원 없는 학과 제외'].filter(Boolean).join(' · ')}</p></div></header>
        <div className="table-wrap dept-table" tabIndex={0} role="region" aria-label="학과별 표">
          <table>
            <thead><tr>{COLS.map((x) => <SortTh key={x[0]} label={x[1]} href={sortHref(x)} active={sortKey === x[0]} dir={dir} className={x[4]} />)}</tr></thead>
            <tbody>
              {sorted.map((d, i) => (
                <tr key={`${d.name}-${d.dayNight}-${i}`}>
                  <th scope="row">{d.name}{d.dayNight === '야간' ? ' (야간)' : ''}<span className="small sub u-meta">{d.college === '단과대구분없음' ? d.field : d.college}</span></th>
                  <td className="n num">{n(d.recruit)}</td>
                  <td className="n num">{c(d.competition)}</td>
                  <td className="n num">{p(d.fillRate)}</td>
                  <td className="n num">{p(d.dropoutRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="row go-row">
        <a className="btn" href="https://www.academyinfo.go.kr" target="_blank" rel="noopener noreferrer">대학알리미에서 더 보기 ↗</a>
        <a className="btn" href="https://www.adiga.kr" target="_blank" rel="noopener noreferrer">어디가 (모집요강·입시 결과) ↗</a>
        <Link className="btn ghost" href={`/universities?region=${encodeURIComponent(u.region)}`}>{u.region} 다른 대학</Link>
      </p>
      <aside className="notice info small page-note">
        <p>출처: 교육부 대학알리미 공시(공공데이터포털), {idx.sources.admission.title}, {idx.sources.enrolled.title}, {idx.sources.dropout.title} · 받은 시각 {fmtDateTime(idx.sources.admission.fetchedAt)}</p>
        <p>학과 행을 더해 대학 단위로 다시 계산했습니다. 등록금·장학금·취업률은 아직 넣지 않았으니 대학알리미에서 확인하세요.</p>
      </aside>
      <div dangerouslySetInnerHTML={{ __html: correctionFormHtml('univ', u.name, u.code, `${siteConfig.siteUrl}/universities/${u.code}`) }} />
    </div>
  );
}
