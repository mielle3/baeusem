import Link from 'next/link';
import { guidesFor, type Side } from '@/lib/guides';

/** 첫 구분(학생/일반)의 이름과 범위. 화면 어디서나 이 말만 쓴다 (docs/COPY_GUIDE.md 「첫 구분」) */
export const SIDES: Record<Side, { label: string; range: string; href: string }> = {
  student: { label: '학생', range: '유아·초·중·고·대학', href: '/student' },
  general: { label: '일반', range: '직업·자격·평생교육', href: '/general' },
};

const DOOR_LINKS: Record<Side, [string, string][]> = {
  student: [['학원 찾기', '/search'], ['학교 찾기', '/schools'], ['스터디카페', '/search?realm=reading'], ['대학 정보', '/universities']],
  general: [['직업기술 학원', '/search?realm=vocational'], ['평생교육 강좌', '/lifelong'], ['어르신 강좌', '/lifelong?audience=senior'], ['교육기관 찾기', '/institutions']],
};

/** 첫 화면 맨 위: 학생과 일반으로 들어가는 두 문 */
export function SideDoors() {
  return (
    <div className="doors">
      {(Object.keys(SIDES) as Side[]).map((k) => (
        <section key={k} className={`door ${k}`} aria-labelledby={`door-${k}`}>
          <h2 id={`door-${k}`}><Link href={SIDES[k].href}><span>{SIDES[k].label}</span><small>{SIDES[k].range}</small></Link></h2>
          <ul>{DOOR_LINKS[k].map(([l, h]) => <li key={h}><Link href={h}>{l}</Link></li>)}</ul>
        </section>
      ))}
    </div>
  );
}

/** 첫 화면에서 학생 칸과 일반 칸이 시작되는 자리 */
export function SideHead({ side }: { side: Side }) {
  return <p className="side-head"><SideTag side={side} /><span>{SIDES[side].range}</span><Link href={SIDES[side].href}>{SIDES[side].label} 전체 보기</Link></p>;
}

/** 글·묶음이 누구 것인지 알리는 이름표 */
export function SideTag({ side }: { side: Side }) {
  return <span className={`side-tag ${side}`}>{SIDES[side].label}</span>;
}

export function LinkCards({ items }: { items: { t: string; d: string; a: string; href: string }[] }) {
  return (
    <div className="my-go">
      {items.map((x) => (
        <Link key={x.href} href={x.href} className="my-go-card">
          <span className="my-go-t">{x.t}</span>
          <span className="my-go-d">{x.d}</span>
          <span className="my-go-a">{x.a}</span>
        </Link>
      ))}
    </div>
  );
}

/** 그쪽 사람이 읽을 안내 글 (제목만). 전체는 /guides?side= 에서 */
export function SideGuides({ side, slugs }: { side: Side; slugs: string[] }) {
  const all = guidesFor(side);
  const list = slugs.map((s) => all.find((g) => g.slug === s)).filter((g) => g != null);
  return (
    <section className="band on-white" aria-labelledby="sg-h">
      <header className="sec-head">
        <div><h2 id="sg-h">안내 글</h2></div>
        <Link className="btn sm more" href={`/guides?side=${side}`}>전체 {all.length}편</Link>
      </header>
      <ul className="side-guides">{list.map((g) => <li key={g.slug}><Link href={`/guides/${g.slug}`}>{g.title}</Link></li>)}</ul>
    </section>
  );
}
