/**
 * 링크 미리보기 그림(1200×630) — 안내 글마다, 교습비 범위가 있는 지역 화면마다.
 *   npx tsx scripts/build-og.ts
 * 결과: preview/static/og.png(기본), preview/static/og/guides/<slug>.jpg, preview/static/og/regions/<id>.jpg (커밋해 두고 빌드가 복사)
 * 로고는 lib/brand.ts 한 곳에서 온다.
 * 그림에 넣는 숫자는 지역 화면과 같은 region-stats.json 값만 쓴다.
 */
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
// @ts-expect-error playwright 는 작업 환경(이미지)에 전역 설치되어 있고 package.json 에는 넣지 않는다
import { chromium } from 'playwright';
import { GUIDES } from '../lib/guides';
import { won, pct } from '../lib/region-text';
import type { RegionStats } from '../lib/data/regions';
import { LOGO_MASTER } from '../lib/brand';

const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'preview/static/og');
const font = (w: string) => 'data:font/woff2;base64,' + readFileSync(join(ROOT, `node_modules/pretendard/dist/web/static/woff2/Pretendard-${w}.woff2`)).toString('base64');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const LOGO = `<img src="data:image/png;base64,${readFileSync(join(ROOT, LOGO_MASTER)).toString('base64')}" width="48" height="48" alt="">`;

function shell(body: string) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:P;src:url(${font('Regular')});font-weight:400}
@font-face{font-family:P;src:url(${font('SemiBold')});font-weight:600}
@font-face{font-family:P;src:url(${font('Bold')});font-weight:700}
@font-face{font-family:P;src:url(${font('ExtraBold')});font-weight:800}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#FAFAF7;font-family:P;word-break:keep-all;color:#16201B;padding:64px 76px 0;position:relative;overflow:hidden}
.brand{display:flex;align-items:center;gap:18px;font-weight:800;font-size:34px;color:#16201B}
.kicker{margin-top:44px;font-size:28px;font-weight:600;color:#1F5C45}
h1{margin-top:14px;font-weight:800;font-size:66px;line-height:1.18;letter-spacing:-1px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
h1.long{font-size:56px}
.sum{margin-top:22px;font-size:28px;line-height:1.45;color:#3F4A44;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tiles{margin-top:34px;display:flex;gap:20px}
.tile{background:#fff;border:2px solid #1F5C45;border-radius:16px;box-shadow:5px 5px 0 #174A37;padding:18px 26px;min-width:250px}
.tile dt{font-size:24px;font-weight:600;color:#1F5C45}
.tile dd{margin-top:6px;font-size:44px;font-weight:800;color:#16201B;font-variant-numeric:tabular-nums}
.tile dd small{font-size:24px;font-weight:600;color:#3F4A44;margin-left:6px}
.chips{margin-top:34px;display:flex;gap:16px}
.chips span{padding:14px 26px;border:2px solid #1F5C45;border-radius:999px;background:#fff;font-size:28px;font-weight:700;color:#1F5C45}
.foot{position:absolute;left:76px;right:76px;bottom:0;height:96px;border-top:2px solid #CDD6CE;display:flex;align-items:center;justify-content:space-between;font-size:24px;font-weight:600;color:#5F6B64}
</style></head><body><div class="brand">${LOGO}배우셈</div>${body}</body></html>`;
}

async function main() {
  const stats: RegionStats = JSON.parse(readFileSync(join(ROOT, 'data/processed/region-stats.json'), 'utf8'));
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(join(OUT, 'guides'), { recursive: true });
  mkdirSync(join(OUT, 'regions'), { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  const shot = async (html: string, file: string) => {
    await p.setContent(html, { waitUntil: 'load' });
    await p.evaluate(async () => { await document.fonts.ready; if (![...document.fonts].some((f) => f.status === 'loaded')) throw new Error('Pretendard 글꼴을 불러오지 못함'); });
    await p.screenshot(file.endsWith('.png') ? { path: file, type: 'png' } : { path: file, type: 'jpeg', quality: 88 });
  };
  // 기본 그림: 그 화면만의 그림이 없을 때 쓴다
  await shot(shell(`<p class="kicker">교육청 공개 자료 · 교습소 신고 교습비</p><h1>우리 동네 학원 찾기</h1><p class="sum">전국 학원·교습소 ${stats.nation.academies.toLocaleString('ko-KR')}곳의 신고 교습비를 같은 기준으로 비교합니다</p><div class="chips"><span>학원 찾기</span><span>교습비 비교</span><span>평생교육 강좌</span><span>대학 정보</span></div><div class="foot"><span>교육청·공공데이터포털 공개 자료 기준</span><span>baeusem.com</span></div>`), join(ROOT, 'preview/static/og.png'));
  for (const g of GUIDES) {
    const long = g.title.length > 24 ? ' class="long"' : '';
    await shot(shell(`<p class="kicker">안내 글 · ${esc(g.group)}</p><h1${long}>${esc(g.title).replace(/\(([^)]+)\)$/, '<span style="white-space:nowrap">($1)</span>')}</h1><p class="sum">${esc(g.summary)}</p><div class="foot"><span>근거 법령·교육청 공개 자료</span><span>baeusem.com</span></div>`), join(OUT, 'guides', `${g.slug}.jpg`));
  }
  let n = 0;
  for (const r of stats.regions) {
    const fee = r.subjects.filter((s) => s.fee && (s.subject === '수학' || s.subject === '영어'));
    if (!fee.length) continue;
    const tiles = fee.map((s) => `<div class="tile"><dt>${s.subject} 중간값</dt><dd>${won(s.fee!.p50)}</dd></div>`).join('') + `<div class="tile"><dt>학원·교습소</dt><dd>${r.academies.toLocaleString('ko-KR')}<small>곳</small></dd></div>`;
    await shot(shell(`<p class="kicker">교습소 신고 교습비 · 교육청 공개 자료</p><h1>${esc(r.regionShort)} ${esc(r.zone)}</h1><div class="tiles">${tiles}</div><div class="foot"><span>나이스 학원교습소정보 ${r.fetchedAt.slice(0, 10)} 기준</span><span>baeusem.com</span></div>`), join(OUT, 'regions', `${r.id}.jpg`));
    n++;
  }
  await b.close();
  console.log(`미리보기 그림: 안내 글 ${GUIDES.length}개 · 지역 ${n}개`);
}
main();
