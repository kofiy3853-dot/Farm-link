import { create } from 'zustand';
import { API_BASE_URL } from './api-base';

export interface User {
    id: string;
    name: string;
    email: string;
    role: 'CUSTOMER' | 'FARMER' | 'ADMIN' | 'LOGISTICS' | 'EXPERT';
    isVerified?: boolean;
    avatarUrl?: string | null;
    rating?: number;
    totalSales?: number;
    farmName?: string | null;
    farmSize?: number | null;
    experienceYears?: number | null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    certifications?: any;
    district?: string | null;
    region?: string | null;
    community?: string | null;
    phone?: string | null;
    businessName?: string | null;
    industryType?: string | null;
    businessLicense?: string | null;
    onTimePaymentRate?: number | null;
    fleetSize?: number | null;
    vehicleTypes?: string[] | null;
    serviceRegions?: string[] | null;
    cargoCategories?: string[] | null;
    deliverySuccessRate?: number | null;
    expertiseAreas?: string[] | null;
    availabilityNote?: string | null;
    bio?: string | null;
}

interface AuthState {
    user: User | null;
    token: string | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (user: User, token?: string) => void;
    setUser: (user: User) => void;
    logout: () => void;
    initAuth: () => Promise<void>;
}

export const getDashboardPath = (role?: string) => {
    switch (role) {
        case 'FARMER':
            return '/dashboard';
        case 'ADMIN':
            return '/admin';
        case 'LOGISTICS':
            return '/logistics-dashboard';
        case 'EXPERT':
            return '/expert-dashboard';
        case 'CUSTOMER':
        default:
            return '/buyer-dashboard';
    }
};

export const useAuthStore = create<AuthState>((set, get) => ({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: true, // loading until initAuth runs on client

    login: (user, token) => {
        const nextToken = token ?? get().token ?? (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
        if (typeof window !== 'undefined') {
            if (nextToken) localStorage.setItem('token', nextToken);
            localStorage.setItem('user', JSON.stringify(user));
        }
        set({ user, token: nextToken, isAuthenticated: Boolean(nextToken) });
    },

    setUser: (user) => {
        if (typeof window !== 'undefined') {
            localStorage.setItem('user', JSON.stringify(user));
        }
        set({ user, isAuthenticated: Boolean(get().token) });
    },

    logout: () => {
        if (typeof window !== 'undefined') {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
        }
        set({ user: null, token: null, isAuthenticated: false, isLoading: false });
    },

    initAuth: async () => {
        if (typeof window === 'undefined') {
            set({ user: null, token: null, isAuthenticated: false, isLoading: false });
            return;
        }

        const token = localStorage.getItem('token');
        if (!token) {
            localStorage.removeItem('user');
            set({ user: null, token: null, isAuthenticated: false, isLoading: false });
            return;
        }

        // Optimistically hydrate UI, then verify with the server to avoid stale/forged local state.
        let cachedUser: User | null = null;
        const cachedUserStr = localStorage.getItem('user');
        if (cachedUserStr) {
            try {
                cachedUser = JSON.parse(cachedUserStr) as User;
            } catch {
                localStorage.removeItem('user');
            }
        }
        set({ user: cachedUser, token, isAuthenticated: true, isLoading: true });

        try {
            const res = await fetch(`${API_BASE_URL}/auth/me`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (res.status === 401 || res.status === 403) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                set({ user: null, token: null, isAuthenticated: false, isLoading: false });
                return;
            }

            if (!res.ok) {
                // Transient server issue: keep the local session so the user isn't logged out unexpectedly.
                set({ user: cachedUser, token, isAuthenticated: true, isLoading: false });
                return;
            }

            const user = (await res.json()) as User;
            localStorage.setItem('user', JSON.stringify(user));
            set({ user, token, isAuthenticated: true, isLoading: false });
        } catch {
            // Network error/offline: keep cached session; protected API calls will revalidate later.
            set({ user: cachedUser, token, isAuthenticated: true, isLoading: false });
        }
    }
}));

