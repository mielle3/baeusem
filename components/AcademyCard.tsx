import { REALM_LABEL, realmGroupOf } from '@/lib/data/realms';
import Link from 'next/link';
import type { Academy } from '@/lib/data/types';
import { academySubjects } from '@/lib/data/query';
import { won } from '@/lib/fees/calc';
import { officeShort } from '@/lib/data/offices';
import { fmtKm, precisionNote, unlocatedNote } from '@/lib/geo';
import { CompareButton } from './CompareButton';

/** prefer: 검색 조건(과목·학년대). 맞는 과정을 먼저 보이고, 비교 담기도 그 과정으로 담는다 */
export function AcademyCard({ a, distance, prefer }: { a: Academy; distance?: number | null; prefer?: { subject?: string; grade?: string } }) {
  const subjects = academySubjects(a);
  const priced = a.courses.filter((c) => c.fee.amount != null);
  const score = (c: Academy['courses'][number]) => (prefer?.subject && c.subject === prefer.subject ? 2 : 0) + (prefer?.grade && c.gradeBand === prefer.grade ? 1 : 0) + (c.fee.amount != null ? 0.5 : 0);
  const courses = prefer ? [...a.courses].sort((x, y) => score(y) - score(x)) : a.courses;
  return (
    <article className="acard">
      <header className="acard-head">
        <p className="acard-meta"><span className={`kind ${a.kind === '교습소' ? 'k-g' : 'k-h'}`}>{a.kind}</span><span>{subjects.length ? subjects.join('·') : REALM_LABEL[realmGroupOf(a.realm)]}</span></p>
        <h3><Link href={`/academies/${a.id}`}>{a.name}</Link></h3>
        {(a.status !== '개원' || a.missingSince || unlocatedNote(a)) && (
          <div className="row">
            {a.status !== '개원' && <span className="tag warn">! 자료상 {a.status ?? '상태 미확인'}</span>}
            {a.missingSince && <span className="tag warn">! 최근 수집에서 안 보임</span>}
            {unlocatedNote(a) && <span className="tag nomap" title={unlocatedNote(a)!.why}>{unlocatedNote(a)!.label}</span>}
          </div>
        )}
      </header>
      <div className="acard-dist">
        {distance != null ? (
          <><span className="dist num">{fmtKm(distance)}</span><span className="small sub">직선거리{a.location && precisionNote(a.location.precision) ? ` · ${precisionNote(a.location.precision)}` : ''}</span></>
        ) : null}
      </div>
      <p className="acard-addr">{a.address.road ?? `${officeShort(a.sourceOffice)} ${a.zone} · 주소 미확인`}</p>
      {priced.length > 0 ? (
        <ul className="fee-lines">
          {courses.slice(0, 2).map((c) => (
            <li key={c.id}><span>{c.rawName}</span><span className="dots" aria-hidden /><span className="num">{won(c.fee.amount)}</span></li>
          ))}
          {a.courses.length > 2 && <li className="sub"><span>외 {a.courses.length - 2}개 과정</span></li>}
        </ul>
      ) : (
        <p className="acard-nofee"><span className="nofee-pill">교습비 비공개</span>공개 자료에 금액이 없음</p>
      )}
      <footer className="acard-foot">
        <span className="row">
          <Link className="btn sm" data-ic-end="next" href={`/academies/${a.id}`}>상세</Link>
          <CompareButton academyId={a.id} name={a.name} courseId={courses[0]?.id ?? null} />
        </span>
      </footer>
    </article>
  );
}
