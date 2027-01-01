import type { Request, Response } from 'express';
import { AdviceService } from './adviceService.js';
import { asyncHandler, badRequest } from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';

export class AdviceController {
    static create = asyncHandler(async (req: Request, res: Response) => {
        const { expertId, subject, message } = req.body as { expertId: string; subject: string; message: string };
        const request = await AdviceService.createRequest(currentUser(req).id, { expertId, subject, message });
        res.status(201).json(request);
    });

    static mine = asyncHandler(async (req: Request, res: Response) => {
        const requests = await AdviceService.listMine(currentUser(req).id);
        res.json(requests);
    });

    static updateStatus = asyncHandler(async (req: Request, res: Response) => {
        const { status, responseNote } = req.body as { status: string; responseNote?: string };
        if (!status) throw badRequest('Status is required.');
        const request = await AdviceService.updateStatus(currentUser(req).id, req.params.id as string, status, responseNote);
        res.json(request);
    });
}
