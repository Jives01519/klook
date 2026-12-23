import { supabase } from '@/integrations/supabase/client';
import type { MembershipLevel as RootMembershipLevel } from '@/types/membership';

export interface HomepageContentItem {
  id: string;
  title: string;
  type: 'banner' | 'feature' | 'promo';
  url: string;
  description?: string;
}

export interface CarouselPoster {
  id: string;
  title: string;
  url: string;
}

export interface CarouselProduct {
  id: number;
  title: string;
  price: number;
  image: string;
  brand: string;
  tag: string;
  rating: number;
  reviews: number;
  likes: number;
  sold: number;
}

const hotelCarouselListings = [
  { title: 'Harbourlight Hotel - Marina View King Room', city: 'Singapore', image: 'photo-1566073771259-6a8506099945' },
  { title: 'The Linden House - Garden Suite', city: 'Kyoto', image: 'photo-1510798831971-661eb04b3739' },
  { title: 'Coastline Retreat - Oceanfront Room', city: 'Bali', image: 'photo-1571896349842-33c89424de2d' },
  { title: 'Old Town House - Heritage Room', city: 'Prague', image: 'photo-1564013799919-ab600027ffc6' },
  { title: 'Bluewater Hotel - Deluxe Twin Room', city: 'Phuket', image: 'photo-1582719508461-905c673771fd' },
  { title: 'The Juniper - Boutique King Room', city: 'Vancouver', image: 'photo-1611892440504-42a792e24d32' },
  { title: 'Summit Lodge - Alpine Suite', city: 'Queenstown', image: 'photo-1518732714860-b62714ce0c59' },
  { title: 'Cedar Bay Resort - Beach Villa', city: 'Langkawi', image: 'photo-1571896349842-33c89424de2d' },
  { title: 'The Meridian - Skyline Suite', city: 'Seoul', image: 'photo-1590490360182-c33d57733427' },
  { title: 'Willow Park Hotel - Courtyard Room', city: 'London', image: 'photo-1566665797739-1674de7a421a' },
  { title: 'Palm House - Poolside Suite', city: 'Dubai', image: 'photo-1571896349842-33c89424de2d' },
  { title: 'The Lantern - Riverside Room', city: 'Hoi An', image: 'photo-1566073771259-6a8506099945' },
  { title: 'Crownline Hotel - Executive King Room', city: 'New York', image: 'photo-1564013799919-ab600027ffc6' },
  { title: 'Rosewood Lane - Family Suite', city: 'Paris', image: 'photo-1611892440504-42a792e24d32' },
  { title: 'Cloud Nine Lodge - Mountain View Room', city: 'Interlaken', image: 'photo-1518732714860-b62714ce0c59' },
  { title: 'Marina Bay Sands - Premier Suite', city: 'Singapore', image: 'photo-1590490360182-c33d57733427' },
];

const hotelPhotoUrl = (image: string) => `https://images.unsplash.com/${image}?w=600&h=400&fit=crop`;

function createCarouselStays(startId: number, nightlyRate: number): CarouselProduct[] {
  return hotelCarouselListings.map((stay, index) => ({
    id: startId + index,
    title: stay.title,
    price: nightlyRate + index * 7,
    image: hotelPhotoUrl(stay.image),
    brand: stay.city,
    tag: ['Top Rated', 'Breakfast', 'City View', 'Guest Favorite'][index % 4],
    rating: Number((4.5 + (index % 6) / 10).toFixed(1)),
    reviews: 180 + index * 47,
    likes: 90 + index * 31,
    sold: 45 + index * 23,
  }));
}

const defaultCarouselProducts = createCarouselStays(1, 115);
const silverProducts = createCarouselStays(101, 225);
const goldProducts = createCarouselStays(201, 395);
const platinumProducts = createCarouselStays(301, 825);
const diamondProducts = createCarouselStays(401, 1450);
const trialProducts: CarouselProduct[] = [];
type _Lvl = 'trial' | 'normal' | 'silver' | 'gold' | 'platinum' | 'diamond';
const levelDefaults: Record<_Lvl, CarouselProduct[]> = {
  trial: trialProducts,
  normal: defaultCarouselProducts,
  silver: silverProducts,
  gold: goldProducts,
  platinum: platinumProducts,
  diamond: diamondProducts,
};

type MembershipLevel = RootMembershipLevel;
const MEMBERSHIP_LEVELS: MembershipLevel[] = ['trial', 'normal', 'silver', 'gold', 'platinum', 'diamond'];

function normalizeCarouselProductPhotos(products: CarouselProduct[], level: MembershipLevel): CarouselProduct[] {
  const defaultPhotos = new Map((levelDefaults[level] ?? []).map(product => [product.id, product]));
  return products.map(product => {
    const defaultPhoto = defaultPhotos.get(product.id);
    if (
      !product ||
      !defaultPhoto ||
      product.image === defaultPhoto.image ||
      product.brand === defaultPhoto.brand
    ) return product;
    return { ...product, ...defaultPhoto };
  });
}

// Keep using localStorage for carousel products for now (they contain no sensitive data and work well sync)
function getCarouselKey(level: MembershipLevel): string {
  return `dm_carousel_products_${level}`;
}

export function getCarouselProducts(level?: MembershipLevel): CarouselProduct[] {
  if (!level) {
    try {
      const data = localStorage.getItem('dm_carousel_products');
      return normalizeCarouselProductPhotos(data ? JSON.parse(data) : defaultCarouselProducts, 'normal');
    } catch { return defaultCarouselProducts; }
  }
  try {
    const data = localStorage.getItem(getCarouselKey(level));
    if (data) return normalizeCarouselProductPhotos(JSON.parse(data), level);
    return levelDefaults[level] || defaultCarouselProducts;
  } catch { return levelDefaults[level] || defaultCarouselProducts; }
}

export function saveCarouselProducts(products: CarouselProduct[], level?: MembershipLevel) {
  if (level) {
    localStorage.setItem(getCarouselKey(level), JSON.stringify(products));
  } else {
    localStorage.setItem('dm_carousel_products', JSON.stringify(products));
  }
}

export function getAllLevelCarouselProducts(): Record<MembershipLevel, CarouselProduct[]> {
  const result = {} as Record<MembershipLevel, CarouselProduct[]>;
  for (const level of MEMBERSHIP_LEVELS) {
    result[level] = getCarouselProducts(level);
  }
  return result;
}

// ---- Cloud-synced carousel products (shared across all devices) ----

function cloudKey(level: MembershipLevel) {
  return `carousel_products_${level}`;
}

export async function fetchCarouselProductsFromCloud(level: MembershipLevel): Promise<CarouselProduct[] | null> {
  try {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', cloudKey(level))
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const v: any = (data as any).value;
    const items = Array.isArray(v) ? v : v?.items;
    if (Array.isArray(items)) {
      const normalized = normalizeCarouselProductPhotos(items as CarouselProduct[], level);
      // mirror to localStorage cache so sync getter returns same data
      try { localStorage.setItem(getCarouselKey(level), JSON.stringify(normalized)); } catch {}
      return normalized;
    }
    return null;
  } catch (error) {
    console.error(`fetchCarouselProductsFromCloud(${level}) error`, error);
    return null;
  }
}

export async function saveCarouselProductsToCloud(items: CarouselProduct[], level: MembershipLevel): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('platform_settings')
      .upsert([{ key: cloudKey(level), value: { items } as any, updated_at: new Date().toISOString() }], { onConflict: 'key' });
    if (error) { console.error('saveCarouselProductsToCloud error', error); return false; }
    saveCarouselProducts(items, level);
    return true;
  } catch (e) { console.error(e); return false; }
}

export function subscribeCarouselProducts(level: MembershipLevel, cb: (items: CarouselProduct[]) => void): () => void {
  const channel = supabase
    .channel(`carousel-${level}-${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'platform_settings', filter: `key=eq.${cloudKey(level)}` }, (payload: any) => {
      const v = payload.new?.value;
      const items = Array.isArray(v) ? v : v?.items;
      if (Array.isArray(items)) {
        const normalized = normalizeCarouselProductPhotos(items as CarouselProduct[], level);
        try { localStorage.setItem(getCarouselKey(level), JSON.stringify(normalized)); } catch {}
        cb(normalized);
      }
    })
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}

export { MEMBERSHIP_LEVELS, type MembershipLevel as ContentMembershipLevel };
