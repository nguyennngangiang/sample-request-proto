'use client';

import { useEditor, EditorContent, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableHeader } from '@tiptap/extension-table-header';
import { TableCell } from '@tiptap/extension-table-cell';
import { TextAlign } from '@tiptap/extension-text-align';
import { TextStyle, Color, BackgroundColor } from '@tiptap/extension-text-style';
import { Placeholder } from '@tiptap/extensions';
import { Button, Space, Divider, Dropdown, ColorPicker, Select, Tooltip } from 'antd';
import type { MenuProps } from 'antd';
import {
  AlignLeftOutlined, AlignCenterOutlined, AlignRightOutlined, LinkOutlined,
  UndoOutlined, RedoOutlined, ClearOutlined, TableOutlined, BgColorsOutlined, FontColorsOutlined,
} from '@ant-design/icons';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n/context';

interface RichTextEditorProps {
  value: string;
  onChange: (content: string) => void;
  placeholder?: string;
  /** Chỉ xem: ẩn toolbar, khoá nội dung (vẫn giữ cách render giống lúc soạn). */
  readOnly?: boolean;
  minHeight?: number;
}

const GRID = 6; // lưới chọn kích cỡ bảng: tối đa 6 dòng × 6 cột

// Lưới hover để chọn số dòng × cột trước khi chèn bảng.
function TableSizeGrid({ onPick, label }: { onPick: (rows: number, cols: number) => void; label: (r: number, c: number) => string }) {
  const [hover, setHover] = useState({ r: 0, c: 0 });
  return (
    <div className="p-2" onMouseLeave={() => setHover({ r: 0, c: 0 })}>
      <div className="text-xs text-gray-500 mb-1.5 h-4">{hover.r ? label(hover.r, hover.c) : ''}</div>
      <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${GRID}, 18px)` }}>
        {Array.from({ length: GRID * GRID }, (_, i) => {
          const r = Math.floor(i / GRID) + 1;
          const c = (i % GRID) + 1;
          const on = r <= hover.r && c <= hover.c;
          return (
            <button
              key={i}
              type="button"
              onMouseEnter={() => setHover({ r, c })}
              onClick={() => onPick(r, c)}
              style={{
                width: 18, height: 18, cursor: 'pointer',
                border: `1px solid ${on ? '#1f8f63' : '#d7dee2'}`,
                background: on ? '#dff0e8' : '#fff',
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

export default function RichTextEditor({ value, onChange, placeholder, readOnly = false, minHeight = 200 }: RichTextEditorProps) {
  const { t } = useI18n();
  // HTML mà chính component này vừa phát ra qua onChange. Dùng để phân biệt
  // "value đổi vì người dùng đang gõ" (bỏ qua) với "value đổi từ bên ngoài" (phải setContent).
  const emitted = useRef<string | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    editable: !readOnly,
    extensions: [
      // StarterKit v3 đã bao gồm underline, link, blockquote, code, codeBlock, undo/redo.
      StarterKit.configure({ link: { openOnClick: false } }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyle,
      Color,
      BackgroundColor,
      Placeholder.configure({ placeholder: placeholder ?? '' }),
    ],
    content: value,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      emitted.current = html;
      onChange(html);
    },
  });

  // Chỉ nạp lại nội dung khi value đến từ bên ngoài (mở request khác, prefill Duplicate/Edit).
  // So với `emitted` thay vì `editor.getHTML()`: TipTap chuẩn hoá HTML nên so trực tiếp
  // có thể luôn khác nhau và setContent sẽ reset con trỏ giữa lúc đang gõ.
  useEffect(() => {
    if (!editor || value === emitted.current) return;
    emitted.current = value;
    editor.commands.setContent(value || '', { emitUpdate: false });
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    editor?.setEditable(!readOnly);
  }, [editor, readOnly]);

  if (!editor) {
    return null;
  }

  const tb = (active: boolean, onClick: () => void, label: React.ReactNode, title: string, disabled = false) => (
    <Tooltip title={title}>
      <Button size="small" disabled={disabled} type={active ? 'primary' : 'default'} onClick={onClick}>{label}</Button>
    </Tooltip>
  );

  const c = () => editor.chain().focus();
  const inTable = editor.isActive('table');

  // Menu bảng dùng chung cho nút toolbar và chuột phải trong vùng soạn thảo.
  // Khi con trỏ chưa ở trong bảng: chỉ hiện lưới chèn + một dòng giải thích, thay vì
  // một loạt mục xám không rõ lý do.
  const tableMenu: MenuProps['items'] = [
    { key: 'grid', label: <TableSizeGrid onPick={(rows, cols) => c().insertTable({ rows, cols, withHeaderRow: true }).run()} label={(r, cc) => t('richText.tableSize').replace('{rows}', String(r)).replace('{cols}', String(cc))} />, style: { cursor: 'default' } },
    { type: 'divider' },
    ...(inTable
      ? [
          { key: 'rowBefore', label: t('richText.addRowBefore'), onClick: () => c().addRowBefore().run() },
          { key: 'rowAfter', label: t('richText.addRowAfter'), onClick: () => c().addRowAfter().run() },
          { key: 'delRow', label: t('richText.deleteRow'), onClick: () => c().deleteRow().run() },
          { type: 'divider' as const },
          { key: 'colBefore', label: t('richText.addColBefore'), onClick: () => c().addColumnBefore().run() },
          { key: 'colAfter', label: t('richText.addColAfter'), onClick: () => c().addColumnAfter().run() },
          { key: 'delCol', label: t('richText.deleteCol'), onClick: () => c().deleteColumn().run() },
          { type: 'divider' as const },
          { key: 'headerRow', label: t('richText.toggleHeaderRow'), onClick: () => c().toggleHeaderRow().run() },
          { key: 'headerCol', label: t('richText.toggleHeaderCol'), onClick: () => c().toggleHeaderColumn().run() },
          { key: 'merge', label: t('richText.mergeCells'), disabled: !editor.can().mergeCells(), onClick: () => c().mergeCells().run() },
          { key: 'split', label: t('richText.splitCell'), disabled: !editor.can().splitCell(), onClick: () => c().splitCell().run() },
          { type: 'divider' as const },
          { key: 'delTable', label: t('richText.deleteTable'), danger: true, onClick: () => c().deleteTable().run() },
        ]
      : [{ key: 'hint', label: <span className="text-xs text-gray-400">{t('richText.tableHint')}</span>, disabled: true, style: { cursor: 'default' } }]),
  ];

  const setLink = () => {
    const prev = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt(t('richText.linkPrompt'), prev ?? 'https://');
    if (url === null) return;
    if (url === '') { c().unsetLink().run(); return; }
    c().extendMarkRange('link').setLink({ href: url }).run();
  };

  const blockValue = ([1, 2, 3] as const).find((l) => editor.isActive('heading', { level: l })) ?? 0;

  // Căn lề + màu + link gom vào một dropdown để toolbar còn đúng một hàng.
  const formatMenu: MenuProps['items'] = [
    {
      key: 'align',
      label: (
        <Space size={4} onClick={(e) => e.stopPropagation()}>
          {tb(editor.isActive({ textAlign: 'left' }), () => c().setTextAlign('left').run(), <AlignLeftOutlined />, t('richText.alignLeft'))}
          {tb(editor.isActive({ textAlign: 'center' }), () => c().setTextAlign('center').run(), <AlignCenterOutlined />, t('richText.alignCenter'))}
          {tb(editor.isActive({ textAlign: 'right' }), () => c().setTextAlign('right').run(), <AlignRightOutlined />, t('richText.alignRight'))}
        </Space>
      ),
      style: { cursor: 'default' },
    },
    { type: 'divider' },
    {
      key: 'colors',
      label: (
        <Space size={4} onClick={(e) => e.stopPropagation()}>
          <ColorPicker
            size="small"
            value={(editor.getAttributes('textStyle').color as string) || '#131a1f'}
            onChangeComplete={(col) => c().setColor(col.toHexString()).run()}
            presets={[{ label: 'Text', colors: ['#131a1f', '#b3372b', '#c98a2e', '#1f8f63', '#3f6fb0', '#7d5ba6'] }]}
          >
            <Button size="small" title={t('richText.textColor')} icon={<FontColorsOutlined />} />
          </ColorPicker>
          <ColorPicker
            size="small"
            value={(editor.getAttributes('textStyle').backgroundColor as string) || '#fff8c5'}
            onChangeComplete={(col) => c().setBackgroundColor(col.toHexString()).run()}
            presets={[{ label: 'Highlight', colors: ['#fff8c5', '#ffe0e0', '#e0f2e9', '#e3edfa', '#f0e6fa'] }]}
          >
            <Button size="small" title={t('richText.highlight')} icon={<BgColorsOutlined />} />
          </ColorPicker>
          {tb(editor.isActive('link'), setLink, <LinkOutlined />, t('richText.link'))}
        </Space>
      ),
      style: { cursor: 'default' },
    },
    { type: 'divider' },
    { key: 'quote', label: t('richText.blockquote'), onClick: () => c().toggleBlockquote().run() },
    { key: 'code', label: t('richText.codeBlock'), onClick: () => c().toggleCodeBlock().run() },
    { key: 'clear', label: t('richText.clearFormatting'), onClick: () => c().clearNodes().unsetAllMarks().run() },
  ];

  return (
    <div className="border border-gray-300 rounded overflow-hidden">
      {!readOnly && (
        <div className="bg-gray-50 border-b border-gray-300 p-2">
          <Space wrap size={4}>
            <Select
              size="small"
              style={{ width: 110 }}
              value={blockValue}
              onChange={(v) => (v === 0 ? c().setParagraph().run() : c().setHeading({ level: v as 1 | 2 | 3 }).run())}
              options={[
                { value: 0, label: t('richText.paragraph') },
                { value: 1, label: t('richText.h1') },
                { value: 2, label: t('richText.h2') },
                { value: 3, label: t('richText.h3') },
              ]}
            />
            <Divider type="vertical" />
            {tb(editor.isActive('bold'), () => c().toggleBold().run(), <strong>B</strong>, t('richText.bold'))}
            {tb(editor.isActive('italic'), () => c().toggleItalic().run(), <em>I</em>, t('richText.italic'))}
            {tb(editor.isActive('underline'), () => c().toggleUnderline().run(), <span style={{ textDecoration: 'underline' }}>U</span>, t('richText.underline'))}
            {tb(editor.isActive('strike'), () => c().toggleStrike().run(), <span style={{ textDecoration: 'line-through' }}>S</span>, t('richText.strike'))}
            <Divider type="vertical" />
            {tb(editor.isActive('bulletList'), () => c().toggleBulletList().run(), '•', t('richText.bulletList'))}
            {tb(editor.isActive('orderedList'), () => c().toggleOrderedList().run(), '1.', t('richText.orderedList'))}
            <Divider type="vertical" />
            <Dropdown trigger={['click']} menu={{ items: tableMenu }} placement="bottomLeft">
              <Button size="small" type={inTable ? 'primary' : 'default'} icon={<TableOutlined />}>{t('richText.table')} ▾</Button>
            </Dropdown>
            <Dropdown trigger={['click']} menu={{ items: formatMenu }} placement="bottomLeft">
              <Button size="small">{t('richText.format')} ▾</Button>
            </Dropdown>
            <Divider type="vertical" />
            {tb(false, () => c().undo().run(), <UndoOutlined />, t('richText.undo'), !editor.can().undo())}
            {tb(false, () => c().redo().run(), <RedoOutlined />, t('richText.redo'), !editor.can().redo())}
            {tb(false, () => c().clearNodes().unsetAllMarks().run(), <ClearOutlined />, t('richText.clearFormatting'))}
          </Space>
        </div>
      )}

      {/* Chuột phải trong vùng soạn thảo → menu thao tác bảng (không phải với lên toolbar). */}
      <Dropdown trigger={readOnly ? [] : ['contextMenu']} menu={{ items: tableMenu }}>
        <EditorContent
          editor={editor}
          className="rich-html p-3 text-sm focus:outline-none"
          style={{
            minHeight,
            maxHeight: '400px',
            overflowY: 'auto',
          }}
        />
      </Dropdown>
    </div>
  );
}
