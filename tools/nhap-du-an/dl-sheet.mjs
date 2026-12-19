// Tải ảnh nguồn chính thức (img-src.json) về official/<slug>.jpg, rồi ghép bảng xem nhanh (chính thức | salepro)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const [dir, web] = process.argv.slice(2);
const sharp = createRequire(path.join(web, 'package.json'))('sharp');
const UA = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36' };
const src = JSON.parse(fs.readFileSync(`${dir}/img-src.json`, 'utf8').replace(/^\uFEFF/, ''));
const off = `${dir}/official`;
fs.mkdirSync(off, { recursive: true });
for (const [slug, u] of Object.entries(src)) {
  const f = `${off}/${slug}.jpg`;
  if (fs.existsSync(f) && !process.env.FORCE) continue;
  try {
    const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const buf = Buffer.from(await r.arrayBuffer());
    await sharp(buf).rotate().resize({ width: 1600, withoutEnlargement: true }).flatten({ background: '#ffffff' }).jpeg({ quality: 88 }).toFile(f);
  } catch (e) { console.log(`LỖI ${slug} ${e.message}`); }
}
// Bảng xem: mỗi dòng = tên | ảnh chính thức | ảnh salepro
const list = JSON.parse(fs.readFileSync(`${dir}/list-mien.json`, 'utf8')).data;
const rows = [];
for (const p of list) {
  const o = `${off}/${p.project_slug}.jpg`;
  rows.push({ slug: p.project_slug, o: fs.existsSync(o) ? o : null, s: p.avatar?.image_url });
}
const W = 300, H = 170, LW = 230, per = Number(process.env.PER || 14);
const which = process.env.ONLY_OFFICIAL ? rows.filter((r) => r.o) : rows;
for (let s = 0; s < which.length; s += per) {
  const chunk = which.slice(s, s + per);
  const comps = [];
  for (let i = 0; i < chunk.length; i++) {
    const r = chunk[i], y = i * (H + 6);
    comps.push({ input: Buffer.from(`<svg width="${LW}" height="${H}"><text x="6" y="30" font-size="17" font-family="Arial" fill="#111">${i + s + 1}. ${r.slug.slice(0, 24)}</text><text x="6" y="54" font-size="15" font-family="Arial" fill="#555">${r.slug.slice(24, 48)}</text></svg>`), left: 0, top: y });
    if (r.o) comps.push({ input: await sharp(r.o).resize(W, H, { fit: 'cover' }).toBuffer(), left: LW, top: y });
    if (r.s) {
      try {
        const b = Buffer.from(await (await fetch(r.s, { headers: UA })).arrayBuffer());
        comps.push({ input: await sharp(b).resize(W, H, { fit: 'cover' }).toBuffer(), left: LW + W + 8, top: y });
      } catch {}
    }
  }
  await sharp({ create: { width: LW + W * 2 + 8, height: chunk.length * (H + 6), channels: 3, background: '#fff' } }).composite(comps).jpeg({ quality: 70 }).toFile(`${dir}/sheet-${String(s / per + 1).padStart(2, '0')}.jpg`);
}
console.log('rows', which.length);
