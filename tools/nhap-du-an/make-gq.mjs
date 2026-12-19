// Tạo danh sách truy vấn Google Ảnh cho các dự án còn thiếu ảnh chính thức: [salepro_slug, "Tên dự án Huyện"]
import fs from 'node:fs';
const s = process.argv[2];
const r = JSON.parse(fs.readFileSync(`${s}/remaining.json`, 'utf8'));
const gen = fs.readFileSync(new URL('./salepro-gen-mien.mjs', import.meta.url), 'utf8');
const SF = eval('({' + gen.split('const SLUG_FIX = {')[1].split('};')[0] + '})');
const dir = 'E:/SETUP/WEB MRTHONGTIN/src/content/du-an/';
const q = r.map((x) => {
  const slug = SF[x] || x;
  const t = fs.readFileSync(dir + slug + '.md', 'utf8');
  const g = (k) => (t.match(new RegExp(`^${k}: "?([^"\\n]*)`, 'm')) || [])[1] || '';
  return [x, `${g('name').replace(/\s*\((thấp|cao) tầng\)/, '')} ${g('district')}`.trim()];
});
fs.writeFileSync(`${s}/gq.json`, JSON.stringify(q));
console.log(JSON.stringify(q));
