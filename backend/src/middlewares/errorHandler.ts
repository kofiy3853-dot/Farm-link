import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/AppError.js';
import logger from '../config/logger.js';
import { env } from '../config/env.js';

function send(res: Response, status: number, message: string, code: string, details?: unknown) {
    return res.status(status).json({
        success: false,
        error: message,
        code,
        ...(details !== undefined && !env.isProduction ? { details } : {}),
    });
}

export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
    // Malformed JSON body
    if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && 'status' in err)) {
        return send(res, 400, 'Invalid JSON payload', 'INVALID_JSON');
    }

    // Zod validation errors
    if (err instanceof ZodError || err?.name === 'ZodError') {
        const issues = (err instanceof ZodError ? err.issues : err.issues ?? err.errors ?? []) as Array<{
            path: (string | number)[];
            message: string;
        }>;
        const details = issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message,
        }));
        return send(res, 400, 'Validation failed', 'VALIDATION_ERROR', details);
    }

    // multer / upload errors
    if (err?.name === 'MulterError') {
        const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        return send(res, status, err.message || 'Upload failed', 'UPLOAD_ERROR');
    }
    if (err?.message === 'Invalid file type') {
        return send(res, 400, err.message, 'INVALID_FILE_TYPE');
    }

    if (err instanceof AppError) {
        return send(res, err.statusCode, err.message, err.code);
    }

    if (err instanceof Prisma.PrismaClientKnownRequestError) {
        switch (err.code) {
            case 'P2002':
                return send(res, 409, 'A record with these details already exists', 'DUPLICATE');
            case 'P2025':
                return send(res, 404, 'Record not found', 'NOT_FOUND');
            case 'P2003':
                return send(res, 400, 'Related record is missing or still in use', 'RELATION_ERROR');
            case 'P2031':
                // Prisma runs MongoDB writes inside transactions, which require a
                // replica set. Surface a clear, actionable error instead of a 500.
                logger.error(
                    'MongoDB is running as a standalone server. Prisma requires a replica set for writes.'
                );
                return send(
                    res,
                    503,
                    'Database is not configured for writes (MongoDB must run as a replica set)',
                    'DB_REPLICA_SET_REQUIRED'
                );
            default:
                logger.error(`Prisma error ${err.code}: ${err.message}`);
                return send(res, 500, 'Database error', 'DATABASE_ERROR');
        }
    }

    if (err instanceof Prisma.PrismaClientValidationError) {
        return send(res, 400, 'Invalid data supplied', 'INVALID_DATA');
    }

    logger.error(`${req.method} ${req.originalUrl} failed: ${err?.stack || err?.message || err}`);
    return send(res, 500, 'Internal server error', 'INTERNAL_ERROR');
}

export function notFoundHandler(req: Request, res: Response) {
    return res.status(404).json({
        success: false,
        error: `Route not found: ${req.method} ${req.path}`,
        code: 'ROUTE_NOT_FOUND',
    });
}
