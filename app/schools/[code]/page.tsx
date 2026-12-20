import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getRegionSchools, getSchoolBucket } from '@/lib/data/schools-repo';
import { schoolBody, schoolMeta } from '@/lib/school-page.mjs';
import { siteConfig } from '@/lib/config';

type P = Promise<{ code: string }>;

async function load(code: string) {
  const b = await getSchoolBucket(code);
  const s = b?.s[code];
  return s && b ? { s, area: s.region ? b.areas[s.region] ?? null : null, nation: b.nation, at: b.at, schedAt: b.schedAt, mealsAt: b.mealsAt } : null;
}

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const x = await load((await params).code);
  if (!x) return { title: '학교를 찾을 수 없음' };
  // 서버 함수(functions/schools/[code].ts)가 그린 제목·설명과 같은 문장
  return schoolMeta(x.s, x.area);
}

/** 학교 쪽: 서버 함수와 같은 HTML(lib/school-page.mjs)을 그대로 쓴다 */
export default async function SchoolPage({ params }: { params: P }) {
  const { code } = await params;
  const x = await load(code);
  if (!x) notFound();
  const siblings = x.s.region ? await getRegionSchools(x.s.region) : null;
  const url = `${siteConfig.siteUrl.replace(/\/$/, '')}/schools/${code}`;
  return <div dangerouslySetInnerHTML={{ __html: schoolBody(x.s, x.area, x.nation, { url, fetchedAt: x.at, siblings, schedAt: x.schedAt, mealsAt: x.mealsAt }) }} />;
}
