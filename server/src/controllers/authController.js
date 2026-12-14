import User from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  signAuthToken,
} from '../middleware/authMiddleware.js';

const setAuthCookie = (res, user) => {
  const token = signAuthToken(user);
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
};

/**
 * POST /api/auth/register
 * Registers a new student account, hashes password via bcrypt, and sets HttpOnly JWT cookie.
 */
export const register = async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      throw new AppError(400, 'Request body must be a JSON object');
    }

    const { name, email, password, phone, collegeName, profileImage } = req.body;

    if (typeof name !== 'string' || !name.trim()) {
      throw new AppError(400, 'Full name is required');
    }
    if (typeof email !== 'string' || !email.trim()) {
      throw new AppError(400, 'Email address is required');
    }
    if (typeof password !== 'string' || password.length < 6) {
      throw new AppError(400, 'Password must be at least 6 characters');
    }
    if (typeof phone !== 'string' || !phone.trim()) {
      throw new AppError(400, 'Phone number is required');
    }
    if (typeof collegeName !== 'string' || !collegeName.trim()) {
      throw new AppError(400, 'College name is required');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw new AppError(409, 'An account with this email already exists');
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: phone.trim(),
      collegeName: collegeName.trim(),
      role: 'student',
      profileImage: typeof profileImage === 'string' ? profileImage.trim() : '',
    });

    setAuthCookie(res, user);

    res.status(201).json({
      success: true,
      data: {
        user: user.toPrivateProfile(),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/login
 * Authenticates a student by email and password, issuing an HttpOnly JWT cookie.
 */
export const login = async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      throw new AppError(400, 'Request body must be a JSON object');
    }

    const { email, password } = req.body;
    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
      throw new AppError(400, 'Email and password are required');
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user) {
      throw new AppError(401, 'Invalid email or password');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new AppError(401, 'Invalid email or password');
    }

    setAuthCookie(res, user);

    res.status(200).json({
      success: true,
      data: {
        user: user.toPrivateProfile(),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/auth/me
 * Returns the currently authenticated student's private profile (without password).
 */
export const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user.toPrivateProfile(),
    },
  });
};

/**
 * POST /api/auth/logout
 * Clears the HttpOnly authentication cookie.
 */
export const logout = async (req, res) => {
  const { maxAge: _maxAge, ...clearOptions } = getAuthCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, clearOptions);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};
