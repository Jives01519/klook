import photoManifest from '@/data/warehouseProductPhotos.json';
import type { MembershipLevel } from '@/types/membership';

type WarehousePhotoLevel = 'normal' | 'silver' | 'gold';
type PhotoSource = {
  archive: 'level-one' | 'level-two' | 'level-three';
  entry: string;
};

const photos = photoManifest as Partial<Record<WarehousePhotoLevel, Record<string, PhotoSource>>>;
const photoLevels: WarehousePhotoLevel[] = ['normal', 'silver', 'gold'];

export interface BundledWarehouseProductPhoto {
  level: WarehousePhotoLevel;
  name: string;
  image: string;
}

function getPhotoPath(level: WarehousePhotoLevel, productName: string): string {
  const filename = productName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `/warehouse-products/${level}/${filename}.jpg`;
}

export const bundledWarehouseProductPhotos: BundledWarehouseProductPhoto[] = photoLevels.flatMap(level =>
  Object.keys(photos[level] ?? {}).map(name => ({
    level,
    name,
    image: getPhotoPath(level, name),
  }))
);

export function getShuffledBundledWarehouseProductPhotos(seed: number): BundledWarehouseProductPhoto[] {
  const shuffled = [...bundledWarehouseProductPhotos];
  let state = Math.trunc(seed) % 2147483647;
  if (state <= 0) state += 2147483646;

  for (let i = shuffled.length - 1; i > 0; i--) {
    state = (state * 16807) % 2147483647;
    const index = Math.floor(((state - 1) / 2147483646) * (i + 1));
    [shuffled[i], shuffled[index]] = [shuffled[index], shuffled[i]];
  }

  return shuffled;
}

export function getWarehouseProductPhoto(level: MembershipLevel, productName: string): string | null {
  if (level !== 'normal' && level !== 'silver' && level !== 'gold') return null;
  const photo = photos[level]?.[productName];
  if (!photo) return null;

  return getPhotoPath(level, productName);
}
