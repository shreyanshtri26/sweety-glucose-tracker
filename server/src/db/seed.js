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

  // Generate 15 patients
  const patientNames = [
    'Aarav Sharma', 'Meera Nair', 'Rahul Kapoor', 'Priya Singh', 'Arjun Patel',
    'Kavita Reddy', 'Vikram Joshi', 'Sneha Gupta', 'Rajesh Kumar', 'Anita Desai',
    'Suresh Menon', 'Lakshmi Iyer', 'Deepak Verma', 'Rebecca Fernandes', 'Mohammed Khan'
  ];

  const patients = [];
  for (let i = 0; i < patientNames.length; i++) {
    const patientRes = await db.query(
      `
        INSERT INTO users (name, email, password_hash, role)
        VALUES ($1, $2, $3, 'patient')
        ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
        RETURNING id, name, email, role
      `,
      [patientNames[i], `patient${i + 1}@sweety.app`, passwordHash]
    );
    patients.push(patientRes.rows[0]);
  }

  // Generate 5 doctors
  const doctorNames = [
    'Dr. Priya Verma', 'Dr. Rajesh Gupta', 'Dr. Anjali Sharma', 'Dr. Vikram Malhotra', 'Dr. Sunita Rao'
  ];

  const doctors = [];
  for (let i = 0; i < doctorNames.length; i++) {
    const doctorRes = await db.query(
      `
        INSERT INTO users (name, email, password_hash, role)
        VALUES ($1, $2, $3, 'doctor')
        ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
        RETURNING id, name, email, role
      `,
      [doctorNames[i], `doctor${i + 1}@sweety.app`, passwordHash]
    );
    doctors.push(doctorRes.rows[0]);
  }

  // Assign patients to doctors (3 patients per doctor, evenly distributed)
  for (let i = 0; i < patients.length; i++) {
    const doctorIndex = i % doctors.length;
    await db.query(
      `
        INSERT INTO doctor_patients (doctor_id, patient_id)
        VALUES ($1, $2)
        ON CONFLICT (doctor_id, patient_id) DO NOTHING
      `,
      [doctors[doctorIndex].id, patients[i].id]
    );
  }

  // Clear existing readings for all patients to keep seed idempotent
  const patientIds = patients.map(p => p.id);
  await db.query('DELETE FROM readings WHERE user_id = ANY($1)', [patientIds]);

  // Generate sample readings for the past 45 days
  const today = new Date();
  const sampleOffsets = [
    { slot: VALID_SLOTS[0], base: 98, spread: 18 },
    { slot: VALID_SLOTS[1], base: 142, spread: 30 },
    { slot: VALID_SLOTS[2], base: 136, spread: 28 },
    { slot: VALID_SLOTS[3], base: 128, spread: 25 },
  ];

  const rows = [];
  for (let p = 0; p < patients.length; p++) {
    const patient = patients[p];
    // Vary reading patterns per patient
    const readingPattern = p % 3; // 0: regular, 1: sporadic, 2: frequent highs

    for (let daysAgo = 0; daysAgo < 45; daysAgo += 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - daysAgo);
      const dateStr = formatDate(d);

      let slotsCount;
      if (readingPattern === 0) {
        // Regular: mostly 4 readings, some 3
        slotsCount = daysAgo === 0 ? 2 : daysAgo % 5 === 0 ? 3 : 4;
      } else if (readingPattern === 1) {
        // Sporadic: 1-3 readings
        slotsCount = daysAgo === 0 ? 1 : Math.floor(Math.random() * 3) + 1;
      } else {
        // Frequent highs: always 4 readings with higher values
        slotsCount = 4;
      }

      for (let s = 0; s < slotsCount; s += 1) {
        const cfg = sampleOffsets[s];
        let base = cfg.base;

        // Adjust base for different patterns
        if (readingPattern === 2) {
          base += 30; // Higher glucose levels
        } else if (readingPattern === 1 && daysAgo % 3 === 0) {
          base -= 20; // Some low readings
        }

        const delta = ((daysAgo * 7 + s * 13 + p * 5) % cfg.spread) - Math.floor(cfg.spread / 2);
        const val = Math.min(600, Math.max(40, base + delta));
        rows.push([patient.id, dateStr, cfg.slot, val]);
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

  console.log(`Seeded ${patients.length} patients and ${doctors.length} doctors.`);
  console.log(`Seeded ${rows.length} sample readings across all patients.`);
  console.log('\n--- Demo Accounts ---');
  console.log('Patient Login: patient1@sweety.app / Sweety123!');
  console.log('Doctor Login:  doctor1@sweety.app / Sweety123!');
  console.log('\nAll accounts use password: Sweety123!');
  console.log('Patient accounts: patient1@sweety.app through patient15@sweety.app');
  console.log('Doctor accounts:  doctor1@sweety.app through doctor5@sweety.app');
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
