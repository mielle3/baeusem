/** 학교 이름 찾기 틀: /schools 화면과 첫 화면이 같이 쓴다 (GET /schools?kind=&q=) */
export const SCHOOL_KINDS = ['초등학교', '중학교', '고등학교', '그 밖의 학교'] as const;

export function SchoolSearchForm({ kind = '', q = '', idp = '' }: { kind?: string; q?: string; idp?: string }) {
  return (
    <form method="get" action="/schools" className="filter-bar school-bar" role="search" aria-label="학교 찾기">
      <div className="field"><label htmlFor={`${idp}kind`}>학교급</label>
        <select id={`${idp}kind`} name="kind" defaultValue={kind}><option value="">전체</option>{SCHOOL_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}</select>
      </div>
      <div className="field"><label htmlFor={`${idp}q`}>학교·지역 이름</label><input id={`${idp}q`} name="q" defaultValue={q} placeholder="예: 가락고, 송파구 중학교" required /></div>
      <button className="btn primary fb-go" type="submit">찾기</button>
    </form>
  );
}
