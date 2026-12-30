import type { Request, Response } from 'express';
import { WalletService } from './walletService.js';
import { asyncHandler, forbidden } from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';
import { env } from '../../config/env.js';

export class WalletController {
    static getWallet = asyncHandler(async (req: Request, res: Response) => {
        const data = await WalletService.getWalletAndTransactions(currentUser(req).id);
        res.json(data);
    });

    static withdraw = asyncHandler(async (req: Request, res: Response) => {
        const { amount, reference } = req.body as { amount: number; reference?: string };
        const result = await WalletService.requestWithdrawal(
            currentUser(req).id,
            amount,
            reference
        );
        res.json({ message: 'Withdrawal requested', ...result });
    });

    static simulateTransaction = asyncHandler(async (req: Request, res: Response) => {
        // This endpoint mints balance out of thin air. It must never be reachable
        // in production.
        if (!env.demoMode) {
            throw forbidden('Simulated funding is disabled');
        }

        const { amount, reference } = req.body as { amount: number; reference?: string };
        const wallet = await WalletService.simulateDeposit(currentUser(req).id, amount, reference);
        res.json({ message: 'Transaction successful', wallet });
    });
}
