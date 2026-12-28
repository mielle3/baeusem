/**
 * 미리보기·정적 사이트 공용 경로 표. 브라우저(main.tsx)와 사전 렌더링(prerender.tsx)이 같은 표를 쓴다.
 * 각 화면 모듈의 default(화면)와 metadata/generateMetadata(제목·설명·검색 노출)를 함께 읽는다.
 */
import type { ReactNode } from 'react';
const Home = () => import('@/app/page') as Promise<Mod>;
const Student = () => import('@/app/student/page') as Promise<Mod>;
const General = () => import('@/app/general/page') as Promise<Mod>;
const Electric = () => import('@/app/general/electric/page') as Promise<Mod>;
const Search = () => import('@/app/search/page') as Promise<Mod>;
const Lifelong = () => import('@/app/lifelong/page') as Promise<Mod>;
const Institutions = () => import('@/app/institutions/page') as Promise<Mod>;
const Universities = () => import('@/app/universities/page') as Promise<Mod>;
const University = () => import('@/app/universities/[code]/page') as Promise<Mod>;
const Joongang2026 = () => import('@/app/universities/joongang-2026/page') as Promise<Mod>;
const OpenLectures = () => import('@/app/open-lectures/page') as Promise<Mod>;
const Regions = () => import('@/app/regions/page') as Promise<Mod>;
const Region = () => import('@/app/regions/[id]/page') as Promise<Mod>;
const Guides = () => import('@/app/guides/page') as Promise<Mod>;
const News = () => import('@/app/news/page') as Promise<Mod>;
const Study = () => import('@/app/study/page') as Promise<Mod>;
const StudyArticle = () => import('@/app/study/[slug]/page') as Promise<Mod>;
const GuideArticle = () => import('@/app/guides/[slug]/page') as Promise<Mod>;
const Connect = () => import('@/app/connect/page') as Promise<Mod>;
const Educators = () => import('@/app/connect/educators/page') as Promise<Mod>;
const Tutors = () => import('@/app/connect/tutors/page') as Promise<Mod>;
const Sync = () => import('@/app/my/sync/page') as Promise<Mod>;
const Upcoming = () => import('@/app/upcoming/page') as Promise<Mod>;
const Academy = () => import('@/app/academies/[id]/page') as Promise<Mod>;
const School = () => import('@/app/schools/[code]/page') as Promise<Mod>;
const Schools = () => import('@/app/schools/page') as Promise<Mod>;
const Compare = () => import('@/app/compare/page') as Promise<Mod>;
const My = () => import('@/app/my/page') as Promise<Mod>;
const Guide = () => import('@/app/guide/page') as Promise<Mod>;
const Stages = () => import('@/app/stages/page') as Promise<Mod>;
const DataPolicy = () => import('@/app/data-policy/page') as Promise<Mod>;
const ReviewPolicy = () => import('@/app/review-policy/page') as Promise<Mod>;
const About = () => import('@/app/about/page') as Promise<Mod>;
const Privacy = () => import('@/app/privacy/page') as Promise<Mod>;
const Terms = () => import('@/app/terms/page') as Promise<Mod>;
import NotFound from '@/app/not-found';
import { NotFoundError } from './shims/next-navigation';

type Mod = { default: (props: any) => any; metadata?: any; generateMetadata?: (props: any) => Promise<any> };
type Load = () => Promise<Mod>;
export interface Meta {
  title?: string;
  description?: string;
  robots?: { index?: boolean; follow?: boolean };
}

const STATIC: Record<string, Load> = {
  '/': Home, '/student': Student, '/general': General, '/general/electric': Electric, '/regions': Regions, '/study': Study, '/news': News, '/connect/educators': Educators, '/connect/tutors': Tutors,
  '/my/sync': Sync, '/upcoming': Upcoming, '/compare': Compare, '/my': My, '/guide': Guide, '/stages': Stages,
  '/data-policy': DataPolicy, '/review-policy': ReviewPolicy, '/about': About, '/privacy': Privacy, '/terms': Terms,
  '/universities/joongang-2026': Joongang2026,
};
const WITH_QUERY: Record<string, Load> = { '/search': Search, '/guides': Guides, '/lifelong': Lifelong, '/institutions': Institutions, '/open-lectures': OpenLectures, '/universities': Universities, '/connect': Connect, '/schools': Schools };
const DYNAMIC: [RegExp, Load, string][] = [
  [/^\/regions\/([^/]+)$/, Region, 'id'],
  [/^\/guides\/([^/]+)$/, GuideArticle, 'slug'],
  [/^\/study\/([^/]+)$/, StudyArticle, 'slug'],
  [/^\/academies\/([^/]+)$/, Academy, 'id'],
  [/^\/universities\/(\d+)$/, University, 'code'],
  [/^\/schools\/([^/]+)$/, School, 'code'],
];

function pick(path: string): { mod: Load; props: any } | null {
  const p = path.length > 1 ? path.replace(/\/+$/, '') : path;
  if (STATIC[p]) return { mod: STATIC[p]!, props: {} };
  return null;
}

export async function resolveRoute(path: string, query: Record<string, string>): Promise<{ el: ReactNode; meta: Meta; status: number }> {
  const p = path.length > 1 ? path.replace(/\/+$/, '') : path;
  let load: Load | null = null;
  let props: any = {};
  const st = pick(p);
  if (st) ({ mod: load, props } = st);
  else if (WITH_QUERY[p]) { load = WITH_QUERY[p]!; props = { searchParams: Promise.resolve(query) }; }
  else {
    for (const [re, m, key] of DYNAMIC) {
      const hit = p.match(re);
      if (hit) { load = m; props = { params: Promise.resolve({ [key]: decodeURIComponent(hit[1]!) }), searchParams: Promise.resolve(query) }; break; }
    }
  }
  if (!load) return { el: <NotFound />, meta: { title: '페이지를 찾을 수 없음', robots: { index: false, follow: false } }, status: 404 };
  const mod = await load();
  try {
    const el = await mod.default(props);
    const meta: Meta = mod.generateMetadata ? await mod.generateMetadata(props) : (mod.metadata ?? {});
    return { el, meta: { title: typeof meta.title === 'string' ? meta.title : undefined, description: meta.description, robots: meta.robots }, status: 200 };
  } catch (e) {
    if (e instanceof NotFoundError) return { el: <NotFound />, meta: { title: '페이지를 찾을 수 없음', robots: { index: false, follow: false } }, status: 404 };
    throw e;
  }
}
