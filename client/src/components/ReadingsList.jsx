import React, { useEffect, useMemo, useState } from 'react';
import { VALID_SLOTS } from '../utils/validation';

const PAGE_SIZE = 10;

function getGlucoseStatus(value) {
  if (value < 70) return { label: 'Low', class: 'glucose-low' };
  if (value > 180) return { label: 'High', class: 'glucose-high' };
  return { label: 'Normal', class: 'glucose-normal' };
}

const COLUMNS = [
  { key: 'date', label: 'Date' },
  { key: 'slot', label: 'Time Slot' },
  { key: 'value', label: 'Glucose (mg/dl)' },
  { key: 'status', label: 'Status' },
];

export default function ReadingsList({ readings, onEdit, onDelete }) {
  const [slotFilter, setSlotFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState({ key: 'date', dir: 'desc' });
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const rows = readings.filter((r) => {
      const status = getGlucoseStatus(r.value).label;
      if (slotFilter !== 'all' && r.slot !== slotFilter) return false;
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (from && r.date < from) return false;
      if (to && r.date > to) return false;
      return true;
    });
    const dir = sort.dir === 'asc' ? 1 : -1;
    const slotIdx = (s) => VALID_SLOTS.indexOf(s);
    return rows.sort((a, b) => {
      let diff;
      if (sort.key === 'value' || sort.key === 'status') diff = a.value - b.value;
      else if (sort.key === 'slot') diff = slotIdx(a.slot) - slotIdx(b.slot);
      else diff = a.date.localeCompare(b.date);
      // Tie-break by slot order so same-day readings stay chronological.
      if (diff === 0) diff = (slotIdx(a.slot) - slotIdx(b.slot)) * (sort.key === 'date' ? dir : 1);
      return diff * dir;
    });
  }, [readings, slotFilter, statusFilter, from, to, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);
  const current = Math.min(page, totalPages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const filtersActive =
    slotFilter !== 'all' || statusFilter !== 'all' || from || to;
  const resetFilters = () => {
    setSlotFilter('all');
    setStatusFilter('all');
    setFrom('');
    setTo('');
    setPage(1);
  };
  const withReset = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };
  const toggleSort = (key) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'date' || key === 'value' ? 'desc' : 'asc' }));
    setPage(1);
  };

  return (
    <section className="card">
      <div className="card-header-row">
        <h2>Recent Readings</h2>
        <span className="muted-text">
          {filtersActive ? `${filtered.length} of ${readings.length}` : readings.length} readings
        </span>
      </div>

      <div className="table-toolbar">
        <select aria-label="Filter by time slot" value={slotFilter} onChange={withReset(setSlotFilter)}>
          <option value="all">All slots</option>
          {VALID_SLOTS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select aria-label="Filter by status" value={statusFilter} onChange={withReset(setStatusFilter)}>
          <option value="all">All statuses</option>
          <option value="Low">Low</option>
          <option value="Normal">Normal</option>
          <option value="High">High</option>
        </select>
        <input type="date" aria-label="From date" value={from} max={to || undefined} onChange={withReset(setFrom)} />
        <input type="date" aria-label="To date" value={to} min={from || undefined} onChange={withReset(setTo)} />
        {filtersActive && (
          <button type="button" className="btn btn-small btn-secondary" onClick={resetFilters}>
            Clear
          </button>
        )}
      </div>

      {readings.length === 0 ? (
        <p className="empty-state">
          No readings logged yet. Add your first blood glucose reading above.
        </p>
      ) : filtered.length === 0 ? (
        <p className="empty-state">No readings match your filters.</p>
      ) : (
        <>
          <div className="table-wrap">
            <table className="readings-table">
              <thead>
                <tr>
                  {COLUMNS.map((c) => (
                    <th
                      key={c.key}
                      className="sortable"
                      aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                    >
                      <button type="button" onClick={() => toggleSort(c.key)}>
                        {c.label}
                        <span className="sort-icon" aria-hidden="true">
                          {sort.key === c.key ? (sort.dir === 'asc' ? '▲' : '▼') : '⇅'}
                        </span>
                      </button>
                    </th>
                  ))}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((reading) => {
                  const status = getGlucoseStatus(reading.value);
                  return (
                    <tr key={reading.id}>
                      <td>{reading.date}</td>
                      <td>
                        <span className="slot-badge">{reading.slot}</span>
                      </td>
                      <td>
                        <strong>{reading.value}</strong> mg/dl
                      </td>
                      <td>
                        <span className={`status-badge ${status.class}`}>{status.label}</span>
                      </td>
                      <td className="actions-cell">
                        <button
                          type="button"
                          className="btn btn-small btn-secondary"
                          onClick={() => onEdit(reading)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-small btn-danger"
                          onClick={() => onDelete(reading.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="pagination">
            <span className="muted-text">
              Showing {(current - 1) * PAGE_SIZE + 1}-{Math.min(current * PAGE_SIZE, filtered.length)} of{' '}
              {filtered.length}
            </span>
            <div className="pagination-controls">
              <button
                type="button"
                className="btn btn-small btn-secondary"
                disabled={current <= 1}
                onClick={() => setPage(current - 1)}
              >
                Previous
              </button>
              <span className="muted-text">
                Page {current} of {totalPages}
              </span>
              <button
                type="button"
                className="btn btn-small btn-secondary"
                disabled={current >= totalPages}
                onClick={() => setPage(current + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
