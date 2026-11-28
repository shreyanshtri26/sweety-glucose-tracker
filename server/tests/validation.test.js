const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  VALID_SLOTS,
  validateReadingInput,
  checkDailyConstraints,
} = require('../src/utils/validation');

describe('validateReadingInput', () => {
  const refDate = '2026-10-15';

  it('requires a glucose value', () => {
    const res = validateReadingInput(
      { date: '2026-10-15', slot: 'Morning (fasting)', value: '' },
      refDate
    );
    assert.equal(res.valid, false);
    assert.equal(res.message, 'Please enter a glucose value.');
  });

  it('rejects values below 40 or above 600 or non-integers', () => {
    for (const badVal of [39, 601, 110.5, 'abc', -10]) {
      const res = validateReadingInput(
        { date: '2026-10-15', slot: 'Morning (fasting)', value: badVal },
        refDate
      );
      assert.equal(res.valid, false);
      assert.equal(res.message, 'Value must be between 40 and 600 mg/dl.');
    }
  });

  it('accepts boundary whole numbers 40 and 600', () => {
    const low = validateReadingInput(
      { date: '2026-10-15', slot: 'Morning (fasting)', value: 40 },
      refDate
    );
    const high = validateReadingInput(
      { date: '2026-10-15', slot: 'After dinner', value: '600' },
      refDate
    );
    assert.equal(low.valid, true);
    assert.equal(low.parsedValue, 40);
    assert.equal(high.valid, true);
    assert.equal(high.parsedValue, 600);
  });

  it('rejects future dates', () => {
    const res = validateReadingInput(
      { date: '2026-10-16', slot: 'After lunch', value: 120 },
      refDate
    );
    assert.equal(res.valid, false);
    assert.equal(res.message, 'Date cannot be in the future.');
  });
});

describe('checkDailyConstraints', () => {
  it('blocks duplicate slot on the same date', () => {
    const res = checkDailyConstraints({
      existingReadingsForDate: [{ id: 1, slot: 'After lunch' }],
      slot: 'After lunch',
    });
    assert.equal(res.valid, false);
    assert.equal(res.message, 'You already have an After lunch reading for this date.');
  });

  it('allows updating the same reading without triggering duplicate slot error', () => {
    const res = checkDailyConstraints({
      existingReadingsForDate: [{ id: 1, slot: 'After lunch' }],
      slot: 'After lunch',
      readingIdToExclude: 1,
    });
    assert.equal(res.valid, true);
  });

  it('blocks more than 4 readings on the same date', () => {
    const fullDay = VALID_SLOTS.map((slot, idx) => ({ id: idx + 1, slot }));
    const res = checkDailyConstraints({
      existingReadingsForDate: fullDay,
      slot: 'Extra slot',
    });
    assert.equal(res.valid, false);
    assert.equal(res.message, 'You can add only 4 readings per day.');
  });
});
