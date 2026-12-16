import Link from 'next/link';
export default function NotFound() {
  return (
    <div className="wrap stack">
      <h1>페이지를 찾을 수 없습니다</h1>
      <p className="sub">주소가 바뀌었거나 공개 자료에서 확인되지 않는 학원일 수 있습니다.</p>
      <div className="row"><Link className="btn primary" href="/search">학원 찾기</Link><Link className="btn" href="/">처음으로</Link></div>
    </div>
  );
}
