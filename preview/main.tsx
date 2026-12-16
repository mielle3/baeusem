import { createRoot, hydrateRoot } from 'react-dom/client';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { getLoc, navigate, subscribe } from './router';
import { getAcademy, publicAcademy } from '@/lib/data/repo';
import { SiteFooter, SiteHeader } from '@/components/SiteChrome';
import { siteConfig } from '@/lib/config';
import { resolveRoute } from './routes';

declare const __SITE__: boolean;
const SITE = typeof __SITE__ !== 'undefined' && __SITE__;

// claude.ai 미리보기 페이지에서는 확인 창(confirm)이 뜨지 않으므로 바로 진행한다 (정적 사이트에서는 그대로)
if (!SITE) window.confirm = () => true;

// 공개 API 호출(/api/academies/:id)을 정적 자료에서 응답 — 서버 없이 비교함이 동작하도록
const realFetch = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const m = url.match(/\/api\/academies\/([^/?]+)$/);
  if (m) {
    const a = await getAcademy(decodeURIComponent(m[1]!));
    return new Response(JSON.stringify(a ? publicAcademy(a) : { error: { code: 'not_found' } }), { status: a ? 200 : 404, headers: { 'content-type': 'application/json' } });
  }
  return realFetch(input, init);
};

// GET 검색 폼은 페이지 안 이동으로 바꾼다
document.addEventListener('submit', (e) => {
  const form = e.target as HTMLFormElement;
  if (e.defaultPrevented || (form.method || 'get').toLowerCase() !== 'get') return;
  e.preventDefault();
  const q = new URLSearchParams();
  new FormData(form).forEach((v, k) => typeof v === 'string' && v !== '' && q.set(k, v));
  const action = form.getAttribute('action') || getLoc().path;
  navigate(`${action}${q.toString() ? '?' + q : ''}`);
});

function Route({ initial }: { initial: ReactNode }) {
  const loc = useSyncExternalStore(subscribe, getLoc, getLoc);
  const [el, setEl] = useState<ReactNode>(initial);
  const [shownLoc, setShownLoc] = useState(initial === undefined ? null : loc);
  useEffect(() => {
    if (loc === shownLoc) return; // 첫 화면은 이미 그려져 있음 (다시 그리지 않음)
    let live = true;
    resolveRoute(loc.path, Object.fromEntries(loc.query.entries()))
      .then(({ el, meta }) => {
        if (!live) return;
        setEl(el);
        setShownLoc(loc);
        if (SITE) document.title = meta.title ? `${meta.title} | ${siteConfig.brandName}` : `${siteConfig.brandName} · 우리 동네 학원비 비교와 평생교육 찾기`;
        if (SITE) syncHeadMeta(loc.path, meta);
      })
      .catch(() => live && setEl(<p className="wrap">화면을 그리지 못했습니다.</p>));
    return () => {
      live = false;
    };
  }, [loc]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{el}</>;
}

/** 화면을 바꿀 때 검색엔진용 머리 정보도 그 화면 것으로 (미리 그리지 않은 학원 상세 등은 첫 화면 것을 물려받기 때문) */
function syncHeadMeta(path: string, meta: { description?: string | null; robots?: unknown }) {
  const set = (sel: string, make: () => Element, attr: string, val: string) => {
    let el = document.head.querySelector(sel);
    if (!el) { el = make(); document.head.appendChild(el); }
    el.setAttribute(attr, val);
  };
  const r = (siteConfig.indexing ? meta.robots : { index: false, follow: false }) as { index?: boolean; follow?: boolean } | undefined;
  const robots = r ? `${r.index === false ? 'noindex' : 'index'}, ${r.follow === false ? 'nofollow' : 'follow'}` : 'index, follow';
  set('meta[name="robots"]', () => Object.assign(document.createElement('meta'), { name: 'robots' }), 'content', robots);
  const url = siteConfig.siteUrl.replace(/\/$/, '') + (path === '/' ? '/' : path);
  set('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), 'href', url);
  set('meta[property="og:url"]', () => { const m = document.createElement('meta'); m.setAttribute('property', 'og:url'); return m; }, 'content', url);
  if (meta.description) set('meta[name="description"]', () => Object.assign(document.createElement('meta'), { name: 'description' }), 'content', meta.description);
}

function App({ initial }: { initial?: ReactNode }) {
  return (
    <>
      {!SITE && <p className="preview-note" role="note">미리보기 버전입니다. 이 화면에서는 지도 바탕(도로·건물)이 보이지 않고 학원 위치 점과 반경만 보입니다. 백업 파일 내보내기·메일 보내기는 동작하지 않을 수 있고, 지우기는 확인 창 없이 바로 실행됩니다.</p>}
      <SiteHeader />
      <main id="main"><Route initial={initial} /></main>
      <SiteFooter />
    </>
  );
}

const rootEl = document.getElementById('root')!;
if (SITE && rootEl.firstElementChild) {
  // 정적 사이트: 미리 그려 둔 HTML 위에 그대로 동작을 붙인다(hydrate) → 화면을 다시 그리지 않아 깜빡이지 않음.
  // 주소에 조건(?…)이 붙은 화면은 미리 그린 것과 내용이 달라, 같은 화면을 만든 뒤 한 번에 바꿔 끼운다.
  const loc = getLoc();
  resolveRoute(loc.path, Object.fromEntries(loc.query.entries())).then(({ el, meta }) => {
    // 미리 그린 화면이 이 주소의 것이 아니면(없는 주소를 첫 화면으로 넘긴 경우 등) 붙이지 않고 바꿔 끼운다
    if (rootEl.dataset.path !== loc.path) {
      // 미리 그리지 않은 화면(학원 상세 등): 첫 화면의 제목·검색엔진 정보를 이 화면 것으로 바꾼다
      document.title = meta.title ? `${meta.title} | ${siteConfig.brandName}` : `${siteConfig.brandName} · 우리 동네 학원비 비교와 평생교육 찾기`;
      syncHeadMeta(loc.path, meta);
    }
    if (loc.query.toString() || rootEl.dataset.path !== loc.path) createRoot(rootEl).render(<App initial={el} />);
    else hydrateRoot(rootEl, <App initial={el} />);
  });
} else createRoot(rootEl).render(<App />);
