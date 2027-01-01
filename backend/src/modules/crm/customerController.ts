import type { Request, Response } from 'express';
import { CustomerService } from './customerService.js';
import { asyncHandler } from '../../utils/AppError.js';
import { currentUser } from '../../middlewares/authMiddleware.js';

export class CustomerController {
    static list = asyncHandler(async (req: Request, res: Response) => {
        const q = typeof req.query.q === 'string' ? req.query.q : undefined;
        const result = await CustomerService.listFarmerCustomers(currentUser(req), q);
        res.json(result);
    });
}
