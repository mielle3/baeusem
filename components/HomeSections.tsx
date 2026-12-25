import Link from 'next/link';
import { areas } from '@/lib/data/repo';
import { getInstitutionSummary, getProgramCatalog } from '@/lib/data/lifelong-repo';
import { OFFICES } from '@/lib/data/offices';
import { SchoolSearchForm } from './SchoolSearchForm';
import { VocSearchForm } from './VocSearchForm';

const n = (v: number) => v.toLocaleString('ko-KR');
const ORDER = OFFICES.map((o) => o.code);

/** 연령별 칸의 지역 고르기 목록 (교육청 차례) */
export const explorerAreas = () => [...areas()].sort((x, y) => ORDER.indexOf(x.office) - ORDER.indexOf(y.office)).map((a) => ({ office: a.office, zones: a.zones.map((z) => z.zone).filter((z) => z !== '구역 미상') }));

/** 학교 찾기: 초·중·고 학교 쪽(/schools/:code)으로 들어가는 길 */
export function SchoolBand() {
  return (
    <section className="band" aria-labelledby="sch-h">
      <header className="sec-head">
        <div><h2 id="sch-h">학교 찾기</h2><p className="sub small">전국 초·중·고의 주소, 개교기념일, 홈페이지, 다가오는 방학·시험 일정, 이번 주 점심 급식과 그 동네 학년별 학원비를 학교나 지역 이름으로 찾아봅니다.</p></div>
      </header>
      <SchoolSearchForm idp="home-" />
    </section>
  );
}

/** 직업기술 학원 찾기 */
export function VocBand({ children }: { children?: React.ReactNode }) {
  return (
    <section className="band" aria-labelledby="voc-h">
      <header className="sec-head">
        <div><h2 id="voc-h">직업기술 학원 찾기</h2><p className="sub small">교육청에 직업기술 분야로 등록된 학원을 지역별로 찾습니다. 직종은 학원 이름으로 찾으니, 없으면 전체로 두고 보세요.</p></div>
      </header>
      <VocSearchForm areas={areas()} />
      {children}
    </section>
  );
}

/** 평생교육: 대표 수치 + 검색 진입 */
export function LifelongBand() {
  const life = getProgramCatalog();
  const inst = getInstitutionSummary();
  return (
    <section className="band on-green" aria-labelledby="ll-h">
      <header className="sec-head">
        <div><h2 id="ll-h">평생교육 강좌 찾기</h2><p className="sub small">지자체·도서관·평생학습관·복지관 같은 공공기관이 여는 강좌와 교육기관을 검색합니다.</p></div>
      </header>
      <div className="ll-row">
        {life && (
          <dl className="ll-figs">
            <div><dt>운영 기간 중인 강좌</dt><dd className="num">{n(life.figures.current)}<small>개</small></dd></div>
            <div><dt>그중 무료 강좌</dt><dd className="num">{n(life.figures.freeCurrent)}<small>개</small></dd></div>
            {inst && <div><dt>교육기관</dt><dd className="num">{n(inst.total)}<small>곳</small></dd></div>}
          </dl>
        )}
        <div className="ll-go">
          <Link className="btn primary" href="/lifelong">평생교육 강좌 검색</Link>
          <Link className="btn" href="/institutions">교육기관 찾기</Link>
          <Link className="btn" href="/open-lectures">대학 공개강의</Link>
        </div>
      </div>
    </section>
  );
}
