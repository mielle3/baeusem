/**
 * 배우셈 로고 (호규상 지정 2026-11-29): 옆얼굴을 담은 동그라미. 원본은 preview/static/brand/logo-1024.png
 * (scripts/logo-circle.py 로 정원 테두리를 다듬은 것). 머리말·파비콘·홈 화면 아이콘·링크 미리보기 그림이 모두 이 한 장에서 나온다.
 */
export const BRAND = { green: '#1F5C45', paper: '#FAFAF7' } as const;

/** 원본 파일 (저장소 기준 경로) */
export const LOGO_MASTER = 'preview/static/brand/logo-1024.png';

/** 사이트에서 쓰는 머리말용 로고 (build-icons 가 만든다) */
export const LOGO_SRC = { x1: '/assets/icons/logo-64.png', x2: '/assets/icons/logo-128.png' } as const;
