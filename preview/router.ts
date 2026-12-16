// 화면 이동.
//  - 미리보기(claude.ai): 주소창 대신 페이지 안에서 경로를 기억한다 (claude.ai 페이지는 #경로·쿼리를 넘기지 않음)
//  - 정적 사이트(__SITE__): 실제 주소창을 쓴다 (history.pushState, 뒤로 가기)
declare const __SITE__: boolean;
const SITE = typeof __SITE__ !== 'undefined' && __SITE__;
type Loc = { path: string; query: URLSearchParams };
const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
let loc: Loc = SITE && typeof location !== 'undefined' ? { path: norm(location.pathname), query: new URLSearchParams(location.search) } : { path: '/', query: new URLSearchParams() };
if (SITE && typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    loc = { path: norm(location.pathname), query: new URLSearchParams(location.search) };
    for (const f of subs) f();
  });
}
const subs = new Set<() => void>();
const history: string[] = [];

export function getLoc() {
  return loc;
}
export function subscribe(f: () => void) {
  subs.add(f);
  return () => subs.delete(f);
}
export function navigate(href: string, push = true) {
  const u = new URL(href, 'https://preview.local' + loc.path);
  if (SITE) {
    const target = u.pathname + u.search + u.hash;
    if (push) window.history.pushState(null, '', target);
    else window.history.replaceState(null, '', target);
  } else if (push) history.push(loc.path + (loc.query.toString() ? '?' + loc.query : ''));
  loc = { path: norm(u.pathname), query: u.searchParams };
  for (const f of subs) f();
  if (u.hash) setTimeout(() => document.getElementById(u.hash.slice(1))?.scrollIntoView(), 50);
  else window.scrollTo(0, 0);
}
export function back() {
  if (SITE) return window.history.back();
  const h = history.pop();
  if (h) navigate(h, false);
}
export function isInternal(href: string) {
  return href.startsWith('/') && !href.startsWith('//');
}

/** 사전 렌더링(Node)에서 화면을 그리기 전에 현재 경로를 맞춘다 */
export function setLocForRender(path: string, query: URLSearchParams) {
  loc = { path: norm(path), query };
}
