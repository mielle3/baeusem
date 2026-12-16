/**
 * 머리말 로고·파비콘·홈 화면 아이콘을 로고 원본 한 장(lib/brand.ts LOGO_MASTER)에서 만든다.
 *   npx tsx scripts/build-icons.ts
 * 결과: preview/static/icons/ (커밋해 두고 빌드가 /assets/icons 로 복사)
 */
import { rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { BRAND, LOGO_MASTER } from '../lib/brand';

const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'preview/static/icons');
const MASTER = join(ROOT, LOGO_MASTER);

/** 동그라미 로고를 size 칸에 맞춰 투명 바탕으로 */
const round = (size: number) => sharp(MASTER).resize(size, size, { kernel: 'lanczos3' }).png().toBuffer();
/** 홈 화면·maskable 아이콘: 바탕을 채우고 로고를 안전 영역(가운데 80%) 안에 둔다 */
async function padded(size: number, scale: number) {
  const inner = Math.round(size * scale);
  return sharp({ create: { width: size, height: size, channels: 4, background: BRAND.paper } })
    .composite([{ input: await round(inner), gravity: 'center' }]).png().toBuffer();
}
/** PNG를 그대로 담는 ICO */
function ico(images: { size: number; data: Buffer }[]): Buffer {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach((im, i) => {
    const o = 6 + 16 * i;
    head.writeUInt8(im.size, o); head.writeUInt8(im.size, o + 1);
    head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(im.data.length, o + 8); head.writeUInt32LE(offset, o + 12);
    offset += im.data.length;
  });
  return Buffer.concat([head, ...images.map((im) => im.data)]);
}

(async () => {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const p16 = await round(16), p32 = await round(32), p48 = await round(48);
  writeFileSync(join(OUT, 'favicon-16.png'), p16);
  writeFileSync(join(OUT, 'favicon-32.png'), p32);
  writeFileSync(join(OUT, 'favicon.ico'), ico([{ size: 16, data: p16 }, { size: 32, data: p32 }, { size: 48, data: p48 }]));
  writeFileSync(join(OUT, 'logo-64.png'), await round(64));
  writeFileSync(join(OUT, 'logo-128.png'), await round(128));
  writeFileSync(join(OUT, 'apple-touch-icon.png'), await padded(180, 0.86));
  writeFileSync(join(OUT, 'icon-192.png'), await round(192));
  writeFileSync(join(OUT, 'icon-512.png'), await round(512));
  writeFileSync(join(OUT, 'icon-512-maskable.png'), await padded(512, 0.78));
  writeFileSync(join(OUT, 'manifest.webmanifest'), JSON.stringify({
    name: '배우셈', short_name: '배우셈', description: '우리 동네 학원비 비교와 평생교육 찾기',
    start_url: '/', display: 'standalone', background_color: BRAND.paper, theme_color: BRAND.green, lang: 'ko',
    icons: [
      { src: '/assets/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/assets/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/assets/icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }, null, 2) + '\n');
  console.log('아이콘·로고 생성:', OUT);
})();
