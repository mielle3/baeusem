import { correctionFormHtml } from './correction.mjs';
import { fmtDate, fmtDateTime, fmtMonthDay } from './date.mjs';
import { kvTable } from './academy-page.mjs';
import { dongOf } from './dong.mjs';
/**
 * 초·중·고 학교 쪽(/schools/:code)을 HTML로 그린다. 원천 하나:
 *  - 서버 함수(functions/schools/[code].ts)가 처음 열 때 이 모듈로 그려 보내고(검색 노출),
 *  - 브라우저 앱(app/schools/[code]/page.tsx)도 같은 HTML을 그대로 쓴다.
 * 자료 묶음(data/s/<번호>.json)은 빌드(preview/build-site.mjs)가 학교기본정보(scripts/ingest-schools.ts)로 만든다.
 */

export const SCHOOL_BUCKETS = 256;

/** 나이스 학교 코드: 숫자 7자리, 국립 부설·영재학교 등은 영문 한 자 + 숫자 6자리(C035902, B552516). 2026-12-22 숫자만 받아 9곳이 404였음 */
export const SCHOOL_CODE = /^[0-9A-Z]\d{6}$/;

/** 학교 코드 → 묶음 번호 */
export function schoolBucket(code) {
  let h = 2166136261;
  for (let i = 0; i < code.length; i++) {
    h ^= code.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h % SCHOOL_BUCKETS;
}

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const won = (n) => (n >= 10000 ? `${(Math.round(n / 1000) / 10).toLocaleString('ko-KR')}만 원` : `${n.toLocaleString('ko-KR')}원`);
const realPhone = (p) => (p && !/^0\d{1,2}-0{3,4}-0{4}$/.test(p) ? p : null);
const monthDay = (iso) => (iso ? `${+iso.slice(5, 7)}월 ${+iso.slice(8, 10)}일` : null);

/** 학교급 → 학원비 통계의 학년대 */
export function gradeOf(kind) {
  if (/초등/.test(kind)) return 'elementary';
  if (/중학/.test(kind)) return 'middle';
  if (/고등/.test(kind)) return 'high';
  return null;
}
const GRADE_WORD = { elementary: '초등', middle: '중등', high: '고등' };
const GRADE_SUBJECTS = ['수학', '영어', '국어·논술'];

/** 학년대·과목별 신고 교습비(중간값 계산이 된 것만) → { elementary: { 수학: fee } } */
const gradeTable = (gradeFees) => {
  const t = {};
  for (const g of gradeFees ?? []) if (GRADE_SUBJECTS.includes(g.subject)) (t[g.grade] ??= {})[g.subject] = g.fee ? { p50: g.fee.p50, academies: g.fee.academies } : null;
  return t;
};

/**
 * 빌드용: 학교 자료(schools.json)와 지역 통계(region-stats.json)로
 *  - 묶음 buckets[번호] = { at, schedAt, nation, areas: {지역ID: 동네 정보}, s: {코드: 학교(+ 학사 일정 sched)} } (data/s/<번호>.json)
 *  - sched: scripts/ingest-school-schedule.ts가 받은 45일 전~100일 뒤 큰 일정 (없으면 빼고)
 *  - meals: scripts/ingest-school-meals.ts가 받은 7일 치 점심 [날짜, 음식들, 열량] (없으면 빼고)
 *  - 지역별 학교 목록 lists[지역ID] = [[코드, 이름, 학교급, 설립, 동]] (data/sr/<지역ID>.json)
 *  - 이름 찾기용 전국 목록 index = [[코드, 이름, 학교급, 지역 이름]] (data/schools-index.json)
 */
export function schoolBundles(file, stats, sched, meals, dongCounts) {
  const nation = gradeTable(stats.nation?.gradeFees);
  const areaOf = new Map(stats.regions.map((r) => [r.id, { id: r.id, short: r.regionShort, zone: r.zone, academies: r.academies, gf: gradeTable(r.gradeFees) }]));
  const breaks = breakStats(file.schools, sched, areaOf);
  // 학교 쪽에서 '이 동네 학교들은 언제 방학하나'를 보이려고 지역 방학 통계를 동네 정보에 붙인다
  for (const [id, by] of Object.entries(breaks?.regions ?? {})) areaOf.get(id).brk = by;
  const buckets = Array.from({ length: SCHOOL_BUCKETS }, () => ({ at: file.fetchedAt, schedAt: sched?.fetchedAt, mealsAt: meals?.fetchedAt, nation, areas: {}, s: {} }));
  const lists = {};
  // 이름 찾기용 전국 목록 [코드, 이름, 학교급, 지역 이름]
  const index = [];
  for (const sc of file.schools) {
    const b = buckets[schoolBucket(sc.code)];
    const ev = sched?.schools?.[sc.code];
    const ml = meals?.schools?.[sc.code];
    const area = sc.region && areaOf.get(sc.region);
    const dong = dongOf([sc.addr, sc.addr2].filter(Boolean).join(' ')) ?? '';
    // 같은 동 학원·교습소 수(학원 찾기의 동 거르기와 같은 dongOf로 센 catalog.json zones[].dongs)
    const near = area && dong ? dongCounts?.get(area.id)?.get(dong) : undefined;
    b.s[sc.code] = { ...sc, ...(ev?.length ? { sched: ev } : {}), ...(ml?.length ? { meals: ml } : {}), ...(near ? { near } : {}) };
    index.push([sc.code, sc.name, sc.kind, area ? `${area.short} ${area.zone}` : sc.officeName.replace(/교육청$/, '')]);
    if (area) {
      b.areas[area.id] = area;
      // 다섯째 칸 동: 학원 쪽 '가까운 학교'가 같은 동 학교를 고르는 데 쓴다
      (lists[area.id] ??= []).push([sc.code, sc.name, sc.kind, sc.found ?? '', dong]);
    }
  }
  const order = (k) => (/초등/.test(k) ? 0 : /중학/.test(k) ? 1 : /고등/.test(k) ? 2 : 3);
  for (const l of Object.values(lists)) l.sort((a, b) => order(a[2]) - order(b[2]) || a[1].localeCompare(b[1], 'ko'));
  index.sort((a, b) => a[1].localeCompare(b[1], 'ko'));
  return { buckets, lists, index, fetchedAt: file.fetchedAt, total: file.schools.length, breaks };
}

/** 올해 기준 몇 년째인지 (설립일 기준) */
function yearsSince(iso, now = new Date()) {
  if (!iso) return null;
  const y = now.getFullYear() - Number(iso.slice(0, 4));
  return y >= 0 ? y + 1 : null;
}

/** 오늘 이후 첫 방학·개학 (제목·설명에 쓴다) */
function nextBreak(s, today) {
  const t = today ?? new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
  const up = (s.sched ?? []).filter((e) => e[1] >= t);
  const brk = up.find((e) => /방학/.test(e[2]) && !/방학식/.test(e[2]));
  const open = brk ? up.find((e) => /개학/.test(e[2]) && e[0] > brk[0]) : null;
  return brk ? { brk, open } : null;
}

/**
 * 검색 노출 기준: 학사 일정이나 급식이 있는 학교만 (기본 정보뿐인 쪽은 검색 노출·사이트맵에서 뺀다, 쪽은 열림).
 * 학원 쪽(lib/academy-page.mjs academyIndexable)과 같은 원칙 (2026-12-13 애드센스 거절 뒤 호규상 2026-12-20 "추정 원인부터 고쳐")
 */
export const schoolIndexable = (s) => !!(s.sched?.length || s.meals?.length);

/** 제목·설명·검색 노출 */
export function schoolMeta(s, area, today) {
  const where = area?.zone ? `${area.short} ${area.zone}` : s.officeName.replace(/교육청$/, '');
  const nb = nextBreak(s, today);
  const title = `${s.name} ${upcomingMeals(s, today).length ? '급식·' : ''}${nb ? '방학 일정·' : ''}개교기념일·주소 - ${where}`;
  const parts = [`${s.name}(${s.addr ?? where})`, [s.found, s.kind].filter(Boolean).join(' ')];
  const ml = upcomingMeals(s, today)[0];
  if (ml) parts.push(`${fmtMonthDay(ml[0])} 점심 ${ml[1].slice(0, 4).join(', ')}`);
  if (nb) parts.push(`${nb.brk[2]} ${fmtDate(nb.brk[0])}부터${nb.open ? `, ${nb.open[2]} ${fmtDate(nb.open[0])}` : ''}`);
  if (s.anniv) parts.push(`개교기념일 ${monthDay(s.anniv)}`);
  if (s.opened) parts.push(`설립 ${fmtDate(s.opened)}`);
  if (realPhone(s.tel)) parts.push(`전화 ${s.tel}`);
  return { title, description: parts.join(' · ') + '. 교육부 나이스 학교기본정보·학사일정·급식식단 기준.', robots: { index: schoolIndexable(s), follow: true } };
}

/** 본문 (서버 함수와 브라우저 앱이 같이 쓴다) */
export function schoolBody(s, area, nation, { url, fetchedAt, siblings, schedAt, mealsAt, today } = {}) {
  const grade = gradeOf(s.kind);
  const tel = realPhone(s.tel);
  const yrs = yearsSince(s.opened);
  const where = area?.zone ? `${area.short} ${area.zone}` : s.officeName;
  const hs = [s.hsType, s.special && s.special !== s.hsType ? s.special : null].filter(Boolean).join(' · ');
  const rows = [
    ['학교급', s.kind],
    ['설립', s.found],
    ['남녀', s.coed],
    ['고교 유형', hs || null],
    ['계열', s.track && s.track !== '해당없음' ? s.track : null],
    // 학과: 일반고의 과정 이름(인문사회과정 등)은 수집 때 빼고 남은 것 (특성화고·종합고 등)
    ['학과', s.majors?.length ? `${s.majors.slice(0, 12).join(', ')}${s.majors.length > 12 ? ` 외 ${s.majors.length - 12}개` : ''}` : null],
    ['주간·야간', s.day && s.day !== '주간' ? s.day : null],
    ['주소', [s.zip ? `(${s.zip})` : null, s.addr, s.addr2].filter(Boolean).join(' ')],
    ['전화', tel],
    ['팩스', realPhone(s.fax)],
    ['관할', [s.officeName, s.sub].filter(Boolean).join(' · ')],
  ].filter(([, v]) => v);
  const hist = [
    s.opened ? ['설립일', `${fmtDate(s.opened)}${yrs ? ` (올해 ${yrs}년째)` : ''}`] : null,
    s.anniv ? ['개교기념일', `${monthDay(s.anniv)} (${s.anniv.slice(0, 4)}년 개교)`] : null,
  ].filter(Boolean);
  const links = [
    s.web ? ['home', s.web, '학교 홈페이지'] : null,
    ['pin', `https://map.naver.com/p/search/${encodeURIComponent(`${s.name} ${s.addr ?? ''}`.trim())}`, '지도에서 보기'],
    area ? ['chart', `/regions/${area.id}`, `${area.zone} 학원비 보기`] : null,
  ].filter(Boolean);
  const fees = grade && area ? GRADE_SUBJECTS.map((sub) => ({ sub, x: area.gf?.[grade]?.[sub] ?? null, n: nation?.[grade]?.[sub] ?? null })) : [];
  const hasFee = fees.some((f) => f.x);
  // 학교와 같은 동의 학원 목록(학원 찾기 화면이 동으로 거른다)
  const dong = dongOf([s.addr, s.addr2].filter(Boolean).join(' '));
  return `<div class="wrap school">
<nav class="crumb" aria-label="위치"><a href="/">홈</a> › ${area ? `<a href="/regions/${esc(area.id)}">${esc(where)}</a> › ` : ''}<span>${esc(s.name)}</span></nav>
<header class="page-head"><div><p class="kicker">${esc([where, s.found, s.kind].filter(Boolean).join(' · '))}</p><h1>${esc(s.name)}</h1>${s.en ? `<p class="sub">${esc(s.en)}</p>` : ''}
<ul class="ulinks" aria-label="바로 가기">${links.map(([ic, href, label]) => `<li><a href="${esc(href)}"${href.startsWith('http') ? ' rel="noopener" target="_blank"' : ''}><span class="ul-ic" data-ul="${ic}"></span>${esc(label)}</a></li>`).join('')}</ul></div></header>
${mealsHtml(s, mealsAt, today)}
${schedHtml(s, area, schedAt, today)}
<section class="band" aria-labelledby="info-h"><header class="sec-head"><div><h2 id="info-h">기본 정보</h2></div></header>${kvTable(rows)}</section>
${hist.length ? `<section class="band" aria-labelledby="hist-h"><header class="sec-head"><div><h2 id="hist-h">연혁</h2></div></header>${kvTable(hist)}</section>` : ''}
${area ? `<section class="band" aria-labelledby="near-h"><header class="sec-head"><div><h2 id="near-h">${esc(area.zone)} 학원비</h2></div></header>
<p>${esc(where)}에는 학원과 교습소가 ${area.academies.toLocaleString('ko-KR')}곳 있습니다.${dong && s.near ? ` 학교와 같은 ${esc(dong)}에는 ${s.near.toLocaleString('ko-KR')}곳이 있습니다.` : ''}${hasFee ? ` 아래는 과정명에 ‘${GRADE_WORD[grade]}’이 적힌 교습소가 교육청에 신고한 교습비의 중간값입니다.` : ''}</p>
${hasFee ? `<div class="table-wrap"><table><thead><tr><th scope="col">과목</th><th scope="col" class="n">${esc(area.zone)}</th><th scope="col" class="n">전국</th></tr></thead><tbody>${fees.map(({ sub, x, n }) => `<tr><th scope="row">${GRADE_WORD[grade]} ${esc(sub)}</th><td class="n">${x ? `${won(x.p50)} <small>${x.academies}곳</small>` : '—'}</td><td class="n">${n ? won(n.p50) : '—'}</td></tr>`).join('')}</tbody></table></div>
<p class="page-note">빈칸(—)은 금액이 적힌 교습소가 30곳보다 적은 경우입니다. 학원 금액은 지역마다 공개 여부가 달라 교습소 금액만 셌고, 적용 기간(1개월·4주 등)은 공개 자료에 없습니다.</p>` : ''}
<p class="row go-row">${dong ? `<a class="btn" href="/search?area=${encodeURIComponent(`${s.office}|${area.zone}`)}&amp;dong=${encodeURIComponent(dong)}&amp;view=list">${esc(dong)} 학원${s.near ? ` ${s.near.toLocaleString('ko-KR')}곳 보기` : ' 찾기'}</a>` : ''}<a class="btn" href="/regions/${esc(area.id)}">${esc(area.zone)} 학원·교습비 전체 보기</a></p></section>` : ''}
${sibHtml(s, area, siblings)}
<section class="band" aria-labelledby="src-h"><header class="sec-head"><div><h2 id="src-h">출처</h2></div></header><p>교육부 나이스(NEIS) 교육정보 개방포털 학교기본정보${s.loaded ? ` · 자료 기준일 ${esc(fmtDate(s.loaded))}` : ''}${fetchedAt ? ` · 받은 시각 ${esc(fmtDateTime(fetchedAt))}` : ''}</p><p>학원비는 같은 포털의 학원교습소정보로 배우셈이 계산했습니다. 공개 자료를 옮긴 것이며 실제와 다를 수 있습니다.</p>${correctionFormHtml('school', s.name, s.code, url ?? `/schools/${s.code}`)}</section>
</div>`;
}

/** 학교급 열쇠 (겨울방학 통계·동네 방학 한 줄) */
const KIND = (k) => (/초등/.test(k) ? '초등' : /중학/.test(k) ? '중학' : /고등/.test(k) ? '고등' : null);

/**
 * 겨울방학 통계 (학사일정 기준). 학교마다 '겨울방학'(방학식 말고) 첫날을 시도·시군구 × 학교급으로 모으고
 * { at, regions, offices: [가장 많은 날, 가장 이른 날, 가장 늦은 날, 학교 수] }, 전국 학교급별 요약 nation을 낸다.
 * nation[학교급] = { start: 시작일 통계, long: 방학이 2월 15일 넘어 이어지는(학년말까지 한 번에 쉬는) 학교 수, n: 학교 수, open: 그 밖의 학교 개학일 통계 }
 * (2026-12-21 확인: 학교 1만 2천여 곳 중 7,600여 곳은 방학이 2월 말까지 이어지고, 1월 말에 끝나는 2천여 곳만 2월에 개학)
 */
export function breakStats(schools, sched, areaOf) {
  if (!sched?.schools) return null;
  const add = (o, key, kind, d) => (((o[key] ??= {})[kind] ??= []).push(d));
  const reg = {};
  const off = {};
  const nat = {};
  for (const sc of schools) {
    const kind = KIND(sc.kind);
    const list = sched.schools[sc.code] ?? [];
    const ev = list.find((e) => /겨울방학/.test(e[2]) && !/식/.test(e[2]));
    if (!kind || !ev) continue;
    if (sc.region && areaOf.get(sc.region)) add(reg, sc.region, kind, ev[0]);
    add(off, sc.office, kind, ev[0]);
    const n = (nat[kind] ??= { start: [], open: [], long: 0 });
    n.start.push(ev[0]);
    // 학년말까지 이어지는 방학: 끝나는 날이 그 학년도 2월 15일 뒤
    if (ev[1].slice(5) >= '02-15' && ev[1].slice(5) < '03-15') n.long++;
    else {
      const op = list.find((e) => /개학/.test(e[2]) && e[0] > ev[0]);
      if (op) n.open.push(op[0]);
    }
  }
  const stat = (ds) => {
    ds.sort();
    const cnt = {};
    for (const d of ds) cnt[d] = (cnt[d] ?? 0) + 1;
    const mode = Object.entries(cnt).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
    return [mode, ds[0], ds[ds.length - 1], ds.length];
  };
  const sum = (o) => Object.fromEntries(Object.entries(o).map(([k, by]) => [k, Object.fromEntries(Object.entries(by).map(([kind, ds]) => [kind, stat(ds)]))]));
  const nation = Object.fromEntries(Object.entries(nat).map(([kind, n]) => [kind, { start: stat(n.start), n: n.start.length, long: n.long, open: n.open.length ? stat(n.open) : null }]));
  return { at: sched.fetchedAt, regions: sum(reg), offices: sum(off), nation };
}

/** 다가오는 학사 일정 (오늘 이후 끝나는 것만, 여덟 줄까지) */
/** 같은 동네 같은 학교급의 겨울방학 시작일 (지역 통계가 있을 때) */
function areaBreakNote(s, area) {
  const b = area?.brk?.[KIND(s.kind)];
  if (!b || b[3] < 2) return '';
  const range = b[1] === b[2] ? `모두 ${fmtMonthDay(b[1])}에 시작합니다` : `${fmtMonthDay(b[1])}~${fmtMonthDay(b[2])} 사이에 시작하고, 가장 많은 날은 ${fmtMonthDay(b[0])}입니다`;
  return `<p class="page-note">${esc(area.zone)} ${esc(s.kind)} ${b[3]}곳의 겨울방학은 ${range}.</p>`;
}

function schedHtml(s, area, schedAt, today) {
  const t = today ?? new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
  const list = (s.sched ?? []).filter((e) => e[1] >= t).slice(0, 8);
  if (!list.length) return '';
  // 날짜 안에서는 줄을 꺾지 않는다(붙은 공백): 좁은 칸에서 '~' 뒤에서만 꺾인다
  const nb = (d) => d.replace(/ /g, '\u00a0');
  const when = ([a, b]) => (a === b ? nb(fmtDate(a)) : `${nb(fmtDate(a))} ~ ${nb(a.slice(0, 4) === b.slice(0, 4) ? fmtMonthDay(b) : fmtDate(b))}`);
  return `<section class="band" aria-labelledby="sched-h"><header class="sec-head"><div><h2 id="sched-h">다가오는 학사 일정</h2><p class="sub small">방학·개학·시험·행사 같은 큰 일정만 골랐습니다. 학교가 나이스에 올린 일정이라 바뀔 수 있습니다.</p></div></header>
${kvTable(list.map((e) => [when(e), e[2]]))}${areaBreakNote(s, area)}${schedAt ? `<p class="page-note">나이스 학사일정 ${esc(fmtDateTime(schedAt))} 받음</p>` : ''}</section>`;
}

/** 다가오는 점심 급식 (오늘부터 5일) */
const upcomingMeals = (s, today) => {
  const t = today ?? new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
  return (s.meals ?? []).filter((m) => m[0] >= t).slice(0, 5);
};

function mealsHtml(s, mealsAt, today) {
  const list = upcomingMeals(s, today);
  if (!list.length) return '';
  const day = (d) => `${fmtMonthDay(d)} (${'일월화수목금토'[new Date(`${d}T12:00:00Z`).getUTCDay()]})`;
  return `<section class="band" aria-labelledby="meal-h"><header class="sec-head"><div><h2 id="meal-h">점심 급식</h2><p class="sub small">알레르기 번호는 뺐습니다. 학교 사정으로 바뀔 수 있으니 알레르기가 있으면 학교 공지를 확인해 주세요.</p></div></header>
${kvTable(list.map(([d, dish, kcal]) => [day(d), `${dish.join(', ')}${kcal ? ` · ${kcal}kcal` : ''}`]))}${mealsAt ? `<p class="page-note">나이스 급식식단정보 ${esc(fmtDateTime(mealsAt))} 받음</p>` : ''}</section>`;
}

/** 같은 동네(시군구) 같은 학교급 학교: 지역별 목록(data/sr)에서 이 학교를 빼고 */
function sibHtml(s, area, siblings) {
  if (!area || !siblings?.length) return '';
  const same = siblings.filter((x) => x[0] !== s.code && x[2] === s.kind);
  if (!same.length) return '';
  return `<section class="band" aria-labelledby="sib-h"><header class="sec-head"><div><h2 id="sib-h">${esc(area.zone)} ${esc(s.kind)} (${same.length + 1}곳)</h2></div></header>
<ul class="row school-chips">${same.map(([code, name]) => `<li><a class="chip" href="/schools/${esc(code)}">${esc(name)}</a></li>`).join('')}</ul>
<p class="row go-row"><a class="btn" href="/regions/${esc(area.id)}#school-h">${esc(area.zone)} 학교 모두 보기</a></p></section>`;
}

/** 검색엔진용 구조 정보 */
export function schoolLd(s, url) {
  const type = /초등/.test(s.kind) ? 'ElementarySchool' : /중학/.test(s.kind) ? 'MiddleSchool' : /고등/.test(s.kind) ? 'HighSchool' : 'School';
  return JSON.stringify({
    '@context': 'https://schema.org', '@type': type, name: s.name, alternateName: s.en, url, sameAs: s.web,
    address: s.addr ? { '@type': 'PostalAddress', streetAddress: s.addr, postalCode: s.zip, addressCountry: 'KR' } : undefined,
    telephone: realPhone(s.tel) ?? undefined, foundingDate: s.opened,
  }).replace(/</g, '\\u003c');
}

/** 껍데기(school.html)에 제목·설명·표준 주소·본문을 넣는다 */
export function renderSchoolPage(shell, s, area, nation, { siteUrl, brand, fetchedAt, siblings, schedAt, mealsAt }) {
  const { title, description } = schoolMeta(s, area);
  const url = `${siteUrl}/schools/${encodeURIComponent(s.code)}`;
  const full = `${title} | ${brand}`;
  return shell
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(full)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`)
    .replace(/<meta name="robots" content="[^"]*">/, `<meta name="robots" content="${schoolIndexable(s) ? 'index' : 'noindex'}, follow">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(full)}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(description)}">`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${esc(url)}">`)
    .replace('</head>', `<link rel="canonical" href="${esc(url)}">\n<script type="application/ld+json">${schoolLd(s, url)}</script>\n</head>`)
    .replace('<!--SCHOOL-->', schoolBody(s, area, nation, { url, fetchedAt, siblings, schedAt, mealsAt }));
}
