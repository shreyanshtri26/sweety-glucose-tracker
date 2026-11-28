const app = require('./app');
const env = require('./config/env');
const { getRedisClient } = require('./config/redis');
const { startReminderWorker, stopReminderWorker } = require('./services/reminderQueue');

async function start() {
  if (env.redisUrl) {
    const redis = getRedisClient();
    if (redis) {
      await redis.connect().catch(() => {});
    }
  }

  await startReminderWorker();

  const server = app.listen(env.port, () => {
    console.log(`Sweety API listening on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    await stopReminderWorker();
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();
