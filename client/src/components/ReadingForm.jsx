import React, { useEffect, useState, useMemo } from 'react';
import { VALID_SLOTS, getTodayDateString, validateReadingForm } from '../utils/validation';

export default function ReadingForm({ onSubmit, editingReading, onCancelEdit, existingReadings = [] }) {
  const [date, setDate] = useState(getTodayDateString());
  const [slot, setSlot] = useState(VALID_SLOTS[0]);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Get taken slots for the selected date
  const takenSlots = useMemo(() => {
    return existingReadings
      .filter(r => r.date === date && (!editingReading || r.id !== editingReading.id))
      .map(r => r.slot);
  }, [date, existingReadings, editingReading]);

  // Find next available slot
  const nextAvailableSlot = useMemo(() => {
    if (editingReading) return editingReading.slot;
    return VALID_SLOTS.find(s => !takenSlots.includes(s)) || VALID_SLOTS[0];
  }, [takenSlots, editingReading]);

  useEffect(() => {
    if (editingReading) {
      setDate(editingReading.date);
      setSlot(editingReading.slot);
      setValue(String(editingReading.value));
      setError('');
    } else {
      setDate(getTodayDateString());
      setSlot(nextAvailableSlot);
      setValue('');
      setError('');
    }
  }, [editingReading, nextAvailableSlot]);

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
      await onSubmit({
        date,
        slot,
        value: Number(String(value).trim()),
      });
      if (!editingReading) {
        setValue('');
      }
    } catch (err) {
      setError(err.message || 'Could not save reading.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card">
      <div className="card-header-row">
        <h2>{editingReading ? '✏️ Edit Reading' : '➕ Add Glucose Reading'}</h2>
        {!editingReading && date === getTodayDateString() && (
          <span className="slot-progress">
            {takenSlots.length}/4 slots filled today
          </span>
        )}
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
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="reading-slot">
              Time Slot
              {!editingReading && takenSlots.length > 0 && (
                <span className="slot-hint"> ({4 - takenSlots.length} remaining)</span>
              )}
            </label>
            <select
              id="reading-slot"
              value={slot}
              onChange={(e) => setSlot(e.target.value)}
              disabled={editingReading}
              className={editingReading ? 'slot-select-disabled' : ''}
            >
              {VALID_SLOTS.map((s) => {
                const isTaken = takenSlots.includes(s);
                const isEditingThis = editingReading && editingReading.slot === s;
                return (
                  <option
                    key={s}
                    value={s}
                    disabled={isTaken && !isEditingThis}
                  >
                    {s}
                    {isTaken && !isEditingThis && ' ✓'}
                    {isEditingThis && ' (editing)'}
                  </option>
                );
              })}
            </select>
            {!editingReading && takenSlots.length >= 4 && (
              <p className="slot-warning">All 4 slots for this date are taken. Edit an existing reading instead.</p>
            )}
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
            <span className="field-hint">Valid range: 40-600 mg/dl</span>
          </div>
        </div>

        {error && (
          <p className="error-banner" role="alert">
            {error}
          </p>
        )}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting
              ? 'Saving...'
              : editingReading
                ? 'Update Reading'
                : 'Add Reading'}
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
