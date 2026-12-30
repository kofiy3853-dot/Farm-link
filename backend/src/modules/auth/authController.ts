import type { Request, Response } from 'express';
import { authservice } from './authService.js';
import { asyncHandler } from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';

export class AuthController {
    static register = asyncHandler(async (req: Request, res: Response) => {
        const result = await authservice.register(req.body);
        res.status(201).json(result);
    });

    static login = asyncHandler(async (req: Request, res: Response) => {
        const { email, password } = req.body;
        const result = await authservice.login(email, password);
        res.status(200).json(result);
    });

    static me = asyncHandler(async (req: Request, res: Response) => {
        const result = await authservice.getCurrentUser(currentUser(req).id);
        res.status(200).json(result);
    });
}
