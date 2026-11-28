const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { getReportDateRanges, computeSummaryStats } = require('../src/utils/reportUtils');

describe('getReportDateRanges', () => {
  it('computes daily, month-to-date, and previous month ranges for 15 Oct 2026', () => {
    const ranges = getReportDateRanges('2026-10-15');
    assert.deepEqual(ranges.daily, { startDate: '2026-10-15', endDate: '2026-10-15' });
    assert.deepEqual(ranges.monthToDate, { startDate: '2026-10-01', endDate: '2026-10-15' });
    assert.deepEqual(ranges.monthly, { startDate: '2026-09-01', endDate: '2026-09-30' });
  });

  it('handles January rollover to December of previous year', () => {
    const ranges = getReportDateRanges('2026-01-10');
    assert.deepEqual(ranges.monthly, { startDate: '2025-12-01', endDate: '2025-12-31' });
  });
});

describe('computeSummaryStats', () => {
  it('returns null stats and count 0 for empty readings', () => {
    assert.deepEqual(computeSummaryStats([]), {
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    });
  });

  it('computes highest, lowest, count, and average rounded to 1 decimal', () => {
    const stats = computeSummaryStats([{ value: 100 }, { value: 145 }, { value: 121 }]);
    assert.deepEqual(stats, {
      count: 3,
      highest: 145,
      lowest: 100,
      average: 122,
    });

    const statsDecimal = computeSummaryStats([{ value: 100 }, { value: 101 }, { value: 101 }]);
    assert.equal(statsDecimal.average, 100.7);
  });
});
