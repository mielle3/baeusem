'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { STAGES as ALL_STAGES, stageForGradeIndex, stagesOf, type Stage } from '@/lib/stages';
import { gradeFor, schoolYearOf } from '@/lib/my/school';
import { useMy } from './my/store';
import { officeShort } from '@/lib/data/offices';
import type { StagePick } from '@/lib/stages';

declare const __DATA_BASE__: string;
const DATA_BASE = typeof __DATA_BASE__ !== 'undefined' ? __DATA_BASE__ : '/';
type Mix = Record<string, number | number[]>;
const manwon = (v: number) => `${(Math.round(v / 1000) / 10).toLocaleString('ko-KR')}만 원`;
type Area = { o: string; z: string };
const mixCache = new Map<string, Promise<{ all: Mix; zones?: Record<string, Mix> } | null>>();
function loadMix(o: string) {
  const key = o || 'all';
  if (!mixCache.has(key)) mixCache.set(key, fetch(`${DATA_BASE}data/mix/${key}.json`).then((r) => (r.ok ? r.json() : null)).then((j) => (j && !o ? { all: j } : j)).catch(() => null));
  return mixCache.get(key)!;
}
function readArea(): Area {
  try { const a = JSON.parse(localStorage.getItem('baeusem:area') ?? 'null'); return { o: a?.o ?? '', z: a?.z ?? '' }; } catch { return { o: '', z: '' }; }
}
function saveArea(a: Area) {
  try {
    if (a.o) localStorage.setItem('baeusem:area', JSON.stringify({ o: a.o, z: a.z, d: '' }));
    else localStorage.removeItem('baeusem:area');
    window.dispatchEvent(new Event('baeusem:area'));
    window.dispatchEvent(new Event('baeusem:area-external'));
  } catch { /* 저장소 없음 */ }
}
/** 마지막으로 고른 지역(학원 찾기 칸과 공유)의 분야·학년대·과목별 학원 수 */
function useAreaMix() {
  const [area, setArea] = useState<Area>({ o: '', z: '' });
  const [mix, setMix] = useState<Mix | null>(null);
  useEffect(() => {
    const sync = () => setArea(readArea());
    sync();
    window.addEventListener('baeusem:area', sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener('baeusem:area', sync); window.removeEventListener('storage', sync); };
  }, []);
  useEffect(() => {
    let on = true;
    loadMix(area.o).then((m) => { if (on) setMix(m ? (area.z && m.zones?.[area.z]) || m.all : null); });
    return () => { on = false; };
  }, [area.o, area.z]);
  return { area, mix };
}
const pickKey = (p: StagePick) => (p.realm ? `r:${p.realm}` : p.subject ? (p.grade ? `g:${p.grade}|s:${p.subject}` : `s:${p.subject}`) : `g:${p.grade}`);
function pickHref(p: StagePick, area: Area) {
  const q = new URLSearchParams();
  if (area.o) q.set('area', area.z ? `${area.o}|${area.z}` : area.o);
  if (p.realm) q.set('realm', p.realm);
  if (p.grade) q.set('grade', p.grade);
  if (p.subject) q.set('subject', p.subject);
  q.set('view', 'list');
  return `/search?${q}`;
}

/**
 * 홈 하단: 왼쪽 생애주기 목록 → 오른쪽 단계 상세.
 * 누르는 손맛: 눌리면 키처럼 내려앉고(그림자 접힘), 고른 칸은 색이 차오르며, 휴대폰은 짧게 진동.
 */
export function LifeStageExplorer({ side, areas = [] }: { side: 'student' | 'general'; areas?: { office: string; zones: string[] }[] }) {
  const STAGES = stagesOf(side);
  const { data, ready } = useMy();
  const childStage = (() => {
    if (!ready || !data.child) return null;
    const g = gradeFor(data.child.birthYear, schoolYearOf(new Date()), data.child.gradeOffset);
    const n = g.stage === 'preschool' ? 0 : g.stage === 'elementary' ? g.grade! : g.stage === 'middle' ? 6 + g.grade! : g.stage === 'high' ? 9 + g.grade! : 13;
    const stage = n === 13 ? ALL_STAGES.find((s) => s.id === 'college')! : stageForGradeIndex(n);
    return stage && STAGES.includes(stage) ? { stage, label: g.label, nickname: data.child.nickname } : null;
  })();
  const [sel, setSel] = useState<string>(side === 'student' ? 'elem-low' : 'adult');
  /** 나이·학년 고르기 → 단계 (저장하지 않음) */
  const AGE_OPTIONS = ([
    ['toddler', '3~5세'], ['pre', '6~7세 (예비 초등)'],
    ...[1, 2, 3].map((g) => ['elem-low', `초등 ${g}학년`] as [string, string]),
    ...[4, 5, 6].map((g) => ['elem-high', `초등 ${g}학년`] as [string, string]),
    ...[1, 2, 3].map((g) => ['middle', `중학교 ${g}학년`] as [string, string]),
    ...[1, 2, 3].map((g) => ['high', `고등학교 ${g}학년`] as [string, string]),
    ['college', '19~29세 (청년)'], ['adult', '30~49세'], ['senior-active', '50~64세'], ['senior', '65세 이상'],
  ] as [string, string][]).filter(([id]) => STAGES.some((x) => x.id === id));
  const [ageSel, setAgeSel] = useState('');
  function pickAge(v: string) {
    setAgeSel(v);
    const id = AGE_OPTIONS[Number(v)]?.[0];
    const st = STAGES.find((x) => x.id === id);
    if (!st) return;
    picked.current = true;
    setSel(st.id);
  }
  const picked = useRef(false);
  useEffect(() => {
    if (!picked.current && childStage?.stage) setSel(childStage.stage.id);
  }, [childStage?.stage?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const stage = STAGES.find((s) => s.id === sel) ?? STAGES[0]!;
  const { area, mix } = useAreaMix();
  const areaName = area.o ? `${officeShort(area.o)}${area.z ? ` ${area.z}` : ' 전체'}` : '전국';
  const groups = [...new Set(STAGES.map((s) => s.group))];

  function choose(s: Stage) {
    picked.current = true;
    setSel(s.id);
    try { navigator.vibrate?.(12); } catch { /* 지원 안 함 */ }
    // 한 줄 배치(휴대폰)에서는 상세가 아래에 있으므로 그쪽으로 내려 준다
    if (window.matchMedia('(max-width: 900px)').matches) {
      requestAnimationFrame(() => document.getElementById('stage-panel')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }));
    }
  }

  return (
    <section className="band on-white life-band" id="age" aria-labelledby="life-h">
    <header className="sec-head">
      <div><h2 id="life-h">{side === 'student' ? '학년별 학원 안내' : '나이별 학원·강좌 안내'}</h2><p className="sub small">{childStage ? <>{childStage.nickname} · {childStage.label} (<Link href="/my">학습 기록</Link>에서 불러옴)</> : side === 'student' ? '학년을 선택하면 그 학년이 많이 찾는 학원 분야의 학원 수와 교습비를 선택한 지역 기준으로 보여 줍니다.' : '연령대를 선택하면 그 나이에 많이 찾는 학원 분야의 학원 수와 교습비를 선택한 지역 기준으로 보여 줍니다.'}</p></div>
      <div className="age-pick">
        <label htmlFor="age-pick" className="sr-only">연령대 선택</label>
        <select id="age-pick" value={ageSel} onChange={(e) => pickAge(e.target.value)}>
          <option value="">연령대 선택</option>
          {AGE_OPTIONS.map(([, l], i) => <option key={l} value={String(i)}>{l}</option>)}
        </select>
      </div>
    </header>
    <div className="life-grid">
      <section className="life-list" aria-label="나이별 단계">
        <div className="stage-keys" role="tablist" aria-label="나이별 단계" aria-orientation="vertical">
          {groups.map((g) => (
            <div key={g} className="stage-group">
              <p className="stage-group-label">{g}</p>
              {STAGES.filter((s) => s.group === g).map((s) => {
                const isNow = childStage?.stage?.id === s.id;
                return (
                  <button
                    key={s.id}
                    role="tab"
                    id={`stage-${s.id}`}
                    aria-selected={sel === s.id}
                    aria-controls="stage-panel"
                    className="stage-key"
                    onClick={() => choose(s)}
                    onKeyDown={(e) => {
                      const i = STAGES.findIndex((x) => x.id === sel);
                      const next = e.key === 'ArrowDown' ? STAGES[i + 1] : e.key === 'ArrowUp' ? STAGES[i - 1] : null;
                      if (next) { e.preventDefault(); choose(next); document.getElementById(`stage-${next.id}`)?.focus(); }
                    }}
                    tabIndex={sel === s.id ? 0 : -1}
                  >
                    <span className="sk-label">{s.label}</span>
                    <span className="sk-range num">{s.range}</span>
                    <span className="sk-state">
                      {isNow && <span className="tag my">우리 아이</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      <section className="life-detail" aria-label="연령별 안내">
        <div id="stage-panel" role="tabpanel" aria-labelledby={`stage-${stage.id}`} className={`stage-panel g${groups.indexOf(stage.group) + 1}${picked.current ? ' picked' : ''}`} key={stage.id}>
          <div className="sp-title">
            <h3>{stage.label}<span className="sp-range num">{stage.range}</span></h3>
          </div>
          <div className="sp-block">
            <div className="sp-block-h">
              <h4 className="mini">학원 검색 · 교습비 비교</h4>
              <span className="sp-area">
                <label className="sr-only" htmlFor="age-office">시·도</label>
                <select id="age-office" value={area.o} onChange={(e) => saveArea({ o: e.target.value, z: '' })}>
                  <option value="">전국</option>
                  {areas.map((a) => <option key={a.office} value={a.office}>{officeShort(a.office)}</option>)}
                </select>
                <label className="sr-only" htmlFor="age-zone">시·군·구</label>
                <select id="age-zone" value={area.z} disabled={!area.o} onChange={(e) => saveArea({ o: area.o, z: e.target.value })}>
                  <option value="">{area.o ? '전체' : '시·군·구'}</option>
                  {areas.find((a) => a.office === area.o)?.zones.map((z) => <option key={z} value={z}>{z}</option>)}
                </select>
                <span className="small sub">기준</span>
              </span>
            </div>
            {(stage.picks ?? []).length > 0 ? (
              <table className="sp-fee">
                <thead><tr><th scope="col">분야·과목</th><th scope="col" className="n">곳 수</th><th scope="col" className="n">교습비 중간값</th><th scope="col" className="n">범위 (25~75%)</th><th scope="col"><span className="sr-only">검색</span></th></tr></thead>
                <tbody>
                  {(stage.picks ?? []).map((p) => {
                    const k = pickKey(p);
                    const n = mix ? ((mix[k] as number | undefined) ?? 0) : null;
                    const f = mix?.[`f:${k}`] as number[] | undefined;
                    return (
                      <tr key={k}>
                        <th scope="row">{p.label}{p.hint && <span className="pk-h">{p.hint}</span>}</th>
                        <td className="n num">{n == null ? '—' : n.toLocaleString('ko-KR')}</td>
                        <td className="n num strong">{f ? manwon(f[1]!) : '—'}</td>
                        <td className="n num sub">{f ? `${manwon(f[0]!)} ~ ${manwon(f[2]!)}` : '자료 부족'}</td>
                        <td className="go"><Link href={pickHref(p, area)} aria-label={`${areaName} ${p.label} 학원 검색`}>학원 보기</Link></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : <p className="small sub">이 연령대는 학원보다 공공 강좌·기관 정보를 확인해 주세요.</p>}
            <p className="sp-note small sub">곳 수는 학원·교습소를 합친 수이고, 교습비는 공개 자료에 금액이 실린 교습소의 신고 금액입니다(학원 금액은 지역마다 공개 여부가 달라 넣지 않음). 교재비·차량비는 포함되지 않습니다. 검색 결과에서 ‘+ 비교 담기’로 3곳까지 나란히 비교할 수 있습니다.</p>
            <p className="sp-cta"><Link className="btn sm" href="/compare">학원 비교 열기 <span className="num">({ready ? data.compare.length : 0}/3)</span></Link></p>
          </div>
          <div className="sp-rows">
            <div className="sp-row">
              <h4 className="mini">강좌 검색</h4>
              <ul className="sp-inline">
                {(stage.lifelong ?? []).map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}
                {stage.links.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noopener noreferrer">{l.label} <span aria-hidden>↗</span></a></li>)}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
    </section>
  );
}
