import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from 'recharts';

export default function MonthlyChart({ chartData }) {
  const [chartType, setChartType] = useState('line');
  const [showMetrics, setShowMetrics] = useState('average');

  if (!chartData || chartData.length === 0) {
    return (
      <div className="chart-empty">
        <p className="empty-state">
          No readings in this month yet to plot a trend chart.
        </p>
      </div>
    );
  }

  const renderChart = () => {
    const props = {
      data: chartData,
      margin: { top: 20, right: 30, left: 20, bottom: 5 },
    };

    if (chartType === 'line') {
      return (
        <LineChart {...props}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis domain={[40, 'auto']} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend />
          <ReferenceLine y={70} stroke="#fbbf24" strokeDasharray="3 3" label="Low" />
          <ReferenceLine y={180} stroke="#ef4444" strokeDasharray="3 3" label="High" />
          {showMetrics === 'all' || showMetrics === 'average' ? (
            <Line
              type="monotone"
              dataKey="average"
              name="Average"
              stroke="#0f766e"
              strokeWidth={2.5}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
            />
          ) : null}
          {showMetrics === 'all' || showMetrics === 'highest' ? (
            <Line
              type="monotone"
              dataKey="highest"
              name="Highest"
              stroke="#dc2626"
              strokeWidth={2}
              dot={{ r: 2 }}
            />
          ) : null}
          {showMetrics === 'all' || showMetrics === 'lowest' ? (
            <Line
              type="monotone"
              dataKey="lowest"
              name="Lowest"
              stroke="#16a34a"
              strokeWidth={2}
              dot={{ r: 2 }}
            />
          ) : null}
        </LineChart>
      );
    }

    if (chartType === 'area') {
      return (
        <AreaChart {...props}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis domain={[40, 'auto']} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend />
          <ReferenceLine y={70} stroke="#fbbf24" strokeDasharray="3 3" label="Low" />
          <ReferenceLine y={180} stroke="#ef4444" strokeDasharray="3 3" label="High" />
          {showMetrics === 'all' || showMetrics === 'average' ? (
            <Area
              type="monotone"
              dataKey="average"
              name="Average"
              stroke="#0f766e"
              fill="#0f766e"
              fillOpacity={0.3}
            />
          ) : null}
          {showMetrics === 'all' || showMetrics === 'highest' ? (
            <Area
              type="monotone"
              dataKey="highest"
              name="Highest"
              stroke="#dc2626"
              fill="#dc2626"
              fillOpacity={0.2}
            />
          ) : null}
          {showMetrics === 'all' || showMetrics === 'lowest' ? (
            <Area
              type="monotone"
              dataKey="lowest"
              name="Lowest"
              stroke="#16a34a"
              fill="#16a34a"
              fillOpacity={0.2}
            />
          ) : null}
        </AreaChart>
      );
    }

    if (chartType === 'bar') {
      return (
        <BarChart {...props}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis domain={[40, 'auto']} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend />
          <ReferenceLine y={70} stroke="#fbbf24" strokeDasharray="3 3" label="Low" />
          <ReferenceLine y={180} stroke="#ef4444" strokeDasharray="3 3" label="High" />
          {showMetrics === 'all' || showMetrics === 'average' ? (
            <Bar dataKey="average" name="Average" fill="#0f766e" />
          ) : null}
          {showMetrics === 'all' || showMetrics === 'highest' ? (
            <Bar dataKey="highest" name="Highest" fill="#dc2626" />
          ) : null}
          {showMetrics === 'all' || showMetrics === 'lowest' ? (
            <Bar dataKey="lowest" name="Lowest" fill="#16a34a" />
          ) : null}
        </BarChart>
      );
    }
  };

  return (
    <div className="chart-container">
      <div className="chart-header">
        <h3>📈 Month-to-Date Glucose Trends</h3>
        <div className="chart-controls">
          <div className="chart-control-group">
            <label>Chart Type:</label>
            <select value={chartType} onChange={(e) => setChartType(e.target.value)}>
              <option value="line">Line</option>
              <option value="area">Area</option>
              <option value="bar">Bar</option>
            </select>
          </div>
          <div className="chart-control-group">
            <label>Show:</label>
            <select value={showMetrics} onChange={(e) => setShowMetrics(e.target.value)}>
              <option value="average">Average Only</option>
              <option value="highest">Highest Only</option>
              <option value="lowest">Lowest Only</option>
              <option value="all">All Metrics</option>
            </select>
          </div>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        {renderChart()}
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
