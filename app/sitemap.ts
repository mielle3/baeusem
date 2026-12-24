import type { MetadataRoute } from 'next';
import { siteConfig } from '@/lib/config';
import { INDEXABLE_STATIC } from '@/lib/seo';
import { GUIDES } from '@/lib/guides';
import { STUDIES } from '@/lib/study';
import { getRegionStats } from '@/lib/data/regions-repo';

/** 노출 허용 전에는 빈 사이트맵 (Next 실행용. 정적 사이트는 preview/build-site.mjs가 만든다) */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteConfig.indexing) return [];
  const base = siteConfig.siteUrl.replace(/\/$/, '');
  const regions = (getRegionStats()?.regions ?? []);
  return [
    ...INDEXABLE_STATIC.map((p) => ({ url: `${base}${p}` })),
    ...regions.map((r) => ({ url: `${base}/regions/${r.id}` })),
    ...GUIDES.map((g) => ({ url: `${base}/guides/${g.slug}`, lastModified: g.updated })),
    ...STUDIES.map((x) => ({ url: `${base}/study/${x.slug}`, lastModified: x.updated })),
  ];
}
