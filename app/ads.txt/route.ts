import { siteConfig } from '@/lib/config';

/** 애드센스 승인 뒤 필요한 ads.txt. 게시자 ID(ADSENSE_CLIENT=ca-pub-…)가 있을 때만 내용이 생긴다 */
export function GET() {
  const pub = siteConfig.adsenseClient.replace(/^ca-/, '');
  if (!/^pub-\d+$/.test(pub)) return new Response('', { status: 404 });
  return new Response(`google.com, ${pub}, DIRECT, f08c47fec0942fa0\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
