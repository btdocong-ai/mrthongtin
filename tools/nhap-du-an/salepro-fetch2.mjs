// Gộp danh sách các vùng ngoài Hà Nội, bỏ trùng với vùng 1, tải chi tiết từng dự án
import fs from 'node:fs';
const dir = process.argv[2];
const REGION = { 4: 'mien-bac', 5: 'mien-bac', 9: 'mien-trung', 6: 'mien-trung', 7: 'mien-trung', 2: 'mien-nam', 8: 'mien-nam' };
const hn = new Set(JSON.parse(fs.readFileSync(`${dir}/list-1.json`, 'utf8')).data.map((p) => p.project_slug));
const out = [];
const seen = new Set();
for (const a of Object.keys(REGION)) {
  for (const p of JSON.parse(fs.readFileSync(`${dir}/list-${a}.json`, 'utf8')).data) {
    if (hn.has(p.project_slug) || seen.has(p.project_slug)) continue;
    seen.add(p.project_slug);
    out.push({ ...p, region: REGION[a], areaId: Number(a) });
  }
}
fs.writeFileSync(`${dir}/list-mien.json`, JSON.stringify({ data: out }));
fs.mkdirSync(`${dir}/detail`, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const p of out) {
  const f = `${dir}/detail/${p.project_slug}.json`;
  if (fs.existsSync(f)) continue;
  const r = await fetch(`https://salepro.com/api/rest_api/pu/property/master/data/get_project_detail/?project_id=${p.project_id}`);
  fs.writeFileSync(f, await r.text());
  await sleep(400);
}
const c = {};
out.forEach((p) => (c[p.region] = (c[p.region] || 0) + 1));
console.log(out.length, c);
for (const p of out) console.log([p.region, p.project_slug, p.project_type[0], p.state[0] + p.out_of_stock, (p.min_apartment_price / 1e9).toFixed(1), p.investor, p.project_address.replace(/\s+/g, ' ').slice(0, 70)].join(' | '));
