import Link from 'next/link';
import { AutoSelect } from '@/components/AutoSelect';
import { MoreLink, shownCount } from '@/components/MoreLink';

import { SectionTabs } from '@/components/SectionTabs';
import type { Metadata } from 'next';
import { searchInstitutions } from '@/lib/data/lifelong-repo';
import { REGION_ORDER } from '@/lib/data/lifelong';
import { KIND_LABEL, type InstitutionKind } from '@/lib/data/sources-lifelong';
import { InstitutionCard } from '@/components/InstitutionCard';
import { fmtDate } from '@/lib/labels';

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  return { title: '평생교육 기관 찾기: 노인대학·평생학습관·대학 평생교육원', description: '노인대학, 평생학습관, 대학 평생교육원, 도서관, 박물관·미술관 등 평생교육 기관을 지역별로 찾을 수 있습니다.' };
}

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
const n = (v: number | undefined) => (v ?? 0).toLocaleString('ko-KR');

/** 위쪽에 먼저 보이는 종류 (나머지는 ‘그 밖의 기관’) */
const MAIN: InstitutionKind[] = ['senior_college', 'senior_center', 'lifelong_center', 'university', 'library', 'literacy', 'disability', 'youth', 'museum', 'online', 'credit_bank'];
const MORE: InstitutionKind[] = ['civic', 'media', 'workplace', 'hrd', 'school'];

export default async function InstitutionsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = { kind: one(sp.kind), region: one(sp.region), zone: one(sp.zone), q: one(sp.q) };
  const { set, results, total, zones } = await searchInstitutions(q);
  const href = (kind: string) => `/institutions?${new URLSearchParams(Object.entries({ ...q, kind }).filter(([, v]) => v))}`;
  const cov = q.kind ? set?.coverage[q.kind as InstitutionKind] : undefined;
  return (
    <div className="wrap search-page">
      <header className="page-head">
        <SectionTabs section="general" current="/institutions" />
        <h1>교육기관 찾기</h1>
        <p className="sub">노인대학, 도서관, 평생학습관, 대학 평생교육원 등을 종류와 지역으로 검색할 수 있습니다. 강좌 일정은 <Link href="/lifelong">강좌 검색</Link>에서 확인하세요.</p>
      </header>
      {!set ? (
        <div className="empty"><p><strong>기관 자료가 아직 없습니다.</strong></p></div>
      ) : (
        <>
          <nav className="kind-keys" aria-label="기관 종류">
            <Link href={href('')} className="kind-key" aria-current={!q.kind ? 'page' : undefined}><span>전체</span><span className="num">{n(set.institutions.length)}</span></Link>
            {MAIN.map((k) => (
              <Link key={k} href={href(k)} className="kind-key" aria-current={q.kind === k ? 'page' : undefined}><span>{KIND_LABEL[k]}</span><span className="num">{n(set.counts[k])}</span></Link>
            ))}
          </nav>
          <p className="small sub more-kinds">그 밖의 기관: {MORE.map((k, i) => <span key={k}>{i > 0 && ' · '}<Link href={href(k)} aria-current={q.kind === k ? 'page' : undefined}>{KIND_LABEL[k]} {n(set.counts[k])}</Link></span>)}</p>

          {cov && (
            <p className="notice kind-note">
              <strong>{KIND_LABEL[q.kind as InstitutionKind]}은 전국 통합 자료가 없어</strong> 지자체가 공개한 파일만 모았습니다. 지금 들어 있는 지역: <strong>{cov.join(', ')}</strong>. 다른 지역은 시·군·구청 노인복지 담당 부서나 대한노인회 지회에 문의해 주세요.
            </p>
          )}

          <form method="get" className="filter-bar inst-bar" role="search" aria-label="기관 조건">
            <input type="hidden" name="kind" value={q.kind} />
            <div className="field"><label htmlFor="region">지역</label>
              <AutoSelect id="region" name="region" defaultValue={q.region} resetName="zone"><option value="">전국</option>{REGION_ORDER.filter((r) => r !== '온라인·주소 없음').map((r) => <option key={r} value={r}>{r}</option>)}</AutoSelect>
            </div>
            <div className="field"><label htmlFor="zone">세부지역</label>
              <AutoSelect id="zone" name="zone" defaultValue={zones.some(([z]) => z === q.zone) ? q.zone : ''} disabled={!q.region}><option value="">{q.region ? '시·군·구 전체' : '시·도 먼저'}</option>{zones.map(([z, c]) => <option key={z} value={z}>{z} ({n(c)})</option>)}</AutoSelect>
            </div>
            <div className="field grow"><label htmlFor="q">이름·주소</label><input id="q" name="q" defaultValue={q.q} placeholder="예: 복지관, 해운대, 평생교육원" /></div>
            <button className="btn primary fb-go" type="submit">찾기</button>
          </form>
          <div className="search-meta"><p className="small sub">조건에 맞는 곳 <strong className="num">{n(total)}</strong>곳 · 지역·이름순</p></div>
          {results.length === 0 ? (
            <div className="empty"><p><strong>조건에 맞는 기관이 없습니다.</strong></p><Link className="btn" href="/institutions">조건 초기화</Link></div>
          ) : (
            <><h2 className="sr-only">교육기관 목록</h2><ol className="alist grid-list">{results.slice(0, shownCount(sp, results.length)).map((x) => <li key={x.id}><InstitutionCard x={x} /></li>)}</ol><MoreLink path="/institutions" sp={sp} shown={shownCount(sp, results.length)} available={results.length} total={total} unit="곳" /></>
          )}
          <details className="notice info small page-note">
            <summary>출처 {set.sources.length}개 보기</summary>
            <ul>
              {set.sources.map((s) => (
                <li key={s.pk}><a href={s.page} target="_blank" rel="noopener noreferrer">{s.title}</a> · {s.scope === 'national' ? '전국' : s.region} · {n(s.kept)}곳 반영 · 포털 수정일 {fmtDate(s.portalUpdated)}</li>
              ))}
            </ul>
            <p>한국교육개발원 목록은 2025년 평생교육통계조사 기준이며, 언론기관 부설·원격 형태에는 문화센터와 온라인 교육업체가 많이 포함됩니다. 문해교육기관 목록은 2022년, 학점은행제 교육기관 목록은 2021년 자료라 지금과 다를 수 있습니다. 문을 닫았다고 적힌 도서관은 뺐습니다.</p>
          </details>
        </>
      )}
    </div>
  );
}
