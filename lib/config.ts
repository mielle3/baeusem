/** 공개 설정. 비밀값은 두지 않는다. */
import { CORRECTION_EMAIL } from './correction.mjs';

const env = (k: string) => (process.env[k] ?? '').trim();

/**
 * 운영자·문의·도메인은 아직 정해지지 않았다 → 화면 흐름을 완성하려고 ‘예시’ 값을 넣고, 화면에 [예시] 표시를 단다.
 * 예시 도메인은 실제로 쓰일 수 없는 예약 도메인(.example)을 쓴다 (메일이 실제로 가지 않음).
 * 애드센스 신청·공개 전에는 반드시 환경 변수로 실제 값을 넣는다 (docs/ADSENSE_CHECKLIST.md).
 */
export const siteConfig = {
  brandName: env('BRAND_NAME') || '배우셈',
  /** 영문 표기 (2026-11-17 운영자 결정) */
  brandNameEn: 'Baeusem',
  brandNote: 'Baeusem',
  /** 공개 전에는 항상 false → 모든 페이지 noindex, 사이트맵 비움 */
  indexing: env('INDEXING_ENABLED') === 'true',
  siteUrl: env('SITE_URL') || 'https://baeusem.com',
  contactEmail: env('CONTACT_EMAIL') || CORRECTION_EMAIL,
  operatorName: env('OPERATOR_NAME') || '배우셈 운영팀',
  policyEffectiveDate: env('POLICY_EFFECTIVE_DATE') || '2026-12-01',
  /** true 인 항목은 화면에 [예시] 표시 */
  example: {
    siteUrl: false, // baeusem.com (2026-11-18 eduieum.com 에서 이전)
    contactEmail: !env('CONTACT_EMAIL'),
    operatorName: !env('OPERATOR_NAME'),
    policyEffectiveDate: !env('POLICY_EFFECTIVE_DATE'),
  },
  /** ‘추후 서비스 예정’ 안내를 홈·연결 탭·꼬리말에 보일지. 애드센스 심사 기간에는 SHOW_UPCOMING=false 권장 (준비 중 사이트로 보이지 않게) */
  showUpcoming: env('SHOW_UPCOMING') !== 'false',
  /** 애드센스 게시자 ID (ca-pub-…). 넣으면 사이트 소유 확인 메타·ads.txt가 생긴다 */
  adsenseClient: env('ADSENSE_CLIENT'),
  /** 광고 단위 ID (애드센스에서 만든 디스플레이 광고 단위). 없으면 광고 자리 자체를 그리지 않는다 */
  adsenseSlot: env('ADSENSE_SLOT'),
  /** 카카오 지도 JavaScript 키 (도메인 등록 필요). 브라우저에 노출되는 공개 키 */
  kakaoJsKey: env('NEXT_PUBLIC_KAKAO_JS_KEY'),
  /** 구글 드라이브 동기화용 OAuth 클라이언트 ID (공개 값). 비어 있으면 동기화 단추를 숨긴다 */
  googleClientId: env('GOOGLE_CLIENT_ID'),
  /** 광고 스위치. 정책 검토·신청 승인 전 false */
  adsEnabled: env('ADS_ENABLED') === 'true',
  /** Google 애널리틱스 측정 ID (G-…). 비어 있으면 방문 통계 코드를 넣지 않는다 */
  gaId: /^(G|GTM)-[A-Z0-9]+$/.test(env('GA_ID')) ? env('GA_ID') : '',
  /** 후기(P1)는 심사 운영자가 준비된 뒤에만 연다 (명세 4장) */
  reviewsEnabled: false,
};
