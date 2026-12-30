import type { Request, Response } from 'express';
import { DisputeService } from './disputeService.js';
import { asyncHandler } from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';

export class DisputeController {
    static getAllDisputes = asyncHandler(async (_req: Request, res: Response) => {
        const disputes = await DisputeService.getAllDisputes();
        res.status(200).json(disputes);
    });

    static raiseDispute = asyncHandler(async (req: Request, res: Response) => {
        const { orderId, reason, evidenceUrl } = req.body as {
            orderId: string;
            reason: string;
            evidenceUrl?: string;
        };

        const dispute = await DisputeService.raiseDispute(
            orderId,
            currentUser(req),
            reason,
            evidenceUrl
        );

        res.status(201).json(dispute);
    });

    static getUserDisputes = asyncHandler(async (req: Request, res: Response) => {
        const disputes = await DisputeService.getDisputesByUser(currentUser(req).id);
        res.status(200).json(disputes);
    });

    static getDisputeById = asyncHandler(async (req: Request, res: Response) => {
        const dispute = await DisputeService.getDisputeById(
            req.params.id as string,
            currentUser(req)
        );
        res.status(200).json(dispute);
    });

    static resolveDispute = asyncHandler(async (req: Request, res: Response) => {
        const { resolution, adminNotes } = req.body as {
            resolution: 'RESOLVED_REFUND' | 'RESOLVED_RELEASE';
            adminNotes?: string;
        };

        const result = await DisputeService.resolveDispute(
            req.params.id as string,
            resolution,
            currentUser(req).id,
            adminNotes
        );
        res.status(200).json(result);
    });
}
