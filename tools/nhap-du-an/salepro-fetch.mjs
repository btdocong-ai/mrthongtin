// Tải chi tiết từng dự án khu Hà Nội - Hưng Yên (area=1) từ API công khai salepro
import fs from 'node:fs';
const dir = process.argv[2];
const list = JSON.parse(fs.readFileSync(`${dir}/list-1.json`, 'utf8')).data;
fs.mkdirSync(`${dir}/detail`, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const p of list) {
  const out = `${dir}/detail/${p.project_slug}.json`;
  if (fs.existsSync(out)) continue;
  const r = await fetch(`https://salepro.com/api/rest_api/pu/property/master/data/get_project_detail/?project_id=${p.project_id}`);
  fs.writeFileSync(out, await r.text());
  console.log(r.status, p.project_slug);
  await sleep(400);
}
