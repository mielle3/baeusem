import Link from 'next/link';
import type { Metadata } from 'next';
import { getSchoolIndex } from '@/lib/data/schools-repo';
import { MoreLink, shownCount } from '@/components/MoreLink';
import { fmtDateTime } from '@/lib/labels';
import { iGa } from '@/lib/josa';

export const metadata: Metadata = {
  title: '학교 찾기 · 전국 초·중·고 주소·개교기념일·홈페이지',
  description: '전국 초등학교·중학교·고등학교의 주소, 전화, 설립일, 개교기념일, 홈페이지와 그 동네 학년별 학원비(교습소 신고 교습비)를 학교 이름으로 찾아볼 수 있습니다.',
};

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
const KINDS: [string, (k: string) => boolean][] = [
  ['초등학교', (k) => /초등/.test(k)], ['중학교', (k) => /중학/.test(k)], ['고등학교', (k) => /고등/.test(k)],
  ['그 밖의 학교', (k) => !/초등|중학|고등/.test(k)],
];

/** 학교 이름 찾기: 이름을 넣었을 때만 전국 목록(data/schools-index.json)을 받는다 */
export default async function SchoolsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = one(sp.q).trim();
  const kind = KINDS.find(([k]) => k === one(sp.kind));
  const idx = q ? await getSchoolIndex() : null;
  const list = idx ? idx.rows.filter((r) => r[1].includes(q) && (!kind || kind[1](r[2]))) : [];
  const shown = shownCount(sp, list.length);
  return (
    <div className="wrap search-page">
      <header className="page-head">
        <p className="kicker">학교 정보</p>
        <h1>학교 찾기</h1>
        <p className="sub">전국 초·중·고의 주소, 설립일, 개교기념일, 홈페이지와 그 동네 학년별 학원비를 학교 이름으로 찾아볼 수 있습니다.</p>
      </header>
      <form method="get" className="filter-bar school-bar" role="search" aria-label="학교 찾기">
        <div className="field"><label htmlFor="kind">학교급</label>
          <select id="kind" name="kind" defaultValue={kind?.[0] ?? ''}><option value="">전체</option>{KINDS.map(([k]) => <option key={k} value={k}>{k}</option>)}</select>
        </div>
        <div className="field"><label htmlFor="q">학교 이름</label><input id="q" name="q" defaultValue={q} placeholder="예: 가락, 서울고" required /></div>
        <button className="btn primary fb-go" type="submit">찾기</button>
      </form>
      {!q ? (
        <div className="empty"><p><strong>학교 이름을 넣어 찾아 주세요</strong></p><p className="sub">동네 학교 목록은 <Link href="/regions">지역별 현황</Link>의 시·군·구 화면 아래에 있습니다.</p></div>
      ) : !idx ? (
        <div className="empty"><p><strong>학교 자료를 받지 못했습니다.</strong></p></div>
      ) : (
        <>
          <div className="search-meta"><p className="small sub">{iGa(`‘${q}’`)} 이름에 든 {kind ? kind[0] : '학교'} <strong className="num">{list.length.toLocaleString('ko-KR')}</strong>곳 · 나이스 학교기본정보({fmtDateTime(idx.fetchedAt)} 받음)</p></div>
          {list.length === 0 ? (
            <div className="empty"><p><strong>이름에 {iGa(`‘${q}’`)} 든 학교가 없습니다.</strong></p><Link className="btn" href="/schools">다시 찾기</Link></div>
          ) : (
            <>
              <div className="table-wrap" tabIndex={0} role="region" aria-label="학교 목록 표">
                <table>
                  <thead><tr><th scope="col">학교</th><th scope="col">학교급</th><th scope="col">지역</th></tr></thead>
                  <tbody>
                    {list.slice(0, shown).map(([code, name, k, where]) => (
                      <tr key={code}><th scope="row"><Link href={`/schools/${code}`}>{name}</Link></th><td>{k}</td><td>{where}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <MoreLink path="/schools" sp={sp} shown={shown} available={list.length} total={list.length} unit="곳" />
            </>
          )}
        </>
      )}
    </div>
  );
}
