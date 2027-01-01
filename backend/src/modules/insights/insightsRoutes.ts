import { Router } from 'express';
import { Role } from '@prisma/client';
import { InsightsController } from './insightsController.js';
import { authenticate, optionalAuthenticate, requireRole } from '../../middlewares/authMiddleware.js';
import { aiLimiter } from '../../middlewares/rateLimitMiddleware.js';
import { validateBody } from '../../middlewares/validationMiddleware.js';
import { chatWithNanaSchema } from '../../utils/validators.js';

const router = Router();

// Public market data
router.get('/market', InsightsController.getMarketIntelligence);
router.get('/wholesale-market', InsightsController.getWholesaleMarket);
router.get('/opportunity-reports', InsightsController.getOpportunityReports);
router.get('/opportunity-reports/download', InsightsController.downloadOpportunityReport);
router.get('/heatmap', InsightsController.getRegionalHeatmap);
router.get('/homepage-stats', InsightsController.getHomepageStats);
router.get('/predict/prices', InsightsController.getPriceForecast);

// Admin-only intelligence dashboard (contains platform totals)
router.get('/admin-status', authenticate, requireRole([Role.ADMIN]), InsightsController.getAdminEcosystemStatus);

// AI assistant: supports both logged-in users (with role context) and marketplace guests.
router.post('/chat', optionalAuthenticate, aiLimiter, validateBody(chatWithNanaSchema), InsightsController.chatWithNana);

export default router;
