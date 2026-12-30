import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Blocks the request unless a valid login cookie is present
export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.token;
    if (!token) return res.status(401).json({ message: 'Please log in' });

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id);
    if (!user) return res.status(401).json({ message: 'Please log in' });

    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Session expired, please log in again' });
  }
}

// Like requireAuth, but lets logged-out visitors through (req.user stays empty)
export async function optionalAuth(req, res, next) {
  try {
    const token = req.cookies?.token;
    if (token) {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(payload.id);
    }
  } catch {
    // invalid or expired cookie: treat as logged out
  }
  next();
}

// Usage: requireAuth, requireRole('organizer')
export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'You do not have access to this' });
  }
  next();
};