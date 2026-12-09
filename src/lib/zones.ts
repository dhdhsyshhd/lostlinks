import type { CampusZone, HeldAtDesk, ItemCategory } from './types.ts';

export const CAMPUS_ZONES: CampusZone[] = [
  'Library',
  'Hostel A',
  'Hostel B',
  'Cafeteria',
  'Sports Ground',
  'Academic Block',
  'Parking',
  'Admin Block',
];

export const HELD_AT_DESKS: HeldAtDesk[] = [
  'Security Desk',
  'Library Desk',
  'Cafeteria Desk',
];

export const ITEM_CATEGORIES: ItemCategory[] = [
  'Wallet',
  'ID Card',
  'Water Bottle',
  'Umbrella',
  'Electronics',
  'Keys',
  'Apparel',
  'Book',
  'Phone Accessory',
  'Eyewear',
  'Other',
];

export const ZONE_ADJACENCY: Record<CampusZone, CampusZone[]> = {
  Library: ['Academic Block', 'Admin Block', 'Cafeteria'],
  'Hostel A': ['Hostel B', 'Cafeteria', 'Sports Ground'],
  'Hostel B': ['Hostel A', 'Sports Ground', 'Parking'],
  Cafeteria: ['Library', 'Hostel A', 'Academic Block'],
  'Sports Ground': ['Hostel A', 'Hostel B', 'Parking'],
  'Academic Block': ['Library', 'Cafeteria', 'Admin Block'],
  Parking: ['Admin Block', 'Hostel B', 'Sports Ground'],
  'Admin Block': ['Library', 'Academic Block', 'Parking'],
};

export function getZoneProximityScore(zoneA: CampusZone, zoneB: CampusZone): {
  score: number;
  relation: 'same' | 'adjacent' | 'distant';
} {
  if (zoneA === zoneB) {
    return { score: 100, relation: 'same' };
  }
  if (ZONE_ADJACENCY[zoneA]?.includes(zoneB)) {
    return { score: 60, relation: 'adjacent' };
  }
  return { score: 20, relation: 'distant' };
}
