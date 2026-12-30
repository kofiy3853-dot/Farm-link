import { prisma } from './src/config/prisma.js';

// One-off cleanup: reset all user ratings from the default 5.0 to 0
// since no actual rating system exists yet.

async function cleanup() {
    const result = await prisma.user.updateMany({
        where: { rating: 5.0 },
        data: { rating: 0 },
    });

    console.log(`Reset ${result.count} user(s) rating from 5.0 to 0`);
    await prisma.$disconnect();
}

cleanup().catch(e => {
    console.error(e);
    process.exit(1);
});