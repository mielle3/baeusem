import { NextResponse } from 'next/server';
import { getAcademy, publicAcademy } from '@/lib/data/repo';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Z0-9]{2,4}-[0-9A-Za-z]{1,20}$/.test(id)) return NextResponse.json({ error: { code: 'bad_id' } }, { status: 400 });
  const a = await getAcademy(id);
  if (!a) return NextResponse.json({ error: { code: 'not_found' } }, { status: 404 });
  return NextResponse.json(publicAcademy(a));
}
