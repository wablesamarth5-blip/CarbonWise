import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError } from './errorHandler.js';

export const AUTH_COOKIE_NAME = 'cw_token';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new AppError(500, 'Authentication service is not configured on the server');
  }
  return secret;
};

/**
 * Signs a JWT containing minimal subject and role claims.
 */
export const signAuthToken = (user) => {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN?.trim() || '7d' }
  );
};

/**
 * Returns cookie attributes tuned for local development and HTTPS production.
 */
export const getAuthCookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
};

/**
 * Extracts JWT from HttpOnly cookie first, or Authorization Bearer header as fallback.
 */
export const extractAuthToken = (req) => {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (cookieToken && typeof cookieToken === 'string') {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  return null;
};

/**
 * Verifies the JWT and attaches the active User document to req.user.
 */
export const authenticate = async (req, res, next) => {
  try {
    const token = extractAuthToken(req);
    if (!token) {
      throw new AppError(401, 'Authentication required. Please log in.');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, getJwtSecret());
    } catch {
      throw new AppError(401, 'Invalid or expired session. Please log in again.');
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      throw new AppError(401, 'Account not found for this session. Please log in again.');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Attaches req.user when a valid token is present; continues anonymously otherwise.
 */
export const optionalAuthenticate = async (req, res, next) => {
  try {
    const token = extractAuthToken(req);
    if (!token) {
      req.user = null;
      return next();
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.sub);
    req.user = user || null;
    return next();
  } catch {
    req.user = null;
    return next();
  }
};

/**
 * Enforces resource ownership (or admin override) for protected write/read actions.
 */
export const assertResourceOwner = (resourceOwnerId, currentUser, actionLabel = 'modify this resource') => {
  if (!currentUser) {
    throw new AppError(401, 'Authentication required');
  }

  const isOwner = resourceOwnerId && resourceOwnerId.toString() === currentUser._id.toString();
  const isAdmin = currentUser.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw new AppError(403, `You are not authorized to ${actionLabel}`);
  }
};
