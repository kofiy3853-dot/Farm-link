import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { Role } from '@prisma/client';
import { extractBearerToken, verifyToken, type TokenPayload } from '../utils/jwt.js';

function deny(res: Response, status: number, message: string, code: string) {
    return res.status(status).json({ success: false, error: message, code });
}

/** Requires a valid bearer token; attaches the decoded payload to `req.user`. */
export function authenticate(req: Request, res: Response, next: NextFunction) {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
        return deny(res, 401, 'Unauthorized: missing bearer token', 'UNAUTHORIZED');
    }

    const decoded = verifyToken(token);
    if (!decoded) {
        return deny(res, 401, 'Unauthorized: invalid or expired token', 'UNAUTHORIZED');
    }

    req.user = decoded;
    return next();
}

/** Attaches `req.user` when a valid bearer token is supplied, without rejecting guests. */
export function optionalAuthenticate(req: Request, _res: Response, next: NextFunction) {
    const token = extractBearerToken(req.headers.authorization);
    if (token) {
        const decoded = verifyToken(token);
        if (decoded) {
            req.user = decoded;
        }
    }
    return next();
}

/** True when the request carries an authenticated admin. */
export function isAdminUser(req: Request): boolean {
    return req.user?.role === Role.ADMIN;
}

/** Admin-only middleware (must run after `authenticate`). */
export function isAdmin(req: Request, res: Response, next: NextFunction) {
    if (!req.user) {
        return deny(res, 401, 'Unauthorized', 'UNAUTHORIZED');
    }
    if (req.user.role !== Role.ADMIN) {
        return deny(res, 403, 'Forbidden: admin access required', 'FORBIDDEN');
    }
    return next();
}

/** Role gate middleware (must run after `authenticate`). */
export function requireRole(allowedRoles: readonly Role[]): RequestHandler {
    const allowed = new Set<string>(allowedRoles);
    return (req, res, next) => {
        if (!req.user) {
            return deny(res, 401, 'Authentication required', 'UNAUTHORIZED');
        }
        if (!allowed.has(req.user.role)) {
            return deny(
                res,
                403,
                `Access denied. Required role: ${allowedRoles.join(' or ')}`,
                'FORBIDDEN'
            );
        }
        return next();
    };
}

/**
 * Returns the authenticated user or throws. Services use this so they never
 * trust ids passed in by the client.
 */
export function currentUser(req: Request): TokenPayload {
    if (!req.user) {
        throw new Error('currentUser() called on an unauthenticated request');
    }
    return req.user;
}
