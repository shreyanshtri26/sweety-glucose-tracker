const express = require('express');
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { getReportDateRanges, computeSummaryStats } = require('../utils/reportUtils');
const { getCachedReport, setCachedReport } = require('../services/cacheService');

const router = express.Router();

async function buildReportsForUser(userId, selectedDateParam) {
  const ranges = getReportDateRanges(selectedDateParam);

  const cached = await getCachedReport(userId, ranges.selectedDate);
  if (cached) {
    return { ...cached, cached: true };
  }

  const slotOrderSql = `
    CASE slot
      WHEN 'Morning (fasting)' THEN 1
      WHEN 'After breakfast' THEN 2
      WHEN 'After lunch' THEN 3
      WHEN 'After dinner' THEN 4
      ELSE 5
    END
  `;

  const [dailyRes, mtdRes, monthlyRes] = await Promise.all([
    db.query(
      `
        SELECT id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS date, slot, value
        FROM readings
        WHERE user_id = $1 AND reading_date = $2
        ORDER BY ${slotOrderSql} ASC
      `,
      [userId, ranges.daily.startDate]
    ),
    db.query(
      `
        SELECT id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS date, slot, value
        FROM readings
        WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
        ORDER BY reading_date ASC, ${slotOrderSql} ASC
      `,
      [userId, ranges.monthToDate.startDate, ranges.monthToDate.endDate]
    ),
    db.query(
      `
        SELECT id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS date, slot, value
        FROM readings
        WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
        ORDER BY reading_date ASC, ${slotOrderSql} ASC
      `,
      [userId, ranges.monthly.startDate, ranges.monthly.endDate]
    ),
  ]);

  // Build daily averages series for the month-to-date chart
  const byDate = new Map();
  for (const row of mtdRes.rows) {
    if (!byDate.has(row.date)) byDate.set(row.date, []);
    byDate.get(row.date).push(row.value);
  }
  const chartData = Array.from(byDate.entries()).map(([date, values]) => {
    const stats = computeSummaryStats(values.map((v) => ({ value: v })));
    return {
      date,
      average: stats.average,
      highest: stats.highest,
      lowest: stats.lowest,
      count: stats.count,
    };
  });

  const payload = {
    selectedDate: ranges.selectedDate,
    daily: {
      range: ranges.daily,
      ...computeSummaryStats(dailyRes.rows),
      readings: dailyRes.rows,
    },
    monthToDate: {
      range: ranges.monthToDate,
      ...computeSummaryStats(mtdRes.rows),
      readings: mtdRes.rows,
    },
    monthly: {
      range: ranges.monthly,
      ...computeSummaryStats(monthlyRes.rows),
    },
    chartData,
  };

  await setCachedReport(userId, ranges.selectedDate, payload);
  return { ...payload, cached: false };
}

router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const report = await buildReportsForUser(req.user.id, req.query.date);
    return res.json(report);
  } catch (err) {
    return next(err);
  }
});

module.exports = {
  router,
  buildReportsForUser,
};
