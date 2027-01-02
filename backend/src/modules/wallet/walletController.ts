import type { Request, Response } from 'express';
import { WalletService } from './walletService.js';
import { asyncHandler } from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';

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
}
