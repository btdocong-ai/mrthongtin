/** Chạy trên trình duyệt cho trang bài viết: thanh tiến độ đọc và mục lục đang đọc. */
const bar = document.querySelector<HTMLElement>('[data-readbar]');
const article = document.querySelector<HTMLElement>('article');
if (bar && article) {
  const onScroll = () => {
    const r = article.getBoundingClientRect();
    const total = r.height - innerHeight;
    const pct = total > 0 ? Math.min(100, Math.max(0, (-r.top / total) * 100)) : 100;
    bar.style.width = `${pct}%`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}
document.querySelectorAll<HTMLElement>('[data-toc]').forEach((toc) => {
  const links = [...toc.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')];
  const targets = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean) as HTMLElement[];
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => {
        const on = a.hash === `#${e.target.id}`;
        a.classList.toggle('on', on);
        a.toggleAttribute('aria-current', on);
      });
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  targets.forEach((t) => io.observe(t));
});
document.querySelectorAll('[data-print]').forEach((b) => b.addEventListener('click', () => print()));
document.querySelectorAll<HTMLButtonElement>('[data-share]').forEach((b) =>
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href); b.setAttribute('aria-label', 'Đã chép đường dẫn'); b.classList.add('on'); } catch { prompt('Chép đường dẫn này:', location.href); }
  }));
