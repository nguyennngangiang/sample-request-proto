'use client';

import React from 'react';

// Nội dung remark được lưu dưới dạng HTML (TipTap). Component này render đúng
// bảng/list/định dạng thay vì hiển thị chuỗi thẻ HTML thô.
// Prototype nội bộ, không backend → nội dung do chính người dùng nhập, chưa cần sanitizer.

const isEmptyHtml = (html?: string) =>
  !html || html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, '').trim() === '' && !/<(img|table|hr)\b/i.test(html);

export default function RichTextView({ html, empty, className = '' }: { html?: string; empty?: React.ReactNode; className?: string }) {
  if (isEmptyHtml(html)) {
    return <span className="text-sm text-gray-400">{empty ?? '—'}</span>;
  }
  return <div className={`rich-html text-sm text-gray-700 ${className}`} dangerouslySetInnerHTML={{ __html: html as string }} />;
}
