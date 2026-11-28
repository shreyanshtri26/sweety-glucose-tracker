const VALID_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

function getTodayDateString(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return (
    parsed.getUTCFullYear() === y &&
    parsed.getUTCMonth() === m - 1 &&
    parsed.getUTCDate() === d
  );
}

function validateReadingInput({ date, slot, value }, referenceDate = getTodayDateString()) {
  const errors = {};

  if (!date || !isValidDateString(date)) {
    errors.date = 'Please enter a valid date.';
  } else if (date > referenceDate) {
    errors.date = 'Date cannot be in the future.';
  }

  if (!slot || !VALID_SLOTS.includes(slot)) {
    errors.slot = 'Please select a valid time slot.';
  }

  if (value === undefined || value === null || String(value).trim() === '') {
    errors.value = 'Please enter a glucose value.';
  } else {
    const rawStr = String(value).trim();
    const numeric = Number(rawStr);
    const isWholeNumber = /^-?\d+$/.test(rawStr) && Number.isInteger(numeric);
    if (!isWholeNumber || numeric < 40 || numeric > 600) {
      errors.value = 'Value must be between 40 and 600 mg/dl.';
    }
  }

  const firstMessage = errors.value || errors.date || errors.slot || null;
  return {
    valid: Object.keys(errors).length === 0,
    errors,
    message: firstMessage,
    parsedValue: errors.value ? null : Number(String(value).trim()),
  };
}

function checkDailyConstraints({ existingReadingsForDate, slot, readingIdToExclude = null }) {
  const filtered = existingReadingsForDate.filter(
    (r) => readingIdToExclude == null || Number(r.id) !== Number(readingIdToExclude)
  );

  if (filtered.some((r) => r.slot === slot)) {
    return {
      valid: false,
      message: `You already have an ${slot} reading for this date.`,
    };
  }

  if (filtered.length >= 4) {
    return {
      valid: false,
      message: 'You can add only 4 readings per day.',
    };
  }

  return { valid: true, message: null };
}

module.exports = {
  VALID_SLOTS,
  getTodayDateString,
  isValidDateString,
  validateReadingInput,
  checkDailyConstraints,
};
