const Redis = require('ioredis');
const env = require('./env');

let redisClient = null;
let redisAvailable = false;

function getRedisClient() {
  if (!env.redisUrl) return null;
  if (redisClient) return redisClient;

  redisClient = new Redis(env.redisUrl, {
    maxRetriesPerRequest: null,
    lazyConnect: true,
    retryStrategy(times) {
      if (times > 3) return null;
      return Math.min(times * 200, 1000);
    },
  });

  redisClient.on('ready', () => {
    redisAvailable = true;
  });

  redisClient.on('error', (err) => {
    redisAvailable = false;
    if (env.nodeEnv !== 'test') {
      console.warn('Redis unavailable (running without cache/queue):', err.message);
    }
  });

  return redisClient;
}

function isRedisReady() {
  return Boolean(redisClient && redisAvailable);
}

module.exports = {
  getRedisClient,
  isRedisReady,
};
