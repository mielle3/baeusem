// preview/build.mjs 가 빌드 때 채우는 가상 모듈 (전국 목록 또는 null)
declare module 'edustep:catalog' {
  const catalog: unknown;
  export default catalog;
}
declare module 'edustep:lifelong' {
  const data: unknown;
  export default data;
}
declare module 'edustep:sample' {
  const v: unknown;
  export default v;
}
