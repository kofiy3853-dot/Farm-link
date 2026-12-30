import { Role } from '@prisma/client';

/** Shared shape for `AuthRequest` consumers in services/controllers. */
export interface AuthUser {
    id: string;
    role: Role;
}

export interface AuthRequest {
    user: AuthUser;
}
