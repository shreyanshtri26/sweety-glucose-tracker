export const VALID_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

export function getTodayDateString(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function validateReadingForm({ date, slot, value }, referenceDate = getTodayDateString()) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return 'Please enter a glucose value.';
  }

  const raw = String(value).trim();
  const num = Number(raw);
  if (!/^-?\d+$/.test(raw) || !Number.isInteger(num) || num < 40 || num > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  if (!date) {
    return 'Please enter a valid date.';
  }

  if (date > referenceDate) {
    return 'Date cannot be in the future.';
  }

  if (!VALID_SLOTS.includes(slot)) {
    return 'Please select a valid time slot.';
  }

  return null;
}
