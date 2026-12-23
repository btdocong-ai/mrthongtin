/**
 * Ô nhập số lẻ hiện dấu phẩy như mọi con số khác trên web (8,5 thay vì 8.5).
 * type="number" hiện dấu theo ngôn ngữ trình duyệt nên đổi sang ô chữ có bàn phím số.
 * Mã trong trang vẫn đọc/ghi `el.value` bằng dấu chấm như cũ, không phải sửa từng công cụ.
 */
const goc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!;

export function dauPhay(root: ParentNode = document) {
  root.querySelectorAll<HTMLInputElement>('input[type="number"][inputmode="decimal"], input[type="number"][step*="."]').forEach((el) => {
    const v = el.value;
    el.type = 'text';
    el.inputMode = 'decimal';
    el.autocomplete = 'off';
    Object.defineProperty(el, 'value', {
      configurable: true,
      get: () => String(goc.get!.call(el)).trim().replace(',', '.'),
      set: (x) => goc.set!.call(el, String(x).replace('.', ',')),
    });
    el.value = v;
    // Chỉ nhận số, một dấu phẩy và dấu trừ ở đầu
    el.addEventListener('beforeinput', (e) => {
      if (e.data && /[^\d.,-]/.test(e.data)) e.preventDefault();
    });
    // Giữ phím lên/xuống tăng giảm theo bước như ô số gốc
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      const buoc = Number(el.step) || 1;
      const min = el.min === '' ? -Infinity : Number(el.min);
      const max = el.max === '' ? Infinity : Number(el.max);
      const x = (Number(el.value) || 0) + (e.key === 'ArrowUp' ? buoc : -buoc);
      el.value = String(Math.round(Math.min(max, Math.max(min, x)) * 1000) / 1000);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });
}
