import { Queue } from 'bullmq';
import { redis } from '../config/redis.js';

export const EXPIRY_QUEUE = 'seat-hold-expiry';

// Each hold adds one delayed job here. When the delay passes, the worker expires the order.
export const expiryQueue = new Queue(EXPIRY_QUEUE, { connection: redis });