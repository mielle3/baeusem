/** 아직 정하지 않은 값 옆에 붙이는 표시 (lib/config.ts siteConfig.example) */
export function ExampleTag({ on }: { on: boolean }) {
  return on ? <span className="tag warn example-tag" title="운영자가 정하기 전의 예시 값입니다">예시</span> : null;
}
