const express = require('express');
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { validateReadingInput, checkDailyConstraints } = require('../utils/validation');
const { invalidateUserReportCache } = require('../services/cacheService');

const router = express.Router();

router.use(authenticateToken);

// GET /api/readings?page=1&limit=20&date=YYYY-MM-DD
router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const offset = (page - 1) * limit;
    const dateFilter = req.query.date ? String(req.query.date).trim() : null;

    const whereClause = dateFilter
      ? 'WHERE user_id = $1 AND reading_date = $2'
      : 'WHERE user_id = $1';
    const countParams = dateFilter ? [req.user.id, dateFilter] : [req.user.id];

    const countResult = await db.query(
      `SELECT COUNT(*)::int AS total FROM readings ${whereClause}`,
      countParams
    );
    const total = countResult.rows[0].total;

    const listParams = dateFilter
      ? [req.user.id, dateFilter, limit, offset]
      : [req.user.id, limit, offset];
    const limitParamIdx = dateFilter ? '$3' : '$2';
    const offsetParamIdx = dateFilter ? '$4' : '$3';

    const rowsResult = await db.query(
      `
        SELECT
          id,
          user_id,
          TO_CHAR(reading_date, 'YYYY-MM-DD') AS date,
          slot,
          value,
          created_at,
          updated_at
        FROM readings
        ${whereClause}
        ORDER BY reading_date DESC,
          CASE slot
            WHEN 'Morning (fasting)' THEN 1
            WHEN 'After breakfast' THEN 2
            WHEN 'After lunch' THEN 3
            WHEN 'After dinner' THEN 4
            ELSE 5
          END ASC
        LIMIT ${limitParamIdx} OFFSET ${offsetParamIdx}
      `,
      listParams
    );

    return res.json({
      readings: rowsResult.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/readings
router.post('/', async (req, res, next) => {
  try {
    const { date, slot, value } = req.body || {};
    const validation = validateReadingInput({ date, slot, value });
    if (!validation.valid) {
      return res.status(400).json({ error: validation.message, errors: validation.errors });
    }

    const existingForDate = await db.query(
      `
        SELECT id, slot
        FROM readings
        WHERE user_id = $1 AND reading_date = $2
      `,
      [req.user.id, date]
    );

    const constraintCheck = checkDailyConstraints({
      existingReadingsForDate: existingForDate.rows,
      slot,
    });
    if (!constraintCheck.valid) {
      return res.status(400).json({ error: constraintCheck.message });
    }

    const insertResult = await db.query(
      `
        INSERT INTO readings (user_id, reading_date, slot, value)
        VALUES ($1, $2, $3, $4)
        RETURNING
          id,
          user_id,
          TO_CHAR(reading_date, 'YYYY-MM-DD') AS date,
          slot,
          value,
          created_at,
          updated_at
      `,
      [req.user.id, date, slot, validation.parsedValue]
    );

    await invalidateUserReportCache(req.user.id);
    return res.status(201).json({ reading: insertResult.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      const slotName = req.body?.slot || 'selected';
      return res.status(400).json({
        error: `You already have an ${slotName} reading for this date.`,
      });
    }
    return next(err);
  }
});

// PUT /api/readings/:id
router.put('/:id', async (req, res, next) => {
  try {
    const readingId = Number(req.params.id);
    if (!Number.isInteger(readingId) || readingId <= 0) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const existingReading = await db.query(
      `
        SELECT id, user_id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS date, slot, value
        FROM readings
        WHERE id = $1 AND user_id = $2
      `,
      [readingId, req.user.id]
    );

    if (existingReading.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    const { date, slot, value } = req.body || {};
    const validation = validateReadingInput({ date, slot, value });
    if (!validation.valid) {
      return res.status(400).json({ error: validation.message, errors: validation.errors });
    }

    const existingForDate = await db.query(
      `
        SELECT id, slot
        FROM readings
        WHERE user_id = $1 AND reading_date = $2
      `,
      [req.user.id, date]
    );

    const constraintCheck = checkDailyConstraints({
      existingReadingsForDate: existingForDate.rows,
      slot,
      readingIdToExclude: readingId,
    });
    if (!constraintCheck.valid) {
      return res.status(400).json({ error: constraintCheck.message });
    }

    const updateResult = await db.query(
      `
        UPDATE readings
        SET reading_date = $1, slot = $2, value = $3, updated_at = NOW()
        WHERE id = $4 AND user_id = $5
        RETURNING
          id,
          user_id,
          TO_CHAR(reading_date, 'YYYY-MM-DD') AS date,
          slot,
          value,
          created_at,
          updated_at
      `,
      [date, slot, validation.parsedValue, readingId, req.user.id]
    );

    await invalidateUserReportCache(req.user.id);
    return res.json({ reading: updateResult.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      const slotName = req.body?.slot || 'selected';
      return res.status(400).json({
        error: `You already have an ${slotName} reading for this date.`,
      });
    }
    return next(err);
  }
});

// DELETE /api/readings/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const readingId = Number(req.params.id);
    if (!Number.isInteger(readingId) || readingId <= 0) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const deleteResult = await db.query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
      [readingId, req.user.id]
    );

    if (deleteResult.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    await invalidateUserReportCache(req.user.id);
    return res.json({ message: 'Reading deleted.', id: readingId });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
