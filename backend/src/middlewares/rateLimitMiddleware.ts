import rateLimit from 'express-rate-limit';
import { getSetting } from '../config/platformSettings.js';

const standardMessage = (code: string, message: string) => ({
    success: false,
    error: message,
    code,
});

// Rate limiter for authentication endpoints (brute-force protection).
// In development the limit is raised so normal testing doesn't get blocked.
const isDev = process.env.NODE_ENV !== 'production';
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: isDev ? 100 : 10,
    message: standardMessage('RATE_LIMIT_EXCEEDED', 'Too many authentication attempts. Please try again later.'),
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
});

// General API limiter. The ceiling is read per request so an admin's
// `apiRateLimit` change takes effect immediately, without a restart.
export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: () => {
        const configured = Number(getSetting('apiRateLimit'));
        return Number.isFinite(configured) && configured > 0 ? configured : 300;
    },
    // Admin routes are authenticated and role-gated, and must never be
    // throttled by this limiter — otherwise an admin who sets a low limit
    // locks themselves out of the settings page for the rest of the window.
    skip: (req) => req.path.startsWith('/api/admin'),
    message: standardMessage('RATE_LIMIT_EXCEEDED', 'Too many requests. Please try again later.'),
    standardHeaders: true,
    legacyHeaders: false,
});

// Strict limiter for expensive or sensitive operations (uploads, AI, wallet).
export const strictLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 30,
    message: standardMessage('RATE_LIMIT_EXCEEDED', 'Too many requests for this operation. Please try again later.'),
    standardHeaders: true,
    legacyHeaders: false,
});

// AI endpoints are charged per token, so they get their own budget.
// Authenticated users get a higher hourly allowance than unauthenticated guests.
export const aiLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: (req) => (req.user ? 30 : 10),
    message: standardMessage('RATE_LIMIT_EXCEEDED', 'AI assistant limit reached. Please try again later.'),
    standardHeaders: true,
    legacyHeaders: false,
});
