import type { Request, Response } from 'express';
import { UserService, type UpdateUserInput } from './userService.js';
import { asyncHandler, notFound } from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';
import { cleanupFiles } from '../../middlewares/uploadMiddleware.js';

export class UserController {
    static getProfile = asyncHandler(async (req: Request, res: Response) => {
        const user = await UserService.getUserById(currentUser(req).id);
        if (!user) throw notFound('User not found');
        res.json(user);
    });

    static updateProfile = asyncHandler(async (req: Request, res: Response) => {
        const updatedUser = await UserService.updateUser(currentUser(req).id, req.body as UpdateUserInput);
        res.json(updatedUser);
    });

    static uploadAvatar = asyncHandler(async (req: Request, res: Response) => {
        const file = (req as any).file as Express.Multer.File | undefined;
        if (!file) {
            res.status(400).json({ error: 'No image file provided' });
            return;
        }
        try {
            const cloudinary = (await import('../../config/cloudinary.js')).default;
            const result = await cloudinary.uploader.upload(file.path, {
                folder: 'farmlink/avatars',
                transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }],
            });
            const updatedUser = await UserService.updateUser(currentUser(req).id, { avatarUrl: result.secure_url });
            res.json(updatedUser);
        } finally {
            cleanupFiles([file.path]);
        }
    });

    static getUserById = asyncHandler(async (req: Request, res: Response) => {
        const user = await UserService.getUserById(req.params.id as string);
        if (!user) throw notFound('User not found');
        const { email: _email, businessLicense: _license, ...publicProfile } = user;
        res.json(publicProfile);
    });

    static getFarmers = asyncHandler(async (_req: Request, res: Response) => {
        const farmers = await UserService.getFarmers();
        res.json(farmers);
    });

    static getExperts = asyncHandler(async (_req: Request, res: Response) => {
        const experts = await UserService.getExperts();
        res.json(experts);
    });

    static getFarmerAnalytics = asyncHandler(async (req: Request, res: Response) => {
        const analytics = await UserService.getFarmerAnalytics(currentUser(req).id);
        res.json(analytics);
    });

    static getBuyerAnalytics = asyncHandler(async (req: Request, res: Response) => {
        const analytics = await UserService.getBuyerAnalytics(currentUser(req).id);
        res.json(analytics);
    });
}
