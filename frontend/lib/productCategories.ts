/** Base product categories supported by the FarmLink marketplace. */
export const PRODUCT_CATEGORIES = [
  { id: 'VEGETABLES', label: 'Vegetables', icon: '🥬' },
  { id: 'FRUITS', label: 'Fruits', icon: '🍎' },
  { id: 'GRAINS', label: 'Grains', icon: '🌾' },
  { id: 'TUBERS', label: 'Tubers & Roots', icon: '🍠' },
  { id: 'LEGUMES', label: 'Legumes & Pulses', icon: '🫘' },
  { id: 'SPICES', label: 'Spices & Herbs', icon: '🌶️' },
  { id: 'NUTS', label: 'Nuts & Seeds', icon: '🥜' },
  { id: 'CASH_CROPS', label: 'Cash Crops', icon: '☕' },
  { id: 'DAIRY', label: 'Dairy', icon: '🥛' },
  { id: 'MEAT', label: 'Meat', icon: '🥩' },
  { id: 'POULTRY', label: 'Poultry & Eggs', icon: '🐔' },
  { id: 'SEAFOOD', label: 'Fish & Seafood', icon: '🐟' },
  { id: 'LIVESTOCK', label: 'Livestock', icon: '🐐' },
  { id: 'PROCESSED', label: 'Processed & Oils', icon: '🍯' },
  { id: 'INPUTS', label: 'Seeds & Inputs', icon: '🌱' },
  { id: 'OTHER', label: 'Other', icon: '📦' },
] as const;

export type ProductCategoryId = (typeof PRODUCT_CATEGORIES)[number]['id'];

export const ALL_CATEGORY_OPTION = {
  id: 'ALL',
  label: 'All Produce',
  icon: '🧺',
} as const;

export const MARKETPLACE_CATEGORIES = [
  ALL_CATEGORY_OPTION,
  ...PRODUCT_CATEGORIES,
] as const;

export const ALLOWED_CATEGORY_FILTERS = new Set<string>(
  MARKETPLACE_CATEGORIES.map((category) => category.id)
);

export const CATEGORY_ICONS: Record<string, string> = Object.fromEntries(
  PRODUCT_CATEGORIES.map((category) => [category.id, category.icon])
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

/** Returns the display emoji icon for a product category enum value. */
export function getCategoryIcon(value?: string): string {
  if (!value) return '📦';
  return CATEGORY_ICONS[value.trim().toUpperCase()] ?? '📦';
}
