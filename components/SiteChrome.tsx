import Link from 'next/link';
import { siteConfig } from '@/lib/config';
import { LOGO_SRC } from '@/lib/brand';
import { NavLinks } from './NavLinks';
import { CompareDock } from './CompareDock';
import { TabBar } from './TabBar';

/** 머리·꼬리. 실제 앱(app/layout.tsx)과 미리보기 빌드가 함께 쓴다 */
export function SiteHeader() {
  return (
    <>
        {!siteConfig.indexing && (
          <p className="dev-banner" role="note">공개 전 개발 버전입니다. 검색엔진 노출이 꺼져 있습니다.</p>
        )}
        <a className="skip-link" href="#main">본문 바로가기</a>
        <header className="hdr">
          <div className="wrap">
            <Link href="/" className="logo" aria-label={`${siteConfig.brandName} 처음으로`}>
              <img src={LOGO_SRC.x1} srcSet={`${LOGO_SRC.x1} 1x, ${LOGO_SRC.x2} 2x`} width={32} height={32} alt="" />
              {siteConfig.brandName} <small>{siteConfig.brandNote}</small>
            </Link>
            <NavLinks />
          </div>
        </header>
    </>
  );
}

export function SiteFooter() {
  return (
        <>
        <CompareDock />
        <TabBar />
        <footer className="ftr">
          <div className="wrap">
            <p>
              학원 정보 출처: 교육부 나이스(NEIS) 교육정보 개방포털 학원교습소정보. 공개 자료를 옮긴 것이며 학원의 품질을 보증하지 않습니다.
              비용·조건은 반드시 학원에 직접 확인해 주세요.
            </p>
            <div className="ftr-map">
              <nav aria-label="학생"><p>학생</p><Link href="/student">학생 전체</Link><Link href="/search">학원 찾기</Link><Link href="/regions">지역별 현황</Link><Link href="/schools">학교 찾기</Link><Link href="/universities">대학 정보</Link><Link href="/study">학습 길잡이</Link></nav>
              <nav aria-label="일반"><p>일반</p><Link href="/general">일반 전체</Link><Link href="/search?realm=vocational">직업기술 학원</Link><Link href="/lifelong">평생교육 강좌</Link><Link href="/institutions">교육기관</Link><Link href="/open-lectures">대학 공개강의</Link></nav>
              <nav aria-label="안내"><p>안내</p><Link href="/guides">안내 글</Link><Link href="/news">교육 소식</Link><Link href="/guide">학원 고르는 법</Link><Link href="/stages">나이별 안내</Link><Link href="/connect">공공 상담 안내</Link><Link href="/compare">학원 비교</Link></nav>
              <nav aria-label="사이트 정보"><p>사이트 정보</p><Link href="/my">학습 기록</Link><Link href="/data-policy">데이터 안내</Link>{siteConfig.showUpcoming && <Link href="/upcoming">준비 중인 서비스</Link>}<Link href="/review-policy">후기 운영 기준</Link><Link href="/about">운영·문의</Link><Link href="/terms">이용 안내</Link><Link href="/privacy"><strong>개인정보 처리 안내</strong></Link></nav>
            </div>
          </div>
        </footer>
        </>
  );
}
