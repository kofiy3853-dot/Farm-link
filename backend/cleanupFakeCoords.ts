import { prisma } from './src/config/prisma.js';

// One-off cleanup: set all fake delivery route coordinates to null
// The old code stored hardcoded Accra coordinates (5.6037, -0.187) for pickup
// and (5.6667, 0) for dropoff regardless of actual region.

async function cleanup() {
    const result = await prisma.deliveryRoute.updateMany({
        where: {
            // Target the specific hardcoded values
            OR: [
                { pickupLat: 5.6037, pickupLng: -0.187 },
                { dropoffLat: 5.6667, dropoffLng: 0 },
            ],
        },
        data: {
            pickupLat: null,
            pickupLng: null,
            dropoffLat: null,
            dropoffLng: null,
        },
    });

    console.log(`Cleaned ${result.count} delivery route(s) — fake coordinates set to null`);
    await prisma.$disconnect();
}

cleanup().catch(e => {
    console.error(e);
    process.exit(1);
});