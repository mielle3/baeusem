// 미리보기 단일 HTML 만들기 (claude.ai 링크용): node preview/build.mjs <출력경로>
// 전국 학원 조각까지: EDUSTEP_CATALOG=data/processed/catalog-nationwide node preview/build.mjs out/index.html
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { aliasPlugin, copyData, cssText, root } from './common.mjs';

const out = process.argv[2] ?? join(root, '.preview/index.html');
const catalogDir = process.env.EDUSTEP_CATALOG ? join(root, process.env.EDUSTEP_CATALOG) : null;

const res = await build({
  entryPoints: [join(root, 'preview/main.tsx')],
  bundle: true,
  minify: true,
  format: 'iife',
  write: false,
  jsx: 'automatic',
  target: 'es2020',
  plugins: [aliasPlugin({ catalogDir })],
  define: { 'process.env.NODE_ENV': '"production"', __SITE__: 'false', __DATA_BASE__: '""' },
  banner: { js: 'var process={env:{NODE_ENV:"production"}};' },
  loader: { '.json': 'json', '.css': 'empty' },
  logLevel: 'warning',
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = `<title>배우셈</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600;700&display=swap">
<style>${cssText().replace(/<\/style/gi, '')}</style>
<div id="root"></div>
<script>${js}</script>
`;
writeFileSync(out, html);
copyData(join(dirname(out), 'data'), catalogDir);
console.log(`미리보기: ${out} (${Math.round(html.length / 1024)}KB)`);
