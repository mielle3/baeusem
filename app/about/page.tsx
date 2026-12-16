import type { Metadata } from 'next';
import Link from 'next/link';
import { Prose } from '@/components/Prose';
import { ExampleTag } from '@/components/ExampleTag';
import { siteConfig } from '@/lib/config';

export const metadata: Metadata = { title: '운영·문의', description: '배우셈 운영 주체, 문의·정정 요청 방법, 운영 원칙.' };

export default function About() {
  const x = siteConfig.example;
  return (
    <Prose title="운영·문의" updated="2026.11.17">
      <p>{siteConfig.brandName}은 학원 교습비와 공공 평생교육 정보를 검색하고 비교할 수 있는 민간 정보 서비스입니다. 교육청·지자체·학원과 관계가 없습니다.</p>
      <h2>운영 정보</h2>
      <ul>
        <li>운영 주체: {siteConfig.operatorName} <ExampleTag on={x.operatorName} /></li>
        <li>문의·정정 요청: <a href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a> <ExampleTag on={x.contactEmail} /></li>
        <li>주소(도메인): {siteConfig.siteUrl} <ExampleTag on={x.siteUrl} /></li>
      </ul>
      <h2>운영 원칙</h2>
      <ul>
        <li>공공 자료를 옮길 때는 출처와 기준일을 함께 적습니다. 확인되지 않은 값은 ‘미확인’으로 둡니다.</li>
        <li>학원 순위를 매기지 않고, 돈을 받고 순서를 바꾸지 않습니다.</li>
        <li>광고를 싣게 되면 학원·강좌 목록과 섞지 않고 ‘광고’라고 표시합니다.</li>
        <li>이용자 수·후기·추천 같은 숫자나 사례를 지어내지 않습니다.</li>
      </ul>
      <h2>정정 요청</h2>
      <p>학원 상세 화면의 ‘정보 정정 요청’ 또는 위 메일로 보내 주세요. 자료 제공 기관(교육청·공공데이터포털)이 바뀌어야 하는 내용은 자료 제공 기관에도 함께 알려 주시면 빠릅니다. 처리 기준은 <Link href="/data-policy">데이터 안내</Link>에 있습니다.</p>
    </Prose>
  );
}
