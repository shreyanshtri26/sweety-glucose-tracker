import React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export default function MonthlyChart({ chartData }) {
  if (!chartData || chartData.length === 0) {
    return (
      <div className="chart-empty">
        <p className="empty-state">
          No readings in this month yet to plot a trend chart.
        </p>
      </div>
    );
  }

  return (
    <div className="chart-container">
      <h3>Month-to-Date Daily Average Trend (mg/dl)</h3>
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="date" tick={{ fontSize: 12 }} />
          <YAxis domain={[40, 'auto']} tick={{ fontSize: 12 }} />
          <Tooltip />
          <Line
            type="monotone"
            dataKey="average"
            name="Daily Avg (mg/dl)"
            stroke="#0f766e"
            strokeWidth={2.5}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
