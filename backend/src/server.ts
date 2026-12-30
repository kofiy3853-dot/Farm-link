import { env } from './config/env.js';
import http from 'http';
import app from './app.js';
import { initSocket } from './socket/index.js';
import { initNewsScheduler } from './modules/agric-news/agricNewsFetcher.js';
import { prisma } from './config/prisma.js';
import logger from './config/logger.js';

const server = http.createServer(app);
initSocket(server);

/**
 * Prisma requires MongoDB to run as a replica set for writes. Failing fast (or
 * at least warning loudly) prevents confusing 500s on every mutation.
 */
async function verifyDatabaseTopology() {
    try {
        const hello = (await prisma.$runCommandRaw({ hello: 1 })) as { setName?: string };
        if (!hello.setName) {
            const message =
                'MongoDB is running as a standalone server. Prisma requires a replica set for write operations. ' +
                'For local development, configure mongod with replicaSet=rs0 and run rs.initiate().';
            if (env.isProduction) {
                logger.error(message);
                process.exit(1);
            }
            logger.warn(message);
        }
    } catch (error) {
        logger.warn(`Could not verify MongoDB topology: ${error}`);
    }
}

void (async () => {
    await verifyDatabaseTopology();

    if (!env.isTest && env.newsFetchEnabled) {
        // Background jobs live in the server entry point, not in app.ts, so importing
        // the Express app in tests never starts timers.
        initNewsScheduler();
    }

    server.listen(env.port, () => {
        logger.info(`FarmLink API listening on port ${env.port} (${env.nodeEnv})`);
    });
})();

let shuttingDown = false;
async function shutdown(signal: string) {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`Received ${signal}, shutting down gracefully...`);

    server.close(async () => {
        try {
            await prisma.$disconnect();
        } finally {
            process.exit(0);
        }
    });

    // Force-exit if connections do not drain in time.
    setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
    logger.error(`Unhandled promise rejection: ${reason instanceof Error ? reason.stack : reason}`);
});
