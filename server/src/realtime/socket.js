import { Server } from 'socket.io';
import { redis } from '../config/redis.js';

// Live updates. Browsers join a "room" for the event they are looking at.
// Whenever seats change, the server publishes a message to Redis, and we forward it to that room.
export function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL, credentials: true },
  });

  io.on('connection', (socket) => {
    socket.on('event:join', (eventId) => {
      if (/^[a-f0-9]{24}$/i.test(String(eventId))) socket.join(`event:${eventId}`);
    });
    socket.on('event:leave', (eventId) => socket.leave(`event:${eventId}`));
  });

  // A separate Redis connection that only listens (a listening connection cannot do anything else)
  const subscriber = redis.duplicate();
  subscriber.subscribe('seat-updates').catch((err) => console.error('Redis subscribe failed:', err.message));
  subscriber.on('message', (channel, message) => {
    try {
      const { eventId, seatIds, state } = JSON.parse(message);
      io.to(`event:${eventId}`).emit('seats:update', { seatIds, state });
    } catch {
      // ignore malformed messages
    }
  });

  return io;
}