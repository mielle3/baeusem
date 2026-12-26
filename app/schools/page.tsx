import Link from 'next/link';
import type { Metadata } from 'next';
import { SectionTabs } from '@/components/SectionTabs';
import { getSchoolBreaks, getSchoolIndex } from '@/lib/data/schools-repo';
import { OFFICES } from '@/lib/data/offices';
import { BreakCell } from '@/components/BreakCell';
import { MoreLink, shownCount } from '@/components/MoreLink';
import { fmtDateTime } from '@/lib/labels';
import { euro } from '@/lib/josa';
import { SCHOOL_KINDS, SchoolSearchForm } from '@/components/SchoolSearchForm';

export const metadata: Metadata = {
  title: '학교 찾기 · 전국 초·중·고 급식·방학 일정·개교기념일·주소',
  description: '전국 초등학교·중학교·고등학교의 주소, 전화, 설립일, 개교기념일, 홈페이지, 방학·시험 일정, 점심 급식과 그 동네 학년별 학원비(교습소 신고 교습비)를 학교 이름으로 찾아볼 수 있습니다.',
};

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
const TEST: Record<(typeof SCHOOL_KINDS)[number], (k: string) => boolean> = {
  초등학교: (k) => /초등/.test(k), 중학교: (k) => /중학/.test(k), 고등학교: (k) => /고등/.test(k), '그 밖의 학교': (k) => !/초등|중학|고등/.test(k),
};
const KINDS = SCHOOL_KINDS.map((k) => [k, TEST[k]] as const);

/** 학교 이름 찾기: 이름을 넣었을 때만 전국 목록(data/schools-index.json)을 받는다 */
const pct = (a: number, b: number) => `${Math.round((a / b) * 100)}%`;

export default async function SchoolsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = one(sp.q).trim();
  const kind = KINDS.find(([k]) => k === one(sp.kind));
  const idx = q ? await getSchoolIndex() : null;
  // 낱말마다 학교 이름이나 지역 이름(예: 서울 송파구)에 들어 있으면 찾는다: '송파구 중학교', '가락 고등학교'
  const words = q.split(/\s+/).filter(Boolean);
  const list = idx ? idx.rows.filter((r) => words.every((w) => r[1].includes(w) || r[3].includes(w)) && (!kind || kind[1](r[2]))) : [];
  const shown = shownCount(sp, list.length);
  const breaks = await getSchoolBreaks();
  const brkRows = breaks ? OFFICES.filter((o) => breaks.offices[o.code]) : [];
  const nationRows = breaks?.nation
    ? (([['초등', '초등학교'], ['중학', '중학교'], ['고등', '고등학교']] as const).flatMap(([k, label]) => (breaks.nation[k] ? [[k, label, breaks.nation[k]!] as const] : [])))
    : [];
  return (
    <div className="wrap search-page">
      <header className="page-head">
        <SectionTabs section="student" current="/schools" />
        <h1>학교 찾기</h1>
        <p className="sub">전국 초·중·고의 주소, 개교기념일, 홈페이지, 다가오는 방학·시험 일정, 이번 주 점심 급식과 그 동네 학년별 학원비를 학교나 지역 이름으로 찾아볼 수 있습니다.</p>
      </header>
      <SchoolSearchForm kind={kind?.[0]} q={q} />
      {!q ? (
        <div className="empty"><p><strong>학교 이름을 넣어 찾아 주세요.</strong></p><p className="sub">동네 학교 목록은 <Link href="/regions">지역별 현황</Link>의 시·군·구 화면 아래에 있습니다.</p></div>
      ) : !idx ? (
        <div className="empty"><p><strong>학교 자료를 받지 못했습니다.</strong></p></div>
      ) : (
        <>
          <div className="search-meta"><p className="small sub">{euro(`‘${q}’`)} 찾은 {kind ? kind[0] : '학교'} <strong className="num">{list.length.toLocaleString('ko-KR')}</strong>곳 · 나이스 학교기본정보({fmtDateTime(idx.fetchedAt)} 받음)</p></div>
          {list.length === 0 ? (
            <div className="empty"><p><strong>{euro(`‘${q}’`)} 찾은 학교가 없습니다.</strong></p><Link className="btn" href="/schools">다시 찾기</Link></div>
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
      {brkRows.length > 0 && (
        <section className="band" aria-labelledby="brk-h">
          <header className="sec-head"><div><h2 id="brk-h">겨울방학 시작일 (시도별)</h2><p className="sub small">학교마다 나이스 학사일정에 올린 ‘겨울방학’ 첫날을 모아, 가장 많은 날을 굵게 보였습니다. 방학식 날은 넣지 않았습니다.</p></div></header>
          <div className="table-wrap" tabIndex={0} role="region" aria-label="시도별 겨울방학 시작일 표">
            <table>
              <thead><tr><th scope="col">시도</th><th scope="col">초등학교</th><th scope="col">중학교</th><th scope="col">고등학교</th></tr></thead>
              <tbody>
                {brkRows.map((o) => (
                  <tr key={o.code}><th scope="row">{o.short}</th>{(['초등', '중학', '고등'] as const).map((k) => <td key={k}><BreakCell b={breaks!.offices[o.code]![k]} /></td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="page-note">나이스 학사일정({fmtDateTime(breaks!.at)} 받음)에서 겨울방학이 적힌 학교만 셌습니다. 학교마다 다르니 정확한 날은 학교 쪽에서 확인해 주세요.</p>
        </section>
      )}
      {nationRows.length > 0 && (
        <section className="band" aria-labelledby="brk-open-h">
          <header className="sec-head"><div><h2 id="brk-open-h">겨울방학이 끝나는 때 (전국)</h2><p className="sub small">겨울방학이 2월 중순을 넘겨 이어지면 학년말까지 한 번에 쉬는 학교로, 그 전에 끝나면 중간에 개학하는 학교로 셌습니다. 개학일은 학사일정에 ‘개학’이 적힌 학교만 모았습니다.</p></div></header>
          <div className="table-wrap" tabIndex={0} role="region" aria-labelledby="brk-open-h">
            <table>
              <thead><tr><th scope="col">학교급</th><th scope="col">학년말까지 쉼</th><th scope="col">중간에 개학</th><th scope="col">개학일</th></tr></thead>
              <tbody>
                {nationRows.map(([k, label, n]) => (
                  <tr key={k}>
                    <th scope="row">{label}</th>
                    <td><strong className="num">{pct(n.long, n.n)}</strong><span className="small sub brk-range">{n.long.toLocaleString('ko-KR')}곳</span></td>
                    <td><strong className="num">{pct(n.n - n.long, n.n)}</strong><span className="small sub brk-range">{(n.n - n.long).toLocaleString('ko-KR')}곳</span></td>
                    <td><BreakCell b={n.open ?? undefined} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="page-note">나이스 학사일정({fmtDateTime(breaks!.at)} 받음) 기준입니다.</p>
        </section>
      )}
    </div>
  );
}
