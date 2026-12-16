import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: '정정 요청을 받았습니다', robots: { index: false, follow: true } };

export default function CorrectionSent() {
  return (
    <div className="wrap stack">
      <h1>정정 요청을 받았습니다</h1>
      <p className="sub">운영자가 교육청·공공 자료와 대조한 뒤 고칩니다. 연락처를 남기셨으면 확인 결과를 알려 드립니다.</p>
      <div className="row"><Link className="btn primary" href="/search">학원 찾기</Link><Link className="btn" href="/">처음으로</Link></div>
    </div>
  );
}
