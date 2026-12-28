import Link from 'next/link';
import type { Metadata } from 'next';
import { Ad } from '@/components/Ad';
import { PrintButtons } from '@/components/StudyParts';
import { CERT_LABEL, type Cert, type ElectricData, type ElectricRange } from '@/lib/data/electric';
import { officeShort } from '@/lib/data/offices';
import { fmtDate } from '@/lib/labels';
import raw from '@/data/processed/electric.json';

const D = raw as ElectricData;
const UPDATED = '2026-12-28';
const won = (v: number) => `${v.toLocaleString('ko-KR')}원`;
const span = (r: ElectricRange) => `${r.p25.toLocaleString('ko-KR')}~${won(r.p75)}`;
const man = (v: number) => (v / 1e4).toLocaleString('ko-KR', { maximumFractionDigits: 1 });

export const metadata: Metadata = {
  title: '전기 학원과 자격증: 응시 자격, 시험 과목, 신고 교습비',
  description: `전기기능사·전기산업기사·전기기사·전기기능장의 응시 자격과 시험 과목을 법령에서 옮기고, 전국 전기 학원 ${D.academies}곳의 위치와 교육청 신고 교습비를 정리했습니다.`,
};

/** 응시 자격: 국가기술자격법 시행령 별표 4의2 (2022. 2. 17. 개정), 과목: 시행규칙 별표 8 (2025. 9. 1. 개정). 2026-12-28 원문 대조 */
const CERTS: { name: string; who: string; written: string; practical: string }[] = [
  { name: '전기기능사', who: '제한이 없습니다. 학력이나 경력이 없어도 볼 수 있습니다.', written: '전기이론, 전기기기, 전기설비', practical: '전기설비 작업' },
  { name: '전기산업기사', who: '기능사를 딴 뒤 실무 1년, 실무만 2년, 관련학과 전문대 졸업(예정) 가운데 하나에 해당하면 됩니다.', written: '전기자기학, 전력공학, 전기기기, 회로이론, 전기설비기술기준', practical: '전기설비설계 및 관리' },
  { name: '전기기사', who: '산업기사를 딴 뒤 실무 1년, 기능사를 딴 뒤 실무 3년, 실무만 4년, 관련학과 4년제 대학 졸업(예정) 가운데 하나에 해당하면 됩니다.', written: '전기자기학, 전력공학, 전기기기, 회로이론 및 제어공학, 전기설비기술기준', practical: '전기설비설계 및 관리' },
  { name: '전기기능장', who: '산업기사 이상을 딴 뒤 실무 5년, 기능사를 딴 뒤 실무 7년, 실무만 9년 가운데 하나에 해당하면 됩니다.', written: '전기이론, 전기기기, 전력전자, 전기설비설계 및 시공, 송·배전, 디지털공학, 공업경영', practical: '전기에 관한 실무' },
];

/** 2027년 필기 원서접수. 고시위크 보도와 booknstudy의 큐넷 확인(2026-12-07)이 일치하는 날짜만 */
const DATES: [string, string, string][] = [
  ['1회', '1. 5.~1. 8.', '1. 18.~1. 21.'],
  ['2회', '3. 15.~3. 19. (3. 18. 제외)', '4. 12.~4. 15.'],
  ['3회', '6. 7.~6. 10.', '7. 20.~7. 23.'],
  ['4회', '8월', '없음'],
];

const BNS = 'https://booknstudy.com/category/electricity';
const TOPICS: { name: string; note: string; href: string }[] = [
  { name: '전기의 역사와 기초', note: '처음 배우는 사람이 먼저 볼 글', href: `${BNS}/%ec%a0%84%ea%b8%b0%ec%9d%98-%ec%97%ad%ec%82%ac%ec%99%80-%ea%b8%b0%ec%b4%88/` },
  { name: '회로이론', note: '기사는 제어공학과 한 과목', href: `${BNS}/%ed%9a%8c%eb%a1%9c%ec%9d%b4%eb%a1%a0/` },
  { name: '전기자기학', note: '산업기사·기사 과목', href: `${BNS}/%ec%a0%84%ea%b8%b0%ec%9e%90%ea%b8%b0%ed%95%99/` },
  { name: '전기기기', note: '네 자격 모두 보는 과목', href: `${BNS}/%ec%a0%84%ea%b8%b0%ea%b8%b0%ea%b8%b0/` },
  { name: '전력공학', note: '산업기사·기사 과목', href: `${BNS}/%ec%a0%84%eb%a0%a5%ea%b3%b5%ed%95%99/` },
  { name: '전기설비기술기준', note: '산업기사·기사 과목', href: `${BNS}/%ec%a0%84%ea%b8%b0%ec%84%a4%eb%b9%84%ea%b8%b0%ec%88%a0%ea%b8%b0%ec%a4%80/` },
];

const ASK = [
  '필기반과 실기반의 금액이 따로인가요? 합쳐서 얼마인가요?',
  '전체 수업은 몇 시간인가요? (금액을 시간으로 나눠 다른 학원과 비교)',
  '실기 재료비와 공구 값은 교습비에 들어 있나요?',
  '실기 연습 자리는 한 사람에 하나씩인가요? 수업이 없는 시간에도 쓸 수 있나요?',
  '이 과정에 국민내일배움카드를 쓸 수 있나요? 내가 낼 돈은 얼마인가요?',
  '내 학력과 경력으로 이 시험을 볼 수 있는지 큐넷에서 확인했나요?',
  '떨어지면 다시 들을 수 있나요? 그때 금액은 얼마인가요?',
  '중간에 그만두면 얼마를 돌려받나요?',
];

const SOURCES: [string, string][] = [
  ['국가기술자격법 시행령 별표 4의2, 기술·기능 분야 국가기술자격의 응시자격 (2022. 2. 17. 개정)', 'https://www.law.go.kr/LSW/flDownload.do?flSeq=120050093'],
  ['국가기술자격법 시행규칙 별표 8, 국가기술자격 종목의 시험과목 (2025. 9. 1. 개정)', 'https://www.law.go.kr/flDownload.do?gubun=&flSeq=158502007&bylClsCd=110201'],
  ['국민내일배움카드 운영규정, 고용노동부고시 제2026-39호 (2026. 5. 11.)', 'https://www.law.go.kr/LSW/flDownload.do?flSeq=164650521'],
  ['2027년 국가기술자격시험 일정, 고시위크', 'https://gosiweek.com/article/1065598323893781'],
  ['전기산업기사 시험 구성과 일정, booknstudy (큐넷 확인일 2026. 12. 7.)', 'https://booknstudy.com/?p=100'],
];

const TOC: [string, string][] = [['cert', '자격별 응시 자격과 과목'], ['date', '2027년 필기 원서접수'], ['fee', '신고 교습비'], ['area', '지역별 전기 학원'], ['topic', '과목별 공부 글'], ['card', '국민내일배움카드'], ['ask', '상담 때 물어볼 것'], ['src', '근거 자료']];
const SHORT: Record<Cert, string> = { tech: '기능사', eng: '기사·산업기사', con: '공사기사', master: '기능장' };

export default function ElectricPage() {
  const tech = D.certs.find((c) => c.cert === 'tech');
  return (
    <div className="wrap guide-article study">
      <div className="guide-layout">
        <article className="prose">
          <header>
            <p className="kicker"><Link href="/general">일반</Link> · 직업·자격</p>
            <h1>전기 학원과 자격증</h1>
            <p className="small sub">배우셈 운영자 · {fmtDate(UPDATED)}<span className="print-only"> · baeusem.com/general/electric</span></p>
            <PrintButtons sheet="상담 질문만 인쇄" />
            <p>전기 자격은 누구나 볼 수 있는 기능사에서 시작해 산업기사, 기사로 올라갑니다. 응시 자격은 등급마다 다르므로, 학원을 고르기 전에 내가 볼 수 있는 시험부터 확인하세요.</p>
          </header>

          <section id="cert">
            <h2>자격별 응시 자격과 과목</h2>
            {CERTS.map((c) => (
              <section key={c.name} className="unit">
                <h3>{c.name}</h3>
                <dl>
                  <div><dt>응시 자격</dt><dd>{c.who}</dd></div>
                  <div><dt>필기</dt><dd>{c.written}</dd></div>
                  <div><dt>실기</dt><dd>{c.practical}</dd></div>
                </dl>
              </section>
            ))}
            <p className="small sub">자주 쓰는 조건만 옮겼습니다. 실무는 전기와 같거나 비슷한 직무여야 하고, 학점은행제 학점이나 다른 자격으로 인정받는 길도 있습니다. 접수 전에 <a href="https://www.q-net.or.kr" target="_blank" rel="noopener noreferrer">큐넷</a>의 응시자격 자가진단으로 확인하세요.</p>
          </section>

          <section id="date">
            <h2>2027년 필기 원서접수</h2>
            <table className="study-table">
              <thead><tr><th scope="col">회차</th><th scope="col">전기기능사</th><th scope="col">전기산업기사·전기기사</th></tr></thead>
              <tbody>{DATES.map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th><td>{r[1]}</td><td>{r[2]}</td></tr>)}</tbody>
            </table>
            <p>1회 필기시험은 기능사가 1. 19.~1. 23., 산업기사와 기사가 2. 12.~3. 2.입니다. 회차에 따라 열리지 않는 종목이 있을 수 있습니다.</p>
            <p className="small sub">언론 보도와 booknstudy가 큐넷에서 확인한 날짜를 대조해 적었습니다. 공고 원문은 배우셈이 직접 열어 보지 못했으므로 접수 전에 큐넷 시험일정을 확인하세요.</p>
          </section>

          <section id="fee">
            <h2>신고 교습비</h2>
            <p>교육청에 신고된 과정 한 개의 금액입니다. 과정마다 기간이 달라 총액만으로는 비싼지 알기 어려우므로 시간당 금액을 함께 적었습니다.</p>
            <table className="study-table">
              <thead><tr><th scope="col">과정</th><th scope="col">과정 금액</th><th scope="col">시간당</th></tr></thead>
              <tbody>
                {D.certs.filter((c) => c.fee && c.hourly).map((c) => (
                  <tr key={c.cert}>
                    <th scope="row">{CERT_LABEL[c.cert]}<br /><span className="small sub">학원 {c.academies}곳</span></th>
                    <td><strong>{man(c.fee!.p50)}만 원</strong><br /><span className="small sub">{man(c.fee!.p25)}~{man(c.fee!.p75)}만 원</span></td>
                    <td><strong>{won(c.hourly!.p50)}</strong><br /><span className="small sub">{span(c.hourly!)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="small sub">굵은 글씨는 금액을 줄 세웠을 때 가운데 값이고, 아래는 가운데 절반이 들어가는 범위입니다. 시간당 금액은 총 수업 시간이 5시간 이상 적힌 과정으로 계산했습니다. 필기반과 실기반을 따로 신고한 학원이 많으니 둘 다 듣는다면 더해서 보세요.</p>
            {tech && <p>전기기능사 금액에서 놓치기 쉬운 점은 <a href="https://booknstudy.com/?p=5634" target="_blank" rel="noopener noreferrer">전기기능사 학원비, 금액만 보면 놓치는 것</a>에 따로 적었습니다.</p>}
          </section>

          <section id="area">
            <h2>지역별 전기 학원</h2>
            <p>이름이나 과정에 전기 자격이 적힌 학원 {D.academies}곳입니다. 학원 이름을 누르면 주소와 전화번호, 신고된 과정을 볼 수 있습니다.</p>
            <ul className="row area-jump no-print">{D.offices.map((o) => <li key={o.code}><a className="chip" href={`#a-${o.code}`}>{officeShort(o.code)} {o.items.length}</a></li>)}</ul>
            {D.offices.map((o) => (
              <section key={o.code} id={`a-${o.code}`} className="area-list">
                <h3>{officeShort(o.code)}</h3>
                <ul className="name-list">
                  {o.items.map((x) => (
                    <li key={x.id}><Link href={`/academies/${x.id}`}>{x.name}</Link><span>{[x.zone, x.certs.map((c) => SHORT[c]).join(', ')].filter(Boolean).join(' · ')}</span></li>
                  ))}
                </ul>
              </section>
            ))}
            <p className="small sub">교육청 자료에는 전기 학원이라는 분류가 없어 글자로 찾았습니다. 빠진 학원이 있을 수 있습니다. 자격 이름이 없는 곳은 신고된 과정 이름에서 자격을 확인하지 못한 곳입니다. 세종은 찾은 곳이 없습니다.</p>
          </section>

          <section id="topic">
            <h2>과목별 공부 글</h2>
            <p>같은 운영자의 블로그 booknstudy에 과목별 글이 있습니다. 학원에 다니기 전에 한두 편 읽어 보고 혼자 할 수 있는 과목과 수업이 필요한 과목을 나눠 보세요.</p>
            <ul className="name-list">{TOPICS.map((t) => <li key={t.name}><a href={t.href} target="_blank" rel="noopener noreferrer">{t.name}</a><span>{t.note}</span></li>)}</ul>
          </section>

          <section id="card">
            <h2>국민내일배움카드</h2>
            <p>훈련비 지원 한도는 카드를 받은 날부터 5년 동안 300만 원입니다. 기간제·단시간 근로자, 기초생활수급자, 장애인, 한부모가족 등은 200만 원을 더 받을 수 있습니다.</p>
            <p>재직 중인 공무원과 사립학교 교직원, 만 75세 이상, 최근 3개월 평균 임금이 월 300만 원 이상인 대규모기업의 만 45세 미만 근로자는 지원받지 못합니다. 이 밖에도 제외 조건과 예외가 있습니다.</p>
            <p>카드가 있어도 정부가 승인한 훈련과정에만 쓸 수 있습니다. 같은 학원에서도 되는 반과 안 되는 반이 있으므로 <a href="https://www.work24.go.kr" target="_blank" rel="noopener noreferrer">고용24</a>에서 과정 이름을 찾아보세요. 본인이 낼 금액도 과정마다 다릅니다.</p>
          </section>

          <section id="ask" className="study-sheet">
            <h2>상담 때 물어볼 것</h2>
            <p className="sheet-name print-only"><span>학원</span><span>날짜</span></p>
            <ol>{ASK.map((q) => <li key={q}>{q}</li>)}</ol>
          </section>

          <section id="src" className="study-src">
            <h2>근거 자료</h2>
            <ul>
              {SOURCES.map(([l, u]) => <li key={u}><a href={u} target="_blank" rel="noopener noreferrer">{l}</a></li>)}
              <li>학원과 교습비: 교육부 나이스(NEIS) 학원교습소정보, 시도교육청 교습비 공개 파일. 받은 날 {fmtDate(D.fetchedAt.slice(0, 10))}</li>
            </ul>
          </section>

          <section className="no-print">
            <h2>이어서 볼 것</h2>
            <p className="row">
              <Link className="btn sm" href="/search?realm=vocational">직업기술 학원 찾기</Link>
              <Link className="btn sm" href="/lifelong?field=vocational">직업능력 강좌</Link>
              <Link className="btn sm" href="/guides/refund-rules">학원비 환불 기준</Link>
              <Link className="btn sm" href="/guides/naeil-card-vs-lifelong">내일배움카드와 평생교육</Link>
            </p>
          </section>
        </article>
        <nav className="guide-toc" aria-label="이 글의 차례">
          <p className="guide-toc-h">이 글의 차례</p>
          <ol>{TOC.map(([id, h]) => <li key={id}><a href={`#${id}`}>{h}</a></li>)}</ol>
        </nav>
      </div>
      <Ad />
    </div>
  );
}
