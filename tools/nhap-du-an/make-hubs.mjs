// Tạo src/content/khu-vuc/mien-*.yml từ số liệu thật của các hồ sơ dự án đã nhập
import fs from 'node:fs';
import path from 'node:path';
const web = process.argv[2];
const dir = path.join(web, 'src/content/du-an');
const rows = fs.readdirSync(dir).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).map((t) => {
  const g = (k) => (t.match(new RegExp(`^${k}: (.*)$`, 'm'))?.[1] ?? '').replace(/^"|"$/g, '');
  return { khu: g('khu'), province: g('province'), status: g('status'), price: Number(g('priceFrom')) || null, types: g('types') };
});
const HUB = {
  'mien-bac': { name: 'Miền Bắc', order: 5, lead: 'Miền Bắc ngoài Hà Nội:', em: 'biển Hạ Long, cảng Hải Phòng', tail: 'và vành đai công nghiệp',
    lede: 'Quảng Ninh, Hải Phòng, Bắc Ninh, Ninh Bình, Phú Thọ, Thái Nguyên, Tuyên Quang. Đô thị biển, đô thị công nghiệp và nghỉ dưỡng núi trong bán kính 2–3 giờ từ Hà Nội.' },
  'mien-trung': { name: 'Miền Trung', order: 6, lead: 'Miền Trung:', em: 'Đà Nẵng, Nha Trang', tail: 'và trục Thanh Hóa – Nghệ An',
    lede: 'Thanh Hóa, Nghệ An, Quảng Trị, Đà Nẵng, Khánh Hòa. Căn hộ ven sông ven biển ở Đà Nẵng, đô thị biển Nha Trang – Cam Ranh và đô thị mới ở Thanh Hóa, Vinh.' },
  'mien-nam': { name: 'Miền Nam', order: 7, lead: 'Miền Nam:', em: 'TP.HCM mở rộng', tail: 'ra Cần Giờ, Vũng Tàu, Phú Quốc',
    lede: 'TP.HCM (gồm Thủ Đức, Bình Dương, Vũng Tàu cũ), Đồng Nai, Tây Ninh, An Giang. Căn hộ Thủ Đức, đô thị lấn biển Cần Giờ và đô thị nghỉ dưỡng Phú Quốc.' },
};
const TIER = {
  'duoi-4': ['Căn hộ dưới 4 tỷ', 'Căn hộ 1–2 phòng ngủ ở đô thị mới, dễ cho thuê.'],
  '4-8': ['Căn hộ lớn, nhà phố nhỏ', 'Ở thật hoặc giữ tài sản ở đô thị đã có dân.'],
  'tren-8': ['Liền kề, biệt thự, căn cao cấp', 'Quỹ đất lớn ven biển, ven sông, chu kỳ giữ dài.'],
};
const tier = (p) => (p < 4 ? 'duoi-4' : p <= 8 ? '4-8' : 'tren-8');
for (const [slug, h] of Object.entries(HUB)) {
  const list = rows.filter((r) => r.khu === slug);
  const provs = [...new Set(list.map((r) => r.province))];
  const byProv = provs.map((p) => [p, list.filter((r) => r.province === p).length]).sort((a, b) => b[1] - a[1]);
  const open = list.filter((r) => r.status === 'mo').length;
  const soon = list.filter((r) => r.status === 'sap').length;
  const priced = list.filter((r) => r.price != null).map((r) => r.price);
  const minP = Math.min(...priced);
  const apt = list.filter((r) => r.types.includes('Chung cư')).length;
  const q = (s) => JSON.stringify(s);
  const vn = (n) => String(n).replace('.', ',');
  const y = [
    `slug: ${slug}`,
    `name: ${h.name}`,
    `districts: ${q(byProv.slice(0, 5).map((x) => x[0]).join(', '))}`,
    `order: ${h.order}`,
    'updatedLabel: cập nhật 19/12/2026',
    `titleLead: ${q(h.lead)}`,
    `titleEm: ${q(h.em)}`,
    `titleTail: ${q(h.tail)}`,
    `lede: ${q(h.lede)}`,
    'stats:',
    `  - { label: Dự án đang theo dõi, value: ${q(`${list.length} dự án`)}, note: ${q(`${provs.length} tỉnh thành`)} }`,
    `  - { label: Đang mở bán, value: ${q(`${open} dự án`)}, note: ${q(soon ? `${soon} dự án sắp mở bán` : '')} }`,
    `  - { label: Giá chào thấp nhất, value: ${q(`từ ${vn(minP)} tỷ`)}, note: Giá chào đang công bố }`,
    `  - { label: Nhiều dự án nhất, value: ${q(byProv[0][0])}, note: ${q(`${byProv[0][1]} dự án`)} }`,
    'capitalTiers:',
    ...Object.entries(TIER).map(([k, [t, d]]) => {
      const n = list.filter((r) => r.price != null && tier(r.price) === k).length;
      return `  - { tamTien: ${k}, title: ${q(t)}, desc: ${q(`${d} ${n} dự án có giá trong tầm này.`)}, projects: [] }`;
    }),
    'quarterlyPrices: []',
    'sample: false',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(web, `src/content/khu-vuc/${slug}.yml`), y);
  console.log(slug, list.length, 'dự án,', provs.length, 'tỉnh, căn hộ', apt, ', mở bán', open, ', giá từ', minP);
}

