import Link from 'next/link';
import type { Upcoming } from '@/lib/upcoming';
import { siteConfig } from '@/lib/config';

export function UpcomingTag() {
  return <span className="tag soon">추후 서비스 예정</span>;
}

/** 준비 중 서비스 한 개의 소개 화면 */
export function UpcomingDetail({ u }: { u: Upcoming }) {
  return (
    <div className="wrap search-page upcoming-page">
      <header className="page-head">
        <p className="kicker">{u.area} · <UpcomingTag /></p>
        <h1>{u.title}</h1>
        <p className="sub">{u.summary}</p>
      </header>
      <p className="notice">지금은 등록·접수를 받지 않습니다. 준비가 끝나면 이 화면에서 바로 열립니다. 즐겨찾기해 두세요.</p>
      <div className="upcoming-cols">
        <section className="band" aria-labelledby={`${u.id}-will`}>
          <header className="sec-head"><div><h2 id={`${u.id}-will`}>열리면 할 수 있는 것</h2></div></header>
          <ul className="plain">{u.will.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
        <section className="band" aria-labelledby={`${u.id}-pr`}>
          <header className="sec-head"><div><h2 id={`${u.id}-pr`}>지킬 원칙</h2></div></header>
          <ul className="plain">{u.principles.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
        <section className="band" aria-labelledby={`${u.id}-bf`}>
          <header className="sec-head"><div><h2 id={`${u.id}-bf`}>열기 전에 갖출 것</h2></div></header>
          <ul className="plain">{u.before.map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
      </div>
      <p className="row go-row"><Link className="btn" href="/upcoming">준비 중인 서비스 모두 보기</Link><Link className="btn ghost" href="/connect">공공 상담 창구 (지금 이용 가능)</Link></p>
    </div>
  );
}

/** 카드 목록 (홈·모아보기) */
export function UpcomingCards({ list }: { list: Upcoming[] }) {
  return (
    <ol className="alist upcoming-grid">
      {list.map((u) => (
        <li key={u.id} id={u.id}>
          <article className="acard ucard">
            <header className="acard-head">
              <p className="kicker">{u.area}</p>
              <h3><Link href={u.href}>{u.title}</Link></h3>
            </header>
            <p className="acard-addr">{u.summary}</p>
            <footer className="acard-foot"><UpcomingTag /><Link className="btn sm" href={u.href}>자세히</Link></footer>
          </article>
        </li>
      ))}
    </ol>
  );
}

/** 연결 화면 위 탭 */
export function ConnectTabs({ current }: { current: 'public' | 'educators' | 'tutors' }) {
  const items = [
    { id: 'public', href: '/connect', label: '공공 상담 안내', soon: false },
    { id: 'educators', href: '/connect/educators', label: '교육자 찾기', soon: true },
    { id: 'tutors', href: '/connect/tutors', label: '대학생 교습', soon: true },
  ] as const;
  const shown = items.filter((i) => !i.soon || siteConfig.showUpcoming || current === i.id);
  if (shown.length < 2) return null;
  return (
    <nav className="seg life-tabs" aria-label="연결 메뉴">
      {shown.map((i) => (
        <Link key={i.id} href={i.href} aria-current={current === i.id ? 'page' : undefined}>{i.label}{i.soon && <small className="soon-dot"> 예정</small>}</Link>
      ))}
    </nav>
  );
}
