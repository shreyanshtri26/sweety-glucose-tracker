import React, { useEffect, useMemo, useRef, useState } from 'react';
import { VALID_SLOTS, getTodayDateString, validateReadingForm } from '../utils/validation';

function statusOf(v) {
  if (v < 70) return 'low';
  if (v > 180) return 'high';
  return 'normal';
}

export default function ReadingForm({ onSubmit, editingReading, onCancelEdit, existingReadings = [] }) {
  const [date, setDate] = useState(getTodayDateString());
  const [slot, setSlot] = useState(VALID_SLOTS[0]);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const slotPicked = useRef(false); // true once the user (or an edit) chose the slot explicitly

  // Readings already logged for the chosen date, keyed by slot.
  const bySlot = useMemo(() => {
    const map = {};
    existingReadings.forEach((r) => {
      if (r.date === date) map[r.slot] = r;
    });
    return map;
  }, [date, existingReadings]);

  const target = bySlot[slot] || null; // existing reading for this date + slot (saving updates it)
  const filled = Object.keys(bySlot).length;

  // Entering edit mode from the table jumps the form to that reading.
  useEffect(() => {
    if (!editingReading) return;
    slotPicked.current = true;
    setDate(editingReading.date);
    setSlot(editingReading.slot);
    setError('');
  }, [editingReading]);

  // Unless the user chose a slot, follow the first free one for this date.
  useEffect(() => {
    if (slotPicked.current) return;
    setSlot(VALID_SLOTS.find((s) => !bySlot[s]) || VALID_SLOTS[0]);
  }, [bySlot]);

  // Always show the stored value for an existing date + slot; blank otherwise.
  const prefillKey = target ? `${target.id}:${target.value}` : `new:${date}:${slot}`;
  useEffect(() => {
    setValue(target ? String(target.value) : '');
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefillKey]);

  const handleDateChange = (e) => {
    slotPicked.current = false;
    setDate(e.target.value);
  };

  const handleSlotChange = (next) => {
    slotPicked.current = true;
    setSlot(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validateReadingForm({ date, slot, value });
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await onSubmit({ date, slot, value: Number(String(value).trim()) }, target);
    } catch (err) {
      setError(err.message || 'Could not save reading.');
    } finally {
      setSubmitting(false);
    }
  };

  const updating = Boolean(target);

  return (
    <section className="card">
      <div className="card-header-row">
        <h2>{editingReading ? 'Edit Reading' : 'Add Glucose Reading'}</h2>
        <span className="slot-progress">
          {filled}/4 slots filled for {date === getTodayDateString() ? 'today' : date}
        </span>
      </div>

      <form onSubmit={handleSubmit} noValidate className="reading-form">
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="reading-date">Date</label>
            <input
              id="reading-date"
              type="date"
              value={date}
              max={getTodayDateString()}
              onChange={handleDateChange}
            />
          </div>

          <div className="form-field">
            <label htmlFor="reading-slot">Time Slot</label>
            <select id="reading-slot" value={slot} onChange={(e) => handleSlotChange(e.target.value)}>
              {VALID_SLOTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                  {bySlot[s] ? ` - logged: ${bySlot[s].value} mg/dl` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="reading-value">Glucose (mg/dl)</label>
            <input
              id="reading-value"
              type="number"
              inputMode="numeric"
              placeholder="e.g. 115"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              min="40"
              max="600"
            />
            <span className="field-hint">
              {updating
                ? `Existing reading loaded. Saving will replace ${target.value} mg/dl.`
                : 'Valid range: 40-600 mg/dl'}
            </span>
          </div>
        </div>

        <div className="slot-strip">
          {VALID_SLOTS.map((s) => {
            const r = bySlot[s];
            return (
              <button
                type="button"
                key={s}
                className={`slot-chip${s === slot ? ' is-active' : ''}${r ? ` has-value ${statusOf(r.value)}` : ''}`}
                onClick={() => handleSlotChange(s)}
              >
                <span className="slot-chip-name">{s}</span>
                <span className="slot-chip-value">{r ? `${r.value} mg/dl` : 'Not logged'}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <p className="error-banner" role="alert">
            {error}
          </p>
        )}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : updating ? 'Update Reading' : 'Add Reading'}
          </button>
          {editingReading && (
            <button type="button" className="btn btn-secondary" onClick={onCancelEdit}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
