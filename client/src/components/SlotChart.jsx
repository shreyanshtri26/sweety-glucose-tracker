import React, { useState } from 'react';
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

export default function SlotChart({ readings }) {
  const [viewMode, setViewMode] = useState('all');

  if (!readings || readings.length === 0) {
    return (
      <div className="chart-empty">
        <p className="empty-state">No readings to display slot-wise chart.</p>
      </div>
    );
  }

  // Group readings by date and slot
  const slotOrder = ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner'];
  const groupedData = {};

  readings.forEach((reading) => {
    if (!groupedData[reading.date]) {
      groupedData[reading.date] = { date: reading.date };
    }
    groupedData[reading.date][reading.slot] = reading.value;
  });

  const chartData = Object.values(groupedData).sort((a, b) => a.date.localeCompare(b.date));

  const getLineColor = (index) => {
    const colors = ['#0f766e', '#dc2626', '#16a34a', '#7c3aed'];
    return colors[index % colors.length];
  };

  return (
    <div className="chart-container">
      <div className="chart-header">
        <h3>📊 Readings by Time Slot</h3>
        <div className="chart-controls">
          <div className="chart-control-group">
            <label>View:</label>
            <select value={viewMode} onChange={(e) => setViewMode(e.target.value)}>
              <option value="all">All Slots</option>
              <option value="morning">Morning Only</option>
              <option value="breakfast">After Breakfast</option>
              <option value="lunch">After Lunch</option>
              <option value="dinner">After Dinner</option>
            </select>
          </div>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={320}>
        <ComposedChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis domain={[40, 'auto']} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend />
          <ReferenceLine y={70} stroke="#fbbf24" strokeDasharray="3 3" label="Low" />
          <ReferenceLine y={180} stroke="#ef4444" strokeDasharray="3 3" label="High" />

          {viewMode === 'all' || viewMode === 'morning' ? (
            <Line
              type="monotone"
              dataKey="Morning (fasting)"
              name="Morning"
              stroke={getLineColor(0)}
              strokeWidth={2.5}
              dot={{ r: 4 }}
              connectNulls
            />
          ) : null}
          {viewMode === 'all' || viewMode === 'breakfast' ? (
            <Line
              type="monotone"
              dataKey="After breakfast"
              name="Breakfast"
              stroke={getLineColor(1)}
              strokeWidth={2.5}
              dot={{ r: 4 }}
              connectNulls
            />
          ) : null}
          {viewMode === 'all' || viewMode === 'lunch' ? (
            <Line
              type="monotone"
              dataKey="After lunch"
              name="Lunch"
              stroke={getLineColor(2)}
              strokeWidth={2.5}
              dot={{ r: 4 }}
              connectNulls
            />
          ) : null}
          {viewMode === 'all' || viewMode === 'dinner' ? (
            <Line
              type="monotone"
              dataKey="After dinner"
              name="Dinner"
              stroke={getLineColor(3)}
              strokeWidth={2.5}
              dot={{ r: 4 }}
              connectNulls
            />
          ) : null}
        </ComposedChart>
      </ResponsiveContainer>
      <div className="chart-legend">
        <span className="legend-item">
          <span className="legend-dot" style={{ background: '#fbbf24' }}></span>
          Low threshold (70 mg/dl)
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: '#ef4444' }}></span>
          High threshold (180 mg/dl)
        </span>
      </div>
    </div>
  );
}
