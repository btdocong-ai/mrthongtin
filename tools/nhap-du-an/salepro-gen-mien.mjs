// Sinh hồ sơ dự án Miền Bắc / Miền Trung / Miền Nam (ngoài Hà Nội) từ salepro.
// Ảnh: ưu tiên ảnh phối cảnh trên web chủ đầu tư (img-src.json → official/<slug>.jpg), không có thì ảnh bìa salepro.
// node salepro-gen-mien.mjs <thư mục salepro> <thư mục web>
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const [dir, web] = process.argv.slice(2);
const sharp = createRequire(path.join(web, 'package.json'))('sharp');
const list = JSON.parse(fs.readFileSync(`${dir}/list-mien.json`, 'utf8')).data;
const official = JSON.parse(fs.readFileSync(`${dir}/img-src.json`, 'utf8').replace(/^\uFEFF/, ''));
const readJ = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')) : {});
const PICKS = { ...readJ(`${dir}/pick-google.json`), ...readJ(`${dir}/pick-bing.json`) };
const imgDir = `${dir}/img`;
fs.mkdirSync(imgDir, { recursive: true });
const outDir = path.join(web, 'src/content/du-an');
const existing = new Set(fs.readdirSync(outDir).map((f) => f.replace(/\.md$/, '')));

// Đường dẫn chuẩn: ngắn, không dấu, không hậu tố kỹ thuật (tt, ct, -1)
const SLUG_FIX = {
  'vinhomes-sai-gon-park-1': 'vinhomes-sai-gon-park',
  'the-global-city-tt': 'the-global-city-thap-tang',
  'vinhomes-grand-parkshop': 'vinhomes-grand-park-shophouse',
  'tmdvtt-vinhomes-grand-park': 'tmdv-vinhomes-grand-park',
  'sycamore-binh-duong-tt': 'sycamore-binh-duong-thap-tang',
  'sycamore-binh-duong-orchard-collection': 'sycamore-orchard-collection',
  'waterpointtt': 'waterpoint-thap-tang',
  'waterpointct': 'waterpoint',
  'khu-do-thi-sala': 'sala-thu-thiem',
  'the-harbor-skyline-mik-vu-yen-1': 'the-harbor-skyline-vu-yen',
  'imperia-holiday-ha-long-the-bayside': 'imperia-holiday-ha-long',
  'ambience-gamuda-hai-phong': 'ambience-hai-phong',
  'sun-urban-city-tt': 'sun-urban-city-thap-tang',
  'swiss-edentt': 'swiss-eden-phu-tho',
  'flamingo-maison-108-ho-nui-coc': 'flamingo-maison-ho-nui-coc',
  'the-sea': 'the-sea-ha-long',
  'the-legend-residence': 'the-legend-residence-hai-phong',
  'golden-crown-hai-phong': 'golden-crown-hai-phong',
  'charmora-cityct': 'charmora-city',
  'charmora-citytt': 'charmora-city-thap-tang',
  'alora-nha-trang-libera-nha-trang': 'alora-nha-trang',
  'la-tien-villa-libera-nha-trang': 'la-tien-villa-nha-trang',
  'sun-symphony-residencett': 'sun-symphony-residence-thap-tang',
  'm-riverside-danang': 'm-riverside-da-nang',
  'masteri-rivera-danang': 'masteri-rivera-da-nang',
  'capital-square': 'capital-square-da-nang',
  'the-camellia-son-tra': 'the-camellia-son-tra',
  'cara365': 'cara-365',
  'eco-central-parktt': 'eco-central-park-thap-tang',
  'flamingo-hai-tientt': 'flamingo-hai-tien',
  'vinhomes-star-citytt': 'vinhomes-star-city-thap-tang',
  'central-riverside': 'central-riverside-thanh-hoa',
  'meyhomes-capital-phu-quoc': 'meyhomes-capital-phu-quoc',
};

// [từ khoá địa chỉ, huyện/thành phố, tỉnh/thành (địa giới 2025)]
const RULES = [
  [/Móng Cái/i, 'Móng Cái', 'Quảng Ninh'],
  [/Vân Đồn/i, 'Vân Đồn', 'Quảng Ninh'],
  [/Hạ Long|Bãi Cháy|Tuần Châu|Hùng Thắng|Cao Xanh|Halong/i, 'Hạ Long', 'Quảng Ninh'],
  [/Cát Bà|Cát Hải/i, 'Cát Hải', 'Hải Phòng'],
  [/Thủy Nguyên|Thuỷ Nguyên|Vũ Yên|VSIP/i, 'Thủy Nguyên', 'Hải Phòng'],
  [/Dương Kinh|Kiến Thuỵ|Kiến Thụy|Kiến Minh/i, 'Dương Kinh', 'Hải Phòng'],
  [/Lê Chân/i, 'Lê Chân', 'Hải Phòng'],
  [/Hồng Bàng/i, 'Hồng Bàng', 'Hải Phòng'],
  [/Hải An/i, 'Hải An', 'Hải Phòng'],
  [/Kinh Bắc|TP\. Bắc Ninh/i, 'TP Bắc Ninh', 'Bắc Ninh'],
  [/Bắc Giang|Tiền Phong/i, 'Bắc Giang', 'Bắc Ninh'],
  [/Phủ Lý|Hà Nam/i, 'Phủ Lý', 'Ninh Bình'],
  [/Tam Chúc/i, 'Tam Chúc', 'Ninh Bình'],
  [/Phúc Yên|Vĩnh Phúc/i, 'Phúc Yên', 'Phú Thọ'],
  [/Thanh Thủy|Phú Thọ/i, 'Thanh Thủy', 'Phú Thọ'],
  [/Núi Cốc|Thái Nguyên/i, 'Hồ Núi Cốc', 'Thái Nguyên'],
  [/Sơn Dương|Tuyên Quang/i, 'Sơn Dương', 'Tuyên Quang'],
  [/Sầm Sơn/i, 'Sầm Sơn', 'Thanh Hóa'],
  [/Nghi Sơn/i, 'Nghi Sơn', 'Thanh Hóa'],
  [/Hoằng Hóa|Hoằng Trường/i, 'Hoằng Hóa', 'Thanh Hóa'],
  [/Thanh Hoá|Thanh Hóa/i, 'TP Thanh Hóa', 'Thanh Hóa'],
  [/\bVinh\b|Nghệ An/, 'TP Vinh', 'Nghệ An'],
  [/Đông Hà|Quảng Trị/i, 'Đông Hà', 'Quảng Trị'],
  [/Liên Chiểu/i, 'Liên Chiểu', 'Đà Nẵng'],
  [/Ngũ Hành Sơn|Hòa Hải|Hòa Quý/i, 'Ngũ Hành Sơn', 'Đà Nẵng'],
  [/Cẩm Lệ|Hoà Xuân|Hòa Xuân/i, 'Cẩm Lệ', 'Đà Nẵng'],
  [/Sơn Trà|Nại Hiên|An Hải/i, 'Sơn Trà', 'Đà Nẵng'],
  [/Hải Châu|Hòa Cường/i, 'Hải Châu', 'Đà Nẵng'],
  [/Cam Ranh/i, 'Cam Ranh', 'Khánh Hòa'],
  [/Nha Trang/i, 'Nha Trang', 'Khánh Hòa'],
  [/Phú Quốc/i, 'Phú Quốc', 'An Giang'],
  [/Nhơn Trạch/i, 'Nhơn Trạch', 'Đồng Nai'],
  [/Long Hưng|Đồng Nai/i, 'Biên Hòa', 'Đồng Nai'],
  [/Bến Lức/i, 'Bến Lức', 'Tây Ninh'],
  [/Hậu Nghĩa|Long An/i, 'Đức Hòa', 'Tây Ninh'],
  [/Cần Giờ/i, 'Cần Giờ', 'TP.HCM'],
  [/Hóc Môn/i, 'Hóc Môn', 'TP.HCM'],
  [/Bình Chánh/i, 'Bình Chánh', 'TP.HCM'],
  [/Nhà Bè/i, 'Nhà Bè', 'TP.HCM'],
  [/Bình Dương/i, 'Bình Dương', 'TP.HCM'],
  [/Phước Thắng/i, 'Vũng Tàu', 'TP.HCM'],
  [/Phước Hải/i, 'Phước Hải', 'TP.HCM'],
  [/Tân Thành/i, 'Phú Mỹ', 'TP.HCM'],
  [/Tôn Đức Thắng|phường Sài Gòn/i, 'Quận 1', 'TP.HCM'],
  [/Thủ Đức|Long Bình|Bình Trưng|Thảo Điền|Phước Long|Thủ Thiêm|An Khánh|Quận 2/i, 'Thủ Đức', 'TP.HCM'],
];

const DEV = {
  VINHOMES: 'Vinhomes', 'MASTERISE HOMES': 'Masterise Homes', MIK: 'MIK Group', 'GAMUDA LAND': 'Gamuda Land',
  CAPITALAND: 'CapitaLand', 'SUN GROUP': 'Sun Group', 'SUNSHINE GROUP': 'Sunshine Group', 'NHS GROUP': 'NHS Group',
  'EUROWINDOW HOLDING': 'Eurowindow Holding', 'FLAMINGO HOLDINGS': 'Flamingo Holdings', 'RAMOND HOLDINGS': 'Ramond Holdings',
  'BIM LAND': 'BIM Land', BRG: 'BRG Group', 'KDI GROUP': 'KDI Holdings', 'APEC GROUP': 'Apec Group', TUTA: 'TUTA',
  ECOPARK: 'Ecopark', 'HƯỚNG VIỆT PROPERTIES': 'Hướng Việt Properties', 'SONKIM LAND': 'SonKim Land',
  'KHANG ĐIỀN & KEPPEL LAND': 'Khang Điền & Keppel', 'Phát Đạt Group': 'Phát Đạt Group', 'FORTUNE & EITC': 'Fortune & EITC',
  'MEYLAND - TÂN Á ĐẠI THÀNH': 'Meyland (Tân Á Đại Thành)', 'Công ty Cổ phần Địa ốc Nhà Bè': 'Địa ốc Nhà Bè',
};
const KEEP = new Set(['TMDV', 'CNC', 'NHS', 'MIK', 'KITA', 'BRG', 'II', 'III']);
// Tên hiển thị chuẩn khi tên gốc lỗi định dạng hoặc thiếu dấu
const NAME_FIX = {
  'tmdvtt-vinhomes-grand-park': 'TMDV Vinhomes Grand Park',
  'vinhomes-grand-parkshop': 'Vinhomes Grand Park (shophouse)',
  'cara365': 'Cara 365',
  'm-riverside-danang': 'M Riverside Đà Nẵng',
  's-light-tower': 'S-Light Tower',
  'khu-do-thi-sala': 'Khu đô thị Sala Thủ Thiêm',
  'the-camellia-son-tra': 'The Camellia Sơn Trà',
  'thanh-xuan-valley': 'Thanh Xuân Valley',
  'imperia-holiday-ha-long-the-bayside': 'Imperia Holiday Hạ Long – The Bayside',
  'blanca-city-thap-tang': 'Blanca City (thấp tầng)',
  'waterpointct': 'Waterpoint (cao tầng)',
  'eco-central-park': 'Eco Central Park (cao tầng)',
  'flamingo-hai-tientt': 'Flamingo Hải Tiến',
  'swiss-edentt': 'Swiss Eden',
};
const titleCase = (s) =>
  s.trim().replace(/\s+/g, ' ').split(' ').map((w) => {
    const core = w.replace(/[()]/g, '');
    if (KEEP.has(core) || (/\d/.test(core) && core.length <= 4)) return w;
    return w.toLocaleLowerCase('vi').split('-').map((x) => x.replace(/\p{L}/u, (c) => c.toLocaleUpperCase('vi'))).join('-');
  }).join(' ').replace(/ - /g, ' – ').replace(/\bBy\b/g, 'by');
const clean = (s) => (s ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const q = (s) => JSON.stringify(s);
const r1 = (n) => Math.round(n * 10) / 10;
const UA = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36' };
const KHU_NAME = { 'mien-bac': 'Miền Bắc', 'mien-trung': 'Miền Trung', 'mien-nam': 'Miền Nam' };

const names = new Map();
const report = [];
for (const p of list) {
  const slug = SLUG_FIX[p.project_slug] ?? p.project_slug;
  if (existing.has(slug) && !fs.readFileSync(`${outDir}/${slug}.md`, 'utf8').includes('source: salepro')) {
    report.push(`BỎ QUA (đã có hồ sơ tự viết): ${slug}`);
    continue;
  }
  const det = JSON.parse(fs.readFileSync(`${dir}/detail/${p.project_slug}.json`, 'utf8')).data?.project_info ?? {};
  const addr = clean(p.project_address);
  const rule = RULES.find(([re]) => re.test(addr));
  if (!rule) { report.push(`KHÔNG XẾP ĐƯỢC TỈNH: ${slug} | ${addr}`); continue; }
  const [, district, province] = rule;
  const khu = p.region;

  const low = p.project_type === 'low_rise';
  const isTT = /[_\s-]*tt$/i.test(p.project_name.trim()) || /tt$/.test(p.project_slug) || /thap-tang$/.test(p.project_slug);
  let name = NAME_FIX[p.project_slug] ?? titleCase(p.project_name.replace(/[_\s-]+(tt|ct|thấp tầng)$/i, '').replace(/\s*_\s*/g, ' – '));
  if (!NAME_FIX[p.project_slug] && isTT && low) name = `${name} (thấp tầng)`;
  else if (names.has(name)) name = `${name} (${low ? 'thấp tầng' : 'cao tầng'})`;
  names.set(name, slug);

  const isTmdv = /tmdv|shophouse|shop$|parkshop|street|walk/i.test(p.project_slug);
  const types = low ? [isTmdv ? 'Shophouse' : 'Thấp tầng'] : ['Chung cư'];
  const status = p.state === 'launching_soon' ? 'sap' : p.out_of_stock ? 'het' : 'mo';
  const min = p.min_apartment_price > 0 ? r1(p.min_apartment_price / 1e9) : null;
  const max = p.max_apartment_price > 0 ? r1(p.max_apartment_price / 1e9) : null;
  const developer = DEV[p.investor] ?? (p.investor && p.investor !== 'KHÁC' ? titleCase(p.investor) : 'Đang cập nhật');
  const area = clean(det.total_area ?? p.total_area);
  const density = clean(det.construction_density);
  const scale = clean(det.development_scale);
  const legal = clean(det.ownership_type);
  const progress = clean(det.progress);
  let slogan = clean(p.project_slogan);
  if (slogan && slogan === slogan.toLocaleUpperCase('vi')) slogan = slogan.charAt(0) + slogan.slice(1).toLocaleLowerCase('vi');

  // Ảnh bìa: web chủ đầu tư trước, salepro sau
  let cover = '', from = '';
  const file = `${imgDir}/${slug}.webp`;
  const off = `${dir}/official/${p.project_slug}.jpg`;
  const pick = PICKS[p.project_slug];
  const candFile = pick ? `${dir}/cand/${p.project_slug}-${pick}.jpg` : '';
  if (official[p.project_slug] && fs.existsSync(off)) {
    await sharp(off).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 78 }).toFile(file);
    from = 'chủ đầu tư';
  } else if (candFile && fs.existsSync(candFile)) {
    // Ảnh phối cảnh tổng tìm qua Google/Bing Ảnh, đã xem tay (không chữ, không logo, không dấu)
    await sharp(candFile).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 78 }).toFile(file);
    from = 'tìm ảnh';
  } else if (p.avatar?.image_url) {
    try {
      const res = await fetch(p.avatar.image_url, { headers: UA });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await sharp(Buffer.from(await res.arrayBuffer())).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 78 }).toFile(file);
      from = 'salepro';
    } catch (e) { report.push(`ẢNH LỖI: ${slug} ${e.message}`); }
  }
  if (fs.existsSync(file)) cover = `https://img.mrthongtin.com/du-an/${slug}.webp`;

  const kind = low ? (isTmdv ? 'khu thương mại, shophouse' : 'thấp tầng') : 'căn hộ cao tầng';
  const facts = [scale && `quy mô ${scale}`, area && `tổng diện tích ${area}`, density && `mật độ xây dựng ${density}`].filter(Boolean);
  const vn = (n) => String(n).replace('.', ',');
  const body = [
    `${name} là dự án ${kind}${developer !== 'Đang cập nhật' ? ` của ${developer}` : ''} tại ${district}, ${province}. Địa chỉ: ${addr}.${facts.length ? ` Dự án có ${facts.join(', ')}.` : ''}`,
    min ? `Giá chào bán đang từ khoảng ${vn(min)} tỷ${max && max > min ? ` đến ${vn(max)} tỷ` : ''} một căn, tuỳ loại căn và vị trí. Giá thay đổi theo từng đợt mở bán, anh chị nhắn Zalo để nhận bảng giá mới nhất.` : 'Giá bán đang cập nhật. Anh chị nhắn Zalo để nhận bảng giá và chính sách mới nhất.',
    slogan ? `Chủ đầu tư giới thiệu dự án là “${slogan.replace(/"/g, '')}”.` : '',
    'Hồ sơ này mới có thông tin cơ bản. Phần chấm ba cửa (pháp lý, hạ tầng, dòng tiền) và nhận định có nên mua sẽ bổ sung sau khi em đi thực địa.',
  ].filter(Boolean).join('\n\n');

  const fm = [
    '---',
    `slug: ${slug}`,
    `name: ${q(name)}`,
    `khu: ${khu}`,
    `district: ${q(district)}`,
    `province: ${q(province)}`,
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
    cover ? `gallery:\n  - image: ${cover}\n    label: Phối cảnh tổng thể\n    alt: ${q(`Phối cảnh tổng thể dự án ${name}, ${district}, ${province}`)}` : null,
    'updated: 2026-12-19',
    'source: salepro',
    '---',
    '',
    body,
    '',
  ].filter((x) => x !== null).join('\n');
  fs.writeFileSync(`${outDir}/${slug}.md`, fm);
  report.push(`OK ${slug} | ${KHU_NAME[khu]} | ${district}, ${province} | ${types} | ${status} | ${min ?? '-'} | ảnh ${from || 'KHÔNG'}`);
}
fs.writeFileSync(`${dir}/report-mien.txt`, report.join('\n'));
console.log(report.filter((x) => !x.startsWith('OK')).join('\n') || 'không có lỗi');
console.log('Tổng OK:', report.filter((x) => x.startsWith('OK')).length, '| ảnh chủ đầu tư:', report.filter((x) => x.endsWith('chủ đầu tư')).length, '| ảnh tìm Google/Bing:', report.filter((x) => x.endsWith('tìm ảnh')).length, '| ảnh salepro:', report.filter((x) => x.endsWith('salepro')).length);
