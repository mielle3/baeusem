import { AreaSelect } from './AreaSelect';
import type { AreaEntry } from '@/lib/data/catalog';

/** 직업기술 학원 이름에 자주 들어가는 직종 (공개 자료 이름에서 확인한 것만) */
const TRADES = ['전기', '용접', '중장비', '자동차', '건축', '소방', '컴퓨터', '회계', '디자인', '미용', '요리', '제과', '바리스타', '간호'];

/** 직업기술 학원 찾기 틀 (GET /search?area=&q=&realm=vocational) */
export function VocSearchForm({ areas }: { areas: AreaEntry[] }) {
  return (
    <form method="get" action="/search" className="filter-bar voc-bar" role="search" aria-label="직업기술 학원 찾기">
      <div className="field"><label htmlFor="voc-area">지역</label><AreaSelect areas={areas} id="voc-area" /></div>
      <div className="field"><label htmlFor="voc-q">직종</label>
        <select id="voc-q" name="q" defaultValue=""><option value="">전체</option>{TRADES.map((t) => <option key={t} value={t}>{t}</option>)}</select>
      </div>
      <input type="hidden" name="realm" value="vocational" />
      <input type="hidden" name="view" value="list" />
      <button className="btn primary fb-go" type="submit">찾기</button>
    </form>
  );
}
