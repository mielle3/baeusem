/**
 * 교육 소식 받아 두기 (빌드 때 화면에 바로 보일 목록). 운영 중에는 /api/news 가 30분마다 새로 받는다.
 *   NODE_USE_ENV_PROXY=1 npx tsx scripts/fetch-news.ts
 *   … --publish  (정해진 시간마다: 구글 뉴스를 포함한 목록을 baeusem-news Pages 프로젝트에 올림. CLOUDFLARE_API_TOKEN·CLOUDFLARE_ACCOUNT_ID 필요)
 * 결과: data/news/news.json (이전 목록과 합쳐 최근 90일, 주제당 60건까지), data/news/latest.json (첫 화면용 6건)
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fetchAllNews, kstDate, tidy, type NewsFeed } from '../lib/news';

const DIR = join(__dirname, '../data/news');
/** 비밀값을 붙여 넣을 때 섞인 공백·줄바꿈·'Bearer ' 제거 (그대로 두면 wrangler가 '잘못된 헤더 값'으로 멈춤) */
const clean = (k: string) => {
  const v = process.env[k];
  if (!v) return {};
  // 'curl … -H "Authorization: Bearer 토큰"' 처럼 시험용 명령어째 넣은 경우 토큰만 꺼낸다
  const bearer = v.match(/Bearer\s+([A-Za-z0-9_-]{20,})/i)?.[1];
  return { [k]: bearer ?? v.replace(/\s+/g, '').replace(/^["']|["']$/g, '') };
};
async function main() {
  mkdirSync(DIR, { recursive: true });
  const prev: NewsFeed = existsSync(join(DIR, 'news.json')) ? JSON.parse(readFileSync(join(DIR, 'news.json'), 'utf8')) : { fetchedAt: '', items: [] };
  const feed = await fetchAllNews();
  if (feed.items.length < 5) { console.error(`교육 소식: 받은 것이 ${feed.items.length}건뿐이라 이전 목록 유지`); process.exit(1); }
  const since = kstDate(new Date(Date.now() - 90 * 864e5));
  const items = tidy([...feed.items, ...prev.items].filter((i) => i.date >= since), 60);
  writeFileSync(join(DIR, 'news.json'), JSON.stringify({ fetchedAt: feed.fetchedAt, items }, null, 1));
  writeFileSync(join(DIR, 'latest.json'), JSON.stringify({ fetchedAt: feed.fetchedAt, items: items.slice(0, 6) }, null, 1));
  const by: Record<string, number> = {};
  for (const i of feed.items) by[i.cat] = (by[i.cat] ?? 0) + 1;
  if (process.argv.includes('--publish')) {
    // 토큰 모양 점검 (값은 찍지 않고 길이·문자 종류만): Cloudflare 토큰은 영문·숫자·_·- 로 된 40자 안팎
    const tk = clean('CLOUDFLARE_API_TOKEN').CLOUDFLARE_API_TOKEN ?? '';
    if (!/^[A-Za-z0-9_-]{30,80}$/.test(tk)) {
      console.error(`CLOUDFLARE_API_TOKEN 형식이 토큰이 아닙니다 (길이 ${tk.length}, 허용 밖 문자 ${tk.replace(/[A-Za-z0-9_-]/g, '').length}개). Cloudflare에서 'Copy'로 복사한 토큰 값만 넣어 주세요.`);
      process.exit(1);
    }
    // 구글 뉴스는 Cloudflare 서버에서 막히므로, 여기서 받은 목록을 작은 Pages 프로젝트에 올려 /api/news 가 합치게 한다
    const dir = mkdtempSync(join(tmpdir(), 'baeusem-news-'));
    writeFileSync(join(dir, 'news.json'), JSON.stringify(feed));
    writeFileSync(join(dir, '_headers'), '/news.json\n  Cache-Control: public, max-age=300\n  Access-Control-Allow-Origin: https://baeusem.com\n');
    const r = spawnSync('npx', ['-y', 'wrangler@4', 'pages', 'deploy', dir, '--project-name', 'baeusem-news', '--branch', 'main', '--commit-dirty=true'], { stdio: 'inherit', env: { ...process.env, WRANGLER_SEND_METRICS: 'false', ...clean('CLOUDFLARE_API_TOKEN'), ...clean('CLOUDFLARE_ACCOUNT_ID') } });
    if (r.status !== 0) process.exit(r.status ?? 1);
  }
  console.log(`교육 소식: 이번에 ${feed.items.length}건`, by, `· 보관 ${items.length}건`);
}
main();
