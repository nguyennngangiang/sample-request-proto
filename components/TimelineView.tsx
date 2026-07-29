'use client';

import { useEffect, useRef } from 'react';
import { Timeline, type DataItem, type DataGroup, type TimelineOptions } from 'vis-timeline/standalone';
import { DataSet } from 'vis-data';
import 'vis-timeline/styles/vis-timeline-graph2d.min.css';
import './timeline.css';
import type { TimelineMode } from '@/lib/domain/workProgress';

interface TimelineViewProps {
  items: DataItem[];
  groups: DataGroup[];
  mode: TimelineMode;
  onMove: (id: string, start: string, end: string) => void;
  onEdit: (id: string) => void;
  canEdit?: boolean; // false → chỉ xem, không kéo/sửa được (người không có quyền).
}

// Date → chuỗi local "YYYY-MM-DDTHH:mm" (không toISOString để tránh lệch múi giờ).
function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function axisForMode(mode: TimelineMode) {
  if (mode === 'hour') return { scale: 'hour' as const, step: 1 };
  if (mode === 'day') return { scale: 'day' as const, step: 1 };
  return { scale: 'month' as const, step: 1 };
}

function windowSpanMs(mode: TimelineMode) {
  const DAY = 24 * 60 * 60 * 1000;
  if (mode === 'hour') return 2 * DAY;
  if (mode === 'day') return 10 * DAY;
  return 120 * DAY;
}

const TimelineView = ({ items, groups, mode, onMove, onEdit, canEdit = true }: TimelineViewProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<Timeline | null>(null);

  // Giữ callback/mode mới nhất mà KHÔNG tạo lại timeline mỗi render.
  const handlersRef = useRef({ mode, onMove, onEdit, canEdit });
  useEffect(() => {
    handlersRef.current = { mode, onMove, onEdit, canEdit };
  });

  // Tạo timeline MỘT LẦN.
  useEffect(() => {
    if (!containerRef.current) return;

    const options: TimelineOptions = {
      height: '100%',
      maxHeight: '100%',
      verticalScroll: true,
      stack: false,
      orientation: 'top',
      zoomable: true,
      moveable: true,
      selectable: true,
      zoomMin: 60 * 60 * 1000,
      horizontalScroll: true,
      zoomKey: 'ctrlKey',
      showCurrentTime: false, // tắt vạch đỏ "thời gian hiện tại".
      margin: { item: { horizontal: 0, vertical: 6 }, axis: 8 },
      // Bật updateTime toàn cục; quyền kéo/sửa quyết định theo TỪNG item (item.editable),
      // overrideItems:false → thuộc tính editable của item được ưu tiên hơn option chung.
      editable: { add: false, updateTime: true, updateGroup: false, remove: false, overrideItems: false },
      snap: (date) => {
        const d = new Date(date.getTime());
        if (handlersRef.current.mode === 'hour') d.setMinutes(0, 0, 0);
        else d.setHours(0, 0, 0, 0);
        return d;
      },
      onMove: (item, callback) => {
        if (item.id != null && item.start != null && item.end != null) {
          handlersRef.current.onMove(String(item.id), toLocalInput(new Date(item.start)), toLocalInput(new Date(item.end)));
        }
        callback(null); // huỷ apply mặc định — React state là nguồn chân lý.
      },
    };

    const timeline = new Timeline(containerRef.current, new DataSet<DataItem>([]), new DataSet<DataGroup>([]), options);
    timelineRef.current = timeline;

    timeline.on('doubleClick', (props: { item?: string | number | null }) => {
      // Luôn gọi onEdit; trang tự quyết có mở modal hay không (chỉ task trong khu manager).
      if (props.item != null) handlersRef.current.onEdit(String(props.item));
    });

    return () => {
      timeline.destroy();
      timelineRef.current = null;
    };
  }, []);

  // Đồng bộ data (không đụng time window để kéo không reset scroll).
  useEffect(() => {
    const timeline = timelineRef.current;
    if (!timeline) return;
    timeline.setGroups(new DataSet<DataGroup>(groups));
    timeline.setItems(new DataSet<DataItem>(items));
  }, [items, groups]);

  // Đổi mode → đổi trục + re-window quanh task sớm nhất.
  useEffect(() => {
    const timeline = timelineRef.current;
    if (!timeline) return;
    timeline.setOptions({ timeAxis: axisForMode(mode) });
    const span = windowSpanMs(mode);
    let anchor: number | null = null;
    for (const it of items) {
      if (it.start != null) {
        const t = new Date(it.start as string).getTime();
        if (anchor === null || t < anchor) anchor = t;
      }
    }
    const startMs = anchor ?? new Date(2026, 6, 6).getTime();
    timeline.setWindow(new Date(startMs - span * 0.05), new Date(startMs + span), { animation: false });
  }, [mode, items]);

  return <div ref={containerRef} className="h-full w-full" />;
};

export default TimelineView;
