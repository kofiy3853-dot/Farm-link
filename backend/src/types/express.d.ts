import type { TokenPayload } from '../utils/jwt.js';

declare global {
    namespace Express {
        interface Request {
            /** Populated by the `authenticate` middleware. */
            user?: TokenPayload;
        }
    }
}

export {};
