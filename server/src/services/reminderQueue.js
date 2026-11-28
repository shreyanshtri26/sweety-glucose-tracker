const { Queue, Worker } = require('bullmq');
const env = require('../config/env');
const db = require('../config/db');
const { getRedisClient } = require('../config/redis');
const { getTodayDateString } = require('../utils/validation');

const QUEUE_NAME = 'daily-glucose-reminders';

let reminderQueue = null;
let reminderWorker = null;

async function processDailyReminders() {
  const today = getTodayDateString();
  const result = await db.query(
    `
      SELECT u.id, u.name, u.email, COUNT(r.id)::int AS reading_count
      FROM users u
      LEFT JOIN readings r
        ON r.user_id = u.id AND r.reading_date = $1
      WHERE u.role = 'patient'
      GROUP BY u.id
      HAVING COUNT(r.id) < 4
    `,
    [today]
  );

  for (const patient of result.rows) {
    const remaining = 4 - patient.reading_count;
    console.log(
      `[Reminder] ${patient.name} (${patient.email}) has ${patient.reading_count}/4 readings today (${today}). ${remaining} remaining.`
    );
  }

  return { date: today, remindedCount: result.rows.length };
}

async function startReminderWorker() {
  if (!env.redisUrl || !env.enableReminderWorker) {
    return null;
  }

  const connection = getRedisClient();
  if (!connection) return null;

  try {
    await connection.connect().catch(() => {});
    if (connection.status !== 'ready') return null;

    reminderQueue = new Queue(QUEUE_NAME, { connection });
    reminderWorker = new Worker(
      QUEUE_NAME,
      async () => processDailyReminders(),
      { connection }
    );

    reminderWorker.on('failed', (job, err) => {
      console.error(`Reminder job ${job?.id} failed:`, err.message);
    });

    // Schedule daily reminder check at 20:00 server time
    await reminderQueue.add(
      'check-incomplete-readings',
      {},
      {
        repeat: { pattern: '0 20 * * *' },
        removeOnComplete: true,
        removeOnFail: 10,
      }
    );

    return { queue: reminderQueue, worker: reminderWorker };
  } catch (err) {
    console.warn('BullMQ reminder worker disabled:', err.message);
    return null;
  }
}

async function stopReminderWorker() {
  if (reminderWorker) await reminderWorker.close();
  if (reminderQueue) await reminderQueue.close();
}

module.exports = {
  processDailyReminders,
  startReminderWorker,
  stopReminderWorker,
};
