import Link from 'next/link';
import type { Metadata } from 'next';
import { CORRECTION_EMAIL } from '@/lib/correction.mjs';

export const metadata: Metadata = { title: '정정 요청을 보내지 못했습니다', robots: { index: false, follow: true } };

export default function CorrectionFailed() {
  return (
    <div className="wrap stack">
      <h1>정정 요청을 보내지 못했습니다</h1>
      <p className="sub">잠시 뒤 다시 보내 주시거나, 쪽 주소와 다른 내용을 적어 메일로 보내 주세요.</p>
      <div className="row"><a className="btn primary" href={`mailto:${CORRECTION_EMAIL}?subject=${encodeURIComponent('[정정 요청]')}`}>{CORRECTION_EMAIL}로 메일 보내기</a><Link className="btn" href="/">처음으로</Link></div>
    </div>
  );
}
