import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { signToken } from '../utils/token.js';

const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const session = (user) => ({ token: signToken(user), user: user.toPublic() });

export const signup = asyncHandler(async (req, res) => {
  const username = String(req.body.username || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const errors = {};
  if (!USERNAME_RE.test(username)) errors.username = 'Use 3-20 letters, numbers or underscores.';
  if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';
  if (password.length < 6 || password.length > 72) errors.password = 'Password must be 6-72 characters.';
  if (Object.keys(errors).length) throw new ApiError(400, Object.values(errors)[0], errors);

  const hash = await bcrypt.hash(password, 10);
  const user = await User.create({ username, email, password: hash });
  res.status(201).json(session(user));
});

export const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) throw new ApiError(400, 'Enter your email and password.');

  const user = await User.findOne({ email }).select('+password');
  const ok = user && (await bcrypt.compare(password, user.password));
  if (!ok) throw new ApiError(401, 'Incorrect email or password.');

  res.json(session(user));
});

export const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(401, 'Account no longer exists.');
  res.json({ user: user.toPublic() });
});
