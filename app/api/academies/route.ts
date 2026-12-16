import { NextResponse } from 'next/server';
import { publicAcademy, search } from '@/lib/data/repo';

const MAX = 50;

/** GET /api/academies?area=&zone=&subject=&grade=&q=&cursor= — 페이지 크기 상한·안정 정렬 (명세 12.2) */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const cursor = Number(u.searchParams.get('cursor') ?? '0');
  if (!Number.isInteger(cursor) || cursor < 0) return NextResponse.json({ error: { code: 'bad_cursor' } }, { status: 400 });
  const out = await search({
    area: u.searchParams.get('area') ?? undefined,
    zone: u.searchParams.get('zone') ?? undefined,
    subject: u.searchParams.get('subject') ?? undefined,
    grade: u.searchParams.get('grade') ?? undefined,
    q: u.searchParams.get('q') ?? undefined,
  });
  if (out.needArea) return NextResponse.json({ error: { code: 'area_required', message: '전국 규모에서는 area(예: J10 또는 J10|시흥시)나 q가 필요합니다.' } }, { status: 400 });
  const all = out.results;
  const page = all.slice(cursor, cursor + MAX).map(publicAcademy);
  return NextResponse.json({ total: out.total, truncated: out.total > all.length, items: page, nextCursor: cursor + MAX < all.length ? String(cursor + MAX) : null });
}
