// Sinh hồ sơ dự án (src/content/du-an/*.md) + ảnh bìa WebP từ dữ liệu salepro đã tải.
// node salepro-gen.mjs <thư mục salepro> <thư mục dự án web>
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const [dir, web] = process.argv.slice(2);
const sharp = createRequire(path.join(web, 'package.json'))('sharp');
const list = JSON.parse(fs.readFileSync(`${dir}/list-1.json`, 'utf8')).data;
const imgDir = `${dir}/img`;
fs.mkdirSync(imgDir, { recursive: true });
const outDir = path.join(web, 'src/content/du-an');
const existing = new Set(fs.readdirSync(outDir).map((f) => f.replace(/\.md$/, '')));

// Slug gọn, không dấu
const SLUG_FIX = {
  'iconia-lakesidett': 'iconia-lakeside-thap-tang',
  'the-vista-van-latt': 'the-vista-van-la-thap-tang',
  'the-vista-van-la-1': 'the-vista-van-la',
  'the-heritage-lang-ha-1': 'the-heritage-lang-ha',
  'eden-residences-1': 'eden-residences',
  'astor-1': 'astor',
  'tmc-smart-home-1': 'tmc-smart-home',
};

// Khu, huyện, tỉnh theo từ khoá trong địa chỉ (thứ tự quan trọng)
const RULES = [
  [/Văn Lâm/i, 'Văn Lâm', 'khu-dong', 'Hưng Yên'],
  [/Văn Giang|Nghĩa Trụ|Ocean Park 2|Ocean Park 3|Alluvia/i, 'Văn Giang', 'khu-dong', 'Hưng Yên'],
  [/Mỹ Hào/i, 'Mỹ Hào', 'khu-dong', 'Hưng Yên'],
  [/Phố Hiến|Thành phố Hưng Yên/i, 'TP Hưng Yên', 'khu-dong', 'Hưng Yên'],
  [/Gia Lâm|Ocean Park 1|Trâu Q/i, 'Gia Lâm', 'khu-dong', 'Hà Nội'],
  [/Long Biên|Thạch Bàn|Việt Hưng|Phúc Đồng|Bồ Đề/i, 'Long Biên', 'khu-dong', 'Hà Nội'],
  [/Đông Anh|Cổ Loa|Đông Hội|Vĩnh Thanh|Cao Lỗ/i, 'Đông Anh', 'khu-bac', 'Hà Nội'],
  [/Mê Linh|Tiền Phong/i, 'Mê Linh', 'khu-bac', 'Hà Nội'],
  [/Xuân Đỉnh|Đông Ngạc|Cổ Nhuế|Phú Diễn|Bắc Từ Liêm/i, 'Bắc Từ Liêm', 'khu-bac', 'Hà Nội'],
  [/Tây Hồ|Phú Thượng|Ciputra|Nam Thăng Long/i, 'Tây Hồ', 'khu-bac', 'Hà Nội'],
  [/Ba Đình|Liễu Giai|Giảng Võ|Kim Mã|Ngọc Hà/i, 'Ba Đình', 'khu-tay', 'Hà Nội'],
  [/Cầu Giấy|Nghĩa Đô/i, 'Cầu Giấy', 'khu-tay', 'Hà Nội'],
  [/Đống Đa|Láng Hạ/i, 'Đống Đa', 'khu-tay', 'Hà Nội'],
  [/Thanh Xuân|Hạ Đình|Phương Liệt|Nguyễn Trãi/i, 'Thanh Xuân', 'khu-tay', 'Hà Nội'],
  [/Nam Từ Liêm|Mễ Trì|Mỹ Đình|Đại Mỗ|Tây Mỗ|Smart City|Từ Liêm/i, 'Nam Từ Liêm', 'khu-tay', 'Hà Nội'],
  [/Hà Đông|Dương Nội|Kiến Hưng|Park City|Geleximco/i, 'Hà Đông', 'khu-tay', 'Hà Nội'],
  [/Thạch Thất|Hòa Lạc|Hoà Lạc/i, 'Thạch Thất', 'khu-tay', 'Hà Nội'],
  [/Đan Phượng|Tân Hội|Tân Lập|Ô Diên/i, 'Đan Phượng', 'khu-tay', 'Hà Nội'],
  [/Hoài Đức|An Khánh|Kim Chung|An Thượng|Sơn Đồng|Vân Canh|Anlac|Thăng Long/i, 'Hoài Đức', 'khu-tay', 'Hà Nội'],
  [/Vĩnh Hưng|Hoàng Mai|Yên Sở/i, 'Hoàng Mai', 'khu-nam', 'Hà Nội'],
  [/Thường Tín|Hồng Vân/i, 'Thường Tín', 'khu-nam', 'Hà Nội'],
  [/Thanh Trì|Ngọc Hồi|Tứ Hiệp/i, 'Thanh Trì', 'khu-nam', 'Hà Nội'],
];

const DEV = {
  VINHOMES: 'Vinhomes', 'MASTERISE HOMES': 'Masterise Homes', MIK: 'MIK Group', 'GAMUDA LAND': 'Gamuda Land',
  CAPITALAND: 'CapitaLand', 'SUN GROUP': 'Sun Group', MIPEC: 'MIPEC', 'RAMOND HOLDINGS': 'Ramond Holdings',
  'SUNSHINE GROUP': 'Sunshine Group', 'NHS GROUP': 'NHS Group', 'TÂN Á ĐẠI THÀNH': 'Tân Á Đại Thành',
  'TÂN HOÀNG MINH': 'Tân Hoàng Minh', 'HÀ ĐÔ': 'Hà Đô', 'HIM LAM': 'Him Lam', 'EUROWINDOW HOLDING': 'Eurowindow Holding',
  'KITA GROUP': 'KITA Group', 'FLAMINGO HOLDINGS': 'Flamingo Holdings',
};
const KEEP = new Set(['OCP1', 'OCP2', 'TMDV', 'CNC', 'TMC', 'II', 'III', 'NHS', 'MIK', 'KITA', 'D’', "D'"]);
const titleCase = (s) =>
  s.trim().replace(/\s+/g, ' ').split(' ').map((w) => {
    const core = w.replace(/[()]/g, '');
    if (KEEP.has(core) || (/\d/.test(core) && core.length <= 4)) return w;
    // viết hoa chữ cái đầu của từ và của từng phần nối gạch ngang
    return w.toLocaleLowerCase('vi').split('-').map((x) => x.replace(/\p{L}/u, (c) => c.toLocaleUpperCase('vi'))).join('-');
  }).join(' ').replace(/ - /g, ' – ').replace(/\bBy\b/g, 'by');

const clean = (s) => (s ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const q = (s) => JSON.stringify(s); // chuỗi YAML an toàn
const r1 = (n) => Math.round(n * 10) / 10;

// Dự án đã có hồ sơ trên web (khác slug): gộp ảnh + thông tin vào hồ sơ cũ, không tạo bản trùng, không xoá
const MERGE = { alumi: 'alumi-alluvia-city', 'vinhomes-ocean-park-1': 'vinhomes-ocean-park' };

/** Sửa/thêm một dòng "key: value" trong frontmatter, giữ nguyên phần còn lại */
function setLine(fm, key, val) {
  const re = new RegExp(`^${key}:.*$`, 'm');
  if (val === null || val === undefined || val === '') return fm;
  const line = `${key}: ${val}`;
  return re.test(fm) ? fm.replace(re, line) : fm.replace(/^updated:/m, `${line}\nupdated:`);
}
function mergeInto(target, f) {
  const file = `${outDir}/${target}.md`;
  const src = fs.readFileSync(file, 'utf8');
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  let fm = m[1];
  fm = setLine(fm, 'address', q(f.addr));
  if (f.developer !== 'Đang cập nhật') fm = setLine(fm, 'developer', q(f.developer));
  fm = setLine(fm, 'status', f.status);
  if (f.min) fm = setLine(fm, 'priceFrom', f.min);
  if (f.max && f.min && f.max > f.min) fm = setLine(fm, 'priceTo', f.max);
  fm = setLine(fm, 'scale', f.scale && q(f.scale));
  fm = setLine(fm, 'area', f.area && q(f.area));
  fm = setLine(fm, 'density', f.density && q(f.density));
  fm = setLine(fm, 'legal', f.legal && q(f.legal));
  if (f.cover && !fm.includes(f.cover)) {
    // Ảnh bìa vào ô ảnh trống đầu tiên; không có ô trống thì thêm lên đầu bộ ảnh
    if (/image: ""/.test(fm)) fm = fm.replace(/image: ""/, `image: ${f.cover}`);
    else if (/^gallery:/m.test(fm)) fm = fm.replace(/^gallery:\n/m, `gallery:\n  - { image: ${f.cover}, label: Phối cảnh }\n`);
    else fm = setLine(fm, 'gallery', `\n  - { image: ${f.cover}, label: Phối cảnh }`);
  }
  fm = setLine(fm, 'updated', '2026-12-19');
  fs.writeFileSync(file, `---\n${fm}\n---\n${m[2]}`);
  // Bỏ bản trùng nếu lần chạy trước đã tạo
  const dup = `${outDir}/${f.from}.md`;
  if (fs.existsSync(dup) && fs.readFileSync(dup, 'utf8').includes('source: salepro')) fs.unlinkSync(dup);
}

const names = new Map();
const report = [];
for (const p of list) {
  const merge = MERGE[p.project_slug];
  const slug = merge ?? SLUG_FIX[p.project_slug] ?? p.project_slug;
  if (!merge && existing.has(slug) && !fs.readFileSync(`${outDir}/${slug}.md`, 'utf8').includes('source: salepro')) {
    report.push(`BỎ QUA (trùng hồ sơ đang có): ${slug}`);
    continue;
  }
  const det = JSON.parse(fs.readFileSync(`${dir}/detail/${p.project_slug}.json`, 'utf8')).data?.project_info ?? {};
  const addr = clean(p.project_address);
  const rule = RULES.find(([re]) => re.test(addr)) ?? RULES.find(([re]) => re.test(p.project_name));
  if (!rule) { report.push(`KHÔNG XẾP ĐƯỢC KHU: ${slug} | ${addr}`); continue; }
  const [, district, khu, province] = rule;

  let name = titleCase(p.project_name.replace(/[_\s]+(tt|ct)$/i, ''));
  const low = p.project_type === 'low_rise';
  if (names.has(name)) name = `${name} (${low ? 'thấp tầng' : 'cao tầng'})`;
  names.set(name, slug);

  const isTmdv = /^tmdv|shophouse|street|walk/i.test(slug);
  const types = low ? [isTmdv ? 'Shophouse' : 'Thấp tầng'] : ['Chung cư'];
  const status = p.state === 'launching_soon' ? 'sap' : p.out_of_stock ? 'het' : 'mo';
  const min = p.min_apartment_price > 0 ? r1(p.min_apartment_price / 1e9) : null;
  const max = p.max_apartment_price > 0 ? r1(p.max_apartment_price / 1e9) : null;
  const developer = DEV[p.investor] ?? 'Đang cập nhật';
  const area = clean(det.total_area ?? p.total_area);
  const density = clean(det.construction_density);
  const scale = clean(det.development_scale);
  const legal = clean(det.ownership_type);
  const progress = clean(det.progress);
  let slogan = clean(p.project_slogan);
  // Khẩu hiệu viết hoa toàn bộ → viết hoa chữ đầu câu
  if (slogan && slogan === slogan.toLocaleUpperCase('vi')) slogan = slogan.charAt(0) + slogan.slice(1).toLocaleLowerCase('vi');

  // Ảnh bìa
  let cover = '';
  const src = p.avatar?.image_url;
  if (src) {
    const file = `${imgDir}/${slug}.webp`;
    if (!fs.existsSync(file)) {
      try {
        const res = await fetch(src);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = Buffer.from(await res.arrayBuffer());
        await sharp(buf).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 78 }).toFile(file);
      } catch (e) { report.push(`ẢNH LỖI: ${slug} ${e.message}`); }
    }
    if (fs.existsSync(file)) cover = `https://img.mrthongtin.com/du-an/${slug}.webp`;
  }

  if (merge) {
    mergeInto(merge, { from: SLUG_FIX[p.project_slug] ?? p.project_slug, addr, developer, status, min, max, scale, area, density, legal, cover });
    report.push(`GỘP ${p.project_slug} → ${merge}${cover ? '' : ' | KHÔNG ẢNH'}`);
    continue;
  }
  const kind = low ? (isTmdv ? 'khu thương mại, shophouse' : 'thấp tầng') : 'căn hộ cao tầng';
  const facts = [
    scale && `quy mô ${scale}`,
    area && `tổng diện tích ${area}`,
    density && `mật độ xây dựng ${density}`,
  ].filter(Boolean);
  const body = [
    `${name} là dự án ${kind}${developer !== 'Đang cập nhật' ? ` của ${developer}` : ''}, địa chỉ ${addr}.${facts.length ? ` Dự án có ${facts.join(', ')}.` : ''}`,
    min ? `Giá chào bán đang từ khoảng ${String(min).replace('.', ',')} tỷ${max && max > min ? ` đến ${String(max).replace('.', ',')} tỷ` : ''} một căn, tuỳ loại căn và vị trí. Giá thay đổi theo từng đợt mở bán, anh chị nhắn Zalo để nhận bảng giá mới nhất.` : 'Giá bán đang cập nhật. Anh chị nhắn Zalo để nhận bảng giá và chính sách mới nhất.',
    slogan ? `Chủ đầu tư giới thiệu dự án là “${slogan.replace(/"/g, '')}”.` : '',
    'Hồ sơ này mới có thông tin cơ bản. Phần chấm ba cửa (pháp lý, hạ tầng, dòng tiền) và nhận định có nên mua sẽ bổ sung sau khi em đi thực địa.',
  ].filter(Boolean).join('\n\n');

  const fm = [
    '---',
    `slug: ${slug}`,
    `name: ${q(name)}`,
    `khu: ${khu}`,
    `district: ${q(district)}`,
    `province: ${province}`,
    `address: ${q(addr)}`,
    `developer: ${q(developer)}`,
    `types: [${types.map(q).join(', ')}]`,
    `status: ${status}`,
    min ? `priceFrom: ${min}` : null,
    max && min && max > min ? `priceTo: ${max}` : null,
    `scale: ${q(scale)}`,
    `area: ${q(area)}`,
    `density: ${q(density)}`,
    `legal: ${q(legal)}`,
    `progressNote: ${q(progress ? `Tiến độ theo chủ đầu tư: ${progress}.` : '')}`,
    cover ? `gallery:\n  - image: ${cover}\n    label: Phối cảnh\n    alt: ${q(`Phối cảnh dự án ${name}`)}` : null,
    'updated: 2026-12-19',
    'source: salepro',
    '---',
    '',
    body,
    '',
  ].filter((x) => x !== null).join('\n');
  fs.writeFileSync(`${outDir}/${slug}.md`, fm);
  report.push(`OK ${slug} | ${khu} | ${district} | ${types} | ${status} | ${min ?? '-'}${cover ? '' : ' | KHÔNG ẢNH'}`);
}
fs.writeFileSync(`${dir}/report.txt`, report.join('\n'));
console.log(report.filter((x) => !x.startsWith('OK')).join('\n') || 'không có lỗi');
console.log('Tổng OK:', report.filter((x) => x.startsWith('OK')).length);
