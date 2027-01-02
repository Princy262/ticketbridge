import { io } from 'socket.io-client';

// One shared connection to the server for live seat updates.
// It connects only when a page calls socket.connect() (the seat map does).
export const socket = io(import.meta.env.VITE_API_URL, {
  withCredentials: true,
  autoConnect: false,
});