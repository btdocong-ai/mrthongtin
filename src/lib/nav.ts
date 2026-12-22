/**
 * Menu lấy từ src/data/navigation.json (Pages CMS: mục "Menu"),
 * 4 Hub lấy từ collection khu-vuc (tên + quận huyện sửa trong mục "Khu vực").
 * Tab đang sáng tự tính theo đường dẫn trang.
 */
import nav from '@/data/navigation.json';
import { getKhuList, getGocNhinList } from './data';
import { routes, type KhuSlug } from './routes';
import { isMien } from './labels';
import { GOC_NHIN_TOPICS } from './goc-nhin-topics';

export type NavIcon = 'home' | 'book' | 'pin' | 'search' | 'calc' | 'doc' | 'building' | 'chart' | 'compass' | 'key' | 'eye' | 'mapPin' | 'coins';

const norm = (p: string) => (p.endsWith('/') ? p : p + '/');

export async function getNav(pathname: string) {
  const path = norm(pathname);
  const [khu, gnPosts] = await Promise.all([getKhuList(), getGocNhinList()]);
  // Hai nhóm trong menu: 4 khu Hà Nội, rồi 3 Hub vùng miền; groupStart = dòng đầu nhóm (hiện tiêu đề nhóm)
  const hubs = khu.map((k, i) => {
    const href = routes.hub(k.data.slug as KhuSlug);
    const group = isMien(k.data.slug) ? 'Toàn quốc' : 'Hà Nội';
    const prev = khu[i - 1];
    const groupStart = !prev || isMien(prev.data.slug) !== isMien(k.data.slug);
    return { slug: k.data.slug as KhuSlug, name: k.data.name, districts: k.data.districts, href, active: path === href, group, groupStart };
  });
  const gocNhinTopics = GOC_NHIN_TOPICS.map((t) => {
    const href = routes.chuyenDe(t.slug);
    const count = t.slug === 'doc-bao-cung-toi'
      ? gnPosts.length
      : gnPosts.filter((p) => p.data.chuyenDe.id === t.slug).length;
    return { ...t, href, count, active: path === href };
  });
  const isActive = (type: string, href: string) => {
    if (type === 'hub') return path.startsWith('/hub/');
    if (type === 'goc-nhin') return path.startsWith('/goc-nhin/');
    if (!href) return false;
    const h = norm(href.split(/[?#]/)[0]);
    return h === '/' ? path === '/' : path.startsWith(h);
  };
  // Mục con (ô children): mục có đường dẫn dài nhất khớp trang đang xem thì sáng
  const kids = (list: { label: string; desc: string; href: string; icon: string }[] = []) => {
    const on = list.filter((c) => path.startsWith(norm(c.href))).sort((a, b) => b.href.length - a.href.length)[0];
    return list.map((c) => ({ ...c, icon: c.icon as NavIcon, active: c === on }));
  };
  const main = nav.main.map((m) => ({ ...m, icon: m.icon as NavIcon, active: isActive(m.type, m.href), children: kids('children' in m ? m.children : []) }));
  // Chỉ một tab sáng: ưu tiên đường dẫn dài nhất
  const act = main.filter((m) => m.active).sort((a, b) => b.href.length - a.href.length)[0];
  main.forEach((m) => (m.active = m === act));
  return {
    main,
    hubs,
    gocNhinTopics,
    gocNhinAllHref: routes.gocNhin(),
    gocNhinAllCount: gnPosts.length,
    gocNhinAllActive: path === routes.gocNhin(),
    headerCta: nav.headerCta,
    drawerExtra: nav.drawerExtra.map((d) => ({ ...d, icon: d.icon as NavIcon })),
    footerExplore: nav.footerExplore,
  };
}
