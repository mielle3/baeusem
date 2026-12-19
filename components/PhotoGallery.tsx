'use client';
import { useRef, useState } from 'react';

export type GalleryItem = { thumb: string; full: string; alt: string; title: string; credit: string; license: string; page: string };

/** 사진 모음: 작은 사진을 누르면 같은 화면 위에 크게 띄운다(사이트를 떠나지 않음). 장마다 저작자·이용 허락·원본 링크 */
export function PhotoGallery({ items, via }: { items: GalleryItem[]; via: string }) {
  const box = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  const open = (k: number) => { setI(k); box.current?.showModal(); };
  const go = (d: number) => setI((k) => (k + d + items.length) % items.length);
  const cur = items[i]!;
  return (
    <>
      <ul className="gallery">
        {items.map((p, k) => (
          <li key={p.page}>
            <button type="button" onClick={() => open(k)} aria-label={`${p.alt} 크게 보기`}>
              <img src={p.thumb} alt={p.alt} loading="lazy" decoding="async" width={500} height={375} />
            </button>
          </li>
        ))}
      </ul>
      <dialog ref={box} className="gallery-box" onClick={(e) => e.target === box.current && box.current?.close()}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}>
        <figure>
          <img src={cur.full} alt={cur.alt} />
          <figcaption>{cur.title} · 사진: {cur.credit} · {cur.license} · <a href={cur.page} target="_blank" rel="noopener noreferrer">{via}</a></figcaption>
        </figure>
        <div className="gallery-nav">
          <button type="button" className="btn sm" onClick={() => go(-1)}>이전</button>
          <span className="small">{i + 1} / {items.length}</span>
          <button type="button" className="btn sm" onClick={() => go(1)}>다음</button>
          <button type="button" className="btn sm" onClick={() => box.current?.close()}>닫기</button>
        </div>
      </dialog>
    </>
  );
}
