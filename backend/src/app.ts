// Load and validate environment variables before any other module is evaluated.
// Several modules (jwt, prisma, cloudinary) read process.env at import time.
import { env } from './config/env.js';

import express from 'express';
import cors, { type CorsOptions } from 'cors';
import helmet from 'helmet';

import authRoutes from './modules/auth/authRoutes.js';
import productsRoutes from './modules/products/productRoutes.js';
import ordersRoutes from './modules/orders/orderRoutes.js';
import chatRoutes from './modules/chat/chatRoutes.js';
import notificationRoutes from './modules/notifications/notifyRoutes.js';
import userRoutes from './modules/users/userRoutes.js';
import adminRoutes from './modules/admin/adminRoutes.js';
import walletRoutes from './modules/wallet/walletRoutes.js';
import disputeRoutes from './modules/disputes/disputeRoutes.js';
import logisticsRoutes from './modules/logistics/logisticsRoutes.js';
import vehicleRoutes from './modules/vehicles/vehicleRoutes.js';
import warehouseRoutes from './modules/warehouses/warehouseRoutes.js';
import insightsRoutes from './modules/insights/insightsRoutes.js';
import agricNewsRoutes from './modules/agric-news/agricNewsRoutes.js';
import wishlistRoutes from './modules/wishlist/wishlistRoutes.js';
import reviewRoutes from './modules/reviews/reviewRoutes.js';
import adviceRoutes from './modules/advice/adviceRoutes.js';
import customerRoutes from './modules/crm/customerRoutes.js';
import marketPriceRoutes from './modules/market-prices/marketPriceRoutes.js';
import healthRoutes from './routes/health.js';

import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { apiLimiter } from './middlewares/rateLimitMiddleware.js';
import { getSetting } from './config/platformSettings.js';
import { AppError } from './utils/AppError.js';
import logger from './config/logger.js';

const app = express();

// Render (and most reverse proxies) terminate TLS for us. Without this every
// request appears to come from the proxy IP, which breaks rate limiting.
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(helmet());

function isLocalOrigin(origin: string): boolean {
    return (
        /^http:\/\/localhost(:\d+)?$/.test(origin) ||
        /^http:\/\/(192\.168\.|172\.(1[6-9]|2\d|3[01])\.|10\.)/.test(origin)
    );
}

const corsOptions: CorsOptions = {
    origin(origin, callback) {
        // Non-browser clients (curl, server-to-server) send no Origin header.
        if (!origin) return callback(null, true);
        if (env.allowedOrigins.includes(origin)) return callback(null, true);
        // Allow private-network development origins only outside production.
        if (!env.isProduction && isLocalOrigin(origin)) return callback(null, true);
        return callback(new AppError(403, 'Origin not allowed by CORS', 'CORS_FORBIDDEN'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400,
};

app.use(cors(corsOptions));

// JSON payloads are small; file uploads go through multer which enforces its own limits.
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

app.use((req, res, next) => {
    const started = Date.now();
    res.on('finish', () => {
        logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - started}ms`);
    });
    next();
});

// Maintenance mode. Health checks, authentication and the admin API stay
// reachable so an administrator can still sign in and switch it back off.
app.use((req, res, next) => {
    if (!getSetting('maintenanceMode')) return next();
    if (req.path === '/' || req.path === '/health') return next();
    if (req.path.startsWith('/api/auth')) return next();
    if (req.path.startsWith('/api/admin')) return next();
    res.status(503).json({
        success: false,
        error: 'FarmLink is in maintenance mode. Please try again shortly.',
        code: 'MAINTENANCE_MODE',
    });
});

app.use(apiLimiter);

app.use('/', healthRoutes);

app.use('/api/auth', authRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/disputes', disputeRoutes);
app.use('/api/logistics', logisticsRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/warehouses', warehouseRoutes);
app.use('/api/insights', insightsRoutes);
app.use('/api/agric-news', agricNewsRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/market-prices', marketPriceRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/crm', customerRoutes);
app.use('/api/advice', adviceRoutes);

app.get('/', (_req, res) => {
    res.json({ success: true, data: { service: 'FarmLink API', status: 'running' } });
});

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
