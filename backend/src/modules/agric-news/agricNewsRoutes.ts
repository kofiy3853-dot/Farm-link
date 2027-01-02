import { Router } from 'express';
import { AgricNewsController } from './agricNewsController.js';

const router = Router();

router.get('/', AgricNewsController.getLatestNews);
router.get('/latest', AgricNewsController.getLatestNews);
router.get('/category/:category', AgricNewsController.getNewsByCategory);

// Dev-only: trigger a fresh fetch from the configured news API
router.post('/refresh', AgricNewsController.refreshNews);

// Must be last — catches /:id
router.get('/:id', AgricNewsController.getNewsArticle);

export default router;
