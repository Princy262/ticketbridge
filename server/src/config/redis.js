import Redis from 'ioredis';

// maxRetriesPerRequest: null is required by BullMQ later
export const redis = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: null });

redis.on('error', (err) => console.error('Redis error:', err.message));