import { Router } from 'express';
import { authenticate } from '../../middlewares/authMiddleware.js';
import { strictLimiter } from '../../middlewares/rateLimitMiddleware.js';
import { validateBody } from '../../middlewares/validationMiddleware.js';
import { simulateWalletSchema, withdrawWalletSchema } from '../../utils/validators.js';
import { WalletController } from './walletController.js';

const walletRoutes = Router();

walletRoutes.use(authenticate);

walletRoutes.get('/', WalletController.getWallet);
walletRoutes.post(
    '/withdraw',
    strictLimiter,
    validateBody(withdrawWalletSchema),
    WalletController.withdraw
);
walletRoutes.post(
    '/simulate',
    strictLimiter,
    validateBody(simulateWalletSchema),
    WalletController.simulateTransaction
);

export default walletRoutes;
