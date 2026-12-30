import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';

const router = Router();

router.get('/health', async (_req, res) => {
    try {
        // MongoDB does not support $queryRaw (that is a SQL-only API).
        // A cheap indexed lookup is enough to prove the connection works.
        await prisma.user.findFirst({ select: { id: true } });

        res.status(200).json({
            status: 'ok',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            environment: env.nodeEnv,
            version: process.env.npm_package_version ?? '1.0.0',
            database: 'connected',
        });
    } catch {
        // Never leak connection strings or driver messages from a public endpoint.
        res.status(503).json({
            status: 'error',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            environment: env.nodeEnv,
            version: process.env.npm_package_version ?? '1.0.0',
            database: 'disconnected',
        });
    }
});

export default router;
