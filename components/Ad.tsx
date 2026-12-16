import { siteConfig } from '@/lib/config';
import { AdSlot } from './AdSlot';

/** 서버에서 설정을 읽어 광고 자리에 넘긴다 */
export function Ad() {
  return <AdSlot client={siteConfig.adsenseClient} slot={siteConfig.adsenseSlot} enabled={siteConfig.adsEnabled} />;
}
