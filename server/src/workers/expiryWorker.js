import { Worker } from 'bullmq';
import { redis } from '../config/redis.js';
import { EXPIRY_QUEUE } from '../queues/expiryQueue.js';
import { expireOrder } from '../services/holdService.js';

// Runs inside the server process. When a hold's time is up, this frees the seats.
export const expiryWorker = new Worker(
  EXPIRY_QUEUE,
  async (job) => {
    await expireOrder(job.data.orderId);
  },
  { connection: redis, concurrency: 5 }
);

expiryWorker.on('failed', (job, err) => console.error(`Expiry job ${job?.id} failed:`, err.message));