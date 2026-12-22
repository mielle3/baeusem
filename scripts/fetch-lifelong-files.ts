/**
 * 평생교육 기관·시설 파일 받기 (lib/data/sources-lifelong.ts 목록).
 * 공공데이터포털 화면의 ‘다운로드’가 쓰는 공개 경로를 그대로 따른다. 연속 다운로드가 많으면 포털이 보안문자를 요구하므로
 * 파일 사이에 쉬고, 보안문자를 요구하면 멈춘다(받은 파일은 남음 → 다시 실행하면 이어서).
 *
 *   npm run data:fetch-lifelong-files            # 없는 것만
 *   npm run data:fetch-lifelong-files -- --refresh
 * 결과: data/raw/lifelong-files/<pk>.json  { meta, header, rows }  (원문 그대로, 문자만 UTF-8로)
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FILE_SOURCES } from '../lib/data/sources-lifelong';

const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'data/raw/lifelong-files');
const BASE = 'https://www.data.go.kr';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const kstNow = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, '+09:00');
const strip = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

let failed = 0;
/** 포털은 이어서 받으면 연결을 끊을 때가 있다(2026-12-19·22 전체 받기 실패). 간격을 두고 세 번까지 받고, 잇달아 5건이 실패하면(포털이 막힘) 더 기다리지 않는다 */
async function text(url: string, init?: RequestInit) {
  for (let n = 1; ; n++) {
    try {
      const r = await fetch(url, { ...init, signal: AbortSignal.timeout(90000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      failed = 0;
      return r;
    } catch (err) {
      if (n < 3 && failed < 5) {
        await sleep(n * 15000);
        continue;
      }
      failed++;
      throw err;
    }
  }
}

/** 간단 CSV 파서 (따옴표·쉼표·줄바꿈 포함 칸 처리) */
export function parseCsv(src: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (q) {
      if (c === '"' && src[i + 1] === '"') (cell += '"'), i++;
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') row.push(cell), (cell = '');
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell), rows.push(row), (row = []), (cell = '');
    } else cell += c;
  }
  if (cell || row.length) row.push(cell), rows.push(row);
  return rows.filter((r) => r.some((x) => x.trim()));
}

export function decode(buf: ArrayBuffer): { text: string; encoding: string } {
  const b = new Uint8Array(buf);
  if (b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) return { text: new TextDecoder('utf-8').decode(b.subarray(3)), encoding: 'utf-8(BOM)' };
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(b), encoding: 'utf-8' };
  } catch {
    return { text: new TextDecoder('euc-kr').decode(b), encoding: 'euc-kr' };
  }
}

/** 포털 화면의 ‘다운로드’ 경로로 파일 원문(바이트)을 받는다. 확장자는 따지지 않는다. */
export async function downloadPortalFile(pk: string) {
  const page = await (await text(`${BASE}/data/${pk}/fileData.do`)).text();
  const title = strip(page.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '').replace(/\s*\|\s*공공데이터포털$/, '');
  const field = (k: string) => strip(page.slice(page.indexOf(k), page.indexOf(k) + 300)).replace(k, '').trim().split(' ')[0] ?? '';
  const ext = field('확장자');
  const updated = field('수정일');
  // 화면마다 다운로드 단추 형식이 달라(fn_fileDataDown 인자 또는 숨은 값) 파일 식별자(uddi)를 직접 찾는다
  const uddi = page.match(/fn_fileDataDown\('\d+',\s*'(uddi:[^']+)'/)?.[1] ?? page.match(/uddi:[0-9a-f]{8}-[0-9a-f-]{27}/)?.[0];
  if (!uddi) throw new Error('다운로드 정보를 찾지 못함');
  const body = new URLSearchParams({ publicDataDetailPk: uddi, publicDataPk: pk, atchFileId: '', fileDetailSn: '1', publicDataTyCode: 'PR0051' });
  const info = await (await text(`${BASE}/tcs/dss/selectFileDataDownload.do`, { method: 'POST', body })).json();
  if (!info.status || !info.atchFileId) throw new Error(`다운로드 준비 실패 ${info.error ?? ''}`);
  const lim = await (await text(`${BASE}/cmm/cmm/check-limit.json`, { method: 'POST', body: new URLSearchParams({ atchFileId: info.atchFileId, fileDetailSn: String(info.fileDetailSn) }) })).json().catch(() => ({}));
  if (lim.needCaptcha) throw Object.assign(new Error('포털이 보안문자를 요구함 — 잠시 뒤 다시 실행'), { stop: true });
  const buf = await (await text(`${BASE}/cmm/cmm/fileDownload.do?atchFileId=${info.atchFileId}&fileDetailSn=${info.fileDetailSn}`)).arrayBuffer();
  if (!buf.byteLength) throw new Error('빈 파일 — 포털에는 기관 누리집 링크만 있는 자료(제공형태 확인)'); // 2026-12-22 인천 두 파일이 0B로 저장돼 맞춤 단계가 멈춤
  return { buf, ext, title, updated, page: `${BASE}/data/${pk}/fileData.do` };
}

async function fetchOne(pk: string) {
  const { buf, ext, title, updated, page } = await downloadPortalFile(pk);
  if (ext.toUpperCase() !== 'CSV') throw new Error(`CSV 아님 (${ext})`);
  const { text: csv, encoding } = decode(buf);
  const [header, ...rows] = parseCsv(csv);
  if (!header) throw new Error('빈 파일');
  return { meta: { pk, title, page, portalUpdated: updated, fetched_at: kstNow(), encoding, rows: rows.length }, header: header.map((h) => h.trim()), rows };
}

/** 표준데이터: 포털 화면의 ‘파일 다운로드’가 쓰는 경로 (열 목록 → 1만 건씩) */
async function fetchStandard(pk: string) {
  const head = await (await text(`${BASE}/download/columList.json?pk=${pk}&ext=JSON`)).json();
  const cols: { columCode: string; columNm: string }[] = head.columList;
  const total: number = head.totalCount;
  const rows: string[][] = [];
  for (let p = 1; p <= Math.ceil(total / 10000); p++) {
    const q = new URLSearchParams({ publicDataPk: pk, totalCount: String(total), svcTableNm: head.tableVO.svcTableNm, perPage: '10000', page: String(p) });
    for (const c of head.tableVO.colNmList as string[]) q.append('colNmList', c);
    const got: Record<string, unknown>[] = await (await text(`${BASE}/download/standard.json?${q}`)).json();
    for (const r of got) rows.push(cols.map((c) => (r[c.columCode] == null ? '' : String(r[c.columCode]))));
    await sleep(800);
  }
  const page = await (await text(`${BASE}/data/${pk}/standard.do`)).text();
  const updated = strip(page.slice(page.indexOf('수정일'), page.indexOf('수정일') + 200)).replace('수정일', '').trim().split(' ')[0] ?? '';
  return { meta: { pk, title: head.fileName, page: `${BASE}/data/${pk}/standard.do`, portalUpdated: updated, fetched_at: kstNow(), encoding: 'json', rows: rows.length, sourceTotal: total }, header: cols.map((c) => c.columNm), rows };
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const refresh = process.argv.includes('--refresh');
  for (const s of FILE_SOURCES) {
    const out = join(OUT, `${s.pk}.json`);
    if (!refresh && existsSync(out)) {
      console.log(`  ${s.pk} 이미 받음`);
      continue;
    }
    try {
      const r = s.standard ? await fetchStandard(s.pk) : await fetchOne(s.pk);
      writeFileSync(out, JSON.stringify(r));
      console.log(`  ${s.pk} ${r.meta.title} · ${r.meta.rows}행 · 수정일 ${r.meta.portalUpdated} · 열 ${r.header.join('|')}`);
    } catch (e) {
      console.error(`  ${s.pk} ${s.title} 실패: ${(e as Error).message}`);
      if ((e as any).stop) break;
    }
    await sleep(4000);
  }
}

if (require.main === module) main();
