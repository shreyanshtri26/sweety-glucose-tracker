import React from 'react';
import { ReferenceArea, ReferenceLine } from 'recharts';
import { getTodayDateString } from '../utils/validation';

export const LOW = 70;
export const HIGH = 180;
export const AXIS_TICK = { fontSize: 11, fill: '#64748b' };
export const shortDate = (d) => String(d).slice(5);

// Shaded normal range plus dashed low/high lines, shared by every chart.
export const thresholds = [
  <ReferenceArea key="band" y1={LOW} y2={HIGH} fill="#0d9488" fillOpacity={0.06} ifOverflow="extendDomain" />,
  <ReferenceLine key="lo" y={LOW} stroke="#d97706" strokeDasharray="4 4" strokeOpacity={0.7} />,
  <ReferenceLine key="hi" y={HIGH} stroke="#dc2626" strokeDasharray="4 4" strokeOpacity={0.7} />,
];

export function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const rows = payload.filter((p) => p.value != null);
  return (
    <div className="chart-tip">
      <div className="chart-tip-title">{label}</div>
      {rows.map((p) => (
        <div className="chart-tip-row" key={p.dataKey}>
          <span>
            <i style={{ background: p.color || p.stroke }} />
            {p.name}
          </span>
          <strong>{p.value} mg/dl</strong>
        </div>
      ))}
    </div>
  );
}

export function Segmented({ value, onChange, options, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function ThresholdLegend() {
  return (
    <div className="chart-legend">
      <span className="legend-item">
        <span className="legend-dot" style={{ background: '#d97706' }} />
        Low below {LOW} mg/dl
      </span>
      <span className="legend-item">
        <span className="legend-dot" style={{ background: '#dc2626' }} />
        High above {HIGH} mg/dl
      </span>
      <span className="legend-item">
        <span className="legend-dot" style={{ background: '#0d9488', opacity: 0.4, height: 10 }} />
        Target range
      </span>
    </div>
  );
}

// ---- Stock-style time ranges ----
export const RANGES = [
  ['7D', 7], ['1M', 30], ['3M', 91], ['6M', 182], ['9M', 274], ['1Y', 365], ['5Y', 1826], ['All', null],
];
export const RANGE_OPTIONS = RANGES.map(([k]) => [k, k]);

const isoToday = () => getTodayDateString();
const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// Daily points for short ranges, weekly for 6M-1Y, monthly for longer, so charts stay readable.
function bucketOf(range) {
  if (['7D', '1M', '3M'].includes(range)) return 'day';
  if (['6M', '9M', '1Y'].includes(range)) return 'week';
  return 'month';
}

function bucketKey(date, mode) {
  if (mode === 'day') return date;
  if (mode === 'month') return date.slice(0, 7);
  const d = new Date(`${date}T00:00:00Z`);
  return addDays(date, -((d.getUTCDay() + 6) % 7)); // Monday of that week
}

export const axisFormat = (range) => (range === '1Y' || range === '5Y' || range === 'All'
  ? (d) => String(d).slice(2)
  : shortDate);

// Filters readings to the range ending today and aggregates them into chart rows:
// { date, average, highest, lowest, [slot]: average for that slot }.
export function buildRows(readings, range) {
  const days = RANGES.find(([k]) => k === range)?.[1];
  const from = days ? addDays(isoToday(), -days + 1) : '';
  const inRange = (readings || []).filter((r) => !from || r.date >= from);
  const mode = bucketOf(range);
  const groups = {};
  inRange.forEach((r) => {
    const k = bucketKey(r.date, mode);
    (groups[k] ||= []).push(r);
  });
  const avg = (a) => Math.round(a.reduce((t, x) => t + x, 0) / a.length);
  const rows = Object.keys(groups).sort().map((k) => {
    const g = groups[k];
    const vals = g.map((r) => r.value);
    const row = { date: k, average: avg(vals), highest: Math.max(...vals), lowest: Math.min(...vals) };
    const bySlot = {};
    g.forEach((r) => (bySlot[r.slot] ||= []).push(r.value));
    Object.entries(bySlot).forEach(([slot, v]) => { row[slot] = avg(v); });
    return row;
  });
  return { rows, inRange };
}
