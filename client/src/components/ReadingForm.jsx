import React, { useEffect, useState } from 'react';
import { VALID_SLOTS, getTodayDateString, validateReadingForm } from '../utils/validation';

export default function ReadingForm({ onSubmit, editingReading, onCancelEdit }) {
  const [date, setDate] = useState(getTodayDateString());
  const [slot, setSlot] = useState(VALID_SLOTS[0]);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingReading) {
      setDate(editingReading.date);
      setSlot(editingReading.slot);
      setValue(String(editingReading.value));
      setError('');
    } else {
      setDate(getTodayDateString());
      setSlot(VALID_SLOTS[0]);
      setValue('');
      setError('');
    }
  }, [editingReading]);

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
      <h2>{editingReading ? 'Edit Reading' : 'Add Glucose Reading'}</h2>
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
            <label htmlFor="reading-slot">Time Slot</label>
            <select
              id="reading-slot"
              value={slot}
              onChange={(e) => setSlot(e.target.value)}
            >
              {VALID_SLOTS.map((s) => (
                <option key={s} value={s}>
                  {s}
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
            />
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
