/**
 * Ghana's 16 administrative regions, used for delivery destination choices.
 * Keep this list in sync anywhere a region selector is rendered.
 */
export const GHANA_REGIONS = [
  'Greater Accra',
  'Ashanti Region',
  'Eastern Region',
  'Central Region',
  'Western Region',
  'Western North Region',
  'Volta Region',
  'Oti Region',
  'Northern Region',
  'Savannah Region',
  'North East Region',
  'Upper East Region',
  'Upper West Region',
  'Bono Region',
  'Bono East Region',
  'Ahafo Region',
] as const;

export type GhanaRegion = (typeof GHANA_REGIONS)[number];
