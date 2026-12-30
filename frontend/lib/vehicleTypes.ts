/** Vehicle types available for logistics operators in Ghana. */
export const VEHICLE_TYPES = [
  'Motorcycle',
  'Tricycle',
  'Pickup Truck',
  'Van',
  '10-Ton Truck',
  'Cold Storage Van',
  'Trailer',
] as const;

export type VehicleType = (typeof VEHICLE_TYPES)[number];