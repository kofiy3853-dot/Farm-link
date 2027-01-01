/** Base product categories supported by the FarmLink marketplace. */
export const PRODUCT_CATEGORIES = [
  { id: 'VEGETABLES', label: 'Vegetables' },
  { id: 'FRUITS', label: 'Fruits' },
  { id: 'GRAINS', label: 'Grains' },
  { id: 'TUBERS', label: 'Tubers & Roots' },
  { id: 'LEGUMES', label: 'Legumes & Pulses' },
  { id: 'SPICES', label: 'Spices & Herbs' },
  { id: 'NUTS', label: 'Nuts & Seeds' },
  { id: 'CASH_CROPS', label: 'Cash Crops' },
  { id: 'DAIRY', label: 'Dairy' },
  { id: 'MEAT', label: 'Meat' },
  { id: 'POULTRY', label: 'Poultry & Eggs' },
  { id: 'SEAFOOD', label: 'Fish & Seafood' },
  { id: 'LIVESTOCK', label: 'Livestock' },
  { id: 'PROCESSED', label: 'Processed & Oils' },
  { id: 'INPUTS', label: 'Seeds & Inputs' },
  { id: 'OTHER', label: 'Other' },
] as const;

export type ProductCategoryId = (typeof PRODUCT_CATEGORIES)[number]['id'];

export const ALL_CATEGORY_OPTION = {
  id: 'ALL',
  label: 'All Produce',
} as const;

export const MARKETPLACE_CATEGORIES = [
  ALL_CATEGORY_OPTION,
  ...PRODUCT_CATEGORIES,
] as const;

export const ALLOWED_CATEGORY_FILTERS = new Set<string>(
  MARKETPLACE_CATEGORIES.map((category) => category.id)
);

const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  PRODUCT_CATEGORIES.map((category) => [category.id, category.label])
);

/** Returns a human-readable label for a product category enum value. */
export function formatCategory(value?: string, fallback = ''): string {
  if (!value) return fallback;
  const normalized = value.trim().toUpperCase();
  if (CATEGORY_LABELS[normalized]) return CATEGORY_LABELS[normalized];
  return normalized
    .split('_')
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(' ');
}
