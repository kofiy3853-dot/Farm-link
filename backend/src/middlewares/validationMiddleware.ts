import type { Request, Response, NextFunction } from 'express';
import type { ZodType } from 'zod';
import { ZodError } from 'zod';

/**
 * Middleware factory to validate request body, query, or params using a Zod schema.
 * On success the parsed (and coerced) value replaces the original input.
 */
export function validate(schema: ZodType, source: 'body' | 'query' | 'params' = 'body') {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            const validated = await schema.parseAsync(req[source]);

            if (source === 'query') {
                // Express 5 exposes req.query through a getter; define an own property instead.
                Object.defineProperty(req, 'query', {
                    value: validated,
                    writable: true,
                    configurable: true,
                    enumerable: true,
                });
            } else {
                req[source] = validated;
            }

            return next();
        } catch (error) {
            if (error instanceof ZodError) {
                const details = error.issues.map((issue) => ({
                    field: issue.path.join('.'),
                    message: issue.message,
                }));
                return res.status(400).json({
                    success: false,
                    error: 'Validation failed',
                    code: 'VALIDATION_ERROR',
                    details,
                });
            }
            return next(error);
        }
    };
}

export const validateBody = (schema: ZodType) => validate(schema, 'body');
export const validateQuery = (schema: ZodType) => validate(schema, 'query');
export const validateParams = (schema: ZodType) => validate(schema, 'params');
