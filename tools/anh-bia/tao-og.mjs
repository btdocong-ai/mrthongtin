// Tạo ảnh chia sẻ mạng xã hội (PNG 1200×630) từ 3 ảnh bìa SVG theo nhãn → public/assets/anh-bia/
// Facebook/Zalo không hiển thị SVG nên cần PNG. Chạy lại khi sửa ảnh SVG hoặc đổi OG_SO_DIEM trong src/lib/anh-bia.ts.
// Dùng: node tools/anh-bia/tao-og.mjs   (cần sharp, có sẵn kèm Astro)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const sharp = createRequire(path.join(root, 'package.json'))('sharp');
const out = path.join(root, 'public/assets/anh-bia');
fs.mkdirSync(out, { recursive: true });

// Gỡ metadata C2PA, đặt kích thước 1200×630 (viewBox 400×240, slice: phủ kín, cắt nhẹ trên dưới)
const doc = (n) =>
  fs.readFileSync(path.join(root, `src/assets/anh-bia/${n}.svg`), 'utf8')
    .replace(/<metadata>[\s\S]*?<\/metadata>/g, '')
    .replace(/<svg ([^>]*)>/, '<svg $1 width="1200" height="630">');
const SO = /(<text [^>]*>\s*<tspan id="so-diem">)[^<]*(<\/tspan>\s*<\/text>)/;

const jobs = [
  ['so-sanh', doc('so-sanh')],
  ['bang-gia', doc('bang-gia')],
  ['diem-tru', doc('diem-tru').replace(SO, '')], // không số, dùng khi bài chưa nhập số điểm trừ
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [`diem-tru-${n}`, doc('diem-tru').replace(SO, `$1${n}$2`)]),
];
for (const [name, svg] of jobs) {
  const buf = await sharp(Buffer.from(svg)).resize(1200, 630).png({ compressionLevel: 9, palette: true, quality: 90 }).toBuffer();
  fs.writeFileSync(path.join(out, `og-${name}.png`), buf);
  console.log(`og-${name}.png`, Math.round(buf.length / 1024), 'KB');
}
