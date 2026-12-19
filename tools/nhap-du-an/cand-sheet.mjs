// Tải ảnh ứng viên (Google/Bing) → cand/<slug>-<i>.jpg, ghép bảng xem: tên | ứng viên 1..3 | salepro
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const [dir, web, candFile, prefix] = process.argv.slice(2);
const sharp = createRequire(path.join(web, 'package.json'))('sharp');
const UA = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36', accept: 'image/avif,image/webp,image/*,*/*' };
const cand = JSON.parse(fs.readFileSync(candFile, 'utf8').replace(/^\uFEFF/, ''));
const list = JSON.parse(fs.readFileSync(`${dir}/list-mien.json`, 'utf8')).data;
const cdir = `${dir}/cand`;
fs.mkdirSync(cdir, { recursive: true });
const meta = fs.existsSync(`${dir}/cand-meta.json`) ? JSON.parse(fs.readFileSync(`${dir}/cand-meta.json`, 'utf8')) : {};
for (const [slug, urls] of Object.entries(cand)) {
  meta[slug] = [];
  let i = 0;
  for (const u of urls) {
    try {
      const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      const m = await sharp(buf).metadata();
      if ((m.width ?? 0) < 1000 || m.width / m.height < 1.2 || m.width / m.height > 2.5) continue;
      i++;
      const f = `${cdir}/${slug}-${i}.jpg`;
      await sharp(buf).rotate().resize({ width: 1600, withoutEnlargement: true }).flatten({ background: '#fff' }).jpeg({ quality: 88 }).toFile(f);
      meta[slug].push({ i, u, w: m.width, h: m.height });
      if (i >= 3) break;
    } catch {}
  }
}
fs.writeFileSync(`${dir}/cand-meta.json`, JSON.stringify(meta, null, 1));
const slugs = Object.keys(cand);
const W = 260, H = 150, LW = 200, per = 15;
for (let s = 0; s < slugs.length; s += per) {
  const chunk = slugs.slice(s, s + per);
  const comps = [];
  for (let r = 0; r < chunk.length; r++) {
    const slug = chunk[r], y = r * (H + 6);
    comps.push({ input: Buffer.from(`<svg width="${LW}" height="${H}"><text x="4" y="26" font-size="15" font-family="Arial" fill="#111">${slug.slice(0, 22)}</text><text x="4" y="46" font-size="13" font-family="Arial" fill="#555">${slug.slice(22, 44)}</text></svg>`), left: 0, top: y });
    for (const c of meta[slug] ?? []) {
      comps.push({ input: await sharp(`${cdir}/${slug}-${c.i}.jpg`).resize(W, H, { fit: 'cover' }).toBuffer(), left: LW + (c.i - 1) * (W + 6), top: y });
      comps.push({ input: Buffer.from(`<svg width="30" height="26"><rect width="30" height="26" fill="#0F172A"/><text x="9" y="19" font-size="17" font-family="Arial" fill="#fff">${c.i}</text></svg>`), left: LW + (c.i - 1) * (W + 6), top: y });
    }
    const p = list.find((x) => x.project_slug === slug);
    if (p?.avatar?.image_url) {
      try {
        const b = Buffer.from(await (await fetch(p.avatar.image_url, { headers: UA })).arrayBuffer());
        comps.push({ input: await sharp(b).resize(W, H, { fit: 'cover' }).toBuffer(), left: LW + 3 * (W + 6) + 10, top: y });
      } catch {}
    }
  }
  await sharp({ create: { width: LW + 4 * (W + 6) + 10, height: chunk.length * (H + 6), channels: 3, background: '#fff' } }).composite(comps).jpeg({ quality: 70 }).toFile(`${dir}/${prefix}-${String(s / per + 1).padStart(2, '0')}.jpg`);
}
console.log('xong', slugs.length, 'dự án;', Object.values(meta).filter((a) => !a.length).length, 'không tải được ảnh nào');
