'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { addProfile, clearMy, removeActiveProfile, renameProfile, replaceMy, switchProfile, updateMy, useMy, useProfiles, type ProfileKind } from './store';
import { newId, parseImport, type Consultation, type Enrollment, type MyData } from '@/lib/my/schema';
import { gradeFor, schoolRoadmap, schoolYearOf } from '@/lib/my/school';
import { dayLabel, monthSummary, weekSchedule } from '@/lib/my/summary';
import { hourlyTuition, periodLabel, won } from '@/lib/fees/calc';
import { Memos, SchoolLife } from './SchoolMemo';
import { DriveSync, StorageMode } from './DriveSync';
import { fmtDate } from '@/lib/labels';

const TABS = [
  ['home', '요약'],
  ['classes', '수업·시간표'],
  ['consult', '상담 기록'],
  ['journal', '성장 일기'],
  ['school', '학교생활'],
  ['todo', '할 일'],
  ['memo', '메모장'],
  ['settings', '설정·백업'],
] as const;
type Tab = (typeof TABS)[number][0];

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const numOrNull = (f: FormData, k: string) => {
  const v = str(f, k).replace(/[^0-9]/g, '');
  return v === '' ? null : Number(v);
};
const period = (f: FormData, k: string) => {
  const u = str(f, `${k}Unit`) as Enrollment['feePeriod']['unit'];
  const unit = (['month', 'weeks', 'days', 'session', 'term', 'course', 'unknown'] as const).includes(u as never) ? u : 'unknown';
  const value = unit === 'unknown' || unit === 'course' ? null : (numOrNull(f, `${k}Value`) ?? 1);
  return { unit, value };
};

export function MyApp() {
  const { data, ready, storageOk, loadError } = useMy();
  const profiles = useProfiles();
  const me = profiles.list.find((p) => p.id === profiles.active) ?? profiles.list[0]!;
  const self = me.kind === 'self';
  const sp = useSearchParams();
  const initialTab = (sp.get('tab') as Tab) ?? 'home';
  const [tab, setTab] = useState<Tab>(TABS.some(([t]) => t === initialTab) ? initialTab : 'home');
  const linkedAcademy = sp.get('academy');

  if (!ready) return <p className="sub">기록을 불러오는 중…</p>;
  const isEmpty = !data.enrollments.length && !data.consultations.length && !data.journal.length && !data.todos.length && !(data.memos?.length ?? 0) && !(data.school?.length ?? 0);

  return (
    <div className="stack">
      {!storageOk && <p className="notice" role="alert">이 브라우저에서는 기기 저장을 사용할 수 없습니다(사생활 보호 모드 등). 창을 닫으면 입력한 내용이 사라지므로 ‘설정·백업’에서 파일로 저장해 주세요.</p>}
      {loadError && <p className="notice" role="alert">{loadError} ‘설정·백업’에서 백업 파일을 불러오거나 전체 삭제 후 새로 시작할 수 있습니다.</p>}
      {isEmpty && (
        <section className="first-run" aria-labelledby="first-h">
          <h2 id="first-h">무엇부터 기록할까요?</h2>
          <p className="sub">로그인 없이 이 기기에 저장됩니다. 하나만 넣어도 월 교육비와 시간표가 만들어집니다.</p>
          <div className="first-go">
            <button className="btn primary" onClick={() => setTab('classes')}>다니는 수업 추가</button>
            <button className="btn" onClick={() => setTab('consult')}>상담에서 들은 금액 기록</button>
            {!self && <button className="btn" onClick={() => setTab('school')}>학교생활 입력</button>}
          </div>
        </section>
      )}
      <ProfileBar />
      <ChildHeader key={me.id} data={data} self={self} />
      <div className="tabs" role="tablist" aria-label={`${me.label} 기록`}>
        {TABS.filter(([t]) => !(self && t === 'school')).map(([t, label]) => (
          <button key={t} role="tab" id={`tab-${t}`} aria-selected={tab === t} aria-controls={`panel-${t}`} onClick={() => setTab(t)}>{self && t === 'journal' ? '배움 일기' : label}</button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'home' && <Overview data={data} go={setTab} self={self} />}
        {tab === 'classes' && <Classes data={data} />}
        {tab === 'consult' && <Consults data={data} linkedAcademy={linkedAcademy} />}
        {tab === 'journal' && <Journal data={data} />}
        {tab === 'school' && !self && <SchoolLife data={data} />}
        {tab === 'todo' && <Todos data={data} />}
        {tab === 'memo' && <Memos data={data} />}
        {tab === 'settings' && <Settings data={data} />}
      </div>
      {/* 저장 위치(이 기기·구글 드라이브)는 기록 아래로: 처음엔 기록부터 */}
      <StorageMode />
      <p className="src">기록은 이 기기에 저장되며 배우셈 서버나 분석 도구로 보내지 않습니다. 저장 위치에서 구글 드라이브를 선택하면 본인 드라이브에도 저장됩니다.</p>
    </div>
  );
}

/* ───────── 기록장 고르기 (아이마다 하나 + 나의 배움) ───────── */
function ProfileBar() {
  const profiles = useProfiles();
  const hasSelf = profiles.list.some((p) => p.kind === 'self');
  const add = (kind: ProfileKind) => addProfile(kind, kind === 'self' ? '나' : '');
  return (
    <nav className="profile-bar" aria-label="누구의 기록인지 고르기">
      {profiles.list.map((p) => (
        <button key={p.id} type="button" className={p.kind === 'self' ? 'pchip self' : 'pchip'} aria-pressed={p.id === profiles.active} onClick={() => switchProfile(p.id)}>
          <span aria-hidden>{p.kind === 'self' ? '🌱' : '🧒'}</span> {p.label}
        </button>
      ))}
      <button type="button" className="pchip add" onClick={() => add('child')}>+ 아이 추가</button>
      {!hasSelf && <button type="button" className="pchip add" onClick={() => add('self')}>+ 나의 학습 기록</button>}
    </nav>
  );
}

/** 출생연도로 본 올해 나이에 맞는 이 사이트의 화면 */
function ageLinks(age: number): { label: string; href: string }[] {
  if (age < 6) return [{ label: '유아 대상 공공 강좌', href: '/lifelong?audience=preschool' }, { label: '부모·가족 강좌', href: '/lifelong?audience=parent' }, { label: '유치원·어린이집 안내', href: '/stages#preschool' }];
  if (age < 13) return [{ label: '초등 학원 찾기', href: '/search?grade=elementary' }, { label: '첫 학원 고르기 안내', href: '/guides/first-hagwon-elementary' }, { label: '어린이 공공 강좌', href: '/lifelong?audience=elementary' }];
  if (age < 16) return [{ label: '중등 학원 찾기', href: '/search?grade=middle' }, { label: '중학교 내신 대비 안내', href: '/guides/middle-school-naesin' }, { label: '청소년 공공 강좌', href: '/lifelong?audience=teen' }];
  if (age < 19) return [{ label: '고등 학원 찾기', href: '/search?grade=high' }, { label: '대학 정보 (충원율·경쟁률)', href: '/universities' }, { label: '고등학생 강좌 고르기', href: '/guides/high-school-courses' }, { label: '대학 공개강의', href: '/open-lectures' }];
  if (age < 30) return [{ label: '대학 정보', href: '/universities' }, { label: '대학 공개강의(무료)', href: '/open-lectures' }, { label: '청년·직장인 강좌', href: '/lifelong?audience=young_adult' }, { label: '학점은행제 교육기관', href: '/institutions?kind=credit_bank' }];
  if (age < 50) return [{ label: '성인 강좌', href: '/lifelong?audience=adult' }, { label: '대학 평생교육원', href: '/institutions?kind=university' }, { label: '내일배움카드와 평생교육', href: '/guides/naeil-card-vs-lifelong' }];
  if (age < 65) return [{ label: '직업능력 강좌', href: '/lifelong?field=vocational&audience=adult' }, { label: '평생교육이용권 알아보기', href: '/guides/lifelong-voucher' }, { label: '대학 평생교육원', href: '/institutions?kind=university' }];
  return [{ label: '어르신 강좌', href: '/lifelong?audience=senior' }, { label: '노인대학·노인교실', href: '/institutions?kind=senior_college' }, { label: '노인복지관', href: '/institutions?kind=senior_center' }, { label: '스마트폰·AI 교육 안내', href: '/guides/senior-digital' }];
}

function AgeLinks({ birthYear }: { birthYear: number }) {
  const age = new Date().getFullYear() - birthYear;
  return (
    <section aria-labelledby="age-links" className="card stack">
      <hgroup>
        <h3 id="age-links">현재 연령대 관련 정보</h3>
        <p className="small sub">출생연도로 계산한 올해 나이 {age}세 기준입니다.</p>
      </hgroup>
      <div className="row">{ageLinks(age).map((l) => <Link key={l.href} className="btn sm" href={l.href}>{l.label}</Link>)}</div>
    </section>
  );
}

/* ───────── 프로필 ───────── */
function ChildHeader({ data, self = false }: { data: MyData; self?: boolean }) {
  const [editing, setEditing] = useState(!data.child);
  const sy = schoolYearOf(new Date());
  const activeId = useProfiles().active;
  const [err, setErr] = useState('');
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const birthYear = numOrNull(f, 'birthYear');
    if (!birthYear || birthYear < (self ? 1920 : 1990) || birthYear > new Date().getFullYear()) {
      setErr(`출생연도를 ${self ? 1920 : 1990}~${new Date().getFullYear()} 사이 네 자리로 입력해 주세요.`);
      return;
    }
    setErr('');
    const nickname = str(f, 'nickname').slice(0, 20) || (self ? '나' : '우리 아이');
    updateMy((d) => ({ ...d, child: { nickname, birthYear, gradeOffset: self ? 0 : Number(str(f, 'offset')) || 0 } }));
    renameProfile(activeId, nickname);
    setEditing(false);
  }
  if (editing || !data.child) {
    return (
      <form className="my-head stack" onSubmit={save}>
        <hgroup>
          <h2>{self ? '나의 학습 기록' : '아이 정보'}</h2>
          <p className="sub small">{self ? '보호자 본인의 강좌와 학습 내용을 아이 기록과 따로 기록합니다. 실명은 입력하지 않아도 됩니다.' : '실명과 학교명은 입력하지 않아도 됩니다. 별명과 출생연도로 학년을 계산합니다.'}</p>
        </hgroup>
        <div className="fields">
          <div className="field"><label htmlFor="nickname">별명</label><input id="nickname" name="nickname" maxLength={20} defaultValue={data.child?.nickname ?? ''} placeholder={self ? '예: 나, 엄마, 아빠' : '예: 우리 딸'} /></div>
          <div className="field"><label htmlFor="birthYear">출생연도</label><input id="birthYear" name="birthYear" inputMode="numeric" required defaultValue={data.child?.birthYear ?? ''} placeholder={self ? '예: 1972' : '예: 2019'} /></div>
          {!self && <div className="field">
            <label htmlFor="offset">입학 시기</label>
            <select id="offset" name="offset" defaultValue={String(data.child?.gradeOffset ?? 0)}>
              <option value="0">제 나이에 입학</option><option value="-1">1년 일찍 입학</option><option value="1">1년 늦게 입학(유예)</option>
            </select>
          </div>}
        </div>
        {err && <p className="small form-err" role="alert">{err}</p>}
        <div className="row"><button className="btn my" type="submit">저장</button>{data.child && <button className="btn ghost" type="button" onClick={() => setEditing(false)}>취소</button>}</div>
      </form>
    );
  }
  const g = gradeFor(data.child.birthYear, sy, data.child.gradeOffset);
  const age = new Date().getFullYear() - data.child.birthYear;
  return (
    <div className="my-head row between">
      <div>
        <p className="small sub">{self ? '나의 학습' : `${sy}학년도`}</p>
        <h2>{data.child.nickname} · {self ? `${age}세${age >= 65 ? ' · 어르신' : age >= 50 ? ' · 신중년' : ''}` : g.label}</h2>
      </div>
      <button className="btn sm" type="button" onClick={() => setEditing(true)}>정보 수정</button>
    </div>
  );
}

/* ───────── 한눈에 ───────── */
function Overview({ data, go, self = false }: { data: MyData; go: (t: Tab) => void; self?: boolean }) {
  const month = today().slice(0, 7);
  const s = monthSummary(data.enrollments, month);
  const sy = schoolYearOf(new Date());
  const open = data.todos.filter((t) => !t.done).slice(0, 5);
  return (
    <div className="stack">
      <div className="grid g3">
        <div className="card my-stat">
          <p className="sub small">{month.replace('-', '년 ')}월 {self ? '교육비' : '교육비'} (1개월 단위 입력분)</p>
          <p className="price">{won(s.monthlyTotal)}</p>
          <p className="small sub">수업 {s.monthlyItems.length}개{s.otherPeriodItems.length ? ` · 다른 기간 단위 ${s.otherPeriodItems.length}개 별도` : ''}{s.unknownFeeItems.length ? ` · 금액 미입력 ${s.unknownFeeItems.length}개` : ''}</p>
          <div className="actions"><button className="btn sm" onClick={() => go('classes')}>{self ? '교육비 자세히' : '교육비 자세히'}</button></div>
        </div>
        <div className="card my-stat">
          <p className="sub small">다니는 수업</p>
          <p className="price">{data.enrollments.length}개</p>
          <div className="actions"><button className="btn sm" onClick={() => go('classes')}>시간표 보기</button></div>
        </div>
        <div className="card my-stat">
          <p className="sub small">상담 기록 · {self ? '배움 일기' : '성장 일기'}</p>
          <p className="price">{data.consultations.length} · {data.journal.length}</p>
          <div className="actions"><button className="btn sm" onClick={() => go('consult')}>상담 기록</button><button className="btn sm" onClick={() => go('journal')}>{self ? '배움 일기' : '성장 일기'}</button></div>
        </div>
      </div>

      {data.child && <AgeLinks birthYear={data.child.birthYear} />}
      {data.child && !self && (
        <section aria-labelledby="roadmap" className="card stack">
          <hgroup>
            <h3 id="roadmap">학년도별 로드맵</h3>
            <p className="small sub">출생연도로 계산한 학년입니다. 학년도는 3월에 시작합니다.</p>
          </hgroup>
          <div className="roadmap">
            {schoolRoadmap(data.child.birthYear, data.child.gradeOffset).map((r) => (
              <div key={r.schoolYear} className={r.schoolYear === sy ? 'yr now' : 'yr'} aria-current={r.schoolYear === sy ? 'true' : undefined}>
                <div className="num">{r.schoolYear}</div><div>{r.label}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="open-todo" className="card stack">
        <div className="row between"><h3 id="open-todo">남은 할 일</h3><button className="btn sm" onClick={() => go('todo')}>모두 보기</button></div>
        {open.length === 0 ? <p className="sub small">남은 할 일이 없습니다.</p> : (
          <ul className="checklist">
            {open.map((t) => <li key={t.id}><span aria-hidden>○</span><span>{t.text}{t.due && <span className="sub small"> · {fmtDate(t.due)}</span>}</span></li>)}
          </ul>
        )}
      </section>

      <section aria-labelledby="recent-j" className="card stack">
        <div className="row between"><h3 id="recent-j">{self ? '최근 배움 일기' : '최근 일기'}</h3><button className="btn sm" onClick={() => go('journal')}>쓰기</button></div>
        {data.journal.length === 0 ? <p className="sub small">{self ? '아직 일기가 없습니다. 수업 첫날, 배운 내용, 수료일 등을 기록할 수 있습니다.' : '아직 일기가 없습니다. 상담일, 학원 첫날, 시험일 등을 기록할 수 있습니다.'}</p> : (
          <ul className="timeline">
            {[...data.journal].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3).map((j) => <li key={j.id}><span className="sub small">{fmtDate(j.date)}</span> <strong>{j.title}</strong></li>)}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ───────── 수업·시간표 ───────── */
const PERIOD_OPTIONS: [Enrollment['feePeriod']['unit'], string][] = [['month', '개월'], ['weeks', '주'], ['days', '일'], ['session', '회'], ['term', '학기'], ['course', '전체 과정'], ['unknown', '모름']];

function PeriodInput({ prefix, label, def }: { prefix: string; label: string; def?: Enrollment['feePeriod'] }) {
  return (
    <div className="field">
      <label htmlFor={`${prefix}Value`}>{label}</label>
      <div className="row period-row">
        <input id={`${prefix}Value`} name={`${prefix}Value`} inputMode="numeric" defaultValue={def?.value ?? 1} aria-label={`${label} 숫자`} />
        <select name={`${prefix}Unit`} defaultValue={def?.unit ?? 'month'} aria-label={`${label} 단위`}>
          {PERIOD_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
    </div>
  );
}

function Classes({ data }: { data: MyData }) {
  const [editId, setEditId] = useState<string | null>(null);
  const [sessions, setSessions] = useState<Enrollment['sessions']>([]);
  const editing = data.enrollments.find((e) => e.id === editId) ?? null;
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => setSessions(editing?.sessions ?? []), [editId]); // eslint-disable-line react-hooks/exhaustive-deps

  const week = weekSchedule(data.enrollments);
  const month = today().slice(0, 7);
  const s = monthSummary(data.enrollments, month);

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const item: Enrollment = {
      id: editing?.id ?? newId(),
      academyId: editing?.academyId ?? null,
      name: str(f, 'name').slice(0, 80) || '이름 없는 수업',
      subject: str(f, 'subject').slice(0, 20),
      fee: numOrNull(f, 'fee'),
      feePeriod: period(f, 'fp'),
      extraFees: numOrNull(f, 'extra'),
      startOn: str(f, 'startOn') || null,
      endOn: str(f, 'endOn') || null,
      sessions: sessions.filter((x) => x.start < x.end),
      memo: str(f, 'memo').slice(0, 2000),
    };
    updateMy((d) => ({ ...d, enrollments: editing ? d.enrollments.map((x) => (x.id === item.id ? item : x)) : [...d.enrollments, item] }));
    setEditId(null);
    setSessions([]);
    formRef.current?.reset();
  }

  return (
    <div className="stack">
      <section aria-labelledby="week" className="stack">
        <h3 id="week">주간 시간표</h3>
        <div className="week">
          {week.map((d) => (
            <div className="day" key={d.day}>
              <strong>{dayLabel(d.day)}</strong>
              {d.items.length === 0 && <div className="sub small">—</div>}
              {d.items.map((it, i) => (
                <div key={i} className={it.overlaps ? 'slot overlap' : 'slot'}>
                  <span className="num">{it.start}–{it.end}</span><br />{it.name}{it.overlaps && <><br /><strong>! 시간 겹침</strong></>}
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="cost" className="card stack">
        <hgroup>
          <h3 id="cost">이번 달 교육비</h3>
          <p className="price">{won(s.monthlyTotal)}</p>
          <p className="small sub">1개월 단위로 입력한 수업만 합산했습니다. 4주·회차·학기 단위 수업은 월 단위로 환산하지 않고 아래에 따로 표시합니다.</p>
        </hgroup>
        {s.otherPeriodItems.length > 0 && <ul className="small">{s.otherPeriodItems.map((i) => <li key={i.name}>{i.name}: {won(i.amount)} / {i.period}</li>)}</ul>}
        {s.unknownFeeItems.length > 0 && <p className="small">금액 미입력: {s.unknownFeeItems.join(', ')}</p>}
      </section>

      <section aria-labelledby="list" className="stack">
        <h3 id="list">다니는 수업</h3>
        {data.enrollments.length === 0 && <p className="sub">등록한 수업이 없습니다. 아래에서 추가할 수 있습니다.</p>}
        <div className="grid g2">
          {data.enrollments.map((e) => (
            <div key={e.id} className="card stack">
              <div>
                <div className="row between"><strong>{e.name}</strong><span className="tag my">{e.subject || '과목 미입력'}</span></div>
                <p className="small">{e.fee == null ? '금액 미입력' : `${won(e.fee)} / ${periodLabel(e.feePeriod)}`}{e.extraFees ? ` · 추가 ${won(e.extraFees)}` : ''}</p>
                <p className="small sub">{e.sessions.map((x) => `${dayLabel(x.day)} ${x.start}–${x.end}`).join(', ') || '시간 미입력'}{e.startOn ? ` · ${fmtDate(e.startOn)}부터` : ''}{e.endOn ? ` ${fmtDate(e.endOn)}까지` : ''}</p>
                {e.memo && <p className="small entry-body">{e.memo}</p>}
              </div>
              <div className="row">
                <button className="btn sm" onClick={() => { setEditId(e.id); formRef.current?.scrollIntoView({ behavior: 'smooth' }); }}>수정</button>
                <button className="btn sm danger" onClick={() => confirm(`${e.name} 수업을 삭제할까요?`) && updateMy((d) => ({ ...d, enrollments: d.enrollments.filter((x) => x.id !== e.id) }))}>삭제</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <form ref={formRef} key={editId ?? 'new'} className="card stack" onSubmit={save} aria-labelledby="enroll-form">
        <h3 id="enroll-form">{editing ? '수업 수정' : '수업 추가'}</h3>
        <div className="fields">
          <div className="field"><label htmlFor="en-name">학원·수업 이름</label><input id="en-name" name="name" required maxLength={80} defaultValue={editing?.name} /></div>
          <div className="field"><label htmlFor="en-subject">과목</label><input id="en-subject" name="subject" maxLength={20} defaultValue={editing?.subject} placeholder="예: 영어" /></div>
          <div className="field"><label htmlFor="en-fee">수강료 (원)</label><input id="en-fee" name="fee" inputMode="numeric" defaultValue={editing?.fee ?? ''} /></div>
          <PeriodInput prefix="fp" label="수강료 기간" def={editing?.feePeriod} />
          <div className="field"><label htmlFor="en-extra">추가 비용 (같은 기간, 원)</label><input id="en-extra" name="extra" inputMode="numeric" defaultValue={editing?.extraFees ?? ''} /></div>
          <div className="field"><label htmlFor="en-start">시작일</label><input id="en-start" name="startOn" type="date" defaultValue={editing?.startOn ?? ''} /></div>
          <div className="field"><label htmlFor="en-end">종료일 (그만둔 날)</label><input id="en-end" name="endOn" type="date" defaultValue={editing?.endOn ?? ''} /></div>
        </div>
        <fieldset>
          <legend>수업 시간</legend>
          <div className="stack">
            {sessions.map((x, i) => (
              <div className="row session-row" key={i}>
                <select aria-label="요일" value={x.day} onChange={(e) => setSessions((s) => s.map((y, j) => (j === i ? { ...y, day: Number(e.target.value) } : y)))}>
                  {[0, 1, 2, 3, 4, 5, 6].map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
                </select>
                <input aria-label="시작 시각" type="time" value={x.start} onChange={(e) => setSessions((s) => s.map((y, j) => (j === i ? { ...y, start: e.target.value } : y)))} />
                <span>–</span>
                <input aria-label="끝 시각" type="time" value={x.end} onChange={(e) => setSessions((s) => s.map((y, j) => (j === i ? { ...y, end: e.target.value } : y)))} />
                <button type="button" className="btn ghost sm" onClick={() => setSessions((s) => s.filter((_, j) => j !== i))}>빼기</button>
              </div>
            ))}
            <button type="button" className="btn sm" onClick={() => setSessions((s) => [...s, { day: 0, start: '15:00', end: '16:00' }])}>+ 요일·시간 추가</button>
          </div>
        </fieldset>
        <div className="field"><label htmlFor="en-memo">메모</label><textarea id="en-memo" name="memo" maxLength={2000} defaultValue={editing?.memo} placeholder="선생님 성향, 숙제량, 아이 반응 등" /></div>
        <div className="row"><button className="btn my" type="submit">{editing ? '저장' : '추가'}</button>{editing && <button type="button" className="btn ghost" onClick={() => setEditId(null)}>취소</button>}</div>
      </form>
    </div>
  );
}

/* ───────── 상담 기록 (명세 6.5) ───────── */
function Consults({ data, linkedAcademy }: { data: MyData; linkedAcademy: string | null }) {
  const [academyName, setAcademyName] = useState('');
  const [academyId, setAcademyId] = useState<string | null>(linkedAcademy);
  useEffect(() => {
    if (!linkedAcademy) return;
    fetch(`/api/academies/${encodeURIComponent(linkedAcademy)}`).then((r) => (r.ok ? r.json() : null)).then((a) => {
      if (a) setAcademyName(a.name);
      else setAcademyId(null);
    }).catch(() => setAcademyId(null));
  }, [linkedAcademy]);
  const list = useMemo(() => [...data.consultations].sort((a, b) => b.date.localeCompare(a.date)), [data.consultations]);

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const c: Consultation = {
      id: newId(),
      academyId,
      academyName: str(f, 'academyName').slice(0, 80) || '이름 미입력',
      date: str(f, 'date') || today(),
      course: str(f, 'course').slice(0, 80),
      quotedFee: numOrNull(f, 'quotedFee'),
      period: period(f, 'cp'),
      totalMinutes: numOrNull(f, 'totalMinutes'),
      requiredExtras: numOrNull(f, 'requiredExtras'),
      optionalExtras: numOrNull(f, 'optionalExtras'),
      schedule: str(f, 'schedule').slice(0, 200),
      memo: str(f, 'memo').slice(0, 4000),
      toCheck: str(f, 'toCheck').slice(0, 2000),
    };
    updateMy((d) => ({ ...d, consultations: [...d.consultations, c] }));
    e.currentTarget.reset();
    setAcademyId(null);
    setAcademyName('');
  }

  return (
    <div className="stack">
      <form className="card stack" onSubmit={save} aria-labelledby="c-form">
        <hgroup>
          <h3 id="c-form">상담 내용 기록</h3>
          <p className="small sub">상담에서 안내받은 금액은 공개 교습비와 구분해 ‘상담 견적’으로 기록합니다.</p>
        </hgroup>
        {academyId && <p className="tag info">공개 학원정보와 연결됨: {academyName || academyId}</p>}
        <div className="fields">
          <div className="field"><label htmlFor="c-name">학원 이름</label><input id="c-name" name="academyName" required maxLength={80} value={academyName} onChange={(e) => setAcademyName(e.target.value)} /></div>
          <div className="field"><label htmlFor="c-date">상담일</label><input id="c-date" name="date" type="date" defaultValue={today()} /></div>
          <div className="field"><label htmlFor="c-course">과정</label><input id="c-course" name="course" maxLength={80} placeholder="예: 초등 3학년 리딩반" /></div>
          <div className="field"><label htmlFor="c-fee">안내받은 교습비 (원)</label><input id="c-fee" name="quotedFee" inputMode="numeric" /></div>
          <PeriodInput prefix="cp" label="비용 적용 기간" />
          <div className="field"><label htmlFor="c-min">같은 기간 총 수업시간 (분)</label><input id="c-min" name="totalMinutes" inputMode="numeric" placeholder="예: 주 2회 × 90분 × 4주 = 720" /><p className="help">입력하면 시간당 교습비를 계산합니다.</p></div>
          <div className="field"><label htmlFor="c-req">필수 추가비 (원)</label><input id="c-req" name="requiredExtras" inputMode="numeric" placeholder="교재·재료 등" /><p className="help">입력하지 않으면 ‘미확인’으로 표시합니다.</p></div>
          <div className="field"><label htmlFor="c-opt">선택 비용 (원)</label><input id="c-opt" name="optionalExtras" inputMode="numeric" placeholder="차량 등" /></div>
          <div className="field"><label htmlFor="c-sch">요일·시간 (선택)</label><input id="c-sch" name="schedule" maxLength={200} placeholder="예: 화·목 16:00–17:30" /></div>
        </div>
        <div className="field"><label htmlFor="c-memo">상담 메모</label><textarea id="c-memo" name="memo" maxLength={4000} placeholder="레벨테스트 결과, 반 인원, 숙제·관리 방식, 보강 규정 등" /></div>
        <div className="field"><label htmlFor="c-check">다시 확인할 사항</label><textarea id="c-check" name="toCheck" maxLength={2000} placeholder="예: 교재비 포함 여부, 환불 기준" /></div>
        <div className="row"><button className="btn my" type="submit">기록 저장</button></div>
      </form>

      <section aria-labelledby="c-list" className="stack">
        <h3 id="c-list">상담 기록 {list.length}건</h3>
        {list.length === 0 && <p className="sub">상담 기록이 없습니다.</p>}
        <div className="grid g2">
          {list.map((c) => {
            const h = hourlyTuition(c.quotedFee, c.totalMinutes);
            const req = c.quotedFee == null ? null : c.quotedFee + (c.requiredExtras ?? 0);
            return (
              <article key={c.id} className="card stack">
                <div>
                  <div className="row between"><strong>{c.academyName}</strong><span className="sub small">{fmtDate(c.date)}</span></div>
                  <p className="small">{c.course || '과정 미입력'} · {periodLabel(c.period)}{c.schedule ? ` · ${c.schedule}` : ''}</p>
                  <div className="my-quote">
                    <span className="tag my">상담 견적 (직접 입력)</span>
                    <div className="price-sm">{won(req)}</div>
                    <div className="small sub">교습비 {won(c.quotedFee)} + 필수 추가 {c.requiredExtras == null ? '미확인' : won(c.requiredExtras)}{c.optionalExtras ? ` · 선택 ${won(c.optionalExtras)}` : ''} · 시간당 교습비 {h == null ? '계산 불가' : won(h)}</div>
                  </div>
                  {c.memo && <p className="small entry-body">{c.memo}</p>}
                  {c.toCheck && <p className="small"><strong>다시 확인:</strong> {c.toCheck}</p>}
                </div>
                <div className="row">
                  {c.academyId && <Link className="btn sm" href={`/academies/${c.academyId}`}>공개 정보 보기</Link>}
                  <button className="btn sm danger" onClick={() => confirm('이 상담 기록을 삭제할까요?') && updateMy((d) => ({ ...d, consultations: d.consultations.filter((x) => x.id !== c.id) }))}>삭제</button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/* ───────── 성장 일기 (블로그형) ───────── */
const TAGS = ['학원', '학교', '상담', '성장', '시험', '독서', '건강', '기타'];
function Journal({ data }: { data: MyData }) {
  const [filter, setFilter] = useState<string>('');
  const [editId, setEditId] = useState<string | null>(null);
  const editing = data.journal.find((j) => j.id === editId) ?? null;
  const list = [...data.journal].filter((j) => !filter || j.tags.includes(filter)).sort((a, b) => b.date.localeCompare(a.date));
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const entry = { id: editing?.id ?? newId(), date: str(f, 'date') || today(), title: str(f, 'title').slice(0, 120) || '제목 없음', body: String(f.get('body') ?? '').slice(0, 20000), tags: f.getAll('tags').map(String).filter((t) => TAGS.includes(t)) };
    updateMy((d) => ({ ...d, journal: editing ? d.journal.map((j) => (j.id === entry.id ? entry : j)) : [...d.journal, entry] }));
    setEditId(null);
    e.currentTarget.reset();
  }
  return (
    <div className="stack">
      <form key={editId ?? 'new'} className="card stack" onSubmit={save} aria-labelledby="j-form">
        <h3 id="j-form">{editing ? '일기 수정' : '새 일기'}</h3>
        <div className="fields">
          <div className="field"><label htmlFor="j-date">날짜</label><input id="j-date" name="date" type="date" defaultValue={editing?.date ?? today()} /></div>
          <div className="field span2"><label htmlFor="j-title">제목</label><input id="j-title" name="title" maxLength={120} required defaultValue={editing?.title} /></div>
        </div>
        <div className="field"><label htmlFor="j-body">내용</label><textarea id="j-body" name="body" className="tall" defaultValue={editing?.body} /></div>
        <fieldset><legend>분류</legend><div className="row tag-picks">{TAGS.map((t) => <label key={t} className="row"><input type="checkbox" name="tags" value={t} defaultChecked={editing?.tags.includes(t)} /> {t}</label>)}</div></fieldset>
        <div className="row"><button className="btn my" type="submit">{editing ? '저장' : '저장'}</button>{editing && <button type="button" className="btn ghost" onClick={() => setEditId(null)}>취소</button>}</div>
      </form>
      <div className="row" role="group" aria-label="분류로 걸러 보기">
        <button className="btn sm" aria-pressed={filter === ''} onClick={() => setFilter('')}>전체 {data.journal.length}</button>
        {TAGS.map((t) => <button key={t} className="btn sm" aria-pressed={filter === t} onClick={() => setFilter(t)}>{t}</button>)}
      </div>
      {list.length === 0 ? <p className="sub">일기가 없습니다.</p> : (
        <ol className="timeline">
          {list.map((j) => (
            <li key={j.id}>
              <article className="stack">
                <div>
                  <div className="row"><span className="sub small num">{fmtDate(j.date)}</span>{j.tags.map((t) => <span key={t} className="tag my">{t}</span>)}</div>
                  <h4>{j.title}</h4>
                  {j.body && <p className="entry-body">{j.body}</p>}
                </div>
                <div className="row">
                  <button className="btn ghost sm" onClick={() => { setEditId(j.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>수정</button>
                  <button className="btn ghost sm danger" onClick={() => confirm('이 일기를 삭제할까요?') && updateMy((d) => ({ ...d, journal: d.journal.filter((x) => x.id !== j.id) }))}>삭제</button>
                </div>
              </article>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/* ───────── 할 일 ───────── */
const STARTER_TODOS = ['상담 전: 교습비 적용 기간(1개월/4주) 확인', '상담 전: 교재비·차량비 포함 여부 확인', '상담 전: 보강·환불 기준 확인', '등록 후: 첫 달 수업 반응 기록'];
function Todos({ data }: { data: MyData }) {
  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = str(f, 'text').slice(0, 200);
    if (!text) return;
    updateMy((d) => ({ ...d, todos: [...d.todos, { id: newId(), text, due: str(f, 'due') || null, done: false }] }));
    e.currentTarget.reset();
  }
  const sorted = [...data.todos].sort((a, b) => Number(a.done) - Number(b.done) || (a.due ?? '9').localeCompare(b.due ?? '9'));
  return (
    <div className="stack">
      <form className="card fields todo-form" onSubmit={add} aria-label="할 일 추가">
        <div className="field span2"><label htmlFor="t-text">할 일</label><input id="t-text" name="text" maxLength={200} /></div>
        <div className="field"><label htmlFor="t-due">기한 (선택)</label><input id="t-due" name="due" type="date" /></div>
        <button className="btn my" type="submit">추가</button>
      </form>
      {data.todos.length === 0 && (
        <div className="card stack">
          <p>상담 전 확인 목록을 추가할 수 있습니다.</p>
          <button className="btn sm" onClick={() => updateMy((d) => ({ ...d, todos: STARTER_TODOS.map((text) => ({ id: newId(), text, due: null, done: false })) }))}>확인 목록 추가</button>
        </div>
      )}
      <ul className="checklist card">
        {sorted.map((t) => (
          <li key={t.id}>
            <input type="checkbox" id={`t-${t.id}`} checked={t.done} onChange={() => updateMy((d) => ({ ...d, todos: d.todos.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)) }))} />
            <label htmlFor={`t-${t.id}`} className={t.done ? 'todo-text done' : 'todo-text'}>{t.text}{t.due && <span className="sub small"> · {fmtDate(t.due)}</span>}</label>
            <button className="btn ghost sm" aria-label={`${t.text} 삭제`} onClick={() => updateMy((d) => ({ ...d, todos: d.todos.filter((x) => x.id !== t.id) }))}>×</button>
          </li>
        ))}
        {sorted.length === 0 && <li className="sub">할 일이 없습니다.</li>}
      </ul>
    </div>
  );
}

/* ───────── 설정·백업 ───────── */
function Settings({ data }: { data: MyData }) {
  const [msg, setMsg] = useState('');
  const profiles = useProfiles();
  const me = profiles.list.find((p) => p.id === profiles.active);
  function exportFile() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `배우셈기록-${me?.label ?? '기록'}-${today()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('백업 파일을 내려받았습니다.');
  }
  async function importFile(file: File) {
    const r = parseImport(await file.text());
    if (!r.ok) return setMsg(r.error);
    if (!confirm('현재 기록을 이 파일 내용으로 바꿀까요? 현재 기록은 삭제됩니다.')) return;
    replaceMy(r.data);
    setMsg('파일을 불러왔습니다.');
  }
  return (
    <div className="stack">
      <DriveSync />
      <div className="card stack">
        <hgroup>
          <h3>파일 백업</h3>
          <p className="small sub">구글 드라이브를 사용하지 않으면 브라우저 데이터를 삭제할 때 기록도 함께 삭제됩니다. 파일로 백업해 두세요. 파일 백업에는 현재 선택한 기록장(<strong>{me?.label}</strong>)만 저장됩니다. 아이가 여럿이면 기록장마다 따로 백업해 주세요.</p>
        </hgroup>
        <div className="row">
          <button className="btn my" onClick={exportFile}>파일로 내보내기</button>
          <label className="btn">파일 불러오기<input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} /></label>
        </div>
      </div>
      <div className="card stack">
        <hgroup>
          <h3>이 기록장 삭제</h3>
          <p className="small sub">여러 사람이 쓰는 기기라면 사용 후 삭제해 주세요. 현재 선택한 기록장(<strong>{me?.label}</strong>)의 정보·수업·상담·일기·할 일·비교 목록이 모두 삭제됩니다.</p>
        </hgroup>
        <div><button className="btn danger" onClick={() => confirm(`‘${me?.label}’ 기록장을 모두 삭제할까요? 되돌릴 수 없습니다.`) && (profiles.active === 'main' ? clearMy() : removeActiveProfile(), setMsg('삭제했습니다.'))}>이 기록장 삭제</button></div>
      </div>
      <p role="status">{msg}</p>
    </div>
  );
}
