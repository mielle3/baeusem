import type { MetadataRoute } from 'next';
import { siteConfig } from '@/lib/config';

/** noindex는 페이지 메타가 담당한다. robots로 전체 차단하면 noindex를 못 읽으므로 공개 페이지는 열고 API·개인 화면만 막는다 (명세 13장) */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/compare', '/my', '/search'] }],
    ...(siteConfig.indexing ? {} : {}),
  };
}
