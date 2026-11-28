import React, { useMemo, useState } from 'react';
import {
  Bar, BarChart, Cell, CartesianGrid, LabelList, Legend, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  AXIS_TICK, ChartTip, RANGE_OPTIONS, Segmented, ThresholdLegend,
  axisFormat, buildRows, thresholds,
} from './chartParts';

const SLOTS = [
  { key: 'Morning (fasting)', name: 'Morning', color: '#0d9488' },
  { key: 'After breakfast', name: 'Breakfast', color: '#f59e0b' },
  { key: 'After lunch', name: 'Lunch', color: '#3b82f6' },
  { key: 'After dinner', name: 'Dinner', color: '#8b5cf6' },
];

export default function SlotChart({ readings }) {
  const [view, setView] = useState('all');
  const [mode, setMode] = useState('trend');
  const [range, setRange] = useState('1M');

  const { daily, averages } = useMemo(() => {
    const { rows, inRange } = buildRows(readings, range);
    const sums = {};
    inRange.forEach((r) => {
      if (!sums[r.slot]) sums[r.slot] = { total: 0, n: 0 };
      sums[r.slot].total += r.value;
      sums[r.slot].n += 1;
    });
    return {
      daily: rows,
      averages: SLOTS.map((s) => ({
        ...s,
        average: sums[s.key] ? Math.round(sums[s.key].total / sums[s.key].n) : null,
      })),
    };
  }, [readings, range]);

  const active = SLOTS.filter((s) => view === 'all' || view === s.key);
  const margin = { top: 16, right: 16, left: 0, bottom: 4 };
  const yAxis = <YAxis domain={[40, 'auto']} tick={AXIS_TICK} tickLine={false} axisLine={false} width={36} />;

  return (
    <div className="chart-container">
      <div className="chart-header">
        <h3>Readings by Time Slot</h3>
        <div className="chart-controls">
          <Segmented label="Mode" value={mode} onChange={setMode} options={[['trend', 'Trend'], ['avg', 'Slot averages']]} />
          {mode === 'trend' && (
            <Segmented
              label="Slot"
              value={view}
              onChange={setView}
              options={[['all', 'All'], ...SLOTS.map((s) => [s.key, s.name])]}
            />
          )}
        </div>
      </div>
      <div className="range-bar">
        <Segmented label="Time range" value={range} onChange={setRange} options={RANGE_OPTIONS} />
        {['6M', '9M', '1Y'].includes(range) && <span className="muted-text">Weekly averages</span>}
        {['5Y', 'All'].includes(range) && <span className="muted-text">Monthly averages</span>}
      </div>

      {daily.length === 0 ? (
        <p className="empty-state">No readings in this period.</p>
      ) : (
        <>
          <dl className="chart-summary">
            {averages.map((s) => (
              <div key={s.key}>
                <dt>
                  <i style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: s.color, marginRight: 6 }} />
                  {s.name} avg
                </dt>
                <dd>
                  {s.average ?? '-'}
                  {s.average != null && <span className="muted-text"> mg/dl</span>}
                </dd>
              </div>
            ))}
          </dl>

          <ResponsiveContainer width="100%" height={370}>
            {mode === 'avg' ? (
              <BarChart data={averages} margin={margin}>
                <CartesianGrid stroke="#eef1f6" vertical={false} />
                <XAxis dataKey="name" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: '#e5e9f0' }} />
                {yAxis}
                <Tooltip content={<ChartTip />} cursor={{ fill: 'rgba(100,116,139,0.08)' }} />
                {thresholds}
                <Bar dataKey="average" name="Average" radius={[6, 6, 0, 0]} maxBarSize={64}>
                  {averages.map((s) => (
                    <Cell key={s.key} fill={s.color} />
                  ))}
                  <LabelList dataKey="average" position="top" style={{ fontSize: 12, fontWeight: 700, fill: '#334155' }} />
                </Bar>
              </BarChart>
            ) : (
              <LineChart key={range} data={daily} margin={margin}>
                <CartesianGrid stroke="#eef1f6" vertical={false} />
                <XAxis dataKey="date" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: '#e5e9f0' }} tickFormatter={axisFormat(range)} minTickGap={24} />
                {yAxis}
                <Tooltip content={<ChartTip />} cursor={{ stroke: '#cbd5e1' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                {thresholds}
                {active.map((s) => (
                  <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2.25} dot={daily.length > 45 ? false : { r: 3, strokeWidth: 0, fill: s.color }} activeDot={{ r: 6 }} connectNulls />
                ))}
              </LineChart>
            )}
          </ResponsiveContainer>
          <ThresholdLegend />
        </>
      )}
    </div>
  );
}
