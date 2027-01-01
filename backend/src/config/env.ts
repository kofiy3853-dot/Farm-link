import dotenv from 'dotenv';

// IMPORTANT: this module must be the first import in the application entry point.
// Several modules (jwt, cloudinary, prisma) read process.env at import time, so
// dotenv has to run before any of them are evaluated.
dotenv.config();

function readString(name: string): string | undefined {
    const value = process.env[name];
    if (value === undefined) return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
}

function required(name: string): string {
    const value = readString(name);
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
}

const nodeEnv = readString('NODE_ENV') ?? 'development';
const isProduction = nodeEnv === 'production';
const isTest = nodeEnv === 'test';

// Fail fast on a missing/placeholder JWT secret. Previously the app silently fell
// back to a hardcoded secret, which allowed anyone to forge tokens.
const JWT_SECRET = required('JWT_SECRET');
if (JWT_SECRET.length < 16) {
    throw new Error('JWT_SECRET must be at least 16 characters long');
}
if (JWT_SECRET === 'fallback_secret_key' || JWT_SECRET === 'secret' || JWT_SECRET === 'changeme') {
    throw new Error('JWT_SECRET is set to an insecure placeholder value');
}

const DATABASE_URL = required('DATABASE_URL');

const frontendUrls = (readString('FRONTEND_URL') ?? '')
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean);

// In production we refuse to guess the browser origin: a wrong CORS allow-list is
// a security bug. Locally we allow the usual Next.js ports.
if (isProduction && frontendUrls.length === 0) {
    throw new Error('FRONTEND_URL must be set in production (comma separated list of allowed origins)');
}

const allowedOrigins = frontendUrls.length > 0
    ? frontendUrls
    : ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:5000'];

const port = Number(readString('PORT') ?? 5000);

export const env = {
    nodeEnv,
    isProduction,
    isTest,
    port: Number.isFinite(port) && port > 0 ? port : 5000,
    jwtSecret: JWT_SECRET,
    jwtExpiresIn: readString('JWT_EXPIRES_IN') ?? '7d',
    jwtIssuer: readString('JWT_ISSUER') ?? 'farmlink',
    jwtAudience: readString('JWT_AUDIENCE') ?? 'farmlink-app',
    databaseUrl: DATABASE_URL,
    allowedOrigins,
    // Wallet top-ups and demo-only data must never be enabled in production.
    demoMode: (readString('DEMO_MODE') ?? (isProduction ? 'false' : 'true')) === 'true',
    logLevel: readString('LOG_LEVEL') ?? 'info',
    openrouterApiKey: readString('OPENROUTER_API_KEY'),
    openrouterModel: readString('OPENROUTER_MODEL') ?? 'nvidia/nemotron-3.5-lightning:free',
    // The agric-news fetcher currently uses mock articles; do not seed fake news
    // in production unless explicitly enabled.
    newsFetchEnabled: (readString('NEWS_FETCH_ENABLED') ?? (isProduction ? 'false' : 'true')) === 'true',
    // Optional external wholesale market data feed (e.g., Esoko, MoFA, or regional exchange JSON API).
    wholesaleFeedUrl: readString('WHOLESALE_MARKET_FEED_URL'),
    wholesaleFeedApiKey: readString('WHOLESALE_MARKET_FEED_API_KEY'),
    wholesaleFeedName: readString('WHOLESALE_MARKET_FEED_NAME') ?? 'External Wholesale Feed',
    cloudinary: {
        cloudName: readString('CLOUDINARY_CLOUD_NAME') ?? readString('CLOUD_NAME'),
        apiKey: readString('CLOUDINARY_API_KEY') ?? readString('API_KEY'),
        apiSecret: readString('CLOUDINARY_API_SECRET') ?? readString('API_SECRET'),
    },
    seedAdminEmail: readString('SEED_ADMIN_EMAIL'),
    seedAdminPassword: readString('SEED_ADMIN_PASSWORD'),
} as const;

export type Env = typeof env;
