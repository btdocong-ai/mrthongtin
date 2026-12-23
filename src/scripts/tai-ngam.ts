/**
 * Tải ngầm trang kế tiếp để bấm là hiện ngay: HTML, rồi CSS và JS riêng của trang đó.
 * Chỉ chạy khi trang đang xem đã tải xong, mỗi lúc 2 trang, có giới hạn số trang để không tranh băng thông.
 * Thứ tự: link đang chạm/rê chuột (tải ngay) → link đang hiện trên màn hình → menu đầu trang (máy tính).
 * Tự tắt khi mạng 2G hoặc bật tiết kiệm dữ liệu. Link gắn data-prefetch="false" hoặc download thì bỏ qua.
 */
const net = (navigator as any).connection;
const wide = matchMedia('(min-width: 761px)').matches;
const MAX = wide ? 24 : 10;

const done = new Set<string>([location.pathname]);
const assets = new Set([...document.querySelectorAll('link[rel=stylesheet], script[src]')].map((n) => n.getAttribute('href') ?? n.getAttribute('src')));
const queue: string[] = [];
let running = 0;
let count = 0;

const pathOf = (a: HTMLAnchorElement) =>
  a.origin === location.origin && !a.hasAttribute('download') && a.dataset.prefetch !== 'false' && !/\.\w+$/.test(a.pathname) ? a.pathname : '';

const low = (url: string) => fetch(url, { priority: 'low' } as RequestInit);

async function load(path: string) {
  if (done.has(path)) return;
  done.add(path);
  count++;
  try {
    const html = await (await low(path)).text();
    const urls = [...html.matchAll(/<(?:link rel="stylesheet" href|script type="module" src)="(\/_astro\/[^"]+)"/g)].map((m) => m[1]).filter((u) => !assets.has(u));
    urls.forEach((u) => assets.add(u));
    await Promise.all(urls.map(async (u) => (await low(u)).arrayBuffer()));
  } catch { /* rớt mạng thì thôi, bấm vào vẫn mở bình thường */ }
}

function pump() {
  while (running < 2 && queue.length && count < MAX) {
    running++;
    load(queue.shift()!).finally(() => { running--; pump(); });
  }
}

function start() {
  const io = new IntersectionObserver((es) => {
    const now: string[] = [];
    for (const e of es) {
      const path = pathOf(e.target as HTMLAnchorElement);
      const at = queue.indexOf(path);
      if (at >= 0) queue.splice(at, 1); // cuộn qua rồi thì thôi không tải nữa
      if (e.isIntersecting && path && !done.has(path) && !now.includes(path)) now.push(path);
    }
    queue.unshift(...now);
    pump();
  });
  const watch = (n: Node) => {
    if (!(n instanceof Element)) return;
    if (n instanceof HTMLAnchorElement) io.observe(n);
    else n.querySelectorAll('a[href]').forEach((a) => io.observe(a));
  };
  watch(document.body);
  // Link do JS vẽ ra sau (kết quả 3 câu hỏi, bộ lọc dự án…)
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach(watch))).observe(document.getElementById('main')!, { childList: true, subtree: true });
  if (wide) document.querySelectorAll<HTMLAnchorElement>('.hdr a[data-prefetch="menu"]').forEach((a) => queue.push(pathOf(a)));
}

if (!net?.saveData && !/2g/.test(net?.effectiveType ?? '')) {
  const intent = (e: Event) => {
    const a = (e.target as Element).closest?.('a[href]');
    const path = a instanceof HTMLAnchorElement ? pathOf(a) : '';
    if (path) load(path);
  };
  document.addEventListener('pointerover', intent, { passive: true });
  document.addEventListener('touchstart', intent, { passive: true });
  if (document.readyState === 'complete') start();
  else addEventListener('load', () => setTimeout(start, 200), { once: true });
}
