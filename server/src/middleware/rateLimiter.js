import { AppError } from './errorHandler.js';

/**
 * Creates a lightweight in-memory sliding-window rate limiter middleware.
 * Avoids external dependencies while protecting expensive AI endpoints from abuse.
 */
export const createRateLimiter = ({
  windowMs = Number(process.env.AI_RATE_LIMIT_WINDOW_MS) || 60_000,
  maxRequests = Number(process.env.AI_RATE_LIMIT_MAX) || 15,
} = {}) => {
  const requestLog = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const clientKey = req.ip || req.socket?.remoteAddress || 'unknown';
    const windowStart = now - windowMs;

    const recentTimestamps = (requestLog.get(clientKey) || []).filter((ts) => ts > windowStart);

    if (recentTimestamps.length >= maxRequests) {
      const oldestInWindow = recentTimestamps[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldestInWindow + windowMs - now) / 1000));

      res.set('Retry-After', String(retryAfterSeconds));
      res.set('X-RateLimit-Limit', String(maxRequests));
      res.set('X-RateLimit-Remaining', '0');

      return next(
        new AppError(
          429,
          `Too many AI assistant requests. Please wait ${retryAfterSeconds}s and try again.`
        )
      );
    }

    recentTimestamps.push(now);
    requestLog.set(clientKey, recentTimestamps);

    // Prevent unbounded map growth across many distinct IPs
    if (requestLog.size > 1000) {
      for (const [key, timestamps] of requestLog.entries()) {
        if (timestamps.every((ts) => ts <= windowStart)) {
          requestLog.delete(key);
        }
      }
    }

    res.set('X-RateLimit-Limit', String(maxRequests));
    res.set('X-RateLimit-Remaining', String(Math.max(0, maxRequests - recentTimestamps.length)));

    return next();
  };
};
