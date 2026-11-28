const express = require('express');
const db = require('../config/db');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { buildReportsForUser } = require('./reports');

const router = express.Router();

router.use(authenticateToken);
router.use(requireRole('doctor'));

// GET /api/doctor/patients
router.get('/patients', async (req, res, next) => {
  try {
    const result = await db.query(
      `
        SELECT u.id, u.name, u.email, dp.assigned_at,
          COUNT(r.id)::int AS total_readings
        FROM doctor_patients dp
        JOIN users u ON u.id = dp.patient_id
        LEFT JOIN readings r ON r.user_id = u.id
        WHERE dp.doctor_id = $1
        GROUP BY u.id, dp.assigned_at
        ORDER BY u.name ASC
      `,
      [req.user.id]
    );
    return res.json({ patients: result.rows });
  } catch (err) {
    return next(err);
  }
});

// GET /api/doctor/patients/:patientId/reports?date=YYYY-MM-DD
router.get('/patients/:patientId/reports', async (req, res, next) => {
  try {
    const patientId = Number(req.params.patientId);
    if (!Number.isInteger(patientId) || patientId <= 0) {
      return res.status(400).json({ error: 'Invalid patient ID.' });
    }

    const assignment = await db.query(
      `
        SELECT u.id, u.name, u.email
        FROM doctor_patients dp
        JOIN users u ON u.id = dp.patient_id
        WHERE dp.doctor_id = $1 AND dp.patient_id = $2
      `,
      [req.user.id, patientId]
    );

    if (assignment.rows.length === 0) {
      return res.status(403).json({ error: 'Patient is not assigned to your account.' });
    }

    const report = await buildReportsForUser(patientId, req.query.date);
    return res.json({
      patient: assignment.rows[0],
      report,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
