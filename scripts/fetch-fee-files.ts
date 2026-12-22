/**
 * 학원·교습소 교습비 공개 파일 받기 (시도교육청이 공공데이터포털에 올린 파일).
 * NEIS 학원 정보에는 학원 교습비가 없어서, 교육청 공개 파일에서 과정별 교습비를 가져온다.
 *
 *   npx tsx scripts/fetch-fee-files.ts            # 없는 것만
 *   npx tsx scripts/fetch-fee-files.ts --refresh
 *   npx tsx scripts/fetch-fee-files.ts --board    # 교육청 누리집 원천(서울·대전)만 새로
 * 결과: data/raw/fees/<pk>.<확장자>  (원문 그대로) + data/raw/fees/<pk>.meta.json
 */
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { downloadPortalFile } from './fetch-lifelong-files';

type OfficeFiles = { files: { name: string; buf: ArrayBuffer }[]; title: string; page: string };

/**
 * 교습비 파일 원천 → 그 파일이 다루는 NEIS 교육청 코드 (확인: 2026-12-15 파일 제목)
 *  - pk가 숫자: 공공데이터포털 파일 번호
 *  - board: 포털에 파일이 없고 교육청 누리집에만 있는 곳(2026-12-22 대전 15029333이 '기관자체에서 다운로드'라 포털 받기가 늘 실패)
 */
export const FEE_SOURCES: { pk: string; offices: string[]; board?: () => Promise<OfficeFiles> }[] = [
  { pk: '15015227', offices: ['C10'] }, // 부산
  { pk: '15015298', offices: ['N10'] }, // 충남
  { pk: '15016662', offices: ['D10'] }, // 대구
  { pk: '15048352', offices: ['R10'] }, // 경북
  { pk: '15053372', offices: ['P10'] }, // 전북
  { pk: '15106705', offices: ['K10'] }, // 강원
  { pk: '15126426', offices: ['H10'] }, // 울산
  { pk: '15126454', offices: ['Q10', 'F10'] }, // 전남광주
  { pk: '3044325', offices: ['J10'] }, // 경기
  { pk: '3044494', offices: ['T10'] }, // 제주
  { pk: 'dje', offices: ['G10'], board: djeFiles }, // 대전: 달마다 동부·서부 교육지원청 xlsx
  { pk: 'sen', offices: ['B10'], board: () => senFiles() }, // 서울: 해마다 1월 1일 기준, 구별 xls 9개
  { pk: 'gne', offices: ['S10'], board: () => gneFiles() }, // 경남: 반기마다 전체 xlsx (포털 15023653은 누리집 링크만 있음)
];

const OUT = join(__dirname, '..', 'data/raw/fees');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const unesc = (t: string) => t.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
/** 기준일(년, 월, 일) → YYYYMMDD. ingest-fees asOfFromTitle이 제목 끝에서 읽는다 */
const ymd = (y: string, m: string, d: string) => `${y}${m.padStart(2, '0')}${d.padStart(2, '0')}`;

/** 교육청 누리집에서 받기. 끊기면 간격을 두고 세 번까지 */
async function office(url: string): Promise<Response> {
  for (let n = 1; ; n++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (baeusem.com data refresh)' }, signal: AbortSignal.timeout(120000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r;
    } catch (err) {
      if (n === 3) throw err;
      await sleep(n * 5000);
    }
  }
}

/** 대전: 가장 최근 '○○○○년 ○월 학원, 교습소 현황' 글의 xlsx 첨부 모두 */
async function djeFiles(): Promise<OfficeFiles> {
  const site = 'https://www.dje.go.kr';
  const list = await (await office(`${site}/boardCnts/list.do?s=dje&m=031401&boardID=10395&searchType=S&srch3NM=COL3_CNTS&srch3=${encodeURIComponent('교육복지안전과')}&searchStr=${encodeURIComponent('학원')}`)).text();
  const post = [...list.matchAll(/title="([^"]+)"\s+onclick="javascript:goView\('(\d+)','(\d+)'/g)].find((m) => /^\d{4}년\s*\d{1,2}월\s*학원,\s*교습소\s*현황$/.test(unesc(m[1]!)));
  if (!post) throw new Error('게시판에서 현황 글을 찾지 못함');
  const page = `${site}/boardCnts/view.do?boardID=${post[2]}&boardSeq=${post[3]}&lev=0&searchType=S&statusYN=W&page=1&s=dje&m=031401&opType=N&prntBoardID=0&prntBoardSeq=0&prntLev=0`;
  const html = await (await office(page)).text();
  const files: OfficeFiles['files'] = [];
  for (const f of html.matchAll(/href='(\/boardCnts\/fileDown\.do\?[^']*fileSeq=[0-9a-f]+)'[^>]*>([\s\S]*?)<\/a>/g)) {
    const name = unesc(f[2]!.replace(/<[^>]+>/g, ''));
    if (!/학원.*\.xlsx$/.test(name) || files.some((x) => x.name === name)) continue;
    files.push({ name, buf: await (await office(site + unesc(f[1]!))).arrayBuffer() });
  }
  const d = files.map((f) => f.name.match(/(20\d{2})\.(\d{1,2})\.(\d{1,2})/)).find(Boolean);
  return { files, title: `대전광역시교육청 ${unesc(post[1]!)}_${d ? ymd(d[1]!, d[2]!, d[3]!) : ''}`, page };
}

/**
 * 서울·경남: 같은 게시판 프로그램(BD_selectBbsList.do·ND_fileDownload.do). 제목이 post에 맞는 글 가운데 기준일이 가장 최근인 글 모두의 엑셀 첨부
 *  - 서울은 용량 때문에 같은 기준일 글이 (1)(2)로 나뉘고 구별 xls 9개, 경남은 글 하나에 전체 xlsx 1개
 */
async function openworks(o: { label: string; dir: string; list: string; post: RegExp }): Promise<OfficeFiles> {
  const page = `${o.dir}/BD_selectBbsList.do?${o.list}`;
  const list = await (await office(page)).text();
  const posts = [...list.matchAll(/href="BD_selectBbs\.do\?q_bbsSn=(\d+)&amp;q_bbsDocNo=(\d+)"[^>]*>([^<]*)</g)].flatMap((m) => {
    const d = unesc(m[3]!).match(o.post);
    return d ? [{ sn: m[1]!, no: m[2]!, asOf: ymd(d[1]!, d[2]!, d[3]!) }] : [];
  });
  const latest = posts.map((x) => x.asOf).sort().at(-1);
  if (!latest) throw new Error('게시판에서 현황 글을 찾지 못함');
  const files: OfficeFiles['files'] = [];
  for (const post of posts.filter((x) => x.asOf === latest)) {
    const html = await (await office(`${o.dir}/BD_selectBbs.do?q_bbsSn=${post.sn}&q_bbsDocNo=${post.no}`)).text();
    const links = [...html.matchAll(/href="(\/component\/file\/ND_fileDownload\.do[^"]*)"[^>]*>([\s\S]*?)<\/a>/g)]
      .map((f) => ({ url: new URL(unesc(f[1]!), o.dir).href, name: unesc(f[2]!.replace(/<[^>]+>/g, '')) }))
      .filter((f, k, all) => /\.xlsx?$/.test(f.name) && all.findIndex((x) => x.url === f.url) === k);
    files.push(...(await Promise.all(links.map(async (f) => ({ name: f.name, buf: await (await office(f.url)).arrayBuffer() }))))); // 서울은 글 하나에 4~5개, 모두 70MB
  }
  return { files, title: `${o.label} 학원 교습비 공개_${latest}`, page };
}
const senFiles = () => openworks({
  label: '서울특별시교육청', dir: 'https://buseo.sen.go.kr/buseo/bu14/user/bbs', list: 'q_bbsSn=1328',
  post: /^서울시 학원 교습비 등 정보공개\((20\d{2})\.\s*(\d{1,2})\.\s*(\d{1,2})\.\s*기준\)/,
});
const gneFiles = () => openworks({
  label: '경상남도교육청', dir: 'https://www.gne.go.kr/user/bbs', list: 'q_bbsSn=1464&q_clsfNo=1&q_lwrkCdId=13',
  post: /^(20\d{2})\.\s*(\d{1,2})\.\s*(\d{1,2})\.?\s*기준 학원 및 교습소 현황/,
});

async function main() {
  mkdirSync(OUT, { recursive: true });
  const refresh = process.argv.includes('--refresh');
  const boardOnly = process.argv.includes('--board'); // 코드만 배포: 누리집 원천만 새로 받는다(포털은 캐시)
  const only = process.argv.slice(2).filter((a) => /^[\da-z]+$/.test(a));
  for (const pk of only.length ? only : FEE_SOURCES.filter((x) => !boardOnly || x.board).map((x) => x.pk)) {
    const board = FEE_SOURCES.find((x) => x.pk === pk)?.board;
    if (!refresh && !boardOnly && readdirSync(OUT).some((f) => f.startsWith(`${pk}.`) && !f.endsWith('.meta.json'))) {
      console.log(`  ${pk} 이미 받음`);
      continue;
    }
    if (board) {
      try {
        const { files, title, page } = await board();
        if (!files.length) throw new Error('첨부 파일 없음');
        for (const f of readdirSync(OUT).filter((f) => f.startsWith(`${pk}.`))) rmSync(join(OUT, f));
        files.forEach((f, i) => writeFileSync(join(OUT, `${pk}.${i + 1}.${f.name.split('.').at(-1)}`), Buffer.from(f.buf)));
        writeFileSync(join(OUT, `${pk}.meta.json`), JSON.stringify({ pk, title, page, files: files.map((f) => f.name), bytes: files.reduce((n, f) => n + f.buf.byteLength, 0) }));
        console.log(`  ${pk} ${title} · 첨부 ${files.length}개`);
      } catch (err) {
        console.error(`  ${pk} 실패(지난 파일 그대로 씀): ${(err as Error).message}`);
      }
      continue;
    }
    try {
      const { buf, ext, title, updated, page } = await downloadPortalFile(pk);
      const e = (ext || 'bin').toLowerCase();
      writeFileSync(join(OUT, `${pk}.${e}`), Buffer.from(buf));
      writeFileSync(join(OUT, `${pk}.meta.json`), JSON.stringify({ pk, title, page, portalUpdated: updated, ext: e, bytes: buf.byteLength }));
      console.log(`  ${pk} ${title} · ${e} · ${buf.byteLength}B · 수정일 ${updated}`);
    } catch (err) {
      console.error(`  ${pk} 실패: ${(err as Error).message}`);
      if ((err as any).stop) break;
    }
    await sleep(4000);
  }
}

if (require.main === module) main();
