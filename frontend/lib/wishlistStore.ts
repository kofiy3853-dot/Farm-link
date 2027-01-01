'use client';

import { create } from 'zustand';
import api from './api';

export interface WishlistProduct {
  id: string;
  name: string;
  price: number;
  imageUrls?: string[];
  category?: string;
  region: string;
  availableQuantity: number;
  minOrderQuantity?: number;
  qualityGrade?: string;
  isOrganic?: boolean;
  isSoldOut?: boolean;
  farmer?: {
    id: string;
    name: string;
    isVerified?: boolean;
    rating?: number;
  };
}

export interface WishlistEntry {
  id: string;
  productId: string;
  addedAt: string;
  product: WishlistProduct;
}

interface WishlistResponse {
  items: WishlistEntry[];
  productIds: string[];
}

const STORAGE_KEY = 'mp-wishlist';
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

function readLocalIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

function writeLocalIds(ids: string[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    /* ignore storage quota errors */
  }
}

interface WishlistState {
  productIds: string[];
  items: WishlistEntry[];
  isLoading: boolean;
  syncedUserId: string | null;

  hydrateGuest: () => void;
  syncWithServer: (userId?: string | null) => Promise<void>;
  refreshWishlist: (isAuthenticated: boolean) => Promise<void>;
  toggleWishlist: (productId: string, isAuthenticated: boolean) => Promise<'added' | 'removed' | 'error'>;
  resetSync: () => void;
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  productIds: readLocalIds(),
  items: [],
  isLoading: false,
  syncedUserId: null,

  hydrateGuest: () => {
    set({ productIds: readLocalIds() });
  },

  syncWithServer: async (userId) => {
    if (!userId) {
      set({ syncedUserId: null, items: [], productIds: readLocalIds() });
      return;
    }
    if (get().syncedUserId === userId) return;

    set({ isLoading: true });
    try {
      const localValidIds = readLocalIds().filter((id) => OBJECT_ID_REGEX.test(id));
      const { data } = await api.post<WishlistResponse>('/wishlist/sync', {
        productIds: localValidIds,
      });
      const productIds = Array.isArray(data?.productIds) ? data.productIds : [];
      const items = Array.isArray(data?.items) ? data.items : [];
      writeLocalIds(productIds);
      set({ productIds, items, syncedUserId: userId, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  refreshWishlist: async (isAuthenticated) => {
    if (!isAuthenticated) {
      set({ productIds: readLocalIds(), items: [] });
      return;
    }

    set({ isLoading: true });
    try {
      const { data } = await api.get<WishlistResponse>('/wishlist');
      const productIds = Array.isArray(data?.productIds) ? data.productIds : [];
      const items = Array.isArray(data?.items) ? data.items : [];
      writeLocalIds(productIds);
      set({ productIds, items, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  toggleWishlist: async (productId, isAuthenticated) => {
    const prevIds = get().productIds;
    const prevItems = get().items;
    const wasWishlisted = prevIds.includes(productId);
    const optimisticIds = wasWishlisted
      ? prevIds.filter((id) => id !== productId)
      : [productId, ...prevIds];

    writeLocalIds(optimisticIds);
    set({
      productIds: optimisticIds,
      items: wasWishlisted ? prevItems.filter((item) => item.productId !== productId) : prevItems,
    });

    if (!isAuthenticated) {
      return wasWishlisted ? 'removed' : 'added';
    }

    try {
      const { data } = wasWishlisted
        ? await api.delete<WishlistResponse>(`/wishlist/${productId}`)
        : await api.post<WishlistResponse>('/wishlist', { productId });

      const productIds = Array.isArray(data?.productIds) ? data.productIds : optimisticIds;
      const items = Array.isArray(data?.items) ? data.items : prevItems;
      writeLocalIds(productIds);
      set({ productIds, items });
      return wasWishlisted ? 'removed' : 'added';
    } catch {
      writeLocalIds(prevIds);
      set({ productIds: prevIds, items: prevItems });
      return 'error';
    }
  },

  resetSync: () => {
    set({ syncedUserId: null, items: [], productIds: readLocalIds() });
  },
}));
