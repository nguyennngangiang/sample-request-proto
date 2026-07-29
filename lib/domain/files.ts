/**
 * lib/domain/files.ts — Ánh xạ tên file đính kèm (string) → URL tải xuống.
 *
 * Prototype hiện chỉ lưu TÊN file, chưa có file thật. Để nút Download hoạt động, ta map tạm
 * mỗi tên tới một URL file mẫu công khai trên mạng (theo đuôi file). Ảnh dùng picsum (mỗi tên
 * ra một ảnh khác nhau nhờ seed).
 *
 * ==> KHI CÓ STORAGE THẬT: đổi hàm này để trả URL thật (vd `${STORAGE_BASE}/${name}`), hoặc
 *     đổi model file thành { name, url } và trả về url.
 */

const SAMPLE_PDF = 'https://pdfobject.com/pdf/sample.pdf';

const BY_EXT: Record<string, string> = {
  pdf: SAMPLE_PDF,
  doc: 'https://calibre-ebook.com/downloads/demos/demo.docx',
  docx: 'https://calibre-ebook.com/downloads/demos/demo.docx',
  xls: 'https://go.microsoft.com/fwlink/?LinkID=521962',
  xlsx: 'https://go.microsoft.com/fwlink/?LinkID=521962',
};

const IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'ai'];

export function fileDownloadUrl(name: string): string {
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (IMAGE_EXTS.includes(ext)) {
    return `https://picsum.photos/seed/${encodeURIComponent(name)}/1000/700`;
  }
  return BY_EXT[ext] ?? SAMPLE_PDF;
}
