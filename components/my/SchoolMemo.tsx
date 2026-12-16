'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { updateMy } from './store';
import { newId, type MyData, type SchoolYear } from '@/lib/my/schema';
import { schoolRoadmap, schoolYearOf } from '@/lib/my/school';
import { fmtDate } from '@/lib/labels';

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const EMPTY = { classNo: '', number: '', teacher: '', care: '', afterSchool: '', memo: '', univ: '', major: '', studentNo: '', advisor: '', club: '', credits: '', courses: '' };

/** 학년도별 학교생활: 초1~고3은 반·번호·담임·돌봄·방과후, 대학 1~4학년은 학교·학과·학번·지도교수·동아리·학점·수강 과목 */
export function SchoolLife({ data }: { data: MyData }) {
  const child = data.child;
  const now = schoolYearOf(new Date());
  const school = schoolRoadmap(child?.birthYear ?? 2018, child?.gradeOffset ?? 0);
  const last = school.at(-1)!.schoolYear;
  const years = [
    ...school.map((g) => ({ year: g.schoolYear, label: g.label, college: false })),
    ...[1, 2, 3, 4].map((n) => ({ year: last + n, label: `대학 ${n}학년`, college: true })),
  ];
  const defaultYear = years.find((y) => y.year === now)?.year ?? (now < years[0]!.year ? years[0]!.year : years.at(-1)!.year);
  const [sel, setSel] = useState(defaultYear);
  const [msg, setMsg] = useState('');
  if (!child) return <p className="sub">먼저 위에서 아이 정보(별명·출생연도)를 입력해 주세요.</p>;
  const cur = years.find((y) => y.year === sel)!;
  const rec: SchoolYear = { year: sel, ...EMPTY, ...(data.school.find((s) => s.year === sel) ?? {}) };

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const next: SchoolYear = { year: sel, ...EMPTY };
    for (const k of Object.keys(EMPTY) as (keyof typeof EMPTY)[]) next[k] = str(f, k);
    updateMy((d) => ({ ...d, school: [...d.school.filter((s) => s.year !== sel), next].sort((a, b) => a.year - b.year) }));
    setMsg(`${sel}학년도 (${cur.label}) 저장했습니다.`);
  }
  const filled = data.school.filter((s) => Object.entries(s).some(([k, v]) => k !== 'year' && v));
  const F = (name: keyof typeof EMPTY, label: string, ph = '', wide = false) => (
    <div className={wide ? 'field grow' : 'field'} style={wide ? { gridColumn: '1 / -1' } : undefined}>
      <label htmlFor={`sy-${name}`}>{label}</label>
      {wide ? <textarea id={`sy-${name}`} name={name} defaultValue={rec[name]} placeholder={ph} maxLength={name === 'courses' ? 1000 : name === 'afterSchool' ? 500 : 2000} />
        : <input id={`sy-${name}`} name={name} defaultValue={rec[name]} placeholder={ph} maxLength={120} />}
    </div>
  );

  return (
    <div className="stack">
      <div className="card stack">
        <h3>학년도 선택</h3>
        <div className="year-chips" role="group" aria-label="학년도">
          {years.map((y) => {
            const has = data.school.some((s) => s.year === y.year);
            return (
              <button key={y.year} type="button" className="pchip" aria-pressed={y.year === sel} onClick={() => { setSel(y.year); setMsg(''); }}>
                <span className="num">{y.year}</span> {y.label}{has ? ' ✓' : ''}{y.year === now ? ' · 올해' : ''}
              </button>
            );
          })}
        </div>
      </div>

      <form key={sel} className="card stack" onSubmit={save}>
        <hgroup>
          <h3>{sel}학년도 · {cur.label}</h3>
          <p className="small sub">이 기기에 저장되며, 구글 드라이브를 선택한 경우 본인 드라이브에도 저장됩니다. 학교명과 실명은 입력하지 않아도 됩니다. 여러 사람이 쓰는 기기라면 사용 후 ‘설정·백업’에서 삭제해 주세요.</p>
        </hgroup>
        {cur.college ? (
          <div className="fields">
            {F('univ', '학교', '예: ○○대학교')}
            {F('major', '학과·전공', '예: 경영학과')}
            {F('studentNo', '학번', '예: 26학번')}
            {F('advisor', '지도교수', '호칭만 입력해도 됩니다')}
            {F('club', '동아리·활동', '예: 봉사 동아리')}
            {F('credits', '학점·이수 학점', '예: 1학기 3.8 / 18학점')}
            {F('courses', '수강 과목', '한 줄에 한 과목씩. 예: 경영학원론(월3·수3)', true)}
            {F('memo', '메모', '장학금, 휴학·복학, 교환학생 계획 등', true)}
          </div>
        ) : (
          <div className="fields">
            {F('classNo', '반', '예: 3반')}
            {F('number', '번호', '예: 12번')}
            {F('teacher', '담임 선생님', '호칭만 입력해도 됩니다')}
            {F('care', '돌봄교실', '예: 돌봄 2반 · 방과 후 ~17:00')}
            {F('afterSchool', '방과후 수업', '예: 로봇과학(화), 컴퓨터(목)', true)}
            {F('memo', '메모', '준비물 규칙, 상담 주간, 친한 친구, 알림장 앱 등', true)}
          </div>
        )}
        <div className="row">
          <button className="btn my" type="submit">저장</button>
          <Link className="small" href="/my?tab=classes">방과후·돌봄 시간은 ‘수업·시간표’ 탭에서 추가하면 주간 시간표에 표시됩니다.</Link>
        </div>
        <p role="status" className="small">{msg}</p>
      </form>

      {filled.length > 0 && (
        <section className="card stack" aria-labelledby="sy-sum">
          <h3 id="sy-sum">기록한 학년도</h3>
          <div className="table-wrap" tabIndex={0} role="region" aria-label="학년도별 학교생활 표">
            <table>
              <thead><tr><th scope="col">학년도</th><th scope="col">학년</th><th scope="col">반·번호 / 학교·학과</th><th scope="col">담임 / 지도교수</th><th scope="col">돌봄·방과후 / 학점</th></tr></thead>
              <tbody>
                {filled.map((s) => {
                  const y = years.find((x) => x.year === s.year);
                  return (
                    <tr key={s.year}>
                      <th scope="row" className="num">{s.year}</th>
                      <td>{y?.label ?? '—'}</td>
                      <td>{y?.college ? [s.univ, s.major, s.studentNo].filter(Boolean).join(' · ') : [s.classNo, s.number].filter(Boolean).join(' ')}</td>
                      <td>{y?.college ? s.advisor : s.teacher}</td>
                      <td>{y?.college ? s.credits : [s.care, s.afterSchool].filter(Boolean).join(' · ')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

/** 메모장: 제목·내용, 최근 고친 순 */
export function Memos({ data }: { data: MyData }) {
  const [editId, setEditId] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const editing = data.memos.find((m) => m.id === editId) ?? null;
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const title = str(f, 'title').slice(0, 120);
    const body = String(f.get('body') ?? '').slice(0, 20000);
    if (!title && !body.trim()) return;
    const now = new Date().toISOString();
    updateMy((d) => ({
      ...d,
      memos: editing ? d.memos.map((m) => (m.id === editing.id ? { ...m, title: title || '제목 없음', body, updatedAt: now } : m)) : [{ id: newId(), title: title || '제목 없음', body, updatedAt: now }, ...d.memos],
    }));
    setEditId(null);
    e.currentTarget.reset();
  }
  const list = [...data.memos].filter((m) => !q || m.title.includes(q) || m.body.includes(q)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <div className="stack">
      <form key={editId ?? 'new'} className="card stack" onSubmit={save}>
        <h3>{editing ? '메모 수정' : '새 메모'}</h3>
        <div className="field"><label htmlFor="m-title">제목</label><input id="m-title" name="title" maxLength={120} defaultValue={editing?.title ?? ''} placeholder="예: 학교 준비물, 학원 상담 질문, 체험학습 일정" /></div>
        <div className="field"><label htmlFor="m-body">내용</label><textarea id="m-body" name="body" rows={6} maxLength={20000} defaultValue={editing?.body ?? ''} /></div>
        <div className="row"><button className="btn my" type="submit">{editing ? '저장' : '추가'}</button>{editing && <button type="button" className="btn ghost" onClick={() => setEditId(null)}>취소</button>}</div>
      </form>
      <div className="row between">
        <h3>메모 {data.memos.length}개</h3>
        {data.memos.length > 3 && <input aria-label="메모 검색" placeholder="메모 검색" value={q} onChange={(e) => setQ(e.target.value)} className="memo-search" />}
      </div>
      {list.length === 0 ? <p className="sub small">{q ? '찾는 메모가 없습니다.' : '아직 메모가 없습니다.'}</p> : (
        <ul className="memo-list">
          {list.map((m) => (
            <li key={m.id} className="card">
              <div className="row between"><strong>{m.title}</strong><span className="small sub">{fmtDate(m.updatedAt.slice(0, 10))}</span></div>
              {m.body && <p className="memo-body">{m.body}</p>}
              <div className="row">
                <button className="btn sm" type="button" onClick={() => { setEditId(m.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>수정</button>
                <button className="btn sm danger" type="button" onClick={() => confirm(`‘${m.title}’ 메모를 삭제할까요?`) && updateMy((d) => ({ ...d, memos: d.memos.filter((x) => x.id !== m.id) }))}>삭제</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
