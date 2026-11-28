const { getRedisClient, isRedisReady } = require('../config/redis');

const CACHE_TTL_SECONDS = 300; // 5 minutes

function buildReportCacheKey(userId, selectedDate) {
  return `sweety:reports:${userId}:${selectedDate}`;
}

async function getCachedReport(userId, selectedDate) {
  if (!isRedisReady()) return null;
  try {
    const client = getRedisClient();
    const raw = await client.get(buildReportCacheKey(userId, selectedDate));
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

async function setCachedReport(userId, selectedDate, reportData) {
  if (!isRedisReady()) return;
  try {
    const client = getRedisClient();
    await client.set(
      buildReportCacheKey(userId, selectedDate),
      JSON.stringify(reportData),
      'EX',
      CACHE_TTL_SECONDS
    );
  } catch (err) {
    // Ignore cache write failures
  }
}

async function invalidateUserReportCache(userId) {
  if (!isRedisReady()) return;
  try {
    const client = getRedisClient();
    const pattern = `sweety:reports:${userId}:*`;
    let cursor = '0';
    do {
      const [nextCursor, keys] = await client.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
      cursor = nextCursor;
      if (keys.length > 0) {
        await client.del(...keys);
      }
    } while (cursor !== '0');
  } catch (err) {
    // Ignore cache invalidation failures
  }
}

module.exports = {
  getCachedReport,
  setCachedReport,
  invalidateUserReportCache,
};
