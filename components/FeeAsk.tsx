'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ART_KINDS, GRADE_FEE_SUBJECTS } from '@/lib/data/regions';

/** 과목별 값: 학년 과목은 [초등, 중등, 고등], 예체능은 [전체] 하나. 30곳 미만이면 null */
export type GradeTriple = { v: (number | null)[]; n: number[] };
export type AskStats = Record<string, GradeTriple>;
export interface FeeAskZone { id: string; zone: string; s: AskStats }
export interface FeeAskOffice { code: string; short: string; s: AskStats; zones: FeeAskZone[] }

const GRADES = ['초등', '중등', '고등'];
/** 첫 화면 과목: 학년별로 나뉘는 과목(GRADE_FEE_SUBJECTS)과, 학년 구분 없이 보는 과목(ART_KINDS). 목록 원천은 lib/data/regions.ts 하나 */
const GRADED_LABEL: Record<string, string> = { '국어·논술': '국어' };
export const ASK_SUBJECTS: { key: string; label: string; graded: boolean; group?: string; search: Record<string, string> }[] = [
  ...GRADE_FEE_SUBJECTS.map((k) => ({ key: k, label: GRADED_LABEL[k] ?? k, graded: true, search: { subject: k } })),
  ...ART_KINDS.map((a) => ({ key: a.key, label: 'label' in a ? a.label : a.key, graded: false, group: 'group' in a ? a.group : undefined, search: (a.key === '악기' ? { subject: '예체능' } : { q: a.key.split('·')[0]! }) as Record<string, string> })),
];
const MAIN = ASK_SUBJECTS.filter((s) => !s.group);
const MORE = ASK_SUBJECTS.filter((s) => s.group);
const MORE_GROUPS = [...new Set(MORE.map((s) => s.group!))];
const manwon = (v: number) => `${(v / 10000).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}`;

function readArea(): { o: string; z: string } {
  try { const a = JSON.parse(localStorage.getItem('baeusem:area') ?? 'null'); return { o: a?.o ?? '', z: a?.z ?? '' }; } catch { return { o: '', z: '' }; }
}
function saveArea(o: string, z: string) {
  try { localStorage.setItem('baeusem:area', JSON.stringify({ o, z, d: '' })); window.dispatchEvent(new Event('baeusem:area')); } catch { /* 저장 못 해도 화면은 그대로 */ }
}

/**
 * 첫 화면: 지역·과목·학년을 고르면 교습소 신고 교습비 중간값을 보여 주고, 같은 조건으로 학원 찾기로 이어 준다.
 * 시·군·구 값이 없으면(30곳 미만) 시·도 값, 그것도 없으면 전국 값을 쓰고 그 사실을 밝힌다.
 */
export function FeeAsk({ offices, nation, fallback }: { offices: FeeAskOffice[]; nation: AskStats; fallback: { o: string; z: string } }) {
  const [o, setO] = useState(fallback.o);
  const [z, setZ] = useState(fallback.z);
  const [grade, setGrade] = useState(1);
  const [subj, setSubj] = useState('수학');
  const [more, setMore] = useState(false);
  useEffect(() => {
    const a = readArea();
    const off = offices.find((x) => x.code === a.o);
    const zz = off?.zones.find((x) => x.zone === a.z);
    if (off && zz) { setO(off.code); setZ(zz.zone); }
  }, [offices]);
  const office = offices.find((x) => x.code === o) ?? offices[0]!;
  const zone = office.zones.find((x) => x.zone === z) ?? office.zones[0]!;
  const meta = ASK_SUBJECTS.find((s) => s.key === subj)!;
  const gi = meta.graded ? grade : 0;

  // 값을 고르는 단계: 시·군·구 → 시·도 → 전국
  const levels = [
    { name: zone.zone, s: zone.s[subj] },
    { name: `${office.short} 전체`, s: office.s[subj] },
    { name: '전국', s: nation[subj] },
  ];
  const pick = levels.findIndex((l) => l.s?.v[gi] != null);
  const used = levels[pick] ?? levels[2]!;
  const v = used.s?.v[gi] ?? null;
  const nv = nation[subj]!.v[gi]!;
  const diff = v != null ? v - nv : 0;
  /** 전국과 비교 문구: 같으면 '전국과 같음'(‘전국보다 같음’은 틀린 말) */
  const vsNation = diff === 0 ? '전국과 같음' : `전국보다 ${manwon(Math.abs(diff))}만 원 ${diff > 0 ? '높음' : '낮음'}`;
  const what = meta.graded ? `${GRADES[grade]} ${meta.label}` : meta.label;

  // 오른쪽 카드: 학년 과목은 한 지역 단계의 초·중·고, 예체능은 동네·시·도·전국 비교
  const series = meta.graded ? (levels.slice(0, 2).find((l) => l.s?.v.some((x) => x != null)) ?? levels[2]!) : null;
  const max = useMemo(() => {
    const xs = meta.graded ? [...(series?.s?.v ?? []), ...nation[subj]!.v] : levels.map((l) => l.s?.v[0] ?? 0);
    return Math.max(...xs.map((x) => x ?? 0), 1);
  }, [meta.graded, series, nation, subj, levels]);
  const ratio = (a: number, b: number) => (b / a).toLocaleString('ko-KR', { maximumFractionDigits: 1 });

  const searchHref = `/search?${new URLSearchParams({ area: `${office.code}|${zone.zone}`, ...meta.search, view: 'list' })}`;
  const setOffice = (code: string) => { const off = offices.find((x) => x.code === code)!; setO(off.code); setZ(off.zones[0]!.zone); saveArea(off.code, off.zones[0]!.zone); };
  const setZone = (name: string) => { setZ(name); saveArea(office.code, name); };

  return (
    <div className="ask">
      <div className="ask-q">
        <p className="kicker">교육청 신고 교습비 · 교습소 기준</p>
        <p className="ask-line">우리 동네 교습비, 보통 얼마일까?</p>
        <div className="ask-pick">
          <div className="ap-row">
            <span className="pill-sel">
              <svg className="pin" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 15s5-4.6 5-8.5A5 5 0 0 0 3 6.5C3 10.4 8 15 8 15Z" fill="none" stroke="currentColor" strokeWidth="1.6" /><circle cx="8" cy="6.5" r="1.8" fill="currentColor" /></svg>
              <label className="sr-only" htmlFor="ask-o">시·도</label>
              <select id="ask-o" value={office.code} onChange={(e) => setOffice(e.target.value)}>{offices.map((x) => <option key={x.code} value={x.code}>{x.short}</option>)}</select>
            </span>
            <span className="pill-sel">
              <label className="sr-only" htmlFor="ask-z">시·군·구</label>
              <select id="ask-z" value={zone.zone} onChange={(e) => setZone(e.target.value)}>{office.zones.map((x) => <option key={x.id} value={x.zone}>{x.zone}</option>)}</select>
            </span>
          </div>
          <div className="ask-subj" role="group" aria-label="과목">
            {MAIN.map((s) => <button key={s.key} type="button" aria-pressed={s.key === subj} onClick={() => { setSubj(s.key); setMore(false); }}>{s.label}</button>)}
            <button type="button" className="as-more" aria-pressed={!!meta.group} aria-expanded={more} aria-controls="ask-more" onClick={() => setMore(!more)}>{meta.group ? meta.label : '기타'}</button>
          </div>
          {more && (
            <div className="ask-more" id="ask-more">
              {MORE_GROUPS.map((g) => (
                <div key={g}>
                  <p className="am-h">{g}</p>
                  <ul>{MORE.filter((s) => s.group === g).map((s) => <li key={s.key}><button type="button" aria-pressed={s.key === subj} onClick={() => { setSubj(s.key); setMore(false); }}>{s.label}</button></li>)}</ul>
                </div>
              ))}
            </div>
          )}
          {meta.graded ? (
            <div className="ask-grade" role="group" aria-label="학년">{GRADES.map((g, i) => <button key={g} type="button" aria-pressed={i === grade} onClick={() => setGrade(i)}>{g}</button>)}</div>
          ) : (
            <p className="ask-nograde">이 과목은 학년 구분 없이 계산합니다</p>
          )}
        </div>
        <div className="ask-result" aria-live="polite">
          <div className="ar-top">
            <p className="ask-sel">{office.short} {zone.zone} · {what}</p>
            {v != null && pick < 2 && <span className={`ar-chip ${diff > 0 ? 'up' : diff < 0 ? 'down' : ''}`}>{vsNation}</span>}
          </div>
          {v != null ? (
            <p className="ask-a"><span className="ask-big num">{manwon(v)}<small>만 원</small></span><span className="ask-cmp">{pick < 2 ? `전국 중간값 ${manwon(nv)}만 원` : '전국 중간값'}</span></p>
          ) : (
            <p className="ask-a"><span className="ask-cmp">{what} 금액이 공개된 교습소가 전국에도 30곳보다 적어 값을 내지 않았습니다.</span></p>
          )}
          <p className="ask-basis small">
            {[
              pick > 0 && v != null ? `${zone.zone}는 금액을 공개한 교습소가 30곳이 안 되어 ${used.name} 값으로 보여 드립니다.` : null,
              v != null ? `교습소 ${used.s!.n[gi]!.toLocaleString('ko-KR')}곳이 교육청에 신고한 교습비를 줄 세웠을 때 가운데 금액입니다.` : null,
              '학원 교습비는 아직 공개 파일이 없는 지역이 있어, 전국을 같은 기준으로 견주려고 교습소 금액으로만 계산했습니다.',
              !meta.graded ? '태권도장은 체육시설이라 교육청 자료에 금액이 없습니다.' : null,
            ].filter(Boolean).join(' ')}
          </p>
          <div className="ask-go">
            <Link className="btn primary" data-ic="search" href={searchHref}>{zone.zone} {meta.label} 학원·교습소 찾기</Link>
            <Link className="btn" data-ic-end="next" href={`/regions/${zone.id}`}>{zone.zone} 교습비 자세히</Link>
          </div>
        </div>
      </div>
      <figure className="ask-photo">
        <img src="/assets/img/home-kids-1200.webp" srcSet="/assets/img/home-kids-720.webp 720w, /assets/img/home-kids-1200.webp 1200w" sizes="(max-width: 760px) 100vw, 40vw" width={1200} height={900} alt="" loading="eager" decoding="async" />
      </figure>
      <figure className="ask-chart">
        <figcaption className="kicker">{meta.graded ? `${series!.name} · ${meta.label} · 학년별` : `${meta.label} · 지역 비교`}</figcaption>
        {meta.graded ? (() => {
          const s = series!.s!;
          const lo = s.v[0], hi = s.v[2];
          const nr = ratio(nation[subj]!.v[0]!, nation[subj]!.v[2]!);
          return lo != null && hi != null && series!.name !== '전국'
            ? <p className="gch-head">초등에서 고등까지 <b className="num">{ratio(lo, hi)}배</b><span>전국은 {nr}배</span></p>
            : <p className="gch-head">전국 초등에서 고등까지 <b className="num">{nr}배</b></p>;
        })() : (
          <p className="gch-head">{v != null && pick < 2 ? <>{diff === 0 ? <b className="num">전국과 같음</b> : <>전국보다 <b className="num">{manwon(Math.abs(diff))}만 원 {diff > 0 ? '높음' : '낮음'}</b></>}<span>전국 중간값 {manwon(nv)}만 원</span></> : <>전국 중간값 <b className="num">{manwon(nv)}만 원</b></>}</p>
        )}
        <div className="gbar-list">
          {meta.graded
            ? GRADES.map((g, i) => {
                const a = series!.name === '전국' ? null : series!.s?.v[i] ?? null;
                const b = nation[subj]!.v[i]!;
                return (
                  <div className={`gbar${i === grade ? ' on' : ''}`} key={g}>
                    <span className="gbar-k">{g}</span>
                    <span className="gbar-b" aria-hidden><i className="me" style={{ width: a != null ? `${(a / max) * 100}%` : 0 }} /><i className="nat" style={{ width: `${(b / max) * 100}%` }} /></span>
                    <span className="gbar-v num">{a != null ? `${manwon(a)}만 원` : `${manwon(b)}만 원`}</span>
                  </div>
                );
              })
            : levels.map((l, i) => {
                const a = l.s?.v[0] ?? null;
                return (
                  <div className={`gbar${i === pick ? ' on' : ''}`} key={l.name}>
                    <span className="gbar-k">{i === 0 ? l.name : i === 1 ? office.short : '전국'}</span>
                    <span className="gbar-b" aria-hidden><i className={i === 2 ? 'nat' : 'me'} style={{ width: a != null ? `${(a / max) * 100}%` : 0 }} /></span>
                    <span className="gbar-v num">{a != null ? `${manwon(a)}만 원` : '—'}</span>
                  </div>
                );
              })}
        </div>
        <p className="gbar-legend small">
          {meta.graded
            ? <><span><i className="me" />{series!.name === '전국' ? '이 동네 값 없음' : series!.name}</span><span><i className="nat" />전국 ({nation[subj]!.v.map((x) => manwon(x!)).join('·')}만 원)</span></>
            : <span>— 는 금액이 공개된 교습소가 30곳보다 적은 곳</span>}
        </p>
      </figure>
    </div>
  );
}
