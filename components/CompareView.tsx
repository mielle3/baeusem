'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Academy } from '@/lib/data/types';
import { comparability, computeTotal, hourlyTuition, periodLabel, won } from '@/lib/fees/calc';
import { GRADE_LABEL, fmtDate } from '@/lib/labels';
import { academyDong } from '@/lib/data/query';
import { updateMy, useMy } from './my/store';

type Loaded = Record<string, Academy | 'missing' | undefined>;

export function CompareView() {
  const { data, ready } = useMy();
  const [loaded, setLoaded] = useState<Loaded>({});
  // 휴대폰(좁은 화면)에서 3곳을 담았으면 두 곳씩 나란히 본다
  const [narrow, setNarrow] = useState(false);
  const [pair, setPair] = useState<[number, number]>([0, 1]);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    for (const item of data.compare) {
      if (loaded[item.academyId] !== undefined) continue;
      fetch(`/api/academies/${encodeURIComponent(item.academyId)}`)
        .then((r) => (r.ok ? r.json() : 'missing'))
        .then((a) => setLoaded((l) => ({ ...l, [item.academyId]: a })))
        .catch(() => setLoaded((l) => ({ ...l, [item.academyId]: 'missing' })));
    }
  }, [data.compare, loaded]);

  if (!ready) return <p className="sub">불러오는 중…</p>;
  if (data.compare.length === 0) {
    return (
      <div className="cmp-empty">
        <ol className="cmp-slots" aria-label="비교 칸 3개">
          {[1, 2, 3].map((n) => (
            <li key={n}><span className="cmp-slot-n num">{n}</span><span className="sub small">비어 있음</span></li>
          ))}
        </ol>
        <p className="sub">학원 찾기 결과에서 <strong>+ 비교 담기</strong>를 누르면 이 칸에 들어옵니다(최대 3곳). 교습비·적용 기간·기준일을 나란히 봅니다.</p>
        <p className="row"><Link className="btn primary" href="/search">학원 찾아 담기</Link></p>
      </div>
    );
  }

  const cols = data.compare.map((item) => {
    const a = loaded[item.academyId];
    const academy = a && a !== 'missing' ? a : null;
    const course = academy?.courses.find((c) => c.id === item.courseId) ?? academy?.courses[0] ?? null;
    const quote = [...data.consultations].filter((c) => c.academyId === item.academyId).sort((x, y) => y.date.localeCompare(x.date))[0] ?? null;
    return { item, academy, missing: a === 'missing', course, quote };
  });

  const periods = cols.map((c) => c.course?.fee.period ?? { value: null, unit: 'unknown' as const });
  const cmp = comparability(periods);
  const quotePeriods = cols.filter((c) => c.quote).map((c) => c.quote!.period);
  const quoteCmp = quotePeriods.length >= 2 ? comparability(quotePeriods) : null;

  function setCourse(academyId: string, courseId: string) {
    updateMy((d) => ({ ...d, compare: d.compare.map((c) => (c.academyId === academyId ? { ...c, courseId } : c)) }));
  }
  function remove(academyId: string) {
    updateMy((d) => ({ ...d, compare: d.compare.filter((c) => c.academyId !== academyId) }));
  }

  const fees = cols.map((c) => c.course?.fee.amount).filter((v): v is number => v != null && v > 0);
  const maxFee = Math.max(1, ...fees);
  const twoUp = narrow && cols.length === 3;
  const shown = twoUp ? cols.filter((_, i) => i === pair[0] || i === pair[1]) : cols;
  const PAIRS: [number, number][] = [[0, 1], [0, 2], [1, 2]];
  const short = (i: number) => { const n = cols[i]?.academy?.name ?? cols[i]?.item.name ?? ''; return n.length > 7 ? n.slice(0, 7) + '…' : n; };
  const row = (label: string, render: (c: (typeof cols)[number]) => React.ReactNode) => (
    <tr>
      <th scope="row">{label}</th>
      {shown.map((c) => <td key={c.item.academyId}>{render(c)}</td>)}
    </tr>
  );

  return (
    <div className="stack">
      <header className="report-head">
        <div>
          <h2>학원 {cols.length}곳 비교</h2>
          <p className="small sub">공개 자료(나이스 학원교습소정보) 기준 · 비교한 날 {fmtDate(new Date().toISOString().slice(0, 10))}</p>
        </div>
        {fees.length >= 2 && (
          <dl className="report-sum">
            <div><dt>신고 교습비 범위</dt><dd>{won(Math.min(...fees))} ~ {won(Math.max(...fees))}</dd></div>
            <div><dt>가장 큰 차이</dt><dd>{won(Math.max(...fees) - Math.min(...fees))}</dd></div>
          </dl>
        )}
      </header>
      {twoUp ? (
        <div className="pair-bar" role="group" aria-label="두 곳씩 비교">
          <span className="small sub">두 곳씩 보기</span>
          {PAIRS.map(([a, b]) => (
            <button key={`${a}${b}`} type="button" className="pchip" aria-pressed={pair[0] === a && pair[1] === b} onClick={() => setPair([a, b])}>{short(a)} · {short(b)}</button>
          ))}
        </div>
      ) : (
        <p className="scroll-hint" aria-hidden>표가 화면보다 넓으면 옆으로 밀어 보세요.</p>
      )}
      <div className="table-wrap report-table" tabIndex={0} role="region" aria-label="학원 비교 표 (가로 스크롤)">
        <table className="compare-table">
          <caption className="sr-only">담은 학원 {cols.length}곳 중 {shown.length}곳 비교</caption>
          <thead>
            <tr>
              <th scope="col">항목</th>
              {shown.map((c) => (
                <th scope="col" key={c.item.academyId}>
                  {c.academy ? <Link href={`/academies/${c.academy.id}`}>{c.academy.name}</Link> : c.item.name}
                  <div><button type="button" className="btn ghost sm" onClick={() => remove(c.item.academyId)}>빼기</button></div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {row('과정 선택', (c) =>
              c.missing ? <span className="tag warn">! 현재 자료에 없음</span> :
              !c.academy ? '불러오는 중…' :
              c.academy.courses.length === 0 ? <span className="tag warn">! 등록 과정·금액 없음</span> : (
                <select aria-label={`${c.academy.name} 비교할 과정`} value={c.course?.id ?? ''} onChange={(e) => setCourse(c.item.academyId, e.target.value)}>
                  {c.academy.courses.map((k) => <option key={k.id} value={k.id}>{k.rawName}</option>)}
                </select>
              ),
            )}
            {row('신고 교습비', (c) => {
              const v = c.course?.fee.amount ?? null;
              return v == null || v <= 0 ? <span className="sub">미공개</span> : (
                <div className="fee-cell">
                  <span className="fee-num">{won(v)}</span>
                  <span className="fee-bar" aria-hidden><span style={{ width: `${Math.max(6, (v / maxFee) * 100)}%` }} /></span>
                </div>
              );
            })}
            {row('적용 기간', (c) => (c.course ? periodLabel(c.course.fee.period) : '—'))}
            {row('학년대', (c) => (c.course?.gradeBand ? `${GRADE_LABEL[c.course.gradeBand]} (과정명 추정)` : <span className="sub">미표기</span>))}
            {row('구분·위치', (c) => (c.academy ? <span>{c.academy.kind} · {[academyDong(c.academy), c.academy.zone].filter(Boolean).join(', ')}</span> : '—'))}
            {row('자료 기준일', (c) => (c.academy ? fmtDate(c.academy.sourceAsOf) : '—'))}
            {cols.some((c) => c.quote) && row('내 상담 견적', (c) => {
              if (!c.quote) return <Link className="small" href={`/my?tab=consult&academy=${encodeURIComponent(c.item.academyId)}`}>상담 견적 기록하기</Link>;
              const q = c.quote;
              const req = q.quotedFee == null ? null : q.quotedFee + (q.requiredExtras ?? 0);
              return (
                <div className="stack">
                  <span className="fee-num">{won(req)}</span>
                  <span className="small sub">{fmtDate(q.date)} · {periodLabel(q.period)} · 교습비 {won(q.quotedFee)} + 필수 추가 {q.requiredExtras == null ? '미확인' : won(q.requiredExtras)}</span>
                </div>
              );
            })}
          </tbody>
        </table>
      </div>
      <section className="report-checks" aria-label="상담 때 확인할 것">
        <h3>상담 시 확인할 항목 (공개 자료에 없는 정보)</h3>
        {cmp.reasons.length > 0 && <p className="small sub">{cmp.reasons[0]}</p>}
        <ul>
          <li>교습비가 몇 달(또는 4주·회차) 기준인지, 주당 수업 횟수와 시간</li>
          <li>교재비·차량비·모의고사비 등 추가 비용</li>
          <li>그만둘 때 환불 기준 (<Link href="/guides/refund-rules">환불 기준 안내</Link>)</li>
        </ul>
      </section>
      {quoteCmp && quoteCmp.reasons.map((r) => <p key={r} className="notice my">내 상담 견적: {r}</p>)}
      <p className="src">공개 자료의 교습비와 이용자가 입력한 견적은 따로 표시합니다. 개인 상담 메모는 이 기기에만 저장됩니다.</p>
      {data.compare.length < 3 && <Link className="btn" href="/search">학원 더 담기 ({data.compare.length}/3)</Link>}
    </div>
  );
}
