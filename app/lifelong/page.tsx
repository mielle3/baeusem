import Link from 'next/link';
import { AutoSelect } from '@/components/AutoSelect';
import { MoreLink, shownCount } from '@/components/MoreLink';

import { SectionTabs } from '@/components/SectionTabs';
import type { Metadata } from 'next';
import { getProgramCatalog, searchPrograms } from '@/lib/data/lifelong-repo';
import { AUDIENCES, AUDIENCE_LABEL, FIELDS, FIELD_LABEL } from '@/lib/data/lifelong';
import { ProgramCard } from '@/components/ProgramCard';
import { fmtDate, fmtDateTime } from '@/lib/labels';

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  return { title: '평생교육 강좌 찾기', description: '지자체·평생학습관·도서관·복지관 등 공공기관이 운영하는 평생교육 강좌를 지역과 분야, 무료 여부로 찾을 수 있습니다.' };
}

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
const n = (v: number | undefined) => (v ?? 0).toLocaleString('ko-KR');

/** 첫 화면 섞기: 시·도끼리 돌아가며, 같은 시·도 안에서는 기관끼리 돌아가며 (한 지역·한 기관 쏠림 방지) */
function roundRobin<T>(list: T[], key: (x: T) => string): T[] {
  const groups = new Map<string, T[]>();
  for (const x of list) { const k = key(x); (groups.get(k) ?? groups.set(k, []).get(k)!).push(x); }
  const qs = [...groups.values()];
  const out: T[] = [];
  for (let i = 0; out.length < list.length; i++) for (const g of qs) if (g[i]) out.push(g[i]!);
  return out;
}
function interleaveByOrg<T extends { org: string | null; provider: string | null; region?: string | null }>(list: T[]): T[] {
  const byRegion = new Map<string, T[]>();
  for (const x of list) { const k = x.region ?? ''; (byRegion.get(k) ?? byRegion.set(k, []).get(k)!).push(x); }
  const mixed = [...byRegion.values()].map((g) => roundRobin(g, (x) => x.org ?? x.provider ?? ''));
  const out: T[] = [];
  for (let i = 0; out.length < list.length; i++) for (const g of mixed) if (g[i]) out.push(g[i]!);
  return out;
}

export default async function LifelongPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = {
    region: one(sp.region),
    zone: one(sp.zone),
    audience: one(sp.audience),
    field: one(sp.field),
    q: one(sp.q),
    free: one(sp.free) === '1',
    online: (['online', 'offline'].includes(one(sp.online)) ? one(sp.online) : '') as 'online' | 'offline' | '',
    past: one(sp.past) === '1',
  };
  const cat = getProgramCatalog();
  const found = await searchPrograms(q);
  const { total, needRegion, zones } = found;
  // 조건 없이 들어왔을 때는 한 기관 강좌가 첫 화면을 다 차지하지 않게, 기관마다 돌아가며 섞는다 (전체 개수는 같음)
  const noFilter = !q.region && !q.q;
  const results = noFilter ? interleaveByOrg(found.results) : found.results;
  return (
    <div className="wrap search-page">
      <header className="page-head">
        <SectionTabs section="general" current="/lifelong" />
        <h1>평생교육 강좌 찾기</h1>
        <p className="sub">지역과 교육기관을 선택해 지자체·도서관·평생학습관 강좌를 검색할 수 있습니다.</p>
      </header>
      {!cat ? (
        <div className="empty"><p><strong>강좌 자료가 아직 없습니다.</strong></p><p className="sub small">운영자가 <code>npm run data:ingest-lifelong</code>으로 받으면 나타납니다.</p></div>
      ) : (
        <>
          <form method="get" className="filter-bar lifelong-bar" role="search" aria-label="강좌 조건">
            <div className="field"><label htmlFor="region">지역</label>
              <AutoSelect id="region" name="region" defaultValue={q.region} resetName="zone"><option value="">전국</option>{cat.regions.map((r) => <option key={r.region} value={r.region}>{r.region} ({n(q.past ? r.count : r.current)})</option>)}</AutoSelect>
            </div>
            <div className="field"><label htmlFor="zone">세부지역</label>
              <AutoSelect id="zone" name="zone" defaultValue={zones.some(([z]) => z === q.zone) ? q.zone : ''} disabled={!q.region}><option value="">{q.region ? '시·군·구 전체' : '시·군·구'}</option>{zones.map(([z, c]) => <option key={z} value={z}>{z} ({n(c)})</option>)}</AutoSelect>
            </div>
            <div className="field"><label htmlFor="audience">교육 대상</label>
              <select id="audience" name="audience" defaultValue={q.audience}><option value="">전체</option>{AUDIENCES.map((a) => <option key={a} value={a}>{AUDIENCE_LABEL[a]}</option>)}</select>
            </div>
            <div className="field"><label htmlFor="field">분야</label>
              <select id="field" name="field" defaultValue={q.field}><option value="">전체</option>{FIELDS.map((f) => <option key={f} value={f}>{FIELD_LABEL[f]}</option>)}</select>
            </div>
            <div className="field"><label htmlFor="online">방식</label>
              <select id="online" name="online" defaultValue={q.online}><option value="">전체</option><option value="offline">방문 수업</option><option value="online">온라인</option></select>
            </div>
            <div className="field grow"><label htmlFor="q">강좌명·기관명·지역명</label><input id="q" name="q" defaultValue={q.q} placeholder="예: 스마트폰, 한글, 요가, 배곧" /></div>
            <div className="field checks-inline">
              <label><input type="checkbox" name="free" value="1" defaultChecked={q.free} /> 무료만</label>
              <label><input type="checkbox" name="past" value="1" defaultChecked={q.past} /> 종료된 강좌 포함</label>
            </div>
            <button className="btn primary fb-go" type="submit">검색</button>
          </form>
          <div className="search-meta">
            <p className="small sub">
              조건에 맞는 강좌 <strong className="num">{n(total)}</strong>개
              {' · '}{q.past ? '종료된 강좌 포함' : '접수 중·진행 중·개강 예정 강좌'} · 정렬: 접수 중, 진행 중, 개강 예정 순
            </p>
            {(q.audience || q.field) && (
              <p className="small sub">
                분류 기준: {q.audience ? <>교육 대상은 공개 자료의 ‘교육대상구분’ 값으로 나눴습니다{q.audience === 'senior' ? ' (강좌명에 어르신·시니어·실버·노인이 있는 강좌 포함)' : ''}. </> : null}
                {q.field ? <>분야는 강좌명·내용의 단어로 배우셈이 분류했습니다. </> : null}
                실제 수강 대상은 기관에 확인해 주세요.
              </p>
            )}
          </div>
          {needRegion ? (
            <div className="empty"><p><strong>종료된 강좌는 지역을 선택한 경우에만 볼 수 있습니다.</strong></p><p className="sub small">전국 {n(cat.figures.total)}개를 한 번에 보여 드리기엔 많습니다.</p></div>
          ) : results.length === 0 ? (
            <div className="empty">
              <p><strong>조건에 맞는 강좌가 없습니다.</strong></p>
              <p className="sub small">대상·분야 조건을 해제하거나 ‘종료된 강좌 포함’을 선택해 보세요. 지자체가 자료를 공개하지 않은 지역은 결과가 없을 수 있습니다.</p>
              <Link className="btn" href="/lifelong">조건 초기화</Link>
            </div>
          ) : (
            <><h2 className="sr-only">강좌 목록</h2><p className="small sub list-note">분야는 강좌명으로 자동 분류했습니다.</p><ol className="alist grid-list">{results.slice(0, shownCount(sp, results.length)).map((p) => <li key={p.id}><ProgramCard p={p} /></li>)}</ol><MoreLink path="/lifelong" sp={sp} shown={shownCount(sp, results.length)} available={results.length} total={total} unit="개" /></>
          )}
          <aside className="notice info small page-note">
            <p>출처: <a href={cat.meta.page} target="_blank" rel="noopener noreferrer">{cat.meta.source}</a> · 받은 시각 {fmtDateTime(cat.meta.fetchedAt)} · 전체 {n(cat.meta.sourceTotal)}건 (강좌별 자료 기준일 {fmtDate(cat.figures.referenceRange[0])} ~ {fmtDate(cat.figures.referenceRange[1])})</p>
            <p>‘누가 듣나요’와 ‘분야’는 강좌의 대상·이름 글자로 나눈 추정값입니다. 수강 전 운영기관에 꼭 확인해 주세요.</p>
          </aside>
        </>
      )}
    </div>
  );
}
