export interface EmployeeLevel {
  level: string;
  perks: string[];
}

export const DEFAULT_EMPLOYEE_LEVELS: EmployeeLevel[] = [
  { level: 'Normal', perks: ['Access to standard hotel listing review assignments', 'Explore city hotels, guest rooms, and nightly rate details', 'Hospitality rewards of 0.50% per completed stay review - up to 45 reviews per set', 'Standard member features'] },
  { level: 'Silver', perks: ['Access to standard hotel listing review assignments', 'Explore city hotels, guest rooms, and nightly rate details', 'Hospitality rewards of 0.75% per completed stay review - up to 50 reviews per set', 'Standard member features'] },
  { level: 'Gold', perks: ['Access to expanded hotel and resort review assignments', 'Review property amenities, room details, and nightly rates', 'Hospitality rewards of 1.00% per completed stay review - up to 55 reviews per set', 'Standard member features'] },
  { level: 'Platinum', perks: ['Access to premium hotel and resort review assignments', 'Review property amenities, room details, and nightly rates', 'Hospitality rewards of 1.25% per completed stay review - up to 60 reviews per set', 'Premium member features'] },
  { level: 'Diamond', perks: ['Access to premium hotel and resort review assignments', 'Review property amenities, room details, and nightly rates', 'Hospitality rewards of 1.50% per completed stay review - up to 65 reviews per set', 'Premium member features'] },
];
