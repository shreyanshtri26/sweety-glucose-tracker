const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { initDatabase } = require('./init');
const { VALID_SLOTS } = require('../utils/validation');

function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function seed() {
  await initDatabase();

  const passwordHash = await bcrypt.hash('Sweety123!', 10);

  // Upsert demo patient
  const patientRes = await db.query(
    `
      INSERT INTO users (name, email, password_hash, role)
      VALUES ($1, $2, $3, 'patient')
      ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
      RETURNING id, name, email, role
    `,
    ['Aarav Sharma', 'demo@sweety.app', passwordHash]
  );
  const patient = patientRes.rows[0];

  // Upsert second demo patient
  const patient2Res = await db.query(
    `
      INSERT INTO users (name, email, password_hash, role)
      VALUES ($1, $2, $3, 'patient')
      ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
      RETURNING id, name, email, role
    `,
    ['Meera Nair', 'meera@sweety.app', passwordHash]
  );
  const patient2 = patient2Res.rows[0];

  // Upsert demo doctor
  const doctorRes = await db.query(
    `
      INSERT INTO users (name, email, password_hash, role)
      VALUES ($1, $2, $3, 'doctor')
      ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
      RETURNING id, name, email, role
    `,
    ['Dr. Priya Verma', 'doctor@sweety.app', passwordHash]
  );
  const doctor = doctorRes.rows[0];

  // Assign both patients to the demo doctor
  await db.query(
    `
      INSERT INTO doctor_patients (doctor_id, patient_id)
      VALUES ($1, $2), ($1, $3)
      ON CONFLICT (doctor_id, patient_id) DO NOTHING
    `,
    [doctor.id, patient.id, patient2.id]
  );

  // Clear existing readings for demo users to keep seed idempotent
  await db.query('DELETE FROM readings WHERE user_id IN ($1, $2)', [patient.id, patient2.id]);

  // Generate sample readings for the past 45 days (covers current month + previous month)
  const today = new Date();
  const sampleOffsets = [
    { slot: VALID_SLOTS[0], base: 98, spread: 18 },
    { slot: VALID_SLOTS[1], base: 142, spread: 30 },
    { slot: VALID_SLOTS[2], base: 136, spread: 28 },
    { slot: VALID_SLOTS[3], base: 128, spread: 25 },
  ];

  const rows = [];
  for (let daysAgo = 0; daysAgo < 45; daysAgo += 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - daysAgo);
    const dateStr = formatDate(d);

    // For today, add 2 readings so user can test adding 2 more
    const slotsCount = daysAgo === 0 ? 2 : daysAgo % 5 === 0 ? 3 : 4;
    for (let s = 0; s < slotsCount; s += 1) {
      const cfg = sampleOffsets[s];
      const delta = ((daysAgo * 7 + s * 13) % cfg.spread) - Math.floor(cfg.spread / 2);
      const val = Math.min(600, Math.max(40, cfg.base + delta));
      rows.push([patient.id, dateStr, cfg.slot, val]);

      if (daysAgo % 2 === 0 && s < 3) {
        rows.push([patient2.id, dateStr, cfg.slot, Math.min(600, val + 14)]);
      }
    }
  }

  for (const [userId, readingDate, slot, value] of rows) {
    await db.query(
      `
        INSERT INTO readings (user_id, reading_date, slot, value)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (user_id, reading_date, slot) DO NOTHING
      `,
      [userId, readingDate, slot, value]
    );
  }

  console.log(`Seeded ${rows.length} sample readings.`);
  console.log('Demo Patient: demo@sweety.app / Sweety123!');
  console.log('Demo Doctor:  doctor@sweety.app / Sweety123!');
}

if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seed };
