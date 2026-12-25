import Link from 'next/link';
import type { Metadata } from 'next';
import { SectionTabs } from '@/components/SectionTabs';
import { getUnivDeptNames, getUnivIndex } from '@/lib/data/universities-repo';
import { UNIV_SORT_DEFAULT_DIR, deptHits, filterUniversities, founderGroup, setUnivMainRegions, typeGroup, univLabel, type SortDir, type UnivSort } from '@/lib/data/universities';
import { SortTh } from '@/components/SortTh';
import { UNIV_REPORTS } from '@/lib/univ-reports';
import { MoreLink, shownCount } from '@/components/MoreLink';
import { fmtDateTime } from '@/lib/labels';

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  return {
    title: '대학 정보: 신입생 충원율·경쟁률·중도탈락률 비교',
    description: '전국 4년제 대학의 신입생 충원율, 경쟁률, 중도탈락률, 재학생 규모를 대학알리미 공시로 비교하고, 해마다 나오는 대학 평가 발표를 한곳에서 찾습니다.',
  };
}

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
const n = (v: number | null | undefined) => (v == null ? '—' : v.toLocaleString('ko-KR'));
/** 표 머리 (누르면 정렬) */
const COLS: [UnivSort, string, string | undefined][] = [['name', '대학', undefined], ['fill', '신입생 충원율', 'n'], ['comp', '경쟁률', 'n'], ['drop', '중도탈락률', 'n'], ['size', '재학생(재적)', 'n']];
const FOUNDERS = ['국공립', '사립', '특별법'];
const TYPES = ['대학교', '교육대학', '원격(사이버·방송통신)', '기타'];

/** 학과 이름으로 찾았을 때 그 대학의 맞는 학과 (셋까지, 나머지는 수) */
function DeptHitLine({ hits }: { hits: string[] }) {
  if (!hits.length) return null;
  return <span className="small u-meta u-hit">학과: {hits.slice(0, 3).join(', ')}{hits.length > 3 ? ` 외 ${hits.length - 3}개` : ''}</span>;
}

export default async function UniversitiesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const idx = await getUnivIndex();
  if (idx) setUnivMainRegions(idx.schools);
  const sort = (COLS.some(([k]) => k === one(sp.sort)) ? one(sp.sort) : 'name') as UnivSort;
  const dir: SortDir = one(sp.dir) === 'asc' || one(sp.dir) === 'desc' ? (one(sp.dir) as SortDir) : UNIV_SORT_DEFAULT_DIR[sort];
  const q = { region: one(sp.region), founder: one(sp.founder), type: one(sp.type), q: one(sp.q), sort, dir };
  // 표 머리 주소: 다른 조건은 그대로, 같은 항목을 다시 누르면 방향만 바꿈
  const sortHref = (k: UnivSort) => {
    const u = new URLSearchParams();
    for (const key of ['region', 'founder', 'type', 'q'] as const) if (q[key]) u.set(key, q[key]);
    const d = k === sort ? (dir === 'asc' ? 'desc' : 'asc') : UNIV_SORT_DEFAULT_DIR[k];
    if (k !== 'name') u.set('sort', k);
    if (d !== UNIV_SORT_DEFAULT_DIR[k]) u.set('dir', d);
    const s = u.toString();
    return `/universities${s ? `?${s}` : ''}`;
  };
  // 검색어가 있을 때만 학과 이름 파일을 받는다 (대학 이름에 없으면 학과 이름에서 찾기)
  const term = q.q?.trim();
  const deptNames = term ? await getUnivDeptNames() : null;
  const list = idx ? filterUniversities(idx.schools, q, deptNames) : [];
  const shown = shownCount(sp, list.length);
  const regions = idx ? [...new Set(idx.schools.map((u) => u.region))].sort((a, b) => a.localeCompare(b, 'ko')) : [];
  const y = idx?.latestYear;
  const drop = idx?.schools.find((u) => u.dropout)?.dropout;
  return (
    <div className="wrap search-page univ-page">
      <header className="page-head">
        <SectionTabs section="student" current="/universities" />
        <h1>대학 정보</h1>
        <p className="sub">전국 4년제 대학 {n(idx?.schools.length)}곳의 신입생 충원율, 경쟁률, 중도탈락률을 대학알리미 공시 기준으로 비교할 수 있습니다.</p>
      </header>
      {!idx ? (
        <div className="empty"><p><strong>대학 자료가 아직 없습니다.</strong></p></div>
      ) : (
        <>
          <form method="get" className="filter-bar univ-bar" role="search" aria-label="대학 조건">
            <div className="field"><label htmlFor="region">지역</label>
              <select id="region" name="region" defaultValue={q.region}><option value="">전국</option>{regions.map((r) => <option key={r} value={r}>{r}</option>)}</select>
            </div>
            <div className="field"><label htmlFor="founder">설립</label>
              <select id="founder" name="founder" defaultValue={q.founder}><option value="">전체</option>{FOUNDERS.map((f) => <option key={f} value={f}>{f}</option>)}</select>
            </div>
            <div className="field"><label htmlFor="type">종류</label>
              <select id="type" name="type" defaultValue={q.type}><option value="">전체</option>{TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select>
            </div>
            <div className="field"><label htmlFor="q">대학·학과 이름</label><input id="q" name="q" defaultValue={q.q} placeholder="예: 부산, 간호학과" /></div>
            <button className="btn primary fb-go" type="submit">찾기</button>
            {/* 정렬은 표 머리를 눌러서 (조건을 바꿔 찾아도 지금 정렬은 유지). 칸 순서(nth-child) 규칙에 걸리지 않게 맨 뒤에 */}
            {sort !== 'name' && <input type="hidden" name="sort" value={sort} />}
            {dir !== UNIV_SORT_DEFAULT_DIR[sort] && <input type="hidden" name="dir" value={dir} />}
          </form>
          <div className="search-meta"><p className="small sub">조건에 맞는 대학 <strong className="num">{n(list.length)}</strong>곳 · 신입생 {y}학년도 · 중도탈락 {drop?.baseYear}년 기준 · 전문대학 제외(별도 공시)</p></div>
          {list.length === 0 ? (
            <div className="empty"><p><strong>조건에 맞는 대학이 없습니다.</strong></p><Link className="btn" href="/universities">조건 초기화</Link></div>
          ) : (
            <>
              <div className="table-wrap univ-table" tabIndex={0} role="region" aria-label="대학 목록 표">
                <table>
                  <thead>
                    <tr>{COLS.map(([k, l, cls]) => <SortTh key={k} label={l} href={sortHref(k)} active={sort === k} dir={dir} className={cls} />)}</tr>
                  </thead>
                  <tbody>
                    {list.slice(0, shown).map((u) => (
                      <tr key={u.code}>
                        <th scope="row">
                          <Link href={`/universities/${u.code}`}>{univLabel(u)}</Link>
                          <span className="small sub u-meta">{u.region} · {founderGroup(u.founder) === '사립' ? '사립' : u.founder} · {typeGroup(u.type) === '대학교' ? '대학교' : u.type}</span>
                          {term && !u.name.includes(term) && <DeptHitLine hits={deptHits(u.code, term, deptNames)} />}
                        </th>
                        <td className="n num">{u.admission?.fillRate == null ? '—' : `${u.admission.fillRate}%`}</td>
                        <td className="n num">{u.admission?.competition == null ? '—' : `${u.admission.competition} : 1`}</td>
                        <td className="n num">{u.dropout?.rate == null ? '—' : `${u.dropout.rate}%`}</td>
                        <td className="n num">{n(u.enrolled?.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <MoreLink path="/universities" sp={sp} shown={shown} available={list.length} total={list.length} unit="곳" />
            </>
          )}

          <section className="band" aria-labelledby="read-u">
            <header className="sec-head"><div><h2 id="read-u">지표 설명</h2></div></header>
            <div className="read-cols">
              <article><h3>신입생 충원율</h3><p>정원 안에서 뽑으려던 인원 중 실제로 입학한 비율입니다. 100%에 가까울수록 정원을 다 채웠다는 뜻입니다. 정원 밖(외국인 등) 입학은 빼고 계산합니다.</p></article>
              <article><h3>경쟁률</h3><p>정원 안 모집인원 1명당 지원자 수입니다. 수시는 한 사람이 여러 곳에 지원하므로, 경쟁률이 높다고 합격이 그만큼 어렵다는 뜻은 아닙니다.</p></article>
              <article><h3>중도탈락률</h3><p>재적 학생 중 자퇴·미등록·미복학 등으로 학교를 떠난 비율입니다. 낮을수록 다니던 학생이 계속 다닌다는 뜻이지만, 반수·편입 등 이유는 여러 가지입니다.</p></article>
            </div>
          </section>

          <section className="band" aria-labelledby="reports-h">
            <header className="sec-head"><div><h2 id="reports-h">대학 평가 발표 자료</h2><p className="sub small">원문 링크 중심 · 언론 순위는 참고 자료로만 · 발표처마다 기준이 다름</p></div></header>
            <div className="rep-list">
              {(['정부·공공', '언론', '해외'] as const).map((k) => (
                <div key={k} className="rep-group">
                  <p className="rep-kind">{k}</p>
                  <ul>
                    {UNIV_REPORTS.filter((r) => r.kind === k).map((r) => (
                      <li key={r.name}>
                        <a className="rep-name" href={r.url} target="_blank" rel="noopener noreferrer">{r.name} <span aria-hidden>↗</span></a>
                        <span className="rep-by">{r.by}</span>
                        <p className="rep-what">{r.what}</p>
                        {r.local && <Link className="rep-local" href={r.local.href}>배우셈 참고 자료 · {r.local.label}</Link>}
                        {r.recent?.map((x) => <a key={x.url} className="rep-recent" href={x.url} target="_blank" rel="noopener noreferrer">최근 · {x.label}</a>)}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <aside className="notice info small page-note">
            <p>출처: 교육부 대학알리미 공시(공공데이터포털), <a href={idx.sources.admission.page} target="_blank" rel="noopener noreferrer">{idx.sources.admission.title}</a>, <a href={idx.sources.enrolled.page} target="_blank" rel="noopener noreferrer">{idx.sources.enrolled.title}</a>, <a href={idx.sources.dropout.page} target="_blank" rel="noopener noreferrer">{idx.sources.dropout.title}</a> · 받은 시각 {fmtDateTime(idx.sources.admission.fetchedAt)}</p>
            <p>학과별 수치를 더해 대학 단위로 다시 계산했습니다(정원 내 기준). 공식 수치는 대학알리미에서 확인하세요.</p>
          </aside>
        </>
      )}
    </div>
  );
}
