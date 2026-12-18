/**
 * Neo tiêu đề cho bài viết (plugin hast của Sätteri, bộ xử lý Markdown mặc định của Astro 7).
 * "## Tiêu đề {#neo}" dùng đúng neo đó; không ghi thì tự tạo neo tiếng Việt không dấu
 * ("Đang đứng ở đâu" → "dang-dung-o-dau"). Chạy trước plugin heading-ids của Astro,
 * plugin đó giữ nguyên id đã có nên mục lục (headings) dùng đúng neo này.
 */
export const slugifyVi = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const ID_RE = /\s*\{#([\w-]+)\}\s*$/;

export default function headingIdsVi() {
  return () => {
    const used = new Set();
    return {
      name: 'heading-ids-vi',
      element: {
        filter: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
        visit(node, ctx) {
          if (typeof node.properties?.id === 'string') return;
          const text = ctx.textContent(node);
          const m = text.match(ID_RE);
          let id = m ? m[1] : slugifyVi(text) || 'muc';
          if (m) {
            const kids = [...(node.children ?? [])];
            const last = kids[kids.length - 1];
            if (last && last.type === 'text') {
              kids[kids.length - 1] = { type: 'text', value: last.value.replace(ID_RE, '') };
              ctx.setField(node, 'children', kids);
            }
          }
          let unique = id;
          let i = 2;
          while (used.has(unique)) unique = `${id}-${i++}`;
          used.add(unique);
          ctx.setProperty(node, 'id', unique);
        },
      },
    };
  };
}
