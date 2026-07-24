'use client';

import { Card } from 'antd';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Pie } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

interface SummaryCardProps {
  title: string;
  rows: Array<{ label: string; count: number; color: string }>;
  pieGradient: string;
}

const SummaryCard = ({ title, rows }: SummaryCardProps) => {
  const data = {
    labels: rows.map((r) => r.label),
    datasets: [
      {
        data: rows.map((r) => r.count),
        backgroundColor: rows.map((r) => r.color),
        borderWidth: 0,
      },
    ],
  };

  return (
    <Card size="small" title={<span className="text-xs font-bold uppercase tracking-wide text-gray-600">{title}</span>}>
      <div className="flex items-center gap-3">
        <div style={{ width: 72, height: 72, flexShrink: 0 }}>
          <Pie
            data={data}
            options={{
              plugins: { legend: { display: false }, tooltip: { enabled: true } },
              maintainAspectRatio: false,
            }}
          />
        </div>
        <div className="flex flex-col gap-1.5 flex-1 min-w-0">
          {rows.map((row, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: row.color }} />
              <span className="text-xs text-gray-700 font-medium flex-1 truncate">{row.label}</span>
              <span className="text-xs text-gray-900 font-bold flex-shrink-0">{row.count}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};

export default SummaryCard;
