// 정적 사이트 만들기 (서버 없이 Cloudflare Pages 등에 올리는 실제 사이트)
//   SITE_URL=https://baeusem.com npm run site:build          → out/
// - 화면마다 실제 주소 (/regions/B10-01, /guides/refund-rules …)
// - 검색엔진이 읽도록 화면 HTML·제목·설명을 미리 그려 둔다 (사전 렌더링)
// - 자료가 필요한 화면(학원·강좌 검색 결과)은 브라우저에서 /data/ 파일을 받아 채운다
// - 없는 주소는 404.html(검색 제외)로 답한다. 학원 상세(/academies/:id)는 Pages Function이 academy.html 틀에 학원별 내용을 채워 보낸다
// - 설정(SITE_URL, INDEXING_ENABLED, SHOW_UPCOMING, ADSENSE_*, ADS_ENABLED, NEXT_PUBLIC_KAKAO_JS_KEY …)은 이 빌드 때 들어간다
import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { aliasPlugin, copyData, cssText, root } from './common.mjs';

const out = join(root, process.argv[2] ?? 'out');
const tmp = join(root, '.site-build');
const catalogDir = existsSync(join(root, 'data/processed/catalog-nationwide/catalog.json')) ? join(root, 'data/processed/catalog-nationwide') : null;
const env = (k) => (process.env[k] ?? '').trim();
const PUBLIC_ENV = ['BRAND_NAME', 'SITE_URL', 'CONTACT_EMAIL', 'OPERATOR_NAME', 'POLICY_EFFECTIVE_DATE', 'INDEXING_ENABLED', 'SHOW_UPCOMING', 'ADSENSE_CLIENT', 'ADSENSE_SLOT', 'ADS_ENABLED', 'NEXT_PUBLIC_KAKAO_JS_KEY', 'GA_ID', 'GOOGLE_CLIENT_ID'];
// 통계 ID 는 새 사이트용 값을 환경변수로만 받는다 (옛 에듀이음 통계와 섞지 않음)
if (!env('GOOGLE_CLIENT_ID')) process.env.GOOGLE_CLIENT_ID = '15623433431-3fpbeohi7ru90ujuo5vnt9pgqne1b9pl.apps.googleusercontent.com'; // 공개 값 (OAuth 클라이언트 ID, secret 아님)
const envObj = { NODE_ENV: 'production', ...Object.fromEntries(PUBLIC_ENV.filter((k) => env(k)).map((k) => [k, env(k)])) };
const siteUrl = (env('SITE_URL') || 'https://baeusem.com').replace(/\/$/, '');
const indexing = env('INDEXING_ENABLED') === 'true';

rmSync(out, { recursive: true, force: true });
rmSync(tmp, { recursive: true, force: true });
mkdirSync(join(out, 'assets'), { recursive: true });

// 1) 자료 파일
copyData(join(out, 'data'), catalogDir);

// 2) 브라우저용 묶음
const define = { 'process.env.NODE_ENV': '"production"', __SITE__: 'true', __DATA_BASE__: '"/"' };
const browserBuild = await build({
  entryPoints: [join(root, 'preview/main.tsx')],
  metafile: true,
  // 화면별로 코드를 나눠, 처음에는 그 화면에 필요한 것만 받는다
  bundle: true, minify: true, format: 'esm', splitting: true, jsx: 'automatic', target: 'es2020',
  outdir: join(out, 'assets'), entryNames: 'app', chunkNames: 'c/[name]-[hash]',
  plugins: [aliasPlugin({ catalogDir, site: true })],
  define,
  banner: { js: `var process={env:${JSON.stringify(envObj)}};` },
  loader: { '.json': 'json', '.css': 'empty' },
  logLevel: 'warning',
});
writeFileSync(join(out, 'assets/app.css'), cssText({ site: true }));
// 첫 화면 속도 (해외 거점으로 연결돼 왕복이 길 때 대비): app.js가 바로 불러오는 조각을 HTML에서 미리 받게 하고,
// 거의 모든 화면에 쓰이는 Pretendard 조각(자주 쓰는 한글)도 CSS를 읽기 전에 받기 시작한다
const appOut = Object.entries(browserBuild.metafile.outputs).find(([k]) => k.endsWith('/assets/app.js'));
const appChunks = appOut ? appOut[1].imports.filter((i) => i.kind === 'import-statement').map((i) => '/assets/' + i.path.split('/assets/')[1]) : [];
// 본문(Regular)은 자주 쓰는 한글 조각 9개, 제목·강조(SemiBold·Bold·ExtraBold)는 가장 자주 쓰는 4개씩 미리 받는다 (첫 방문 때 글자가 늦게 뜨는 시간 단축)
const FONT_PRELOAD = [['Regular', [81, 84, 85, 86, 87, 88, 89, 90, 91]], ['SemiBold', [88, 89, 90, 91]], ['Bold', [88, 89, 90, 91]], ['ExtraBold', [88, 89, 90, 91]]];
const preloadTags = FONT_PRELOAD.flatMap(([w, ns]) => ns.map((n) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/pretendard/woff2-dynamic-subset/Pretendard-${w}.subset.${n}.woff2">`)).join('\n') + '\n' + appChunks.map((c) => `<link rel="modulepreload" href="${c}">`).join('\n') + '\n';
// 본문 글꼴 (Pretendard, 필요한 글자만 받는 나눔 파일)
// 고정 굵기(Static) Pretendard: Windows에서 가변 글꼴은 작은 글자가 번져 보여 고정 굵기 판을 쓴다
const pret = join(root, 'node_modules/pretendard/dist/web/static');
// 글꼴이 늦게 오면 그 방문 동안은 기본 글꼴 그대로 (도착 뒤 글자 전체가 다시 그려지며 깜빡여 보이던 것 방지)
mkdirSync(join(out, 'assets/pretendard'), { recursive: true });
writeFileSync(join(out, 'assets/pretendard/pretendard-dynamic-subset.css'), readFileSync(join(pret, 'pretendard-dynamic-subset.css'), 'utf8').replace(/font-display:\s*swap/g, 'font-display: block'));
cpSync(join(pret, 'woff2-dynamic-subset'), join(out, 'assets/pretendard/woff2-dynamic-subset'), { recursive: true });
// 전국 학원 분포 지도 (scripts/build-density-map.ts)
for (const f of ['og.png']) if (existsSync(join(root, 'preview/static', f))) cpSync(join(root, 'preview/static', f), join(out, 'assets', f));
// 파비콘·홈 화면 아이콘 (로고 확정 전 임시: 머리말 막대 그림)
if (existsSync(join(root, 'preview/static/img'))) cpSync(join(root, 'preview/static/img'), join(out, 'assets/img'), { recursive: true });
if (existsSync(join(root, 'preview/static/icons'))) {
  cpSync(join(root, 'preview/static/icons'), join(out, 'assets/icons'), { recursive: true });
  cpSync(join(root, 'preview/static/icons/favicon.ico'), join(out, 'favicon.ico'));
}
// 화면별 링크 미리보기 그림 (scripts/build-og.ts 가 만든 것). 없으면 기본 og.png
if (existsSync(join(root, 'preview/static/og'))) cpSync(join(root, 'preview/static/og'), join(out, 'assets/og'), { recursive: true });
const ogFor = (path) => {
  const m = path.match(/^\/(guides|regions)\/([^/]+)$/);
  return m && existsSync(join(root, 'preview/static/og', m[1], `${m[2]}.jpg`)) ? `/assets/og/${m[1]}/${m[2]}.jpg` : '/assets/og.png';
};
if (existsSync(join(root, 'data/processed/academy-density.svg'))) cpSync(join(root, 'data/processed/academy-density.svg'), join(out, 'assets/academy-density.svg'));

// 3) 사전 렌더링용 묶음 (Node)
await build({
  entryPoints: [join(root, 'preview/prerender.tsx')],
  bundle: true, platform: 'node', format: 'esm', jsx: 'automatic', target: 'node22',
  outfile: join(tmp, 'prerender.mjs'),
  plugins: [aliasPlugin({ catalogDir, site: true })],
  define,
  banner: { js: "import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);" },
  loader: { '.json': 'json', '.css': 'empty' },
  logLevel: 'warning',
});
for (const [k, v] of Object.entries(envObj)) process.env[k] = v;
// 화면이 /data/… 를 받으려 하면 방금 복사한 파일을 읽어 준다
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input.url;
  if (url.startsWith('/data/')) {
    const p = join(out, url.split('?')[0]);
    return existsSync(p) ? new Response(readFileSync(p), { headers: { 'content-type': 'application/json' } }) : new Response('', { status: 404 });
  }
  return realFetch(input, init);
};
const { renderPath } = await import(pathToFileURL(join(tmp, 'prerender.mjs')).href);

// 4) 그릴 주소들
const regionStats = JSON.parse(readFileSync(join(root, 'data/processed/region-stats.json'), 'utf8'));
const guides = [...readFileSync(join(root, 'lib/guides.ts'), 'utf8').matchAll(/slug: '([a-z0-9-]+)'/g)].map((m) => m[1]);
const studySrc = readFileSync(join(root, 'lib/study.ts'), 'utf8');
const studies = [...studySrc.matchAll(/slug: '([a-z0-9-]+)'[\s\S]*?\n    updated: '([\d-]+)'/g)].map((m) => ({ slug: m[1], date: m[2] }));
const STATIC = ['/', '/student', '/general', '/general/electric', '/regions', '/guides', '/study', '/news', '/guide', '/lifelong', '/institutions', '/open-lectures', '/connect', '/connect/educators', '/connect/tutors', '/upcoming', '/my', '/my/sync', '/compare', '/search', '/stages', '/schools', '/universities', '/universities/joongang-2026', '/data-policy', '/review-policy', '/about', '/privacy', '/terms', '/correction-sent', '/correction-failed'];
const univCodes = existsSync(join(root, 'data/processed/universities/index.json')) ? JSON.parse(readFileSync(join(root, 'data/processed/universities/index.json'), 'utf8')).schools.map((u) => u.code) : [];
const routes = [...STATIC, ...univCodes.map((c) => `/universities/${c}`), ...regionStats.regions.map((r) => `/regions/${r.id}`), ...guides.map((g) => `/guides/${g}`), ...studies.map((x) => `/study/${x.slug}`)];

const brand = env('BRAND_NAME') || '배우셈';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const adsClient = env('ADSENSE_CLIENT') || 'ca-pub-6258291609365399'; // 배우셈 애드센스 게시자 ID (공개 값)
if (!env('ADSENSE_CLIENT')) process.env.ADSENSE_CLIENT = adsClient; // 화면 코드(광고 자리)도 같은 값을 쓰게
// 네이버 서치어드바이저 소유 확인 (공개 문구, 2026-11-17 운영자 제공)
const naverVerify = env('NAVER_SITE_VERIFICATION') || '60e71e9486a68bfab76e0f6a480530352bf27319'; // 배우셈 네이버 서치어드바이저 (공개 값)
const adsOn = adsClient && env('ADS_ENABLED') === 'true';
// Google 태그 (애널리틱스). GTM-… (Google 태그 컨테이너, 2026-11-16 운영자 제공) 또는 G-… 측정 ID
const gaId = /^(G|GTM)-[A-Z0-9]+$/.test(env('GA_ID')) ? env('GA_ID') : 'GTM-M6CTQZ5J'; // 배우셈 구글 태그 (GA4 속성 '배우셈', 공개 값)
// 미리보기 주소(*.pages.dev)·로컬에서는 통계 코드를 아예 불러오지 않는다 (정식 도메인만 집계)
// 운영자 본인 방문은 통계에서 빼기: 주소 끝에 ?notrack=1 로 한 번 들어오면 그 브라우저는 Google 태그를 불러오지 않음 (?notrack=0 으로 해제)
// Cloudflare Web Analytics: 자동 설치를 끄고 여기서 넣는다 (notrack 브라우저는 빼기 위해). 토큰은 페이지에 그대로 드러나는 공개 값
const cfBeacon = /^[0-9a-f]{32}$/.test(env('CF_BEACON_TOKEN')) ? env('CF_BEACON_TOKEN') : 'f00fd368f7d94401a116acf7432aa3ac'; // 배우셈 새 계정 Web Analytics (공개 값)
const gaSrc = gaId.startsWith('GTM-') ? `https://www.googletagmanager.com/gtm.js?id=${gaId}` : `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
// 브라우저 저장 이름 옮기기(2026-12-16 호규상 "eduieum 흔적 없애기"): 옛 이름(eduieum:·edustep:)으로 저장된 값을 baeusem:으로 한 번 옮긴다. 모든 화면 맨 앞에서, 통계 코드보다 먼저
const keyMigrate = `<script>try{[localStorage,sessionStorage].forEach(function(s){Object.keys(s).forEach(function(k){var m=/^(eduieum|edustep):/.exec(k);if(m){var n='baeusem:'+k.slice(m[0].length);if(s.getItem(n)===null)s.setItem(n,s.getItem(k));s.removeItem(k)}})})}catch(e){}</script>\n`;
const gaTag = !gaId && !cfBeacon ? '' : `<script>(function(){if(!/^(www\\.)?baeusem\\.com$/.test(location.hostname))return;try{var q=new URLSearchParams(location.search).get('notrack');if(q==='1')localStorage.setItem('baeusem:notrack','1');if(q==='0')localStorage.removeItem('baeusem:notrack');if(localStorage.getItem('baeusem:notrack')==='1')return;}catch(e){}${gaId ? `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());${gaId.startsWith('GTM-') ? '' : `gtag('config','${gaId}');`}var s=document.createElement('script');s.async=true;s.src='${gaSrc}';document.head.appendChild(s);` : ''}${cfBeacon ? `var c=document.createElement('script');c.defer=true;c.src='https://static.cloudflareinsights.com/beacon.min.js';c.setAttribute('data-cf-beacon',JSON.stringify({token:'${cfBeacon}'}));document.head.appendChild(c);` : ''}})();</script>\n`;
process.env.GA_ID = gaId;
const sitemapUrls = [];
// 브라우저가 예전 CSS·JS를 오래 들고 있지 않도록 내용이 바뀌면 주소가 바뀌게 (Cloudflare가 브라우저 캐시를 4시간으로 덮어씀)
const { createHash } = await import('node:crypto');
const assetVer = createHash('sha1').update(readFileSync(join(out, 'assets/app.css'))).update(readFileSync(join(out, 'assets/app.js'))).digest('hex').slice(0, 10);

// 홈에만: 사이트 이름·운영 주체 구조화 데이터 (검색 결과의 사이트 이름 표시용)
const homeLd = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebSite', '@id': `${siteUrl}/#website`, url: `${siteUrl}/`, name: brand, alternateName: 'Baeusem', inLanguage: 'ko-KR', publisher: { '@id': `${siteUrl}/#org` } },
  { '@type': 'Organization', '@id': `${siteUrl}/#org`, name: brand, url: `${siteUrl}/`, logo: `${siteUrl}/assets/icons/apple-touch-icon.png`, email: 'contact@baeusem.com' },
] }).replace(/</g, '\\u003c')}</script>\n`;
function page(path, { html, meta }) {
  const title = meta.title ? `${meta.title} | ${brand}` : `${brand} · 우리 동네 학원비 비교와 평생교육 찾기`;
  const desc = meta.description || '교육청에 신고된 학원 교습비를 동네·과목·학년별로 비교하고, 평생교육 강좌와 대학 정보를 찾을 수 있습니다. 회원가입 없이 무료로 이용하세요.';
  // 공개 전(INDEXING_ENABLED≠true)에는 모두 noindex. 공개 뒤에는 화면이 정한 규칙(상세·조건 검색 비노출 등)
  const r = indexing ? meta.robots : { index: false, follow: false };
  const robots = r ? `${r.index === false ? 'noindex' : 'index'}, ${r.follow === false ? 'nofollow' : 'follow'}` : 'index, follow';
  if (indexing && !robots.startsWith('noindex')) sitemapUrls.push(path);
  const url = siteUrl + (path === '/' ? '/' : path);
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="${robots}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(brand)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${siteUrl}${ogFor(path)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ogFor(path) === '/assets/og.png' ? '배우셈: 우리 동네 학원 찾기, 교습비 비교' : title)}">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1F5C45">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/assets/icons/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png">
<link rel="manifest" href="/assets/icons/manifest.webmanifest">
${keyMigrate}${gaTag}${naverVerify ? `<meta name="naver-site-verification" content="${esc(naverVerify)}">\n` : ''}${adsClient ? `<meta name="google-adsense-account" content="${esc(adsClient)}">\n` : ''}${adsOn ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(adsClient)}" crossorigin="anonymous"></script>\n` : ''}${path === '/' ? homeLd : ''}${preloadTags}<link rel="alternate" type="application/rss+xml" title="배우셈 안내 글" href="/rss.xml">
<link rel="stylesheet" href="/assets/pretendard/pretendard-dynamic-subset.css">
<link rel="stylesheet" href="/assets/app.css?v=${assetVer}">
</head>
<body>
<div id="root" data-path="${esc(path)}">${html}</div>
<script type="module" src="/assets/app.js?v=${assetVer}"></script>
</body>
</html>
`;
}

let n = 0;
for (const path of routes) {
  const res = await renderPath(path, {});
  const file = path === '/' ? join(out, 'index.html') : join(out, `${path}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, page(path, res));
  n++;
}

// 없는 주소는 404 로 답한다 (예전처럼 첫 화면을 200 으로 돌려주면 검색엔진이 홈의 중복으로 본다).
// 학원 상세(/academies/:id)는 함수(functions/academies/[id].ts)가 academy.html 틀에 학원별 제목·설명·본문을 채워 보낸다(2026-12-15 호규상 "다 노출시키고 오픈해").
{
  const nf = readFileSync(join(out, 'index.html'), 'utf8')
    .replace(/<title>[^<]*<\/title>/, `<title>찾을 수 없는 주소 | ${esc(brand)}</title>`)
    .replace(/<meta name="robots" content="[^"]*">/, '<meta name="robots" content="noindex, follow">')
    .replace(/<link rel="canonical"[^>]*>\n/, '');
  writeFileSync(join(out, '404.html'), nf);
  // 학원 상세 틀: 본문 자리(<!--ACADEMY-->)만 비워 두고, 함수(functions/academies/[id].ts)가 학원마다 제목·설명·본문을 채운다
  // 머리말·꼬리말(메뉴 링크)은 그대로 두고 본문 칸(<main id="main">)만 비운다: 자바스크립트 전에도 사이트 메뉴가 보이고 검색 로봇이 링크를 따라간다
  const shell = nf.replace(/<title>[^<]*<\/title>/, `<title>학원 정보 | ${esc(brand)}</title>`)
    .replace(/<div id="root" data-path="[^"]*">/, '<div id="root" data-path="/academy">')
    .replace(/<main id="main">[\s\S]*<\/main>/, '<main id="main"><!--ACADEMY--></main>')
    .replace(/ aria-current="[^"]*"/g, ''); // 첫 화면에서 가져온 '지금 메뉴' 표시는 빼기
  if (!shell.includes('<!--ACADEMY-->')) throw new Error('academy.html 본문 자리를 만들지 못함');
  writeFileSync(join(out, 'academy.html'), shell);
  // 학교 쪽 틀: 같은 방식으로 본문 자리(<!--SCHOOL-->)를 함수(functions/schools/[code].ts)가 채운다
  const schoolShell = shell.replace(/<title>[^<]*<\/title>/, `<title>학교 정보 | ${esc(brand)}</title>`).replace('data-path="/academy"', 'data-path="/school"').replace('<!--ACADEMY-->', '<!--SCHOOL-->');
  if (!schoolShell.includes('<!--SCHOOL-->')) throw new Error('school.html 본문 자리를 만들지 못함');
  writeFileSync(join(out, 'school.html'), schoolShell);
}

// 학원 자료 묶음(data/a/<번호>.json): 함수가 요청 때 학원 하나를 찾는 데 쓴다. [학원, 시군구 화면 ID, 그림(lib/images 목록에 있을 때)]
const academyIds = [];
let academyTotal = 0;
{
  const { bucketOf, BUCKETS, academyIndexable } = await import(pathToFileURL(join(root, 'lib/academy-page.mjs')).href);
  const { readdirSync } = await import('node:fs');
  const buckets = Array.from({ length: BUCKETS }, () => ({}));
  const imgPath = join(root, 'data/processed/images.json');
  const academyImgs = existsSync(imgPath) ? JSON.parse(readFileSync(imgPath, 'utf8')).academy ?? {} : {};
  const shardDir = join(out, 'data/shards');
  for (const office of readdirSync(shardDir)) {
    for (const f of readdirSync(join(shardDir, office))) {
      const regionId = `${office}-${f.replace(/\.json$/, '')}`;
      for (const a of JSON.parse(readFileSync(join(shardDir, office, f), 'utf8'))) {
        const { fetchedAt, location, ...rest } = a;
        buckets[bucketOf(a.id)][a.id] = academyImgs[a.id] ? [rest, regionId, academyImgs[a.id]] : [rest, regionId];
        // 사이트맵에는 검색 노출하는 학원만 (lib/academy-page.mjs academyIndexable)
        if (academyIndexable(a)) academyIds.push(a.id);
        academyTotal++;
      }
    }
  }
  mkdirSync(join(out, 'data/a'), { recursive: true });
  buckets.forEach((b, i) => writeFileSync(join(out, `data/a/${i}.json`), JSON.stringify(b)));
  console.log(`학원 상세 자료 묶음: ${BUCKETS}개 · 학원 ${academyTotal}곳 (검색 노출 ${academyIds.length}곳)`);
}

// 5) robots·사이트맵·ads.txt·캐시 규칙
// 다음 웹마스터도구 소유 확인 (공개 값, 2026-11-18 운영자 제공)
const DAUM_PIN = env('DAUM_PIN') || '#DaumWebMasterTool:ddae276a07f601791ca997522bb0d81a5482039f4c1cab1089360017f2c40123:MqfNpbtb2g8b8TIcUfNFlQ=='; // 배우셈 다음 웹마스터도구 PIN (공개 값)
writeFileSync(join(out, 'robots.txt'), `${DAUM_PIN ? DAUM_PIN + '\n' : ''}User-agent: *\nAllow: /\n${indexing ? `Sitemap: ${siteUrl}/sitemap.xml\n` : ''}`);
const guideDates = new Map();
// 네이버·다음 수집용 RSS: 안내 글 (제목·요약·작성일). 서치어드바이저에 https://baeusem.com/rss.xml 로 제출
{
  const src = readFileSync(join(root, 'lib/guides.ts'), 'utf8');
  const U = src.match(/const U = '([\d-]+)'/)?.[1] ?? '2026-11-17';
  const items = src.split(/\n    slug: '/).slice(1).map((chunk) => {
    const slug = chunk.match(/^([a-z0-9-]+)'/)?.[1];
    const title = chunk.match(/\n    title: '([^']+)'/)?.[1];
    const summary = chunk.match(/\n    summary: '([^']+)'/)?.[1] ?? '';
    const upd = chunk.match(/\n    updated: (?:'([\d-]+)'|U)/);
    return slug && title ? { slug, title, summary, date: (upd?.[1] ?? U) } : null;
  }).filter(Boolean).sort((x, y) => y.date.localeCompare(x.date));
  const rfc = (d) => new Date(`${d}T09:00:00+09:00`).toUTCString();
  writeFileSync(join(out, 'rss.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n<channel>\n<title>${esc(brand)} 안내 글</title>\n<link>${siteUrl}/guides</link>\n<description>학원 교습비·환불 기준·평생교육 제도를 근거 법령·공개 자료와 함께 정리한 안내 글</description>\n<language>ko</language>\n<atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml"/>\n<lastBuildDate>${new Date().toUTCString()}</lastBuildDate>\n${items.map((i) => `<item><title>${esc(i.title)}</title><link>${siteUrl}/guides/${i.slug}</link><guid isPermaLink="true">${siteUrl}/guides/${i.slug}</guid><description>${esc(i.summary)}</description><pubDate>${rfc(i.date)}</pubDate></item>`).join('\n')}\n</channel>\n</rss>\n`);
  console.log(`RSS: 안내 글 ${items.length}편`);
  for (const i of items) guideDates.set(`/guides/${i.slug}`, i.date);
}
// 수정일: 안내 글은 글의 갱신일, 지역 화면은 자료 수집일. 근거가 없는 화면은 넣지 않는다
const regionDate = new Map(regionStats.regions.map((r) => [`/regions/${r.id}`, String(r.fetchedAt).slice(0, 10)]));
/** 고정 쪽 가운데 내용 날짜가 정해진 것 */
const pageDates = new Map([['/universities/joongang-2026', '2026-11-29'], ['/general/electric', '2026-12-28'], ...studies.map((x) => [`/study/${x.slug}`, x.date])]);
const lastmodOf = (p) => guideDates.get(p) ?? regionDate.get(p) ?? pageDates.get(p);
// 사이트맵: 묶음 목록(sitemap.xml) 아래에 고정 화면(sitemap-pages.xml)과 학원 상세(5만 개씩)
const ACAD_PER = 45000;
const acadMaps = [];
for (let i = 0; indexing && i * ACAD_PER < academyIds.length; i++) {
  const name = `sitemap-academies-${i + 1}.xml`;
  acadMaps.push(name);
  writeFileSync(join(out, name), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${academyIds.slice(i * ACAD_PER, (i + 1) * ACAD_PER).map((id) => `  <url><loc>${esc(`${siteUrl}/academies/${encodeURIComponent(id)}`)}</loc></url>`).join('\n')}\n</urlset>\n`);
}
// 초·중·고 학교 쪽(functions/schools/[code].ts): 1만 2천여 곳이라 한 파일
const schoolsFile = join(root, 'data/processed/schools/schools.json');
const readJson = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null);
const schoolsData = readJson(schoolsFile);
const schoolCodes = schoolsData ? schoolsData.schools.map((x) => x.code) : [];
if (indexing && schoolCodes.length) {
  // lastmod: 학교 쪽 내용이 바뀐 날 = 그 학교의 학사 일정·급식을 마지막으로 받은 날 (없으면 학교 기본 정보를 받은 날)
  const day = (at) => at?.slice(0, 10);
  const sched = readJson(join(root, 'data/processed/schools/schedule.json'));
  const meals = readJson(join(root, 'data/processed/schools/meals.json'));
  const lastmod = (c) => [day(schoolsData.fetchedAt), sched?.schools?.[c] ? day(sched.fetchedAt) : null, meals?.schools?.[c] ? day(meals.fetchedAt) : null].filter(Boolean).sort().pop();
  // 검색 노출하는 학교만 (lib/school-page.mjs schoolIndexable: 학사 일정이나 급식이 있는 곳)
  const { schoolIndexable } = await import(pathToFileURL(join(root, 'lib/school-page.mjs')).href);
  const shown = schoolCodes.filter((c) => schoolIndexable({ sched: sched?.schools?.[c], meals: meals?.schools?.[c] }));
  acadMaps.push('sitemap-schools.xml');
  writeFileSync(join(out, 'sitemap-schools.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${shown.map((c) => { const d = lastmod(c); return `  <url><loc>${siteUrl}/schools/${c}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`; }).join('\n')}\n</urlset>\n`);
}
writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['sitemap-pages.xml', ...acadMaps].map((n) => `  <sitemap><loc>${siteUrl}/${n}</loc></sitemap>`).join('\n')}\n</sitemapindex>\n`);
writeFileSync(join(out, 'sitemap-pages.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls.map((p) => { const d = lastmodOf(p); return `  <url><loc>${esc(siteUrl + (p === '/' ? '/' : p))}</loc>${d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? `<lastmod>${d}</lastmod>` : ''}</url>`; }).join('\n')}\n</urlset>\n`);
const pub = adsClient.replace(/^ca-/, '');
if (/^pub-\d+$/.test(pub)) writeFileSync(join(out, 'ads.txt'), `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n`);
writeFileSync(join(out, '_headers'), `/data/*\n  Cache-Control: public, max-age=86400\n/assets/c/*\n  Cache-Control: public, max-age=31536000, immutable\n/assets/pretendard/*\n  Cache-Control: public, max-age=2592000\n/assets/app.js\n  Cache-Control: public, max-age=31536000, immutable\n/assets/app.css\n  Cache-Control: public, max-age=31536000, immutable\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`);
rmSync(tmp, { recursive: true, force: true });
console.log(`정적 사이트: ${out} · 미리 그린 화면 ${n}개 · 사이트맵 ${sitemapUrls.length}개 + 학원 ${indexing ? academyIds.length : 0}곳 + 학교 ${indexing ? schoolCodes.length : 0}곳 · 검색 노출 ${indexing ? '켬' : '끔(공개 전)'} · 주소 ${siteUrl}`);
