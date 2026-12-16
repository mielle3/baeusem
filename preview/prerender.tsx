/**
 * 정적 사이트 사전 렌더링 (Node에서 실행). 경로마다 화면 HTML과 메타(제목·설명·검색 노출)를 돌려준다.
 * 자료가 필요한 화면은 빌드 폴더(out/data)의 파일을 fetch 대신 읽는다.
 */
import { renderToString } from 'react-dom/server';
import { SiteFooter, SiteHeader } from '@/components/SiteChrome';
import { resolveRoute } from './routes';
import { setLocForRender } from './router';

export async function renderPath(path: string, query: Record<string, string> = {}) {
  setLocForRender(path, new URLSearchParams(query));
  const { el, meta, status } = await resolveRoute(path, query);
  const html = renderToString(
    <>
      <SiteHeader />
      <main id="main">{el}</main>
      <SiteFooter />
    </>,
  );
  return { html, meta, status };
}
