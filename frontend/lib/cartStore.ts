'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  imageUrl?: string;
  category?: string;
  region: string;
  farmerId?: string;
  farmerName?: string;
  minOrderQuantity: number;
  availableQuantity: number;
  isOrganic?: boolean;
  qualityGrade?: string;
  quantity: number;
}

export type AddToCartInput = Omit<CartItem, 'quantity'>;

interface CartState {
  items: CartItem[];
  isDrawerOpen: boolean;
  addItem: (item: AddToCartInput, qty?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  removeItemsByIds: (productIds: string[]) => void;
  clearCart: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
}

function clampQty(qty: number, minQty: number, availableQty: number): number {
  const min = Math.max(1, Math.floor(minQty || 1));
  const max = Math.max(min, Math.floor(availableQty || min));
  const parsed = Number.isFinite(qty) ? Math.floor(qty) : min;
  return Math.min(max, Math.max(min, parsed));
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isDrawerOpen: false,

      addItem: (item, qty) => {
        const min = Math.max(1, Math.floor(item.minOrderQuantity || 1));
        const max = Math.max(min, Math.floor(item.availableQuantity || min));
        const requested = qty ?? min;
        const existing = get().items.find((i) => i.productId === item.productId);

        if (existing) {
          const nextQty = clampQty(existing.quantity + requested, min, max);
          set({
            items: get().items.map((i) =>
              i.productId === item.productId
                ? {
                    ...item,
                    minOrderQuantity: min,
                    availableQuantity: max,
                    quantity: nextQty,
                  }
                : i
            ),
          });
          return;
        }

        const initialQty = clampQty(requested, min, max);
        set({
          items: [
            ...get().items,
            {
              ...item,
              minOrderQuantity: min,
              availableQuantity: max,
              quantity: initialQty,
            },
          ],
        });
      },

      updateQuantity: (productId, quantity) => {
        set({
          items: get().items.map((item) =>
            item.productId === productId
              ? {
                  ...item,
                  quantity: clampQty(
                    quantity,
                    item.minOrderQuantity,
                    item.availableQuantity
                  ),
                }
              : item
          ),
        });
      },

      removeItem: (productId) => {
        set({
          items: get().items.filter((i) => i.productId !== productId),
        });
      },

      removeItemsByIds: (productIds) => {
        const idSet = new Set(productIds);
        set({
          items: get().items.filter((i) => !idSet.has(i.productId)),
        });
      },

      clearCart: () => set({ items: [] }),
      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),
      toggleDrawer: () => set({ isDrawerOpen: !get().isDrawerOpen }),
    }),
    {
      name: 'farmlink-cart-store',
      partialize: (state) => ({ items: state.items }),
    }
  )
);
