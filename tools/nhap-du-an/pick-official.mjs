// Với mỗi trang dự án chính thức: lấy các ảnh trên trang, chọn ảnh ngang lớn nhất (phối cảnh tổng)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const [dir, web] = process.argv.slice(2);
const sharp = createRequire(path.join(web, 'package.json'))('sharp');
const SG = 'https://sungroup.com.vn/du-an/';
const PAGES = {
  'blanca-city': SG + 'blanca-city-8252', 'blanca-city-thap-tang': SG + 'blanca-city-8252',
  'sun-elite-city': SG + 'sun-elite-city-8256', 'xanh-island-cat-ba': SG + 'xanh-island-cat-ba-12866',
  'sun-urban-city': SG + 'sun-urban-city-6236', 'sun-urban-city-tt': SG + 'sun-urban-city-6236',
  'fours-tower': SG + 'fours-tower-12874', 'sun-cora-tower': SG + 'cora-tower-9971', 's-light-tower': SG + 's-light-tower-12870',
  'sun-spana-tower': SG + 'spana-tower-9969', 'sun-symphony-5': SG + 'symphony-5-12872',
  'sun-symphony-residence': SG + 'Sun-Symphony-Residence', 'sun-symphony-residencett': SG + 'Sun-Symphony-Residence',
  'sun-riverpolis': SG + 'sun-riverpolis-1081', 'sun-solar-residence': SG + 'sun-solar-residence-8260',
  'the-sunset-phu-quoc': SG + 'the-sunset-9952', 'sun-glory-residences': SG + 'sun-glory-residence-12817',
  'charmora-cityct': SG + 'charmora-city-9011', 'charmora-citytt': SG + 'charmora-city-9011',
  'imperia-sensa-park': 'https://mikgroup.vn/project/imperia-sensa-park/',
  'imperia-holiday-ha-long-the-bayside': 'https://mikgroup.vn/project/imperia-holiday-ha-long/',
  'the-harbor-skyline-mik-vu-yen-1': 'https://mikgroup.vn/the-harbor-skyline-dem-den-phong-cach-song-moi-cho-khong-gian-do-thi-vu-yen/',
  'gladia-heights': 'https://www.khangdien.com.vn/gladia-heights',
  'gladia-by-the-waters': 'https://www.khangdien.com.vn/gladia-by-the-waters',
  'alora-nha-trang-libera-nha-trang': 'https://kdigroup.com.vn/giai-ma-mot-chuan-song-rieng-cua-vega-alora-residences/',
  'la-tien-villa-libera-nha-trang': 'https://kdigroup.com.vn/en/la-tien-villa-cam-ket-phap-ly-minh-bach/',
  ...JSON.parse(fs.existsSync(`${dir}/pages-extra.json`) ? fs.readFileSync(`${dir}/pages-extra.json`, 'utf8') : '{}'),
};
const UA = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36' };
const BAD = /logo|icon|favicon|badge|dmca|bo-cong-thuong|bo_cong_thuong|avatar|qr|banner-ads|partner|tylin|cpg|sprite|placeholder|flag/i;
const outDir = `${dir}/official`;
fs.mkdirSync(outDir, { recursive: true });
const only = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;
const result = fs.existsSync(`${dir}/official-pick.json`) ? JSON.parse(fs.readFileSync(`${dir}/official-pick.json`, 'utf8')) : {};
const cache = new Map();
for (const [slug, page] of Object.entries(PAGES)) {
  if (only && !only.has(slug)) continue;
  let cands = cache.get(page);
  if (!cands) {
    let html = '';
    try { html = await (await fetch(page, { headers: UA, signal: AbortSignal.timeout(20000) })).text(); } catch {}
    const urls = new Set();
    const ogm = html.match(/property=["']og:image["'][^>]+content=["']([^"']+)/i);
    if (ogm) urls.add(new URL(ogm[1].replace(/&amp;/g, '&'), page).href);
    for (const m of html.matchAll(/(?:src|data-src|data-lazy-src|href|srcset|content)=["']([^"'\s]+\.(?:jpe?g|png|webp))/gi)) {
      try { urls.add(new URL(m[1].replace(/&amp;/g, '&'), page).href); } catch {}
    }
    for (const m of html.matchAll(/url\(['"]?([^'")]+\.(?:jpe?g|png|webp))/gi)) { try { urls.add(new URL(m[1], page).href); } catch {} }
    cands = [...urls].filter((u) => !BAD.test(u)).slice(0, 30);
    const scored = [];
    for (const u of cands) {
      try {
        const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(20000) });
        if (!r.ok) continue;
        const buf = Buffer.from(await r.arrayBuffer());
        const meta = await sharp(buf).metadata();
        const w = meta.width ?? 0, h = meta.height ?? 0;
        if (w < 1000 || h < 500) continue;
        const ar = w / h;
        if (ar < 1.2 || ar > 2.6) continue;
        scored.push({ u, w, h, buf, score: w * h * (ogm && u === cands[0] ? 1.15 : 1) });
      } catch {}
    }
    scored.sort((a, b) => b.score - a.score);
    cands = scored;
    cache.set(page, cands);
  }
  const best = cands[0];
  if (!best) { console.log(`KHÔNG ẢNH ${slug}`); continue; }
  const file = `${outDir}/${slug}.jpg`;
  await sharp(best.buf).rotate().resize({ width: 1600, withoutEnlargement: true }).jpeg({ quality: 88 }).toFile(file);
  result[slug] = { page, img: best.u, w: best.w, h: best.h, alts: cands.slice(1, 4).map((c) => c.u) };
  console.log(`OK ${slug} ${best.w}x${best.h}`);
}
fs.writeFileSync(`${dir}/official-pick.json`, JSON.stringify(result, null, 1));
