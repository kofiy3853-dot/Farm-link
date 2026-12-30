import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../config/env.js';

export interface TokenPayload {
    id: string;
    role: Role;
}

export function generateToken(
    payload: TokenPayload,
    expiresIn: SignOptions['expiresIn'] = env.jwtExpiresIn as SignOptions['expiresIn']
): string {
    const options: SignOptions = {
        issuer: env.jwtIssuer,
        audience: env.jwtAudience,
        algorithm: 'HS256',
    };
    // exactOptionalPropertyTypes forbids assigning `undefined` to expiresIn.
    if (expiresIn !== undefined) options.expiresIn = expiresIn;

    return jwt.sign(payload, env.jwtSecret, options);
}

export function verifyToken(token: string): TokenPayload | null {
    try {
        const decoded = jwt.verify(token, env.jwtSecret, {
            issuer: env.jwtIssuer,
            audience: env.jwtAudience,
            algorithms: ['HS256'],
        });

        if (typeof decoded === 'string') return null;
        if (typeof decoded.id !== 'string' || typeof decoded.role !== 'string') return null;

        return { id: decoded.id, role: decoded.role as Role };
    } catch {
        return null;
    }
}

/** Extract a bearer token from an Authorization header. */
export function extractBearerToken(header: string | undefined): string | null {
    if (!header) return null;
    const [scheme, token] = header.split(' ');
    if (!scheme || !token) return null;
    if (scheme.toLowerCase() !== 'bearer') return null;
    return token.trim() || null;
}
