import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import type { RequestHandler } from 'express';
import { getSetting } from '../config/platformSettings.js';

const ALLOWED_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/webm',
    'video/quicktime',
]);

const DEFAULT_MAX_FILE_SIZE_MB = 25;
const MAX_FILES_PER_REQUEST = 6;

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        const uploadDir = path.resolve(process.cwd(), 'uploads');
        fs.mkdirSync(uploadDir, { recursive: true });
        cb(null, uploadDir);
    },
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
    },
});

const fileFilter: NonNullable<multer.Options['fileFilter']> = (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
        cb(new Error('Invalid file type'));
        return;
    }
    cb(null, true);
};

/**
 * Built per request so the configured `maxFileSize` setting is always
 * current — a multer instance created once at import time would pin the
 * limit to whatever it was when the process booted.
 */
function createUpload(): multer.Multer {
    const sizeMb = Number(getSetting('maxFileSize')) || DEFAULT_MAX_FILE_SIZE_MB;
    return multer({
        storage,
        fileFilter,
        limits: {
            fileSize: sizeMb * 1024 * 1024,
            files: MAX_FILES_PER_REQUEST,
        },
    });
}

/** Avatar upload for a user profile. */
export const uploadAvatar: RequestHandler = (req, res, next) => {
    createUpload().single('avatar')(req, res, next);
};

/** Single image upload for a vehicle listing. */
export const uploadVehicleImage: RequestHandler = (req, res, next) => {
    createUpload().single('image')(req, res, next);
};

/** Best-effort cleanup of temporary upload files. */
export function cleanupFiles(paths: Array<string | undefined>): void {
    for (const filePath of paths) {
        if (!filePath) continue;
        fs.promises.unlink(filePath).catch(() => undefined);
    }
}

/** Type helper for controllers that read `req.files` from `upload.fields`. */
export type UploadedFiles = { [fieldname: string]: Express.Multer.File[] } | undefined;

export const uploadProductMedia: RequestHandler = (req, res, next) => {
    createUpload().fields([
        { name: 'images', maxCount: 5 },
        { name: 'video', maxCount: 1 },
    ])(req, res, next);
};
