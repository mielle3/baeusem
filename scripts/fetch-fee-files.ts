/**
 * 학원·교습소 교습비 공개 파일 받기 (시도교육청이 공공데이터포털에 올린 파일).
 * NEIS 학원 정보에는 학원 교습비가 없어서, 교육청 공개 파일에서 과정별 교습비를 가져온다.
 *
 *   npx tsx scripts/fetch-fee-files.ts            # 없는 것만
 *   npx tsx scripts/fetch-fee-files.ts --refresh
 * 결과: data/raw/fees/<pk>.<확장자>  (원문 그대로) + data/raw/fees/<pk>.meta.json
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { downloadPortalFile } from "./fetch-lifelong-files";

/**
 * 교습비 파일 원천 → 그 파일이 다루는 NEIS 교육청 코드 (확인: 2026-12-15 파일 제목)
 *  - pk가 숫자: 공공데이터포털 파일 번호
 *  - board: 포털에는 주소만 있고 파일은 교육청 누리집 게시판 첨부인 곳(2026-12-22 대전 15029333·세종 15126452가 '기관자체에서 다운로드'라 포털 받기가 늘 실패)
 */
export type BoardSource = {
  org: string;
  list: string;
  title: RegExp;
  file: RegExp;
};
export const FEE_SOURCES: {
  pk: string;
  offices: string[];
  board?: BoardSource;
}[] = [
  { pk: "15015227", offices: ["C10"] }, // 부산
  { pk: "15015298", offices: ["N10"] }, // 충남
  { pk: "15016662", offices: ["D10"] }, // 대구
  { pk: "15048352", offices: ["R10"] }, // 경북
  { pk: "15053372", offices: ["P10"] }, // 전북
  { pk: "15106705", offices: ["K10"] }, // 강원
  { pk: "15126426", offices: ["H10"] }, // 울산
  { pk: "15126454", offices: ["Q10", "F10"] }, // 전남광주
  { pk: "3044325", offices: ["J10"] }, // 경기
  { pk: "3044494", offices: ["T10"] }, // 제주
  {
    pk: "dje",
    offices: ["G10"], // 대전: 교육청 누리집 '학원, 교습소 현황' 게시판(달마다 동부·서부 교육지원청 xlsx)
    board: {
      org: "대전광역시교육청",
      list: "https://www.dje.go.kr/boardCnts/list.do?s=dje&m=031401&boardID=10395&searchType=S&srch3NM=COL3_CNTS&srch3=%EA%B5%90%EC%9C%A1%EB%B3%B5%EC%A7%80%EC%95%88%EC%A0%84%EA%B3%BC&searchStr=%ED%95%99%EC%9B%90",
      title: /^\d{4}년\s*\d{1,2}월\s*학원,\s*교습소\s*현황$/,
      file: /학원.*\.xlsx$/,
    },
  },
];

const UA = { "user-agent": "Mozilla/5.0 (baeusem.com data refresh)" };
const unesc = (t: string) =>
  t
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

/** 교육청 게시판에서 가장 최근 '학원, 교습소 현황' 글의 xlsx 첨부를 모두 받는다 (대전 누리집 형식: goView(게시판, 글번호…)·fileDown.do?fileSeq=) */
export async function downloadBoardFiles(b: BoardSource) {
  const origin = new URL(b.list).origin;
  const list = await (
    await fetch(b.list, { headers: UA, signal: AbortSignal.timeout(60000) })
  ).text();
  const post = [
    ...list.matchAll(
      /title="([^"]+)"\s+onclick="javascript:goView\('(\d+)','(\d+)'/g,
    ),
  ].find((m) => b.title.test(unesc(m[1]!).trim()));
  if (!post) throw new Error("게시판에서 현황 글을 찾지 못함");
  const m = new URL(b.list).searchParams.get("m");
  const view = `${origin}/boardCnts/view.do?boardID=${post[2]}&boardSeq=${post[3]}&lev=0&searchType=S&statusYN=W&page=1&s=${new URL(b.list).searchParams.get("s")}&m=${m}&opType=N&prntBoardID=0&prntBoardSeq=0&prntLev=0`;
  const page = await (
    await fetch(view, { headers: UA, signal: AbortSignal.timeout(60000) })
  ).text();
  const files: { name: string; buf: ArrayBuffer }[] = [];
  for (const f of page.matchAll(
    /href='(\/boardCnts\/fileDown\.do\?[^']*fileSeq=([0-9a-f]+))'[^>]*>([\s\S]*?)<\/a>/g,
  )) {
    const name = unesc(f[3]!.replace(/<[^>]+>/g, "")).trim();
    if (!b.file.test(name) || files.some((x) => x.name === name)) continue;
    const r = await fetch(origin + unesc(f[1]!), {
      headers: UA,
      signal: AbortSignal.timeout(120000),
    });
    if (!r.ok) throw new Error(`첨부 받기 실패 ${r.status} ${name}`);
    files.push({ name, buf: await r.arrayBuffer() });
  }
  if (!files.length) throw new Error("첨부 xlsx 없음");
  // 파일 이름의 (2026.11.30.) → 기준일. ingest-fees asOfFromTitle이 제목 끝 YYYYMMDD를 읽는다
  const d = files
    .map((f) => f.name.match(/(20\d{2})\.(\d{1,2})\.(\d{1,2})/))
    .find(Boolean);
  const ymd = d
    ? `${d[1]}${d[2]!.padStart(2, "0")}${d[3]!.padStart(2, "0")}`
    : "";
  return {
    files,
    title: `${b.org} ${unesc(post[1]!).trim()}_${ymd}`,
    page: view,
  };
}

const OUT = join(__dirname, "..", "data/raw/fees");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  mkdirSync(OUT, { recursive: true });
  const refresh = process.argv.includes("--refresh");
  const boardOnly = process.argv.includes("--board"); // 코드만 배포: 누리집 게시판 원천만 새로 받는다(포털은 캐시)
  const only = process.argv.slice(2).filter((a) => /^[\da-z]+$/.test(a));
  const pks = only.length
    ? only
    : FEE_SOURCES.filter((x) => !boardOnly || x.board).map((x) => x.pk);
  for (const pk of pks) {
    const board = FEE_SOURCES.find((x) => x.pk === pk)?.board;
    if (
      board &&
      (refresh ||
        boardOnly ||
        !readdirSync(OUT).some((f) => f.startsWith(`${pk}.`)))
    ) {
      try {
        const { files, title, page } = await downloadBoardFiles(board);
        for (const f of readdirSync(OUT).filter((f) => f.startsWith(`${pk}.`)))
          rmSync(join(OUT, f));
        files.forEach((f, i) =>
          writeFileSync(join(OUT, `${pk}.${i + 1}.xlsx`), Buffer.from(f.buf)),
        );
        writeFileSync(
          join(OUT, `${pk}.meta.json`),
          JSON.stringify({
            pk,
            title,
            page,
            files: files.map((f) => f.name),
            ext: "xlsx",
            bytes: files.reduce((n, f) => n + f.buf.byteLength, 0),
          }),
        );
        console.log(`  ${pk} ${title} · 첨부 ${files.length}개`);
      } catch (err) {
        console.error(
          `  ${pk} 실패(지난 파일 그대로 씀): ${(err as Error).message}`,
        );
      }
      continue;
    }
    if (board) continue;
    if (
      !refresh &&
      readdirSync(OUT).some(
        (f) => f.startsWith(`${pk}.`) && !f.endsWith(".meta.json"),
      )
    ) {
      console.log(`  ${pk} 이미 받음`);
      continue;
    }
    try {
      const { buf, ext, title, updated, page } = await downloadPortalFile(pk);
      const e = (ext || "bin").toLowerCase();
      writeFileSync(join(OUT, `${pk}.${e}`), Buffer.from(buf));
      writeFileSync(
        join(OUT, `${pk}.meta.json`),
        JSON.stringify({
          pk,
          title,
          page,
          portalUpdated: updated,
          ext: e,
          bytes: buf.byteLength,
        }),
      );
      console.log(
        `  ${pk} ${title} · ${e} · ${buf.byteLength}B · 수정일 ${updated}`,
      );
    } catch (err) {
      console.error(`  ${pk} 실패: ${(err as Error).message}`);
      if ((err as any).stop) break;
    }
    await sleep(4000);
  }
}

if (require.main === module) main();
