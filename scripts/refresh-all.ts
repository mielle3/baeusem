/**
 * 외부 자료 일괄 갱신 — 모든 원천을 순서대로 다시 받고 화면용 파일을 다시 만든다.
 *   NEIS_API_KEY=… [KAKAO_REST_API_KEY=…] npm run data:refresh-all
 *   npm run data:refresh-all -- --skip neis,geocode     # 일부 건너뛰기
 *
 * 순서와 원천 (docs/INTEGRATIONS.md):
 *  1 neis       나이스 학원교습소정보 전체 분야 (인증키 필요, 없으면 건너뜀 — 이전 자료 유지)
 *  2 lifelong   공공데이터포털 전국평생학습강좌표준데이터 (키 없음)
 *  3 files      공공데이터포털 기관·시설 파일·표준데이터 (키 없음)
 *  4 inst       배울 곳 목록 만들기
 *  5 kocw       대학 공개강의(KOCW) 표준데이터 (키 없음)
 *    news       교육 소식: 정책브리핑 교육부 보도자료·구글 뉴스 RSS (키 없음, 운영 중에는 /api/news 가 30분마다 갱신)
 *    feefiles·fees 시도교육청 학원 교습비 파일 받기 → 학원명+주소로 맞춰 전국 학원 파일에 써 넣기 (키 없음)
 *  6 geocode    카카오 로컬 주소→좌표 (키 있을 때만, 이미 변환한 주소는 건너뜀)
 *  7 catalog    학원 시군구 조각 (좌표 다시 붙임)
 *  8 regions    지역 요약 수치
 *  9 review     분류 안 됨 강좌 검토표
 * 한 단계가 실패해도 그 원천의 이전 자료는 그대로 두고 다음 단계로 간다. 끝에 결과표를 찍고, 실패가 있으면 종료 코드 1.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(__dirname, '..');
const skip = new Set((process.argv.includes('--skip') ? process.argv[process.argv.indexOf('--skip') + 1] ?? '' : '').split(',').filter(Boolean));
// --only fees,catalog,regions: 받은 자료(캐시)에서 다시 만드는 단계만. 코드만 배포가 교습비 맞춤·목록·지역 요약 코드를 고친 것을 받아 가게(2026-12-22 경기·부산 교습비 파일)
const only = new Set((process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] ?? '' : '').split(',').filter(Boolean));
const latest = (dir: string, prefix: string) => (existsSync(join(ROOT, dir)) ? readdirSync(join(ROOT, dir)).filter((f) => f.startsWith(prefix)).sort().at(-1) : undefined);

type Step = { id: string; label: string; args: () => string[] | null; why?: string };
const steps: Step[] = [
  { id: 'neis', label: '나이스 학원', args: () => (process.env.NEIS_API_KEY ? ['scripts/ingest-nationwide.ts', '--refresh', '--all-realms'] : null), why: 'NEIS_API_KEY 없음 — 이전 자료 유지' },
  { id: 'lifelong', label: '평생학습 강좌', args: () => ['scripts/ingest-lifelong.ts'] },
  { id: 'files', label: '기관·시설 파일', args: () => ['scripts/fetch-lifelong-files.ts', '--refresh'] },
  { id: 'inst', label: '배울 곳 목록', args: () => ['scripts/build-institutions.ts'] },
  { id: 'kocw', label: '대학 공개강의', args: () => ['scripts/ingest-open-lectures.ts'] },
  { id: 'news', label: '교육 소식 (교육부·언론)', args: () => ['scripts/fetch-news.ts'] },
  { id: 'feefiles', label: '학원 교습비 파일 (시도교육청)', args: () => ['scripts/fetch-fee-files.ts', '--refresh'] },
  { id: 'fees', label: '학원 교습비 맞추기', args: () => (latest('data/processed/nationwide', 'academies-') ? ['scripts/ingest-fees.ts'] : null), why: '전국 학원 자료가 아직 없음' },
  { id: 'geocode', label: '주소→좌표 (카카오)', args: () => (process.env.KAKAO_REST_API_KEY ? ['scripts/geocode.ts'] : null), why: 'KAKAO_REST_API_KEY 없음' },
  {
    id: 'catalog',
    label: '학원 시군구 조각',
    args: () => {
      const a = latest('data/processed/nationwide', 'academies-');
      const s = latest('data/processed', 'nationwide-summary-');
      return a ? ['scripts/build-catalog.ts', '--from', `data/processed/nationwide/${a}`, ...(s ? ['--summary', `data/processed/${s}`] : []), '--out', 'data/processed/catalog-nationwide'] : null;
    },
    why: '전국 학원 자료가 아직 없음',
  },
  { id: 'regions', label: '지역 요약', args: () => ['scripts/build-regions.ts'] },
  { id: 'electric', label: '전기 학원 요약', args: () => ['scripts/build-electric.ts'] },
  { id: 'review', label: '분류 안 됨 검토표', args: () => (existsSync(join(ROOT, 'data/processed/lifelong/programs.json')) ? ['scripts/report-unclassified.ts'] : null), why: '강좌 자료 없음' },
];

const results: { id: string; label: string; result: string; sec: number }[] = [];
for (const st of steps) {
  if (skip.has(st.id) || (only.size && !only.has(st.id))) { results.push({ id: st.id, label: st.label, result: '건너뜀(요청)', sec: 0 }); continue; }
  const args = st.args();
  if (!args) { results.push({ id: st.id, label: st.label, result: `건너뜀 — ${st.why}`, sec: 0 }); continue; }
  console.log(`\n━━ ${st.label} ━━`);
  const t = Date.now();
  const r = spawnSync('npx', ['tsx', ...args], { cwd: ROOT, stdio: 'inherit', env: process.env });
  results.push({ id: st.id, label: st.label, result: r.status === 0 ? '성공' : `실패 (종료 코드 ${r.status})`, sec: Math.round((Date.now() - t) / 1000) });
}
console.log('\n결과');
for (const r of results) console.log(`  ${r.id.padEnd(9)} ${r.label.padEnd(14)} ${r.result}${r.sec ? ` · ${r.sec}초` : ''}`);
process.exit(results.some((r) => r.result.startsWith('실패')) ? 1 : 0);
