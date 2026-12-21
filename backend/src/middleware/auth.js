import ApiError from '../utils/ApiError.js';
import { verifyToken } from '../utils/token.js';

const readToken = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
};

export const requireAuth = (req, res, next) => {
  const token = readToken(req);
  if (!token) return next(new ApiError(401, 'Please log in to continue.'));
  try {
    const payload = verifyToken(token);
    req.user = { id: payload.sub, username: payload.username };
    return next();
  } catch {
    return next(new ApiError(401, 'Your session has expired. Please log in again.'));
  }
};

export const optionalAuth = (req, res, next) => {
  const token = readToken(req);
  if (token) {
    try {
      const payload = verifyToken(token);
      req.user = { id: payload.sub, username: payload.username };
    } catch {
    }
  }
  next();
};
