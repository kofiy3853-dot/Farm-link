import { prisma } from './src/config/prisma.js';

const routes = await prisma.deliveryRoute.findMany({
    take: 10,
    select: { pickupLat: true, pickupLng: true, dropoffLat: true, dropoffLng: true }
});
console.log(JSON.stringify(routes, null, 2));
await prisma.$disconnect();