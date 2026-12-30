import fs from 'fs';
import path from 'path';
import winston from 'winston';
import { env } from './env.js';

const { combine, timestamp, printf, colorize, errors } = winston.format;

const logFormat = printf(({ level, message, timestamp: ts, stack }) => {
    return `${ts} [${level}]: ${stack || message}`;
});

const transports: winston.transport[] = [
    // stdout always: container platforms (Render, Docker) collect logs from stdout.
    new winston.transports.Console({
        format: combine(colorize(), logFormat),
    }),
];

// File logging is only useful locally; production filesystems are ephemeral.
if (!env.isProduction) {
    try {
        const logDir = path.resolve(process.cwd(), 'logs');
        if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
        transports.push(
            new winston.transports.File({
                filename: path.join(logDir, 'error.log'),
                level: 'error',
                maxsize: 5 * 1024 * 1024,
                maxFiles: 5,
            }),
            new winston.transports.File({
                filename: path.join(logDir, 'combined.log'),
                maxsize: 5 * 1024 * 1024,
                maxFiles: 5,
            })
        );
    } catch {
        // Never crash the app because the log directory is not writable.
    }
}

export const logger = winston.createLogger({
    level: env.logLevel,
    format: combine(errors({ stack: true }), timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), logFormat),
    transports,
});

export default logger;
