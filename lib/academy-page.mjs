import { correctionFormHtml } from './correction.mjs';
import { expandAcademy } from './data/compact.mjs';
import { fmtDate } from './date.mjs';
import { dongOf } from './dong.mjs';
/**
 * 학원 상세(/academies/:id)를 서버에서 내용이 담긴 HTML로 그린다.
 * 학원이 13만 곳을 넘어 미리 그린 파일로는 Cloudflare Pages 파일 수 한도에 걸리므로,
 * 빌드는 학원 자료를 묶음(data/a/<번호>.json)으로 나눠 두고 Pages Function이 요청 때 이 모듈로 그린다.
 * 빌드(preview/build-site.mjs)와 함수(functions/academies/[id].ts)가 같은 묶음 번호·같은 화면을 쓰도록 한곳에 둔다.
 */

export const BUCKETS = 1024;

/** 학원 ID → 묶음 번호 (0 ~ BUCKETS-1) */
export function bucketOf(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h % BUCKETS;
}

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const won = (n) => (n >= 10000 ? `${(Math.round(n / 1000) / 10).toLocaleString('ko-KR')}만 원` : `${n.toLocaleString('ko-KR')}원`);
/** 교습비 적용 기간·총교습시간 (‘1개월 · 960분’) */
const span = (f) => {
  const p = f?.period;
  const per = p?.value ? (p.unit === 'month' ? `${p.value}개월` : p.unit === 'weeks' ? `${p.value}주` : p.unit === 'days' ? `${p.value}일` : '') : '';
  return [per, f?.totalMinutes ? `${f.totalMinutes.toLocaleString('ko-KR')}분` : ''].filter(Boolean).join(' · ');
};
/** 항목·값 표 (사이트 공용 kv-table). 학교 쪽(lib/school-page.mjs)도 쓴다 */
export const kvTable = (rows) => `<div class="table-wrap"><table class="kv-table"><tbody>${rows.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div>`;
const realPhone = (p) => (p && !/^0\d{1,2}-0{3,4}-0{4}$/.test(p) ? p : null);

/**
 * 검색 노출 기준: 교육청에 신고한 교습비가 하나라도 있는 학원만.
 * 과정·금액이 없는 곳은 이름·주소·전화뿐이라 검색엔진·애드센스에 '가치가 적은 자동 생성 쪽'으로 보인다
 * (2026-12-13 애드센스 거절 뒤 호규상 2026-12-20 "추정 원인부터 고쳐"). 쪽은 그대로 열리고 검색 노출·사이트맵에서만 빠진다.
 */
export const academyIndexable = (a) => (a.courses ?? []).some((c) => typeof c.fee?.amount === 'number' && c.fee.amount > 0);

/** 화면에 쓰는 문장들 (제목·설명·검색 노출) */
export function academyMeta(a) {
  const fees = (a.courses ?? []).map((c) => c.fee?.amount).filter((n) => typeof n === 'number' && n > 0);
  const min = fees.length ? Math.min(...fees) : null;
  const where = [a.zone, a.kind].filter(Boolean).join(' ');
  const title = `${a.name} - ${where} 교습비·과정`;
  const parts = [`${a.name}(${a.address?.road ?? a.zone ?? ''})`];
  if (a.realm) parts.push(`분야 ${a.realm.replace(/\./g, '·')}`);
  if (min != null) parts.push(`교육청 신고 교습비 ${won(min)}부터, 과정 ${fees.length}개`);
  else parts.push('교육청 등록 정보');
  if (a.capacityTotal) parts.push(`정원 ${a.capacityTotal.toLocaleString('ko-KR')}명`);
  if (a.establishedOn) parts.push(`${a.establishedOn.slice(0, 4)}년 개설`);
  return { title, description: parts.join(' · ') + '.', robots: academyIndexable(a) ? { index: true, follow: true } : { index: false, follow: true } };
}

/**
 * 가까운 학교: 학원과 같은 동에 있는 초·중·고 (지역 학교 목록 data/sr/<지역ID>.json의 다섯째 칸 동으로 고름).
 * 칸 안의 내용만 돌려준다. 칸 틀(section, id near-sch-h)은 서버 화면(.band)과 앱 화면(app/academies/[id], .stack)이 각자 씌운다.
 */
export function nearSchoolsHtml(a, regionId, rows) {
  const dong = dongOf([a.address?.road, a.address?.detail].filter(Boolean).join(' '));
  const order = (k) => (/초등/.test(k) ? 0 : /중학/.test(k) ? 1 : /고등/.test(k) ? 2 : 3);
  const near = dong ? (rows ?? []).filter((r) => r[4] === dong).sort((x, y) => order(x[2]) - order(y[2]) || x[1].localeCompare(y[1], 'ko')) : [];
  if (!near.length) return '';
  return `<header class="sec-head"><div><h2 id="near-sch-h">가까운 학교 (${esc(dong)} ${near.length}곳)</h2><p class="sub small">같은 동에 있는 학교입니다. 눌러서 급식과 방학 일정을 볼 수 있습니다.</p></div></header>
<ul class="row school-chips">${near.map(([code, name]) => `<li><a class="chip" href="/schools/${esc(code)}">${esc(name)}</a></li>`).join('')}</ul>
<p class="row go-row"><a class="btn" href="/regions/${esc(regionId)}#school-h">${esc(a.zone ?? '이 지역')} 학교 모두 보기</a></p>`;
}

/** 본문 HTML (브라우저에서 앱이 뜨면 같은 자리를 앱 화면으로 바꾼다) */
export function academyBody(packed, regionId, image, url, schools) {
  const a = expandAcademy(packed); // data/a 묶음은 늘 같은 값을 뺀 꼴(lib/data/compact.mjs)
  const near = regionId ? nearSchoolsHtml(a, regionId, schools) : '';
  const courses = (a.courses ?? []).filter((c) => c.rawName || c.fee);
  const phone = realPhone(a.phone);
  const years = a.establishedOn ? Math.max(0, new Date().getFullYear() - Number(a.establishedOn.slice(0, 4))) : null;
  const rows = [
    ['구분', a.kind],
    ['운영 상태', a.status],
    ['분야', a.realm?.replace(/\./g, '·')],
    ['주소', [a.address?.road, a.address?.detail].filter(Boolean).join(' ')],
    ['전화', phone],
    ['정원 합계', a.capacityTotal ? `${a.capacityTotal.toLocaleString('ko-KR')}명` : null],
    ['개설일', a.establishedOn ? `${fmtDate(a.establishedOn)}${years != null ? ` (운영 ${years}년째)` : ''}` : null],
    ['등록 교육청', a.officeName],
  ].filter(([, v]) => v);
  return `<div class="wrap ssr-academy">
<nav class="crumb" aria-label="위치"><a href="/">홈</a> › ${regionId ? `<a href="/regions/${esc(regionId)}">${esc(a.zone ?? '지역')}</a> › ` : ''}<span>${esc(a.name)}</span></nav>
<header class="page-head"><p class="kicker">${esc([a.zone, a.kind].filter(Boolean).join(' · '))}</p><h1>${esc(a.name)}</h1></header>
${image ? `<figure class="entity-photo ep-${esc(image.kind)}"><img src="${esc(image.src)}" alt="${esc(image.alt)}"><figcaption>${image.kind === 'photo' ? '사진' : '로고'}: ${esc(image.credit)} · ${esc(image.license)} · <a href="${esc(image.sourceUrl)}">${esc(image.via)}</a></figcaption></figure>` : ''}
<section class="band"><header class="sec-head"><div><h2>기본 정보</h2></div></header>${kvTable(rows)}</section>
<section class="band"><header class="sec-head"><div><h2>과정별 교습비</h2></div></header>${courses.length
    ? `<table><thead><tr><th scope="col">과정</th><th scope="col">교습비</th><th scope="col">기간·시간</th><th scope="col">기준일</th></tr></thead><tbody>${courses.map((c) => `<tr><th scope="row">${esc(c.rawName ?? c.subject ?? '')}</th><td>${c.fee?.amount ? won(c.fee.amount) : '—'}</td><td>${esc(span(c.fee) || '—')}</td><td>${c.fee?.asOf ? esc(fmtDate(c.fee.asOf)) : ''}</td></tr>`).join('')}</tbody></table>`
    : '<p>공개 자료에서 이 시설의 과정별 교습비를 찾지 못했습니다. 상담 때 과정별 금액과 교재비·차량비를 확인해 주세요.</p>'}</section>
${near ? `<section class="band" aria-labelledby="near-sch-h">${near}</section>` : ''}
<section class="band"><header class="sec-head"><div><h2>출처</h2></div></header><p>교육부 나이스(NEIS) 교육정보 개방포털 학원교습소정보 · 자료 기준일 ${esc(fmtDate(a.sourceAsOf))}${a.feeSource ? ` · 과정별 교습비: ${esc(a.feeSource.label)}${a.feeSource.asOf ? ` (기준일 ${esc(fmtDate(a.feeSource.asOf))})` : ''}` : ''}</p><p>공개 자료를 옮긴 것이며 실제와 다를 수 있습니다.</p>${correctionFormHtml('academy', a.name, a.id, url)}</section>
</div>`;
}

/** 껍데기(academy.html)에 제목·설명·표준 주소·본문을 넣는다 */
export function renderAcademyPage(shell, a, { siteUrl, brand, regionId, image, schools }) {
  const { title, description, robots } = academyMeta(a);
  const url = `${siteUrl}/academies/${encodeURIComponent(a.id)}`;
  const full = `${title} | ${brand}`;
  const ld = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'EducationalOrganization', name: a.name, url,
    address: a.address?.road ? { '@type': 'PostalAddress', streetAddress: a.address.road, addressCountry: 'KR' } : undefined,
    telephone: realPhone(a.phone) ?? undefined,
    foundingDate: a.establishedOn ?? undefined,
    image: image ? `${siteUrl}${image.src}` : undefined,
  }).replace(/</g, '\\u003c');
  return shell
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(full)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`)
    .replace(/<meta name="robots" content="[^"]*">/, `<meta name="robots" content="${robots.index ? 'index' : 'noindex'}, follow">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(full)}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(description)}">`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${esc(url)}">`)
    .replace('</head>', `<link rel="canonical" href="${esc(url)}">\n<script type="application/ld+json">${ld}</script>\n</head>`)
    .replace('<!--ACADEMY-->', academyBody(a, regionId, image, url, schools));
}
