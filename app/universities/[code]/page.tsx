import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getUnivDepts, getUnivGallery, getUnivHistory, getUnivIndex, getUnivScholarship } from '@/lib/data/universities-repo';
import { JOONGANG_2026 } from '@/lib/data/univ-rankings';
import { byNumber, setUnivMainRegions, similarUnivs, univLabel, type SortDir, type UnivDept } from '@/lib/data/universities';
import { SortTh } from '@/components/SortTh';
import { EntityPhoto } from '@/components/EntityPhoto';
import { PhotoGallery } from '@/components/PhotoGallery';
import type { EntityImage } from '@/lib/images';
import { univImage } from '@/lib/images';
import { fmtDateTime } from '@/lib/labels';
import { univSentences } from '@/lib/univ-text';
import { correctionFormHtml } from '@/lib/correction.mjs';
import { siteConfig } from '@/lib/config';
import { euro } from '@/lib/josa';

type P = Promise<{ code: string }>;
type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
const n = (v: number | null | undefined) => (v == null ? '—' : v.toLocaleString('ko-KR'));
const p = (v: number | null | undefined) => (v == null ? '—' : `${v}%`);
const c = (v: number | null | undefined) => (v == null ? '—' : `${v} : 1`);
/** 원 → 억 원(소수 한 자리) */
const eok = (v: number | null | undefined) => (v == null ? '—' : `${(v / 1e8).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}억 원`);

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const code = (await params).code;
  const ix = await getUnivIndex();
  if (ix) setUnivMainRegions(ix.schools);
  const u = ix?.schools.find((x) => x.code === code);
  if (!u) return { title: '대학을 찾을 수 없음', robots: { index: false, follow: false } };
  // 공시되지 않은 수치는 적지 않는다
  const figs = [u.admission?.fillRate != null && `신입생 충원율 ${p(u.admission.fillRate)}`, u.admission?.competition != null && `경쟁률 ${c(u.admission.competition)}`, u.dropout?.rate != null && `중도탈락률 ${p(u.dropout.rate)}`].filter(Boolean);
  return {
    title: `${univLabel(u)}: 신입생 충원율·경쟁률·중도탈락률`,
    description: `${univLabel(u)}(${u.region}·${u.founder})${figs.length ? `의 ${figs.join(', ')}.` : ' 정보.'} 학과별 수치와 연도별 추이 (대학알리미 공시).`,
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

/** 머리 수치 한 칸. 공시되지 않은 학교는 빈 기호 대신 그렇다고 적는다 */
function Figure({ name, year, v, unit, note }: { name: string; year?: number | null; v?: number | null; unit: string; note: string }) {
  if (v == null) return <div><dt>{name}</dt><dd className="num">—</dd><dd className="fnote">공시된 수치 없음</dd></div>;
  return <div><dt>{name}{year ? ` (${year})` : ''}</dt><dd className="num">{n(v)}<small>{unit}</small></dd><dd className="fnote">{note}</dd></div>;
}

export default async function UniversityPage({ params, searchParams }: { params: P; searchParams: SP }) {
  const code = (await params).code;
  const sp = await searchParams;
  const idx = await getUnivIndex();
  if (idx) setUnivMainRegions(idx.schools);
  const u = idx?.schools.find((x) => x.code === code);
  if (!idx || !u) notFound();
  const depts = (await getUnivDepts(code)) ?? [];
  const schFile = await getUnivScholarship();
  const sch = schFile?.schools[u.name] ?? null;
  const perStudent = sch && u.enrolled?.total ? Math.round(sch.total / u.enrolled.total / 1e4) : null;
  const rank = JOONGANG_2026.rows.find((r) => r.code === code) ?? null;
  // 사진 모음(위키미디어 공용 분류). 본교가 아닌 캠퍼스는 학교 전체 분류라 다른 캠퍼스 사진일 수 있어 그렇게 적는다
  const galFile = await getUnivGallery();
  const galEntry = galFile?.items[galFile.codes[code] ?? ''];
  const gal = galEntry?.photos ?? [];
  // 사진을 어디서 골랐는지: 학교 분류와 이름 검색 중 쓴 것만 적는다
  const galFrom = [galEntry?.category && `분류 「${galEntry.category}」`, galEntry?.search && `이름 ${galEntry.search.split(' · ').map(t => `「${t}」`).join(', ')} 검색`].filter(Boolean).join(', ');
  const main = !u.campus || u.campus === '본교';
  // 머리 그림: 받아 둔 대표 사진 → (본교만) 사진 모음 첫 장 → 로고
  const reg = univImage(code);
  const galHead: EntityImage | null = main && gal[0] ? { src: gal[0].w > 960 ? gal[0].thumb.replace('/500px-', '/960px-') : gal[0].full, kind: 'photo', alt: `${u.name} 사진`, credit: gal[0].credit, license: gal[0].license, sourceUrl: gal[0].page, via: '위키미디어 공용' } : null;
  const head: EntityImage | null = (reg?.kind === 'photo' ? reg : null) ?? galHead ?? reg;
  const galItems = gal.filter((p) => p.page !== head?.sourceUrl).map((p, k) => ({ thumb: p.thumb, full: p.full, alt: `${u.name} 사진 ${k + 1}`, title: p.title, credit: p.credit, license: p.license, page: p.page }));
  const histFile = await getUnivHistory();
  const hist = histFile?.schools[code] ?? null;
  // 연혁 줄: 개교 → 이름 바뀐 해 (위키데이터에 적힌 것만)
  const histRows = hist ? [...(hist.founded ? [{ year: hist.founded, text: '개교' }] : []), ...hist.names.map((x) => ({ year: x.from, text: `${euro(x.name)} 이름` }))].sort((a, b) => a.year - b.year) : [];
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
  const similar = similarUnivs(u, idx.schools);
  const maxComp = Math.max(1, ...trend.map((t) => t.competition ?? 0));
  return (
    <div className="wrap search-page univ-page">
      <header className={head ? 'page-head has-photo' : 'page-head'}>
        <div>
        <p className="kicker"><Link href="/universities">대학 정보</Link> · {u.region}</p>
        <h1>{univLabel(u)}</h1>
        <p className="sub">{u.region} · {u.capital} · {u.founder} · {u.type}{u.status === '신설' ? ' · 신설' : ''}</p>
        <div className="region-lead">{univSentences(u, idx.schools, depts).map((t) => <p key={t}>{t}</p>)}</div>
        <ul className="ulinks" aria-label="바로 가기">
          {hist?.homepage && <li><a href={hist.homepage} target="_blank" rel="noopener noreferrer"><span className="ul-ic" data-ul="home" />학교 홈페이지</a></li>}
          <li><a href="https://www.academyinfo.go.kr" target="_blank" rel="noopener noreferrer"><span className="ul-ic" data-ul="chart" />대학알리미 공시</a></li>
          <li><a href="https://www.adiga.kr" target="_blank" rel="noopener noreferrer"><span className="ul-ic" data-ul="cap" />어디가 입시 정보</a></li>
          <li><a href={`https://map.naver.com/p/search/${encodeURIComponent(u.name)}`} target="_blank" rel="noopener noreferrer"><span className="ul-ic" data-ul="pin" />지도에서 보기</a></li>
        </ul>
        </div>
        <EntityPhoto img={head} />
      </header>
      <dl className="figures">
        <Figure name="신입생 충원율" year={u.admission?.year} v={u.admission?.fillRate} unit="%" note={`모집 ${n(u.admission?.recruit)} · 입학 ${n(u.admission?.entrants)}`} />
        <Figure name="경쟁률" year={u.admission?.year} v={u.admission?.competition} unit=" : 1" note={`지원자 ${n(u.admission?.applicants)}명`} />
        <Figure name="중도탈락률" year={u.dropout?.baseYear} v={u.dropout?.rate} unit="%" note={`재적 ${n(u.dropout?.enrolled)} · 탈락 ${n(u.dropout?.count)}`} />
        <Figure name="재학생 규모" year={u.enrolled?.year} v={u.enrolled?.total} unit="명" note={`학과 ${u.departments}개`} />
      </dl>
      <p className="ref-note">신입생 충원율과 경쟁률은 정원 내 모집 기준입니다. 재학생 규모에는 휴학생도 들어 있습니다.</p>

      {hist && (histRows.length > 0 || hist.prev.length > 0 || hist.homepage) && (
        <section className="band" aria-labelledby="hist-h">
          <header className="sec-head"><div><h2 id="hist-h">연혁</h2><p className="sub small">위키데이터에 적힌 개교 연도·이름 변화 (자세한 연혁은 학교 홈페이지)</p></div></header>
          {histRows.length > 0 && (
            <div className="table-wrap sch-table" tabIndex={0} role="region" aria-label="연혁 표">
              <table>
                <tbody>
                  {histRows.map((r) => <tr key={`${r.year}-${r.text}`}><th scope="row" className="num">{r.year}년</th><td>{r.text}</td></tr>)}
                </tbody>
              </table>
            </div>
          )}
          {hist.prev.length > 0 && <p className="page-note">전신: {hist.prev.join(', ')}</p>}
          {hist.homepage && <p className="row go-row"><a className="btn" data-ic="home" href={hist.homepage} target="_blank" rel="noopener noreferrer">학교 홈페이지에서 연혁 보기</a></p>}
        </section>
      )}

      {galItems.length > 0 && (
        <section className="band" aria-labelledby="gal-h">
          <header className="sec-head"><div><h2 id="gal-h">캠퍼스 사진 ({galItems.length}장)</h2><p className="sub small">{main ? '눌러서 크게 보기' : '학교 전체 사진이라 다른 캠퍼스 사진이 섞여 있을 수 있습니다. 눌러서 크게 볼 수 있습니다.'}</p></div></header>
          <PhotoGallery items={galItems} via="위키미디어 공용" />
          <p className="page-note">사진: 위키미디어 공용 {galFrom}에서 자유 이용 허락 사진만 골랐습니다. 저작자와 이용 허락은 사진을 누르면 나옵니다.</p>
        </section>
      )}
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

      {(sch || rank) && (
        <section className="band" aria-labelledby="extra-h">
          <header className="sec-head"><div><h2 id="extra-h">{[sch ? '장학금' : null, rank ? '언론사 평가' : null].filter(Boolean).join('과 ')}</h2>{sch && <p className="sub small">{schFile!.year}년 한 해 동안 학생에게 준 장학금 (대학알리미 공시, 한국장학재단 집계)</p>}</div></header>
          {sch && (
            <div className="table-wrap sch-table" tabIndex={0} role="region" aria-label="장학금 표">
              <table>
                <tbody>
                  <tr><th scope="row">장학금 총액</th><td className="n num">{eok(sch.total)}</td></tr>
                  <tr><th scope="row">교내 장학금 (학교가 준 것)</th><td className="n num">{eok(sch.inside)}</td></tr>
                  <tr><th scope="row">교외 장학금 (국가장학금 등)</th><td className="n num">{eok(sch.outside)}</td></tr>
                  <tr><th scope="row">그중 국가장학금</th><td className="n num">{eok(sch.national)}</td></tr>
                  {perStudent != null && <tr><th scope="row">재적 학생 1인당</th><td className="n num">약 {perStudent.toLocaleString('ko-KR')}만 원</td></tr>}
                </tbody>
              </table>
            </div>
          )}
          {perStudent != null && <p className="sub small">1인당은 장학금 총액({schFile!.year}년)을 재적 학생 {n(u.enrolled?.total)}명({u.enrolled?.year}년 공시)으로 나눈 배우셈 계산입니다. 연도가 달라 대략값입니다.</p>}
          {rank && (
            <p className="page-note">
              <Link href="/universities/joongang-2026">{JOONGANG_2026.title}</Link>에서 <strong>{rank.rank}위</strong>{rank.prev != null ? ` (전년 ${rank.prev}위)` : ''}, {rank.score}점({JOONGANG_2026.maxScore}점 만점)입니다. 순위는 {JOONGANG_2026.publisher}가 매긴 것이며 배우셈은 옮겨 적기만 합니다.
            </p>
          )}
        </section>
      )}

      {similar.length > 0 && (
        <section className="band" aria-labelledby="sim-h">
          <header className="sec-head"><div><h2 id="sim-h">비슷한 대학과 견주기</h2><p className="sub small">같은 {u.type} 가운데 재학생 수가 가까운 순(같은 시도를 앞에) · 신입생 {u.admission?.year ?? ''}학년도 정원 내</p></div></header>
          <div className="table-wrap" tabIndex={0} role="region" aria-label="비슷한 대학 표">
            <table>
              <thead><tr><th scope="col">대학</th><th scope="col">지역</th><th scope="col" className="n">재학생</th><th scope="col" className="n">충원율</th><th scope="col" className="n">경쟁률</th><th scope="col" className="n">중도탈락률</th></tr></thead>
              <tbody>
                {[u, ...similar].map((x) => (
                  <tr key={x.code} className={x.code === code ? 'me' : undefined}>
                    <th scope="row">{x.code === code ? <>{univLabel(x)} <span className="sub">(이 학교)</span></> : <Link href={`/universities/${x.code}`}>{univLabel(x)}</Link>}</th>
                    <td>{x.region}</td>
                    <td className="n">{n(x.enrolled?.total)}명</td>
                    <td className="n">{x.admission?.fillRate ?? '—'}%</td>
                    <td className="n">{x.admission?.competition ?? '—'} : 1</td>
                    <td className="n">{x.dropout?.rate ?? '—'}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {depts.length > 0 && (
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
      )}

      <p className="row go-row">
        <Link className="btn ghost" href={`/universities?region=${encodeURIComponent(u.region)}`}>{u.region} 다른 대학</Link>
      </p>
      <aside className="notice info small page-note">
        <p>출처: 교육부 대학알리미 공시(공공데이터포털), {idx.sources.admission.title}, {idx.sources.enrolled.title}, {idx.sources.dropout.title} · 받은 시각 {fmtDateTime(idx.sources.admission.fetchedAt)}</p>
        <p>학과 행을 더해 대학 단위로 다시 계산했습니다.{sch ? ` 장학금: ${schFile!.source.title}(공공데이터포털, 받은 시각 ${fmtDateTime(schFile!.source.fetchedAt)}). 이 집계에 따로 없는 캠퍼스는 싣지 않습니다.` : ''}{hist ? ` 연혁: 위키데이터 ${hist.item}(받은 시각 ${fmtDateTime(histFile!.fetchedAt)}).` : ''} 등록금·취업률은 아직 넣지 않았으니 대학알리미에서 확인하세요.</p>
      </aside>
      <div dangerouslySetInnerHTML={{ __html: correctionFormHtml('univ', u.name, u.code, `${siteConfig.siteUrl}/universities/${u.code}`) }} />
    </div>
  );
}
