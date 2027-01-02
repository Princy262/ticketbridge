import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { redis } from './config/redis.js';
import authRoutes from './routes/authRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import { initSocket } from './realtime/socket.js';
import './workers/expiryWorker.js'; // starts the worker that frees expired holds

const app = express();
const server = http.createServer(app); // Socket.io shares this server with Express
initSocket(server);

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get('/health', async (req, res) => {
  let redisOk = false;
  try {
    redisOk = (await redis.ping()) === 'PONG';
  } catch {}
  const mongoOk = mongoose.connection.readyState === 1;
  res.status(mongoOk && redisOk ? 200 : 503).json({
    status: mongoOk && redisOk ? 'ok' : 'degraded',
    mongo: mongoOk ? 'connected' : 'not connected',
    redis: redisOk ? 'connected' : 'not connected',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/orders', orderRoutes);

// Unknown route
app.use((req, res) => res.status(404).json({ message: 'Not found' }));

// Any error thrown in a route ends up here
app.use((err, req, res, next) => {
  if (err.status) {
    // A planned error from AppError, e.g. "seat just taken"
    return res.status(err.status).json({ message: err.message, ...(err.data ?? {}) });
  }
  console.error(err);
  res.status(500).json({ message: 'Something went wrong' });
});

const PORT = process.env.PORT || 5000;

async function start() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing in .env');
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');
  server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}

start().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});