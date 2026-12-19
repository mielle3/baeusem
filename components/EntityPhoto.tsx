import type { EntityImage } from '@/lib/images';

/** 학교·학원 그림 (lib/images 목록에 있을 때만). 저작자·이용 허락·출처를 늘 함께 적는다 */
export function EntityPhoto({ img }: { img: EntityImage | null }) {
  if (!img) return null;
  return (
    <figure className={`entity-photo ep-${img.kind}`}>
      <img src={img.src} alt={img.alt} loading="eager" decoding="async" />
      <figcaption>
        {img.kind === 'photo' ? '사진' : '로고'}: {img.credit} · {img.license} · <a href={img.sourceUrl} target="_blank" rel="noopener noreferrer">{img.via}</a>
      </figcaption>
    </figure>
  );
}
