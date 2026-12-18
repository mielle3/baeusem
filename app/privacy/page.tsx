import type { Metadata } from 'next';
import { Prose } from '@/components/Prose';
import { ExampleTag } from '@/components/ExampleTag';
import { siteConfig } from '@/lib/config';
import { fmtDate } from '@/lib/labels';

export const metadata: Metadata = { title: '개인정보 처리 안내', description: '배우셈이 수집하지 않는 정보, 기기 저장, 광고·쿠키, 문의 방법.' };

export default function Privacy() {
  const x = siteConfig.example;
  return (
    <Prose title="개인정보 처리 안내" lead={Object.values(x).some(Boolean) ? '운영 주체가 확정되면 법률 검토 후 시행합니다. [예시] 표시가 있는 값은 아직 정해지지 않은 값입니다.' : `배우셈이 이용자 정보를 어떻게 다루는지 알려 드립니다. 시행일 ${fmtDate(siteConfig.policyEffectiveDate)}.`} updated="2026.11.19">
      <h2>1. 수집하지 않는 정보</h2>
      <ul>
        <li>회원가입·로그인이 없습니다. 이름·연락처·아이 실명·학교를 받지 않습니다.</li>
        <li>‘학습 기록’과 학원 비교 목록은 이용자 기기의 브라우저 저장소에 저장되며 배우셈 서버로 보내지 않습니다. 브라우저 데이터를 지우면 함께 지워집니다.</li>
        <li>‘학습 기록’에서 구글 드라이브 동기화를 켜면, 기록이 이용자 본인의 구글 드라이브 ‘앱 전용 공간’(appDataFolder)에 파일 하나로 저장됩니다. 이 과정은 이용자의 브라우저와 Google 사이에서만 이루어지며 배우셈 서버를 거치지 않습니다. 요청하는 권한은 이 앱이 만든 파일만 읽고 쓰는 범위(drive.appdata) 하나이고, 드라이브의 다른 파일은 볼 수 없습니다. Google 계정 설정 → 보안 → 타사 앱 연결에서 언제든 연결을 끊고 저장된 파일을 지울 수 있습니다.</li>
      </ul>
      <h2>2. 자동으로 기록될 수 있는 정보</h2>
      <p>웹 서버는 접속 시각, 요청한 주소, 브라우저 종류 같은 접속 기록을 보안과 장애 대응을 위해 일정 기간 보관할 수 있습니다. 이 기록으로 이용자를 개별 식별하지 않습니다.</p>
      {siteConfig.gaId && (
        <>
          <p>방문 통계를 위해 Google 애널리틱스를 씁니다. Google 애널리틱스는 쿠키로 방문 페이지·머문 시간·대략적인 지역·기기 종류를 모으며, 운영자는 개인을 알아볼 수 없는 합계 통계만 봅니다. 수집을 원하지 않으면 브라우저에서 쿠키를 막거나 <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer">Google 애널리틱스 차단 부가 기능</a>을 쓸 수 있습니다.</p>
          <p>페이지 로딩 속도와 방문 수를 보기 위해 Cloudflare Web Analytics도 씁니다. 쿠키를 쓰지 않고, 방문한 페이지·대략적인 국가·브라우저 종류만 모으며 개인을 알아볼 수 있는 정보는 저장하지 않습니다.</p>
        </>
      )}
      <h2>3. 광고와 쿠키 (광고를 싣는 경우)</h2>
      <p>{siteConfig.adsEnabled ? '이 사이트는 Google 애드센스 광고를 싣습니다.' : '현재 광고를 싣지 않습니다. Google 애드센스 등 광고를 싣게 되면 아래 내용이 적용됩니다.'}</p>
      <ul>
        <li>Google을 포함한 제3자 광고 사업자는 쿠키를 사용해 이용자의 이 사이트 및 다른 사이트 방문 기록을 바탕으로 광고를 보여 줄 수 있습니다.</li>
        <li>이용자는 Google 광고 설정에서 맞춤 광고를 끌 수 있습니다: <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">adssettings.google.com</a></li>
        <li>제3자 쿠키를 통한 맞춤 광고 해제 방법은 <a href="https://www.aboutads.info" target="_blank" rel="noopener noreferrer">aboutads.info</a>에서도 안내합니다.</li>
        <li>광고는 학원·강좌 목록과 섞지 않고 ‘광고’로 표시하며, 광고가 목록의 순서에 영향을 주지 않습니다.</li>
      </ul>
      <h2>4. 공개 학원·기관 정보</h2>
      <p>학원·기관의 이름·주소·전화는 교육청과 공공데이터포털이 공개한 사업장 정보를 옮긴 것입니다. 정정이 필요하면 상세 쪽의 ‘정보가 다르면 정정 요청’이나 아래 메일로 알려 주세요. 정정 요청 칸에 적은 내용과 연락처(선택)는 운영자 텔레그램과 메일로 전달되어 확인·답장에만 쓰고, 처리한 뒤 지웁니다.</p>
      <h2>5. 문의</h2>
      <ul>
        <li>운영 주체: {siteConfig.operatorName} <ExampleTag on={x.operatorName} /></li>
        <li>문의: <a href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a> <ExampleTag on={x.contactEmail} /></li>
        <li>시행일: {fmtDate(siteConfig.policyEffectiveDate)} <ExampleTag on={x.policyEffectiveDate} /></li>
      </ul>
    </Prose>
  );
}
