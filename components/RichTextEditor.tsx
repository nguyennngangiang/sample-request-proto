'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableHeader } from '@tiptap/extension-table-header';
import { TableCell } from '@tiptap/extension-table-cell';
import { Button, Space, Divider } from 'antd';

interface RichTextEditorProps {
  value: string;
  onChange: (content: string) => void;
  placeholder?: string;
}

export default function RichTextEditor({ value, onChange, placeholder }: RichTextEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: value,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  if (!editor) {
    return null;
  }

  const addTable = () => {
    editor
      .chain()
      .focus()
      .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
      .run();
  };

  const tb = (active: boolean, onClick: () => void, label: React.ReactNode, title: string) => (
    <Button size="small" title={title} type={active ? 'primary' : 'default'} onClick={onClick}>{label}</Button>
  );

  return (
    <div className="border border-gray-300 rounded overflow-hidden">
      {/* Toolbar */}
      <div className="bg-gray-50 border-b border-gray-300 p-2">
        <Space wrap size={4}>
          {tb(editor.isActive('bold'), () => editor.chain().focus().toggleBold().run(), <strong>B</strong>, 'Bold')}
          {tb(editor.isActive('italic'), () => editor.chain().focus().toggleItalic().run(), <em>I</em>, 'Italic')}
          {tb(editor.isActive('strike'), () => editor.chain().focus().toggleStrike().run(), <span style={{ textDecoration: 'line-through' }}>S</span>, 'Strikethrough')}
          <Divider type="vertical" />
          {tb(editor.isActive('heading', { level: 1 }), () => editor.chain().focus().toggleHeading({ level: 1 }).run(), 'H1', 'Heading 1')}
          {tb(editor.isActive('heading', { level: 2 }), () => editor.chain().focus().toggleHeading({ level: 2 }).run(), 'H2', 'Heading 2')}
          <Divider type="vertical" />
          {tb(editor.isActive('bulletList'), () => editor.chain().focus().toggleBulletList().run(), '•', 'Bullet List')}
          {tb(editor.isActive('orderedList'), () => editor.chain().focus().toggleOrderedList().run(), '1.', 'Ordered List')}
          <Divider type="vertical" />
          {tb(false, addTable, '⊞ Table', 'Insert Table')}
          {tb(false, () => editor.chain().focus().clearNodes().run(), '✕ Clear', 'Clear Formatting')}
        </Space>
      </div>

      {/* Editor */}
      <EditorContent
        editor={editor}
        className="prose prose-sm max-w-none p-3 text-sm focus:outline-none"
        style={{
          minHeight: '200px',
          maxHeight: '400px',
          overflowY: 'auto',
        }}
      />
    </div>
  );
}
