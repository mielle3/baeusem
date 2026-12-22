/**
 * 시도교육청 학원 교습비 공개 파일(data/raw/fees, scripts/fetch-fee-files.ts로 받음) → 학원별 과정·교습비.
 * NEIS 학원교습소정보에는 학원의 과정별 금액이 없다. 교육청 파일에는 있으므로 학원명+주소로 NEIS 학원에 맞춰 붙인다.
 * 파일에는 NEIS 학원지정번호가 없어서(등록번호 체계가 다름, 2026-12-15 경북 파일로 확인) 이름·주소로만 맞춘다.
 *
 *   npx tsx scripts/ingest-fees.ts [--from data/processed/nationwide/academies-YYYY-MM-DD.json]
 * 결과: 그 전국 학원 파일(--from)의 학원에 courses·feeSource를 써 넣는다(학원 자료를 읽는 목록·지역 수치가 같은 값을 보게).
 *       NEIS가 과정을 준 학원은 건드리지 않는다. 출처 요약은 data/processed/fee-sources.json(커밋).
 * 순서: 전국 학원 수집(ingest-nationwide) → 이 단계 → 목록(build-catalog) → 지역 수치(build-regions). refresh-all이 이 순서로 돈다.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type {
  Academy,
  ComponentType,
  Course,
  FeeComponent,
  Period,
} from "../lib/data/types";
import { inferGradeBand, inferSubject } from "../lib/data/neis";
import { decode, parseCsv } from "./fetch-lifelong-files";
import { FEE_SOURCES } from "./fetch-fee-files";
import { readXlsx } from "./xlsx-lite";
import { filePeriod as period } from "../lib/fees/file-period";

const ROOT = join(__dirname, "..");
const RAW = join(ROOT, "data/raw/fees");
const OUT = join(ROOT, "data/processed/fee-sources.json");
const argv = process.argv.slice(2);
const latest = () =>
  readdirSync(join(ROOT, "data/processed/nationwide"))
    .filter((f) => f.startsWith("academies-"))
    .sort()
    .at(-1)!;
const from = argv.includes("--from")
  ? argv[argv.indexOf("--from") + 1]!
  : `data/processed/nationwide/${latest()}`;

/** 열 이름(공백·탭 뺀 것) → 뜻. 교육청마다 열 이름이 달라 같은 뜻을 모은다 */
const COLS: Record<string, string[]> = {
  name: ["학원명"],
  addr: ["학원주소", "주소", "도로명주소", "대표주소", "위치"], // 부산은 '위치'(2026-12-22 이 열을 몰라 8,017곳 모두 못 맞춤)
  course: ["교습과목(반)", "교육과목명(반)", "교습과목"],
  track: ["교습과정", "교습과정명", "교육과정"],
  cap: ["정원", "총정원", "정원합계"],
  period: ["교습기간", "학습일수(개월)"],
  minutes: ["총교습시간(분)", "총교습시간", "학습시간(분)"],
  tuition: ["교습비"],
  total: ["총교습비"],
  status: ["등록상태", "등록상태명"],
};
const EXTRAS: [string, ComponentType, string][] = [
  ["모의고사비", "mock_exam", "모의고사비"],
  ["재료비", "material", "재료비"],
  ["급식비", "meal", "급식비"],
  ["기숙사비", "other", "기숙사비"],
  ["차량비", "transport", "차량비"],
  ["피복비", "other", "피복비"],
  ["기타경비합계", "other_total", "기타경비 합계"],
];

const key = (h: string) => h.replace(/[\s\t]/g, "");
const num = (v: string | undefined) => {
  const t = (v ?? "").replace(/[,\s원]/g, "");
  return /^-?\d+(\.\d+)?$/.test(t) ? Math.round(Number(t)) : null;
};

/** 이름 맞춤용: 공백·문장부호·(주) 빼기 */
export const normName = (s: string) =>
  s
    .normalize("NFC")
    .replace(/\(주\)|㈜|주식회사/g, "")
    .replace(/[\s()[\]{}.,·・\-_'"]/g, "")
    .toLowerCase();
const PROVINCE =
  /^(서울특별시|부산광역시|대구광역시|인천광역시|광주광역시|대전광역시|울산광역시|세종특별자치시|경기도|강원특별자치도|강원도|충청북도|충청남도|전북특별자치도|전라북도|전라남도|전남광주통합특별시|경상북도|경상남도|제주특별자치도)/;
/** 주소 맞춤용: 쉼표·괄호 앞(도로명+건물번호)만, 공백과 시도 이름 빼기 */
export const normAddr = (s: string) =>
  s
    .normalize("NFC")
    .split(/[,(]/)[0]!
    .replace(/\s+/g, "")
    .replace(PROVINCE, "");
/** 주소 끝의 ‘○○로 12-3’ (시군구 표기가 달라도 맞추기 위한 두 번째 열쇠) */
const roadTail = (s: string) =>
  normAddr(s).match(/[가-힣0-9]{1,3}(?:로|길)\d+(?:-\d+)?$/)?.[0] ?? null;

type Row = Record<string, string>;
type Table = { header: string[]; rows: string[][] };

/** 파일 → 학원 표(머리 행이 ‘학원명’인 표만. 교습소 표·요약 표는 건너뜀) */
/** 원천 하나의 파일(포털은 1개, 교육청 게시판은 교육지원청마다 1개씩 pk.1.xlsx·pk.2.xlsx…)의 표를 모두 읽는다 */
function tables(pk: string): Table[] {
  const out: Table[] = [];
  for (const f of readdirSync(RAW).filter(
    (x) => x.startsWith(`${pk}.`) && !x.endsWith(".meta.json"),
  )) {
    const buf = readFileSync(join(RAW, f));
    const sheets = f.endsWith(".xlsx")
      ? readXlsx(buf).map((s) => s.rows)
      : [
          parseCsv(
            decode(
              buf.buffer.slice(
                buf.byteOffset,
                buf.byteOffset + buf.byteLength,
              ) as ArrayBuffer,
            ).text,
          ),
        ];
    for (const rows of sheets) {
      const hi = rows
        .slice(0, 10)
        .findIndex((r) => r.some((c) => key(c) === "학원명"));
      if (hi < 0) continue;
      out.push({ header: rows[hi]!.map(key), rows: rows.slice(hi + 1) });
    }
  }
  return out;
}

function asOfFromTitle(title: string): string | null {
  const m = title.match(/(20\d{2})(\d{2})(\d{2})\s*$/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

function main() {
  const ds = JSON.parse(readFileSync(join(ROOT, from), "utf8")) as {
    academies: Academy[];
  };
  const byId: Record<string, { src: string; courses: Course[] }> = {};
  const metaOut: unknown[] = [];
  for (const src of FEE_SOURCES) {
    const metaPath = join(RAW, `${src.pk}.meta.json`);
    if (!existsSync(metaPath)) {
      console.log(`  ${src.pk} 파일 없음 — 건너뜀`);
      continue;
    }
    const meta = JSON.parse(readFileSync(metaPath, "utf8"));
    const asOf = asOfFromTitle(meta.title);
    // NEIS 학원(교습소 제외) 열쇠
    const pool = ds.academies.filter(
      (a) => src.offices.includes(a.sourceOffice) && a.kind === "학원",
    );
    const k1 = new Map<string, Academy[]>();
    const k2 = new Map<string, Academy[]>();
    const k3 = new Map<string, Academy[]>();
    const add = (m: Map<string, Academy[]>, k: string | null, a: Academy) =>
      k && (m.get(k) ?? m.set(k, []).get(k)!).push(a);
    for (const a of pool) {
      const n = normName(a.name);
      const road = a.address.road ?? "";
      add(k1, `${n}|${normAddr(road)}`, a);
      const t = roadTail(road);
      add(k2, t && `${n}|${t}`, a);
      add(k3, n, a);
    }
    // 파일 행 → 학원 묶음
    const groups = new Map<
      string,
      { name: string; addr: string; rows: Row[] }
    >();
    let rowsTotal = 0;
    for (const tb of tables(src.pk)) {
      const col: Record<string, number> = {};
      for (const [k, names] of Object.entries(COLS)) {
        const i = names
          .map((n) => tb.header.indexOf(key(n)))
          .find((x) => x >= 0);
        if (i != null) col[k] = i;
      }
      const extraCol = EXTRAS.map(([h]) => tb.header.indexOf(h));
      for (const r of tb.rows) {
        const name = (r[col.name!] ?? "").trim();
        if (!name) continue;
        const status = col.status != null ? (r[col.status] ?? "").trim() : "";
        if (status && status !== "개원") continue;
        rowsTotal++;
        const row: Row = {};
        for (const [k, i] of Object.entries(col)) row[k] = (r[i] ?? "").trim();
        EXTRAS.forEach(
          ([h], j) =>
            (row[h] = extraCol[j]! >= 0 ? (r[extraCol[j]!] ?? "").trim() : ""),
        );
        const g = `${normName(name)}|${normAddr(row.addr ?? "")}`;
        (
          groups.get(g) ??
          groups.set(g, { name, addr: row.addr ?? "", rows: [] }).get(g)!
        ).rows.push(row);
      }
    }
    // 학원 이름만으로 맞출 때: NEIS·파일 양쪽에서 그 이름이 하나뿐일 때만
    const fileNameCount = new Map<string, number>();
    for (const g of groups.values())
      fileNameCount.set(
        normName(g.name),
        (fileNameCount.get(normName(g.name)) ?? 0) + 1,
      );
    let matched = 0;
    let unmatched = 0;
    const tiers = [0, 0, 0];
    for (const g of groups.values()) {
      const n = normName(g.name);
      const t = roadTail(g.addr);
      let hit: Academy | undefined;
      const c1 = k1.get(`${n}|${normAddr(g.addr)}`);
      const c2 = t ? k2.get(`${n}|${t}`) : undefined;
      const c3 = k3.get(n);
      if (c1?.length === 1) ((hit = c1[0]), tiers[0]!++);
      else if (c2?.length === 1) ((hit = c2[0]), tiers[1]!++);
      // 이름만 같을 때는 같은 시·군·구 주소일 때만 (이전·주소 표기 차이는 받되 다른 동네의 같은 이름은 막음)
      else if (
        c3?.length === 1 &&
        fileNameCount.get(n) === 1 &&
        c3[0]!.zone &&
        g.addr.replace(/\s/g, "").includes(c3[0]!.zone.replace(/\s/g, ""))
      )
        ((hit = c3[0]), tiers[2]!++);
      if (!hit || byId[hit.id]) {
        unmatched++;
        continue;
      }
      matched++;
      const seen = new Set<string>();
      const courses: Course[] = [];
      const nameSubject = inferSubject(hit.name);
      for (const r of g.rows) {
        const label = r.course || r.track || "과정명 없음";
        const tuition = num(r.tuition);
        const total = num(r.total);
        const otherTotal = num(r["기타경비합계"]);
        const amount =
          tuition != null && tuition > 0
            ? tuition
            : total != null
              ? Math.max(0, total - (otherTotal ?? 0))
              : tuition;
        const sig = [label, r.track, amount, r.minutes, r.period].join("|");
        if (seen.has(sig)) continue;
        seen.add(sig);
        const components: FeeComponent[] = [];
        for (const [h, type, lbl] of EXTRAS) {
          const v = num(r[h]);
          if (v == null || v <= 0) continue;
          components.push({
            id:
              type === "other_total"
                ? "other_total"
                : `x${components.length + 1}`,
            type,
            label: lbl,
            amount: v,
            required: null,
            ...(type !== "other_total" && otherTotal
              ? { includedIn: "other_total" }
              : {}),
          });
        }
        const fromCourse = inferSubject(`${label} ${r.track ?? ""}`);
        const subject = fromCourse ?? nameSubject;
        const gradeBand = inferGradeBand(label);
        const minutes = num(r.minutes);
        courses.push({
          id: `${hit.id}-f${courses.length + 1}`,
          rawName:
            r.track && r.course && !r.course.includes(r.track)
              ? `${r.course}`
              : label,
          subject,
          subjectStatus: fromCourse
            ? "from_course_name"
            : nameSubject
              ? "from_academy_name"
              : "unknown",
          gradeBand,
          gradeStatus: gradeBand ? "from_course_name" : "unknown",
          fee: {
            sourceType: "official",
            amount,
            amountStatus:
              amount == null
                ? "missing"
                : amount === 0
                  ? "zero_needs_check"
                  : "stated",
            period: period(r.period),
            totalMinutes: minutes && minutes > 0 ? minutes : null,
            components,
            extrasListed: true,
            asOf,
            raw: [
              r.track,
              label,
              amount != null ? `${amount}원` : "",
              r.period,
              minutes ? `${minutes}분` : "",
            ]
              .filter(Boolean)
              .join(" · "),
          },
        });
      }
      byId[hit.id] = { src: src.pk, courses };
    }
    const m = {
      pk: src.pk,
      offices: src.offices,
      title: meta.title,
      page: meta.page,
      asOf,
      portalUpdated: meta.portalUpdated,
      rows: rowsTotal,
      fileAcademies: groups.size,
      neisHagwon: pool.length,
      matched,
      unmatched,
      tiers,
    };
    metaOut.push(m);
    console.log(
      `  ${src.pk} ${meta.title}: 파일 학원 ${groups.size} · NEIS 학원 ${pool.length} · 맞춤 ${matched} (주소 ${tiers[0]}/도로 ${tiers[1]}/이름 ${tiers[2]}) · 못 맞춤 ${unmatched}`,
    );
  }
  // 전국 학원 파일에 써 넣기 (다시 돌려도 같은 결과: 앞서 붙인 교육청 파일 과정은 지우고 새로)
  const srcInfo = new Map(
    (
      metaOut as {
        pk: string;
        title: string;
        page: string;
        asOf: string | null;
      }[]
    ).map((m) => [
      m.pk,
      {
        label:
          m.title.split(/[_\s]/)[0]!.replace(/(교육청).*$/, "$1") +
          " 학원 교습비 공개 파일",
        url: m.page,
        asOf: m.asOf,
      },
    ]),
  );
  let attached = 0;
  for (const a of ds.academies) {
    if (a.feeSource) ((a.courses = []), (a.feeSource = null));
    const hit = byId[a.id];
    if (!hit || a.courses.length) continue;
    a.courses = hit.courses;
    a.feeSource = srcInfo.get(hit.src) ?? null;
    attached++;
  }
  writeFileSync(join(ROOT, from), JSON.stringify(ds));
  writeFileSync(
    OUT,
    JSON.stringify({ builtFrom: from, attached, sources: metaOut }, null, 1) +
      "\n",
  );
  console.log(
    `학원 ${attached.toLocaleString()}곳에 시도교육청 파일 교습비를 붙임 → ${from}`,
  );
}

if (require.main === module) main();
