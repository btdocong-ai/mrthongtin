/**
 * Mọi nút Zalo (anh chốt 24/12/2026): bấm thì chép sẵn tin nhắn vào bộ nhớ tạm rồi mở Zalo như cũ.
 * Tin ghép từ câu trả lời 3 câu ở trang chủ (sessionStorage mrt-answers) và tên dự án đang xem.
 * Tên dự án: phần tử có data-zalo-du-an="Tên", hoặc ô chọn <select data-zalo-du-an> (lấy dòng đang chọn).
 * Câu riêng của từng nút: data-zalo-msg. Chép lỗi thì vẫn mở Zalo, không báo là đã chép.
 */
const tenDuAn = () => {
  const el = document.querySelector<HTMLElement>('[data-zalo-du-an]');
  if (!(el instanceof HTMLSelectElement)) return el?.dataset.zaloDuAn ?? '';
  return el.value && el.value !== 'khac' ? (el.selectedOptions[0]?.textContent?.trim() ?? '') : '';
};

function soanTin(a: HTMLElement) {
  const duAn = tenDuAn();
  const mo = a.dataset.zaloMsg || (duAn ? `tôi đang xem dự án ${duAn}.` : 'tôi muốn được tư vấn mua nhà.');
  let traLoi = '';
  try { traLoi = sessionStorage.getItem('mrt-answers') ?? ''; } catch { /* trình duyệt chặn lưu */ }
  const dong = traLoi.split(' · ').filter((x) => x && !x.endsWith(': Bỏ qua'));
  return [/^chào/i.test(mo) ? mo : `Chào Mr.Thông tin, ${mo}`, ...dong].join('\n');
}

/** Chép ngay trong lúc bấm, trước khi sang Zalo. Trả về true khi trình duyệt xác nhận đã chép */
function chepNgay(tin: string) {
  const cu = document.activeElement as HTMLElement | null;
  const o = document.createElement('textarea');
  o.value = tin;
  o.readOnly = true; // không bật bàn phím trên điện thoại
  o.setAttribute('aria-hidden', 'true');
  o.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px';
  document.body.appendChild(o);
  let duoc = false;
  try {
    o.focus({ preventScroll: true });
    o.setSelectionRange(0, tin.length);
    duoc = document.execCommand('copy');
  } catch { /* thử cách khác ở dưới */ }
  o.remove();
  cu?.focus?.({ preventScroll: true });
  return duoc;
}

let hop: HTMLElement | null = null;
let hen = 0;
function bao() {
  if (!hop) {
    hop = document.createElement('div');
    hop.className = 'zalo-bao';
    hop.setAttribute('role', 'status');
    document.body.appendChild(hop);
  }
  hop.textContent = 'Đã chép sẵn tin nhắn, anh chị dán vào Zalo giúp tôi.';
  hop.classList.add('hien');
  clearTimeout(hen);
  // Zalo mở đè lên trang: chỉ bắt đầu đếm giờ tắt khi khách đang nhìn thấy trang
  const tat = () => { hen = window.setTimeout(() => hop!.classList.remove('hien'), 7000); };
  if (!document.hidden) tat();
  document.onvisibilitychange = () => { clearTimeout(hen); if (!document.hidden) tat(); };
}

document.addEventListener('click', (e) => {
  const a = (e.target as Element | null)?.closest?.<HTMLElement>('a[href^="https://zalo.me/"]');
  if (!a) return;
  const tin = soanTin(a);
  if (chepNgay(tin)) bao();
  else navigator.clipboard?.writeText(tin).then(bao, () => {});
});
