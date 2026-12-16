import photoManifest from '@/data/warehouseProductPhotos.json';
import type { MembershipLevel } from '@/types/membership';

type WarehousePhotoLevel = 'normal' | 'silver' | 'gold';
type PhotoSource = {
  archive: 'level-one' | 'level-two' | 'level-three';
  entry: string;
};

const photos = photoManifest as Partial<Record<WarehousePhotoLevel, Record<string, PhotoSource>>>;

export function getWarehouseProductPhoto(level: MembershipLevel, productName: string): string | null {
  if (level !== 'normal' && level !== 'silver' && level !== 'gold') return null;
  const photo = photos[level]?.[productName];
  if (!photo) return null;

  const filename = productName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `/warehouse-products/${level}/${filename}.jpg`;
}
