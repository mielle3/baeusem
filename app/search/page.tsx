import { REALMS, type RealmGroup } from '@/lib/data/realms';
import Link from 'next/link';
import { SectionTabs, VOC_SEARCH, searchSide } from '@/components/SectionTabs';
import { officeShort } from '@/lib/data/offices';
import { MoreLink, shownCount } from '@/components/MoreLink';

import type { Metadata } from 'next';
import { areas, getCatalog, search } from '@/lib/data/repo';
import { GRADE_LABEL, GRADES, SUBJECTS } from '@/lib/labels';
import { AreaSelect } from '@/components/AreaSelect';
import { NearbyResults } from '@/components/NearbyResults';
import { AcademyCard } from '@/components/AcademyCard';

export const metadata: Metadata = { title: '학원 찾기' };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = { area: one(sp.area), dong: one(sp.dong), subject: one(sp.subject), grade: one(sp.grade), q: one(sp.q), realm: REALMS.some((r) => r.id === one(sp.realm)) ? one(sp.realm) : '', fee: one(sp.fee) === 'disclosed' ? ('disclosed' as const) : ('all' as const) };
  const { results, total, needArea, partial } = await search(q);
  // 위치(좌표)가 확인된 곳이 절반도 안 되면 기본 보기를 목록으로 (전국 수집분은 아직 좌표 변환 전)
  const locatedShare = results.length ? results.filter((a) => a.location).length / results.length : 1;
  const view = one(sp.view) === 'list' || one(sp.view) === 'map' ? (one(sp.view) as 'list' | 'map') : locatedShare < 0.5 ? 'list' : 'map';
  const ds = getCatalog();
  /** 분야만 고른 경우 지역 고르기 화면의 수도 그 분야의 수로 센다 */
  const realm = q.realm as RealmGroup | '';
  const areaCount = (x: (typeof ds.areas)[number]) => (realm ? x.byRealm?.[realm] ?? 0 : x.count);
  const pickAreas = ds.areas.filter((x) => areaCount(x) > 0);
  const realmLabel = REALMS.find((r) => r.id === realm)?.label;
  const keep = (v: 'map' | 'list') => `/search?${new URLSearchParams({ ...Object.fromEntries(Object.entries(q).filter(([, x]) => x && x !== 'all')), view: v })}`;
  return (
    <div className="wrap search-page">
      <header className="page-head">
        <SectionTabs section={searchSide(q.realm)} current={searchSide(q.realm) === 'general' ? VOC_SEARCH : '/search'} />
        <h1>학원 검색</h1>
      </header>
      {/* 조건은 주소에 남아 뒤로 가기·새로고침 후에도 유지된다 */}
      <form method="get" className="filter-bar search-bar" role="search" aria-label="검색 조건">
        <div className="field"><label htmlFor="area">지역</label><AreaSelect areas={areas()} value={q.area} dong={q.dong} /></div>
        <div className="field"><label htmlFor="subject">과목</label>
          <select id="subject" name="subject" defaultValue={q.subject}><option value="">전체</option>{SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}</select>
        </div>
        <div className="field grow"><label htmlFor="q">학원명·지역명</label><input id="q" name="q" defaultValue={q.q} placeholder="예: 수학, 배곧" /></div>
        <input type="hidden" name="view" value={view} />
        <button className="btn primary fb-go" type="submit">검색</button>
        <details className="fb-more" open={!!(q.realm || q.grade || q.fee === 'disclosed') || undefined}>
          <summary>추가 조건{q.realm || q.grade || q.fee === 'disclosed' ? ' (적용 중)' : ''}</summary>
          <div className="fb-more-row">
            <div className="field"><label htmlFor="realm">분야</label>
              <select id="realm" name="realm" defaultValue={q.realm}><option value="">전체</option>{REALMS.map((r) => <option key={r.id} value={r.id}>{r.label} ({r.hint})</option>)}</select>
            </div>
            <div className="field"><label htmlFor="grade">학년대</label>
              <select id="grade" name="grade" defaultValue={q.grade}><option value="">전체</option>{GRADES.map((g) => <option key={g} value={g}>{GRADE_LABEL[g]}</option>)}</select>
            </div>
            <div className="field"><label htmlFor="fee">교습비</label>
              <select id="fee" name="fee" defaultValue={q.fee}><option value="all">전체</option><option value="disclosed">교습비가 공개된 곳(교습소)</option></select>
            </div>
          </div>
        </details>
      </form>
      {!needArea && <div className="search-meta">
        <p className="small sub">조건에 맞는 곳은 <strong className="num">{total.toLocaleString('ko-KR')}</strong>곳입니다.{partial ? ' 검색어가 넓어 일부 지역만 찾았습니다.' : ''} 교습비는 공개된 교습소의 신고 금액이며, 적용 기간(1개월·4주 등)은 공개 자료에 없습니다.{ds.meta.sampleOnly ? ' 현재 개발용 표본입니다.' : ''}</p>
        <nav className="seg" aria-label="보기 방식">
          <Link href={keep('map')} aria-current={view === 'map' ? 'page' : undefined}>지도</Link>
          <Link href={keep('list')} aria-current={view === 'list' ? 'page' : undefined}>목록</Link>
        </nav>
      </div>}
      {needArea ? (
        <div className="empty">
          <p><strong>지역을 골라 주세요.</strong></p>
          <p className="sub small">전국{realmLabel && ` ${realmLabel}`} {pickAreas.reduce((s, x) => s + areaCount(x), 0).toLocaleString('ko-KR')}곳이 있습니다. 시·도를 고르거나 학원명·주소를 넣어 주세요.</p>
          <ul className="area-grid">
            {pickAreas.map((x) => (
              <li key={x.office}>
                <Link href={`/search?${new URLSearchParams(Object.entries({ ...q, fee: q.fee === 'all' ? '' : q.fee, area: x.office, view: 'list' }).filter(([, v]) => v))}`}>
                  <span className="ag-name">{officeShort(x.office)}</span>
                  <span className="ag-n num">{areaCount(x).toLocaleString('ko-KR')}<small>곳</small></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : results.length === 0 ? (
        <div className="empty">
          <p><strong>조건에 맞는 학원이 없습니다.</strong></p>
          <p className="sub small">학년대·교습비 조건을 해제하거나 다른 지역을 선택해 보세요.</p>
          <Link className="btn" href="/search">조건 초기화</Link>
        </div>
      ) : view === 'map' ? (
        <><h2 className="sr-only">검색 결과 지도</h2><NearbyResults academies={results} /></>
      ) : (
        <><h2 className="sr-only">검색 결과</h2><ol className="alist grid-list">{results.slice(0, shownCount(sp, results.length)).map((a) => <li key={a.id}><AcademyCard a={a} prefer={{ subject: q.subject, grade: q.grade }} /></li>)}</ol><MoreLink path="/search" sp={sp} shown={shownCount(sp, results.length)} available={results.length} total={total} unit="곳" /></>
      )}
    </div>
  );
}
