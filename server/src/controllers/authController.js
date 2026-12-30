import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
  role: z.enum(['attendee', 'organizer', 'gate_staff']).default('attendee'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

const isProd = process.env.NODE_ENV === 'production';
const cookieOptions = {
  httpOnly: true, // JavaScript in the browser cannot read it
  secure: isProd,
  sameSite: isProd ? 'none' : 'lax', // 'none' is needed when client and server are on different domains
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

function sendToken(res, user, status = 200) {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie('token', token, cookieOptions);
  res.status(status).json({ user: publicUser(user) });
}

export async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;
    if (await User.exists({ email })) {
      return res.status(409).json({ message: 'Email already registered' });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, passwordHash, role });
    sendToken(res, user, 201);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Email already registered' });
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+passwordHash');
    const ok = user && (await bcrypt.compare(password, user.passwordHash));
    // Same message for wrong email and wrong password, so attackers learn nothing
    if (!ok) return res.status(401).json({ message: 'Invalid email or password' });
    sendToken(res, user);
  } catch (err) {
    next(err);
  }
}

export function logout(req, res) {
  const { maxAge, ...clearOptions } = cookieOptions;
  res.clearCookie('token', clearOptions);
  res.json({ message: 'Logged out' });
}

// Used by the React app on page load to find out who is logged in
export function me(req, res) {
  res.json({ user: publicUser(req.user) });
}