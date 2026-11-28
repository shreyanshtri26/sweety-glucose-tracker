import React, { useMemo, useState } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  AXIS_TICK, ChartTip, RANGE_OPTIONS, Segmented, ThresholdLegend,
  axisFormat, buildRows, thresholds,
} from './chartParts';

const SERIES = [
  { key: 'average', name: 'Average', color: '#0d9488' },
  { key: 'highest', name: 'Highest', color: '#e11d48' },
  { key: 'lowest', name: 'Lowest', color: '#3b82f6' },
];

export default function MonthlyChart({ readings }) {
  const [chartType, setChartType] = useState('area');
  const [show, setShow] = useState('average');
  const [range, setRange] = useState('1M');

  const { rows, inRange } = useMemo(() => buildRows(readings, range), [readings, range]);

  const active = SERIES.filter((s) => show === 'all' || show === s.key);
  const vals = inRange.map((r) => r.value);
  const summary = vals.length
    ? [
        ['Average', Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)],
        ['Peak', Math.max(...vals)],
        ['Lowest', Math.min(...vals)],
        ['Days logged', new Set(inRange.map((r) => r.date)).size],
      ]
    : [];

  const common = (
    <>
      <CartesianGrid stroke="#eef1f6" vertical={false} />
      <XAxis dataKey="date" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: '#e5e9f0' }} tickFormatter={axisFormat(range)} minTickGap={24} />
      <YAxis domain={[40, 'auto']} tick={AXIS_TICK} tickLine={false} axisLine={false} width={36} />
      <Tooltip content={<ChartTip />} cursor={{ stroke: '#cbd5e1' }} />
      {active.length > 1 && <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />}
      {thresholds}
    </>
  );
  const margin = { top: 10, right: 16, left: 0, bottom: 4 };

  let chart;
  if (chartType === 'bar') {
    chart = (
      <BarChart key={range} data={rows} margin={margin}>
        {common}
        {active.map((s) => (
          <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={22} />
        ))}
      </BarChart>
    );
  } else if (chartType === 'line') {
    chart = (
      <LineChart key={range} data={rows} margin={margin}>
        {common}
        {active.map((s) => (
          <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2.5} dot={rows.length > 45 ? false : { r: 3, strokeWidth: 0, fill: s.color }} activeDot={{ r: 6 }} />
        ))}
      </LineChart>
    );
  } else {
    chart = (
      <AreaChart key={range} data={rows} margin={margin}>
        <defs>
          {SERIES.map((s) => (
            <linearGradient key={s.key} id={`g-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={s.color} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>
        {common}
        {active.map((s) => (
          <Area key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2.5} fill={`url(#g-${s.key})`} activeDot={{ r: 6 }} />
        ))}
      </AreaChart>
    );
  }

  return (
    <div className="chart-container">
      <div className="chart-header">
        <h3>Glucose Trends</h3>
        <div className="chart-controls">
          <Segmented label="Chart type" value={chartType} onChange={setChartType} options={[['area', 'Area'], ['line', 'Line'], ['bar', 'Bar']]} />
          <Segmented label="Metric" value={show} onChange={setShow} options={[['average', 'Average'], ['highest', 'Highest'], ['lowest', 'Lowest'], ['all', 'All']]} />
        </div>
      </div>
      <div className="range-bar">
        <Segmented label="Time range" value={range} onChange={setRange} options={RANGE_OPTIONS} />
        {['6M', '9M', '1Y'].includes(range) && <span className="muted-text">Weekly averages</span>}
        {['5Y', 'All'].includes(range) && <span className="muted-text">Monthly averages</span>}
      </div>
      {rows.length === 0 ? (
        <p className="empty-state">No readings in this period.</p>
      ) : (
        <>
          <dl className="chart-summary">
            {summary.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <ResponsiveContainer width="100%" height={350}>{chart}</ResponsiveContainer>
          <ThresholdLegend />
        </>
      )}
    </div>
  );
}
