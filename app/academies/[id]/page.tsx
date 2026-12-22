import { REALM_LABEL, realmGroupOf } from '@/lib/data/realms';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { academyMeta, nearSchoolsHtml } from '@/lib/academy-page.mjs';
import { getRegionStats } from '@/lib/data/regions-repo';
import { getRegionSchools } from '@/lib/data/schools-repo';
import { academySubjects, getAcademy, getCatalog, zoneAcademies } from '@/lib/data/repo';
import { FEE_MIN_ACADEMIES, quantile, subjectStats } from '@/lib/data/regions';
import { academyDong } from '@/lib/data/query';
import { officeShort } from '@/lib/data/offices';
import { GRADE_LABEL, fmtDate, fmtDateTime, subjectNote } from '@/lib/labels';
import { hourlyTuition, periodLabel, won } from '@/lib/fees/calc';
import { CompareButton } from '@/components/CompareButton';
import { BackLink } from '@/components/BackLink';
import { CorrectionForm } from '@/components/CorrectionForm';
import { unlocatedNote } from '@/lib/geo';
import { siteConfig } from '@/lib/config';
import { EntityPhoto } from '@/components/EntityPhoto';
import { academyImage } from '@/lib/images';
import type { FeeObservation } from '@/lib/data/types';

type P = Promise<{ id: string }>;

/** 교습비 밖의 비용 합계: 기타경비 합계가 있으면 그 값, 없으면 항목 합 */
function extrasTotal(f: FeeObservation): number {
  const t = f.components.find((x) => x.type === 'other_total');
  if (t?.amount) return t.amount;
  return f.components.reduce((s, x) => s + (x.includedIn ? 0 : x.amount ?? 0), 0);
}

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const a = await getAcademy((await params).id);
  if (!a) return { title: '학원을 찾을 수 없음' };
  // 서버(functions/academies/[id].ts)가 그린 제목·설명과 같은 문장 — 검색 노출
  return academyMeta(a);
}

export default async function AcademyPage({ params }: { params: P }) {
  const { id } = await params;
  const a = await getAcademy(id);
  if (!a) notFound();
  const ds = getCatalog();
  const subjects = academySubjects(a);
  const fullAddr = [a.address.road, a.address.detail].filter(Boolean).join(' ');
  // 같은 동네·같은 과목 학원과 비교 (지역별 현황과 같은 계산: 학원마다 그 과목 과정 금액의 가운데 값 → 학원들 사이 분포, 30곳 이상만)
  const zoneList = a.zone ? await zoneAcademies(`${a.sourceOffice}|${a.zone}`) : [];
  const dong = academyDong(a);
  const dongList = dong ? zoneList.filter((x) => academyDong(x) === dong) : [];
  const zoneStats = new Map(subjectStats(zoneList).map((x) => [x.subject, x]));
  const dongStats = new Map(subjectStats(dongList).map((x) => [x.subject, x]));
  const mine = [...new Set(a.courses.map((c) => c.subject).filter((x): x is NonNullable<typeof x> => !!x))].map((subject) => {
    const amts = a.courses.filter((c) => c.subject === subject && c.fee.amount != null && c.fee.amount > 0).map((c) => c.fee.amount!).sort((x, y) => x - y);
    return { subject, own: amts.length ? quantile(amts, 0.5) : null, zone: zoneStats.get(subject)?.fee ?? null, dong: dongStats.get(subject)?.fee ?? null };
  }).filter((x) => x.own != null && (x.zone || x.dong));
  // 금액이 없는 곳: 같은 시·군·구 교습소 중간값을 참고로 (이 곳이 가르치는 과목만)
  const nearRef = a.courses.length === 0 ? subjects.map((subject) => ({ subject, f: zoneStats.get(subject as never)?.fee ?? null })).filter((x) => x.f).map((x) => ({ subject: x.subject, p50: x.f!.p50, n: x.f!.academies })).slice(0, 2) : [];
  // 가까운 학교: 서버 화면(functions/academies/[id].ts)과 같은 HTML (lib/academy-page.mjs nearSchoolsHtml)
  const regionId = getRegionStats()?.regions.find((r) => r.office === a.sourceOffice && r.zone === a.zone)?.id ?? null;
  const nearSchools = regionId ? nearSchoolsHtml(a, regionId, await getRegionSchools(regionId)) : '';
  const where = (v: number, f: { p25: number; p75: number }) => (v < f.p25 ? '범위보다 낮음' : v > f.p75 ? '범위보다 높음' : '범위 안');
  return (
    <div className="wrap stack">
      <p className="small"><BackLink href={a.zone ? `/search?area=${encodeURIComponent(`${a.sourceOffice}|${a.zone}`)}&view=list` : '/search'} label="학원 목록" /></p>
      <header className="card stack">
        <div>
          <div className="row">
            <span className="tag">{a.kind}</span>
            <span className={a.status === '개원' ? 'tag ok' : 'tag warn'}>{a.status === '개원' ? '✓' : '!'} 자료상 {a.status ?? '상태 미확인'}</span>
            {a.missingSince && <span className="tag warn">! {fmtDate(a.missingSince)} 수집부터 공개 자료에서 확인되지 않음 (폐원 확인 아님)</span>}
            {ds.meta.sampleOnly && <span className="tag warn">! 개발용 표본</span>}
          </div>
          <h1>{a.name}</h1>
          <p className="sub">{fullAddr || '주소 미확인'} · {a.officeName} {a.zone}</p>
          <p>과목: {subjects.join(', ') || '미확인'} {a.courses[0] && subjectNote(a.courses[0].subjectStatus) && <span className="sub small">({subjectNote(a.courses[0].subjectStatus)})</span>}</p>
        </div>
        <div className="row">
          <CompareButton academyId={a.id} name={a.name} courseId={a.courses[0]?.id ?? null} />
          <Link className="btn sm my" href={`/my?tab=consult&academy=${encodeURIComponent(a.id)}`}>상담 내용 기록하기</Link>
        </div>
      </header>
      <EntityPhoto img={academyImage(a.id)} />

      {a.courses.length === 0 ? (
        <section aria-labelledby="fees" className="stack">
          <hgroup>
            <h2 id="fees">교습비는 상담 때 확인해 주세요</h2>
            <p className="sub">
              {a.kind === '학원' ? '교육청에 공개된 자료에서 이 학원의 과정별 교습비를 찾지 못했습니다.' : `공개 자료에 이 교습소의 과정별 금액이 없습니다${a.feeDisclosedFlag === 'Y' ? ' (교습비 공개 표시는 ‘Y’이나 금액 항목이 비어 있음)' : ''}.`}
              {' '}학원과 교습소는 교습비를 게시해야 하므로 방문·전화로 확인할 수 있습니다.
            </p>
            {nearRef.length > 0 && (
              <p>참고로 {officeShort(a.sourceOffice)} {a.zone}에서 금액이 공개된 학원·교습소의 신고 교습비 중간값은 {nearRef.map((x) => <span key={x.subject}><strong className="num">{x.subject} {won(x.p50)}</strong> ({x.n}곳) </span>)}입니다.</p>
            )}
          </hgroup>
          <div className="ask-list">
            <h3>상담 때 물어볼 것</h3>
            <ol>
              <li>과목·학년별 교습비와 그 금액의 기간 (1개월인지 4주인지)</li>
              <li>주 몇 회, 한 번에 몇 분 수업인지 (시간당 금액을 비교할 수 있습니다)</li>
              <li>교재비·차량비·모의고사비 등 교습비 밖의 비용</li>
              <li>그만둘 때 환불 기준이 학원법 시행령의 반환 기준을 따르는지</li>
            </ol>
            <p className="row">
              <Link className="btn sm my" href={`/my?tab=consult&academy=${encodeURIComponent(a.id)}`}>들은 금액 기록하기</Link>
              <Link className="btn sm" href="/guides/refund-rules">환불 기준 보기</Link>
              <Link className="btn sm" href="/guides/per-hour">시간당 교습비 계산법</Link>
            </p>
          </div>
        </section>
      ) : (
      <section aria-labelledby="fees" className="stack">
        <h2 id="fees">과정별 교습비</h2>
        {a.feeSource ? (
          <p className="notice">
            {a.feeSource.label}{a.feeSource.asOf ? `(기준일 ${fmtDate(a.feeSource.asOf)})` : ''}에 실린 신고 금액입니다. <strong>그 뒤 바뀌었을 수 있으니</strong> 상담 때 지금 금액과 교재비 등 추가 비용을 확인해 주세요.
          </p>
        ) : (
          <p className="notice">
            공개 자료에는 <strong>교습비가 적용되는 기간(1개월·4주 등)과 수업 시간, 교재비·차량비 같은 추가 비용이 없습니다.</strong> 아래 금액만으로 총비용을 판단하지 말고 상담 때 확인해 주세요.
          </p>
        )}
          <div className="table-wrap" tabIndex={0} role="region" aria-label="표">
            <table>
              <caption className="sr-only">{a.name} 과정별 교습비</caption>
              <thead>
                <tr><th scope="col">과정명 (원문)</th><th scope="col">학년대<span className="sub small"> (과정명 추정)</span></th><th scope="col" className="n">신고 교습비</th><th scope="col">적용 기간</th><th scope="col" className="n">시간당</th>{a.feeSource && <th scope="col" className="n">추가 비용</th>}</tr>
              </thead>
              <tbody>
                {a.courses.map((c) => (
                  <tr key={c.id}>
                    <th scope="row">{c.rawName}</th>
                    <td>{c.gradeBand ? GRADE_LABEL[c.gradeBand] : <span className="sub">미표기</span>}</td>
                    <td className="n">{c.fee.amountStatus === 'zero_needs_check' ? '0원 표기·확인 필요' : won(c.fee.amount)}</td>
                    <td>{periodLabel(c.fee.period)}</td>
                    <td className="n">{hourlyTuition(c.fee.amount, c.fee.totalMinutes) != null ? won(hourlyTuition(c.fee.amount, c.fee.totalMinutes)) : <span className="sub">계산 불가</span>}</td>
                    {a.feeSource && <td className="n">{extrasTotal(c.fee) ? won(extrasTotal(c.fee)) : <span className="sub">없음</span>}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        <p className="src">시간당 교습비는 같은 기간의 총교습시간이 있을 때만 계산합니다.{a.feeSource ? ' 추가 비용은 교육청 파일의 모의고사비·재료비·급식비·기숙사비·차량비·피복비(기타경비 합계)입니다.' : ' 이 자료에는 총교습시간이 없습니다.'} 상담 기록에 시간을 입력하면 내 견적 기준으로 계산됩니다.</p>
      </section>

      )}
      {a.courses.length > 0 && (
      <section aria-labelledby="near" className="stack">
        <h2 id="near">같은 동네 학원과 비교</h2>
        {mine.length === 0 ? (
          <p className="sub">비교할 수 없습니다. 이 학원의 공개 금액이 없거나, 같은 동네에 같은 과목으로 금액이 공개된 학원이 {FEE_MIN_ACADEMIES}곳보다 적습니다.</p>
        ) : (
          <>
            <div className="table-wrap" tabIndex={0} role="region" aria-label="같은 동네 학원과 교습비 비교 표">
              <table>
                <caption className="sr-only">{a.name}과 같은 동네·같은 과목 학원의 신고 교습비 비교</caption>
                <thead>
                  <tr><th scope="col">과목</th><th scope="col" className="n">이 학원</th><th scope="col">비교 범위</th><th scope="col" className="n">중간 50% 범위</th><th scope="col" className="n">중간값</th><th scope="col" className="n">비교 학원</th><th scope="col">이 학원 위치</th></tr>
                </thead>
                <tbody>
                  {mine.flatMap((m) => [m.dong && ['dong', `${dong}`, m.dong] as const, m.zone && ['zone', `${officeShort(a.sourceOffice)} ${a.zone}`, m.zone] as const].filter(Boolean).map((r, i) => {
                    const [k, label, f] = r as readonly [string, string, { academies: number; p25: number; p50: number; p75: number }];
                    return (
                      <tr key={`${m.subject}-${k}`}>
                        {i === 0 ? <th scope="row">{m.subject}</th> : <th scope="row" className="sub">〃</th>}
                        <td className="n num strong-num">{won(m.own)}</td>
                        <td>{label}</td>
                        <td className="n num">{won(f.p25)} ~ {won(f.p75)}</td>
                        <td className="n num">{won(f.p50)}</td>
                        <td className="n num">{f.academies.toLocaleString('ko-KR')}곳</td>
                        <td><span className={where(m.own!, f) === '범위 안' ? 'tag' : 'tag info'}>{where(m.own!, f)}</span></td>
                      </tr>
                    );
                  }))}
                </tbody>
              </table>
            </div>
            <p className="src">‘이 학원’은 이 과목 과정 금액의 가운데 값입니다. 비교 범위는 같은 과목 금액이 공개된 학원마다 가운데 값을 하나씩 뽑아 계산했습니다({FEE_MIN_ACADEMIES}곳 이상일 때만 표시). 과정마다 적용 기간과 수업 시간이 다르고 교습소는 그 정보가 공개 자료에 없어, 범위 밖이라고 비싸거나 싸다고 단정할 수 없습니다. 비교 상대는 사이트가 고른 것이 아니라 같은 동네 공개 자료 전체입니다.</p>
          </>
        )}
      </section>
      )}

      <section aria-labelledby="info" className="stack">
        <h2 id="info">등록 정보</h2>
        <div className="card">
          <dl className="grid g3">
            <div><dt className="sub small">학원/교습소 구분</dt><dd>{a.kind}</dd></div>
            <div><dt className="sub small">분야</dt><dd>{REALM_LABEL[realmGroupOf(a.realm)]}{a.realm ? <span className="sub small"> (교육청 분류: {a.realm})</span> : null}</dd></div>
            <div><dt className="sub small">교습 분야</dt><dd>{a.realm ?? '미확인'}</dd></div>
            <div><dt className="sub small">정원 합계 (공개 자료 기준)</dt><dd>{a.capacityTotal ? `${a.capacityTotal}명` : '미표기'}</dd></div>
            <div><dt className="sub small">설립일</dt><dd>{fmtDate(a.establishedOn)}</dd></div>
            <div><dt className="sub small">공개 전화번호</dt><dd>{a.phone ? <a href={`tel:${a.phone.replace(/[^0-9]/g, '')}`}>{a.phone}</a> : '미공개'}</dd></div>
            <div><dt className="sub small">위치</dt><dd>
              {unlocatedNote(a) && <><span className="tag nomap">{unlocatedNote(a)!.label}</span> <span className="small sub">{unlocatedNote(a)!.why} 정확한 위치를 아시면 아래 ‘정보가 다르면 알려 주세요’로 알려 주세요.</span><br /></>}
              {a.address.road && <a href={`https://map.naver.com/p/search/${encodeURIComponent(a.address.road)}`} target="_blank" rel="noopener noreferrer">지도에서 보기 (네이버 지도, 새 창)</a>}
            </dd></div>
          </dl>
        </div>
      </section>

      {nearSchools && <section aria-labelledby="near-sch-h" dangerouslySetInnerHTML={{ __html: nearSchools }} />}

      {/* 후기는 운영 체계를 갖춘 뒤에만 보여 준다 (빈 ‘수집 전’ 칸은 두지 않음) */}
      {siteConfig.reviewsEnabled && (
      <section aria-labelledby="reviews" className="stack">
        <h2 id="reviews">수강 후기</h2>
        <div className="card">
          <p><Link href="/review-policy">후기 운영 기준</Link></p>
        </div>
      </section>
      )}

      <section aria-labelledby="src" className="stack">
        <h2 id="src">출처와 기준일</h2>
        <div className="card stack">
          <p className="src">
            출처: {ds.meta.source} · 학원지정번호 {a.sourceId} · 자료 등록일 {fmtDate(a.sourceAsOf)} · 수집 {fmtDateTime(a.fetchedAt)}
          </p>
          {a.feeSource && (
            <p className="src">과정별 교습비: <a href={a.feeSource.url} target="_blank" rel="noopener noreferrer">{a.feeSource.label}</a> {a.feeSource.asOf ? `(기준일 ${fmtDate(a.feeSource.asOf)}) ` : ''} · 학원명과 주소로 맞춰 붙였습니다.</p>
          )}
          {a.courses.some((c) => c.fee.raw) && (
            <details><summary>교습비 원문 보기</summary><p className="src">{a.courses.map((c) => c.fee.raw).join(', ')}</p></details>
          )}
          <CorrectionForm academyId={a.id} academyName={a.name} contactEmail={siteConfig.contactEmail} initialField={a.location ? '교습비' : '주소·전화'} />
        </div>
      </section>
    </div>
  );
}
