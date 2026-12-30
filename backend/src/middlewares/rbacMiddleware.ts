import { Role } from '@prisma/client';
import { requireRole } from './authMiddleware.js';

export type { AuthRequest } from './authTypes.js';

/**
 * Backwards-compatible re-exports. Role checks now live in authMiddleware so
 * there is a single source of truth.
 */
export { authenticate, isAdmin, currentUser } from './authMiddleware.js';

export const requireFarmer = requireRole([Role.FARMER]);
export const requireCustomer = requireRole([Role.CUSTOMER]);
export const requireLogistics = requireRole([Role.LOGISTICS]);
export const requireAdmin = requireRole([Role.ADMIN]);

/** Any authenticated role. Previously this omitted ADMIN and LOGISTICS. */
export const requireAuth = requireRole([
    Role.FARMER,
    Role.CUSTOMER,
    Role.ADMIN,
    Role.LOGISTICS,
]);

export { requireRole };
