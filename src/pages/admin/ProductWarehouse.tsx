import { useState, useRef, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { MEMBERSHIP_LABELS, type MembershipLevel } from '@/types/membership';
import { Plus, Trash2, Image as ImageIcon, Edit, Users, Upload, X, Lock, Unlock } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { hasSuperAdminAccess } from '@/lib/userStore';
import { fetchPlatformSetting, savePlatformSetting, subscribePlatformSetting } from '@/lib/platformStateStore';

async function uploadProductImage(file: File): Promise<string | null> {
  if (!file.type.startsWith('image/')) { toast.error('Please upload an image file'); return null; }
  if (file.size > 10 * 1024 * 1024) { toast.error('Image must be under 10MB'); return null; }
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
  const { error } = await supabase.storage
    .from('warehouse-products')
    .upload(path, file, { cacheControl: '31536000', upsert: false, contentType: file.type });
  if (error) { toast.error('Upload failed: ' + error.message); return null; }
  return supabase.storage.from('warehouse-products').getPublicUrl(path).data.publicUrl;
}

interface Product {
  id: string;
  name: string;
  image: string;
  price: number;
  description: string;
  commission: number;
  assigned: number;
  total: number;
}

export interface PremiumProduct {
  id: string;
  name: string;
  image: string;
  price: number;
  commission: number;
  description: string;
  // Second product in the combo
  name2: string;
  image2: string;
  price2: number;
}

type GroupProducts = Product[];
type DayData = { a: GroupProducts; b: GroupProducts };
type WarehouseData = Record<MembershipLevel, Record<number, DayData>>;
type PremiumWarehouseData = Record<MembershipLevel, PremiumProduct[]>;

const levels: MembershipLevel[] = ['trial', 'normal', 'silver', 'gold', 'platinum', 'diamond'];

const hotelStays: { name: string; price: number; desc: string; img: string }[] = [
  { name: 'Harbourlight Hotel - Marina View King Room', price: 48, desc: 'King room with marina views, complimentary Wi-Fi, and breakfast options.', img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&h=400&fit=crop' },
  { name: 'The Linden House - Garden Suite', price: 46, desc: 'Quiet garden-facing suite with a separate sitting area and daily housekeeping.', img: 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?w=600&h=400&fit=crop' },
  { name: 'Coastline Retreat - Oceanfront Room', price: 52, desc: 'Oceanfront guest room with a private balcony and resort access.', img: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600&h=400&fit=crop' },
  { name: 'Old Town House - Heritage Room', price: 42, desc: 'Restored heritage room near historic district dining and attractions.', img: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=600&h=400&fit=crop' },
  { name: 'Bluewater Hotel - Deluxe Twin Room', price: 44, desc: 'Spacious twin room with pool access and family-friendly amenities.', img: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=600&h=400&fit=crop' },
  { name: 'The Juniper - Boutique King Room', price: 51, desc: 'Boutique king room with a lounge area and locally inspired design.', img: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=600&h=400&fit=crop' },
  { name: 'Summit Lodge - Alpine Suite', price: 49, desc: 'Mountain-view suite with a fireplace and access to walking trails.', img: 'https://images.unsplash.com/photo-1518732714860-b62714ce0c59?w=600&h=400&fit=crop' },
  { name: 'Cedar Bay Resort - Beach Villa', price: 53, desc: 'Private beach villa with a terrace, garden, and resort dining nearby.', img: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600&h=400&fit=crop' },
  { name: 'The Meridian - Skyline Suite', price: 47, desc: 'High-floor suite with city skyline views and an in-room workspace.', img: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=600&h=400&fit=crop' },
  { name: 'Willow Park Hotel - Courtyard Room', price: 39, desc: 'Comfortable courtyard room with breakfast and fitness-centre access.', img: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=600&h=400&fit=crop' },
  { name: 'Palm House - Poolside Suite', price: 50, desc: 'Poolside suite with a furnished patio and resort amenities.', img: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600&h=400&fit=crop' },
  { name: 'The Lantern - Riverside Room', price: 45, desc: 'Riverside room with a balcony and walkable access to the old town.', img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&h=400&fit=crop' },
  { name: 'Crownline Hotel - Executive King Room', price: 53, desc: 'Executive king room with lounge access and late checkout options.', img: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=600&h=400&fit=crop' },
  { name: 'Rosewood Lane - Family Suite', price: 48, desc: 'Family suite with connecting sleeping areas and a kitchenette.', img: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=600&h=400&fit=crop' },
  { name: 'Cloud Nine Lodge - Mountain View Room', price: 46, desc: 'Mountain-view room with a private balcony and complimentary breakfast.', img: 'https://images.unsplash.com/photo-1518732714860-b62714ce0c59?w=600&h=400&fit=crop' },
  { name: 'Marina Bay Sands - Premier Suite', price: 53, desc: 'Premier suite with skyline views, lounge access, and hotel amenities.', img: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=600&h=400&fit=crop' },
  { name: 'Harbourlight Hotel - Deluxe Queen Room', price: 38, desc: 'Queen room with harbour views, Wi-Fi, and flexible breakfast options.', img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&h=400&fit=crop' },
  { name: 'The Linden House - Courtyard King Room', price: 41, desc: 'King room overlooking a landscaped courtyard with daily housekeeping.', img: 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?w=600&h=400&fit=crop' },
  { name: 'Coastline Retreat - Family Beach Suite', price: 52, desc: 'Family suite steps from the beach with resort dining and pool access.', img: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600&h=400&fit=crop' },
  { name: 'Old Town House - Rooftop Suite', price: 50, desc: 'Rooftop suite with historic district views and a separate lounge.', img: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=600&h=400&fit=crop' },
  { name: 'Bluewater Hotel - Ocean View King Room', price: 49, desc: 'King room with ocean views, balcony seating, and pool access.', img: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=600&h=400&fit=crop' },
  { name: 'The Juniper - Signature Suite', price: 52, desc: 'Signature suite with a sitting room and locally sourced welcome amenities.', img: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=600&h=400&fit=crop' },
  { name: 'Summit Lodge - Family Chalet Room', price: 45, desc: 'Family room near alpine trails with breakfast and equipment storage.', img: 'https://images.unsplash.com/photo-1518732714860-b62714ce0c59?w=600&h=400&fit=crop' },
  { name: 'Cedar Bay Resort - Garden Villa', price: 51, desc: 'Garden villa with a private terrace and access to resort facilities.', img: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600&h=400&fit=crop' },
  { name: 'The Meridian - Executive Twin Room', price: 43, desc: 'Executive twin room with a work desk and city transport nearby.', img: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=600&h=400&fit=crop' },
  { name: 'Willow Park Hotel - Park View Suite', price: 47, desc: 'Park-facing suite with a separate lounge and complimentary Wi-Fi.', img: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=600&h=400&fit=crop' },
  { name: 'Palm House - Garden Pool Villa', price: 53, desc: 'Private pool villa stay with garden views and on-site dining options.', img: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600&h=400&fit=crop' },
  { name: 'The Lantern - Heritage Suite', price: 44, desc: 'Heritage suite by the river with a balcony and local dining nearby.', img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&h=400&fit=crop' },
  { name: 'Crownline Hotel - Skyline Suite', price: 52, desc: 'Skyline suite with lounge access, room service, and late checkout.', img: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=600&h=400&fit=crop' },
  { name: 'Rosewood Lane - Garden Family Room', price: 46, desc: 'Garden-facing family room with two sleeping areas and a kitchenette.', img: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=600&h=400&fit=crop' },
];

const levelMultipliers: Record<MembershipLevel, number> = {
  trial: 0.2, normal: 1, silver: 5, gold: 9, platinum: 12, diamond: 15,
};

const levelProductSets: Record<MembershipLevel, { name: string; price: number; desc: string; img: string }[]> = {
  trial: hotelStays.map(stay => ({ ...stay, price: 10 })),
  normal: hotelStays,
  silver: hotelStays.map(stay => ({ ...stay, price: Math.round(stay.price * levelMultipliers.silver) })),
  gold: hotelStays.map(stay => ({ ...stay, price: Math.round(stay.price * levelMultipliers.gold) })),
  platinum: hotelStays.map(stay => ({ ...stay, price: Math.round(stay.price * levelMultipliers.platinum) })),
  diamond: hotelStays.map(stay => ({ ...stay, price: Math.round(stay.price * levelMultipliers.diamond) })),
};

// Hotel-oriented descriptors keep generated room variants readable.
const productPrefixes = [
  '', 'Premium', 'Deluxe', 'Classic', 'Executive', 'Boutique', 'Signature', 'Garden View', 'Oceanfront', 'Heritage',
  'City View', 'Family', 'Grand', 'Luxe', 'Riverside', 'Mountain View', 'Courtyard', 'Premier', 'Coastal', 'Skyline',
];
const productSuffixes = [
  '', 'King Room', 'Queen Room', 'Twin Room', 'Deluxe Room', 'Executive Suite', 'Guest Room', 'Family Suite', 'Garden Suite', 'City Suite',
  'Harbour View Room', 'Ocean View Room', 'Premier Suite', 'Balcony Room', 'Resort Suite', 'Heritage Room', 'Lounge Suite', 'Poolside Room', 'Courtyard Suite', 'Mountain Suite',
];

// Seeded pseudo-random for deterministic shuffling
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function escapeSvgText(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const levelImageThemes: Record<MembershipLevel, { label: string; hueOffset: number }> = {
  trial: { label: 'TRIAL LEVEL', hueOffset: 165 },
  normal: { label: 'NORMAL LEVEL', hueOffset: 12 },
  silver: { label: 'SILVER LEVEL', hueOffset: 210 },
  gold: { label: 'GOLD LEVEL', hueOffset: 42 },
  platinum: { label: 'PLATINUM LEVEL', hueOffset: 282 },
  diamond: { label: 'DIAMOND LEVEL', hueOffset: 168 },
};

function createUniqueProductImage(level: MembershipLevel, name: string, variantKey: string) {
  const seed = Array.from(`${level}-${name}-${variantKey}`).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const theme = levelImageThemes[level];
  const hueA = (seed + theme.hueOffset) % 360;
  const hueB = (hueA + 36) % 360;
  const hueC = (hueA + 180) % 360;
  const initials = escapeSvgText(
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(word => word[0]?.toUpperCase() ?? '')
      .join('') || 'NP'
  );
  const safeName = escapeSvgText(name);
  const safeVariant = escapeSvgText(variantKey.toUpperCase());
  const safeLevel = escapeSvgText(theme.label);
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" role="img" aria-label="${safeName}">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(${hueA} 68% 62%)" />
          <stop offset="100%" stop-color="hsl(${hueB} 72% 42%)" />
        </linearGradient>
        <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsla(0 0% 100% / 0.28)" />
          <stop offset="100%" stop-color="hsla(0 0% 100% / 0.08)" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" rx="28" fill="url(#bg)" />
      <circle cx="322" cy="78" r="72" fill="hsla(${hueC} 90% 92% / 0.18)" />
      <circle cx="92" cy="320" r="92" fill="hsla(0 0% 100% / 0.12)" />
      <rect x="28" y="28" width="344" height="344" rx="26" fill="url(#glass)" stroke="hsla(0 0% 100% / 0.22)" />
      <text x="40" y="82" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="hsla(0 0% 100% / 0.82)">${safeLevel}</text>
      <text x="40" y="208" font-family="Arial, sans-serif" font-size="96" font-weight="700" fill="white">${initials}</text>
      <text x="40" y="262" font-family="Arial, sans-serif" font-size="26" font-weight="700" fill="white">${safeName}</text>
      <text x="40" y="300" font-family="Arial, sans-serif" font-size="18" fill="hsla(0 0% 100% / 0.82)">${safeVariant}</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

const levelPriceRange: Record<MembershipLevel, { min: number; max: number }> = {
  // Tuned so that sum(cost) * commission / 100 across all submissions
  // falls within the target total-earning range per membership level.
  // normal: 30 × 0.5%  → $5–$8
  // silver: 35 × 0.75% → $50–$100
  // gold:   40 × 1%    → $150–$250
  // platinum: 60 × 1.5% → $300–$450
  // diamond: 65 × 2%   → $500–$650
  trial: { min: 5, max: 15 },
  normal: { min: 34, max: 53 },
  silver: { min: 191, max: 380 },
  gold: { min: 375, max: 625 },
  platinum: { min: 445, max: 666 },
  diamond: { min: 500, max: 650 },
};

const levelConfig: Record<MembershipLevel, { count: number; commission: number; dayCount: number }> = {
  trial: { count: 25, commission: 0.5, dayCount: 1 },
  normal: { count: 45, commission: 0.5, dayCount: 5 },
  silver: { count: 50, commission: 0.75, dayCount: 5 },
  gold: { count: 55, commission: 1, dayCount: 5 },
  platinum: { count: 60, commission: 1.5, dayCount: 5 },
  diamond: { count: 65, commission: 2, dayCount: 5 },
};

function clampPrice(price: number, level: MembershipLevel): number {
  const { min, max } = levelPriceRange[level];
  return Math.max(min, Math.min(max, price));
}

// Hotel and guest-room photography used for generated listing variants.
const hotelPhotoIds: string[] = [
  '1566073771259-6a8506099945', '1510798831971-661eb04b3739', '1571896349842-33c89424de2d',
  '1564013799919-ab600027ffc6', '1582719508461-905c673771fd', '1611892440504-42a792e24d32',
  '1518732714860-b62714ce0c59', '1590490360182-c33d57733427', '1566665797739-1674de7a421a',
  '1564501049412-61c2a3083791', '1566665797739-1674de7a421a', '1595576508898-0ad5c879a061',
  '1578683010236-d716f9a3f461', '1602002418082-a4443e081dd1', '1568084680786-a84f91d1153c',
];

function uniqueProductPhoto(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(i);
    hash |= 0;
  }
  const idx = Math.abs(hash) % hotelPhotoIds.length;
  return `https://images.unsplash.com/photo-${hotelPhotoIds[idx]}?w=600&h=400&fit=crop`;
}

// Generate a large unique pool for a level — enough for all 20 groups
function generateExpandedPool(level: MembershipLevel): { name: string; price: number; desc: string; img: string }[] {
  const base = levelProductSets[level];
  const baseProducts = base.map((item, index) => ({
    ...item,
    img: item.img.startsWith('https://') ? item.img : uniqueProductPhoto(`${level}-base-${index}`),
  }));
  const { count, dayCount } = levelConfig[level];
  const totalNeeded = count * dayCount * 2 * 2; // dayCount × 2 groups × 2 to keep room for safe variants
  const pool: { name: string; price: number; desc: string; img: string }[] = [];
  const usedNames = new Set<string>();

  for (const item of baseProducts) {
    pool.push({ ...item, price: clampPrice(item.price, level) });
    usedNames.add(item.name);
  }

  let variantRound = 0;
  while (pool.length < totalNeeded) {
    variantRound++;
    for (const item of baseProducts) {
      if (pool.length >= totalNeeded) break;
      const prefix = productPrefixes[variantRound % productPrefixes.length];
      const suffix = productSuffixes[Math.floor(variantRound / productPrefixes.length) % productSuffixes.length];
      let variantName = item.name;
      if (prefix && suffix) variantName = `${prefix} ${item.name} ${suffix}`;
      else if (prefix) variantName = `${prefix} ${item.name}`;
      else if (suffix) variantName = `${item.name} ${suffix}`;
      else variantName = `${item.name} Var${variantRound}`;

      if (usedNames.has(variantName)) {
        variantName = `${variantName} #${variantRound}`;
      }
      if (usedNames.has(variantName)) continue;
      usedNames.add(variantName);

      const variantImg = uniqueProductPhoto(`${level}-stay-${variantRound}-${pool.length}`);

      const rng = seededRandom(variantRound * 1000 + pool.length);
      const priceFactor = 0.85 + rng() * 0.30;
      const variantPrice = clampPrice(Math.round(item.price * priceFactor), level);

      pool.push({
        name: variantName,
        price: variantPrice,
        desc: item.desc,
        img: variantImg,
      });
    }
  }

  return pool;
}

const expandedPoolCache: Partial<Record<MembershipLevel, { name: string; price: number; desc: string; img: string }[]>> = {};

function getExpandedPool(level: MembershipLevel) {
  if (!expandedPoolCache[level]) {
    expandedPoolCache[level] = generateExpandedPool(level);
  }

  return expandedPoolCache[level]!;
}

const generateProducts = (offset: number, count: number, commission: number, level: MembershipLevel, startIdx: number = 0, day?: number, group?: string): Product[] => {
  const pool = getExpandedPool(level);
  if (startIdx + count > pool.length) {
    throw new Error(`Insufficient unique hotel stays for ${level} assignments.`);
  }
  const products: Product[] = [];
  for (let i = 0; i < count; i++) {
    const item = pool[startIdx + i];
    products.push({
      id: `prod-${level}-d${day || 0}-${group || 'x'}-${offset}-${i}`,
      name: item.name,
      image: item.img,
      price: item.price,
      description: item.desc,
      commission,
      assigned: 0,
      total: 0,
    });
  }
  return products;
};

const WAREHOUSE_STORAGE_KEY = 'dm_product_warehouse';

function hasDuplicateProductsAcrossGroups(levelData: Record<number, DayData>) {
  const seenNames = new Set<string>();
  const seenImages = new Set<string>();

  const dayKeys = Object.keys(levelData).map(n => Number(n)).sort((a, b) => a - b);
  for (const day of dayKeys) {
    for (const group of ['a', 'b'] as const) {
      for (const product of levelData[day]?.[group] ?? []) {
        const normalizedName = product.name.trim().toLowerCase();
        const normalizedImage = product.image.trim();
        if (seenNames.has(normalizedName) || seenImages.has(normalizedImage)) {
          return true;
        }
        seenNames.add(normalizedName);
        seenImages.add(normalizedImage);
      }
    }
  }

  return false;
}

function getLevelDuplicateError(levelData: Record<number, DayData>, candidate: { id?: string; name: string; image: string }) {
  const normalizedName = candidate.name.trim().toLowerCase();
  const normalizedImage = candidate.image.trim();

  const dayKeys = Object.keys(levelData).map(n => Number(n)).sort((a, b) => a - b);
  for (const day of dayKeys) {
    for (const group of ['a', 'b'] as const) {
      for (const product of levelData[day]?.[group] ?? []) {
        if (candidate.id && product.id === candidate.id) continue;
        if (normalizedName && product.name.trim().toLowerCase() === normalizedName) {
          return 'A hotel listing with this name already exists in another group for this level.';
        }
        if (normalizedImage && product.image.trim() === normalizedImage) {
          return 'A hotel listing with this image already exists in another group for this level.';
        }
      }
    }
  }

  return null;
}

// Shuffle array in-place using seeded random
function seededShuffle<T>(arr: T[], seed: number): T[] {
  const rng = seededRandom(seed);
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function buildWarehouseLevel(level: MembershipLevel): Record<number, DayData> {
  const { count, commission, dayCount } = levelConfig[level];
  const days: Record<number, DayData> = {};

  for (let d = 1; d <= dayCount; d++) {
    const groupIndex = (d - 1) * 2;
    const startA = groupIndex * count;
    const startB = (groupIndex + 1) * count;

    // Generate products then shuffle for random category placement
    const productsA = generateProducts(d * 1000 + levels.indexOf(level) * 100, count, commission, level, startA, d, 'a');
    const productsB = generateProducts(d * 1000 + levels.indexOf(level) * 100 + 50, count, commission, level, startB, d, 'b');

    days[d] = {
      a: seededShuffle(productsA, d * 137 + levels.indexOf(level) * 31),
      b: seededShuffle(productsB, d * 251 + levels.indexOf(level) * 47),
    };
  }

  return days;
}


// Exported so user-side can generate warehouse without localStorage
export function generateWarehouseForLevel(level: MembershipLevel): Record<number, DayData> {
  return buildWarehouseLevel(level);
}

// --- DB Persistence for warehouse edits ---
interface WarehouseEdit {
  id: string;
  level: string;
  day: number;
  grp: string;
  name: string;
  image: string;
  price: number;
  description: string;
  commission: number;
  is_deleted: boolean;
  is_added: boolean;
}

let _editsCache: WarehouseEdit[] | null = null;
let _editsByLevelCache: Partial<Record<MembershipLevel, WarehouseEdit[]>> = {};
let _editsPromise: Promise<WarehouseEdit[]> | null = null;
let _editsByLevelPromise: Partial<Record<MembershipLevel, Promise<WarehouseEdit[]>>> = {};
let _editsCacheAt = 0;
let _editsByLevelCacheAt: Partial<Record<MembershipLevel, number>> = {};
const EDITS_TTL_MS = 60_000;

const WAREHOUSE_EDIT_COLUMNS = 'id,level,day,grp,name,image,price,description,commission,is_deleted,is_added';

async function loadWarehouseEdits(force = false, level?: MembershipLevel): Promise<WarehouseEdit[]> {
  if (level) {
    const levelFresh = _editsByLevelCache[level] && Date.now() - (_editsByLevelCacheAt[level] || 0) < EDITS_TTL_MS;
    if (!force && levelFresh) return _editsByLevelCache[level] || [];
    if (!force && _editsByLevelPromise[level]) return _editsByLevelPromise[level] as Promise<WarehouseEdit[]>;
    _editsByLevelPromise[level] = (async () => {
      const { data, error } = await supabase
        .from('warehouse_edits')
        .select(WAREHOUSE_EDIT_COLUMNS)
        .eq('level', level)
        .limit(1000);
      if (error) {
        console.error('Failed to load hotel listing edits:', error);
        _editsByLevelPromise[level] = undefined;
        return _editsByLevelCache[level] || [];
      }
      const result = (data || []).map((r: any) => ({ ...r, day: Number(r.day) })) as WarehouseEdit[];
      _editsByLevelCache[level] = result;
      _editsByLevelCacheAt[level] = Date.now();
      _editsByLevelPromise[level] = undefined;
      return result;
    })();
    return _editsByLevelPromise[level] as Promise<WarehouseEdit[]>;
  }

  const fresh = _editsCache && Date.now() - _editsCacheAt < EDITS_TTL_MS;
  if (!force && fresh) return _editsCache!;
  if (!force && _editsPromise) return _editsPromise;
  _editsPromise = (async () => {
    const { data, error } = await supabase.from('warehouse_edits').select(WAREHOUSE_EDIT_COLUMNS).limit(2000);
    if (error) { console.error('Failed to load hotel listing edits:', error); _editsPromise = null; return _editsCache || []; }
    const result = (data || []).map((r: any) => ({ ...r, day: Number(r.day) })) as WarehouseEdit[];
    _editsCache = result;
    _editsCacheAt = Date.now();
    _editsByLevelCache = levels.reduce((acc, lvl) => {
      acc[lvl] = result.filter(e => e.level === lvl);
      _editsByLevelCacheAt[lvl] = Date.now();
      return acc;
    }, {} as Partial<Record<MembershipLevel, WarehouseEdit[]>>);
    _editsPromise = null;
    return result;
  })();
  return _editsPromise;
}

export function invalidateWarehouseEditsCache() {
  _editsCache = null;
  _editsByLevelCache = {};
  _editsCacheAt = 0;
  _editsByLevelCacheAt = {};
  _editsPromise = null;
  _editsByLevelPromise = {};
}

async function saveWarehouseEdits(edits: WarehouseEdit[]): Promise<boolean> {
  const rows = edits.map(edit => ({
      id: edit.id,
      level: edit.level,
      day: String(edit.day),
      grp: edit.grp,
      name: edit.name,
      image: edit.image,
      price: edit.price,
      description: edit.description,
      commission: edit.commission,
      is_deleted: edit.is_deleted,
      is_added: edit.is_added,
      updated_at: new Date().toISOString(),
    }));
  const { error } = await (supabase.from('warehouse_edits') as any).upsert(rows, { onConflict: 'id' });
  if (error) {
    console.error('Failed to save hotel listing edits:', error);
    return false;
  }

  // Keep in-memory edits cache in sync so user-side reads see the change instantly
  for (const edit of edits) {
    if (_editsCache) {
      const idx = _editsCache.findIndex(e => e.id === edit.id);
      if (idx >= 0) _editsCache[idx] = edit;
      else _editsCache.push(edit);
      _editsCacheAt = Date.now();
    }
    const level = edit.level as MembershipLevel;
    if (_editsByLevelCache[level]) {
      const idx = _editsByLevelCache[level].findIndex(e => e.id === edit.id);
      if (idx >= 0) _editsByLevelCache[level][idx] = edit;
      else _editsByLevelCache[level].push(edit);
      _editsByLevelCacheAt[level] = Date.now();
    }
  }
  return true;
}

async function saveWarehouseEdit(edit: WarehouseEdit): Promise<boolean> {
  return saveWarehouseEdits([edit]);
}

async function deleteWarehouseEdit(id: string): Promise<boolean> {
  const { error } = await supabase
    .from('warehouse_edits')
    .delete()
    .eq('id', id);
  if (error) {
    console.error('Failed to delete hotel listing edit:', error);
    return false;
  }
  if (_editsCache) {
    _editsCache = _editsCache.filter(e => e.id !== id);
    _editsCacheAt = Date.now();
  }
  for (const level of levels) {
    if (_editsByLevelCache[level]) {
      _editsByLevelCache[level] = _editsByLevelCache[level].filter(e => e.id !== id);
      _editsByLevelCacheAt[level] = Date.now();
    }
    return true;
  }
}

function applyEditsToWarehouse(base: WarehouseData, edits: WarehouseEdit[]): WarehouseData {
  const result: WarehouseData = JSON.parse(JSON.stringify(base));
  for (const edit of edits) {
    const level = edit.level as MembershipLevel;
    if (!result[level] || !result[level][edit.day]) continue;
    const grp = edit.grp as 'a' | 'b';
    if (!result[level][edit.day][grp]) continue;

    if (edit.is_added) {
      // Add product if not already there
      const exists = result[level][edit.day][grp].some(p => p.id === edit.id);
      if (!exists) {
        result[level][edit.day][grp].push({
          id: edit.id,
          name: edit.name,
          image: edit.image,
          price: edit.price,
          description: edit.description,
          commission: edit.commission,
          assigned: 0,
          total: 0,
        });
      }
    } else if (edit.is_deleted) {
      result[level][edit.day][grp] = result[level][edit.day][grp].filter(p => p.id !== edit.id);
    } else {
      // Update existing product
      result[level][edit.day][grp] = result[level][edit.day][grp].map(p =>
        p.id === edit.id
          ? { ...p, name: edit.name, image: edit.image, price: edit.price, description: edit.description, commission: edit.commission }
          : p
      );
    }
  }
  return result;
}

// Exported for user-side task submission to also apply edits
export async function generateWarehouseForLevelWithEdits(level: MembershipLevel): Promise<Record<number, DayData>> {
  const base = buildWarehouseLevel(level);
  const levelEdits = await loadWarehouseEdits(false, level);
  if (levelEdits.length === 0) return base;
  const fullBase: WarehouseData = { trial: {} as any, normal: {} as any, silver: {} as any, gold: {} as any, platinum: {} as any, diamond: {} as any };
  fullBase[level] = base;
  const applied = applyEditsToWarehouse(fullBase, levelEdits);
  return applied[level];
}

const WAREHOUSE_VERSION_ISOLATED = 'v18-db-persistent-edits';

// In-memory warehouse cache (no localStorage — too large)
let _warehouseCache: WarehouseData | null = null;

const createWarehouse = (): WarehouseData => {
  // If cache exists but is missing any level (e.g. after adding 'trial'),
  // rebuild missing levels so admin can always open every tab/day/group.
  if (_warehouseCache) {
    let mutated = false;
    for (const level of levels) {
      if (!_warehouseCache[level] || Object.keys(_warehouseCache[level]).length === 0) {
        _warehouseCache[level] = buildWarehouseLevel(level);
        mutated = true;
      } else {
        const { dayCount } = levelConfig[level];
        for (let d = 1; d <= dayCount; d++) {
          if (!_warehouseCache[level][d]) {
            const rebuilt = buildWarehouseLevel(level);
            _warehouseCache[level] = rebuilt;
            mutated = true;
            break;
          }
        }
      }
    }
    if (mutated) _warehouseCache = { ..._warehouseCache };
    return _warehouseCache;
  }
  const data: Partial<WarehouseData> = {};
  for (const level of levels) {
    data[level] = buildWarehouseLevel(level);
  }
  _warehouseCache = data as WarehouseData;
  return _warehouseCache;
};

const premiumIds: Record<MembershipLevel, string> = {
  trial: 'pt', normal: 'pn', silver: 'ps', gold: 'pg', platinum: 'pp', diamond: 'pd',
};

const defaultPremiumProducts = levels.reduce((products, level) => {
  const catalog = levelProductSets[level];
  products[level] = level === 'trial' ? [] : Array.from({ length: 5 }, (_, index) => {
    const first = catalog[index];
    const second = catalog[index + 10];
    if (!first || !second) throw new Error(`Insufficient hotel stays for premium ${level} assignments.`);
    return {
      id: `${premiumIds[level]}${index + 1}`,
      name: first.name,
      image: first.img,
      price: clampPrice(first.price, level),
      commission: levelConfig[level].commission,
      description: `${first.desc} Paired with ${second.name.toLowerCase()}: ${second.desc}`,
      name2: second.name,
      image2: second.img,
      price2: clampPrice(second.price, level),
    };
  });
  return products;
}, {} as Record<MembershipLevel, PremiumProduct[]>);

const PREMIUM_STORAGE_KEY = 'dm_premium_warehouse';
const PREMIUM_SETTING_KEY = 'premium_warehouse';

function getPremiumWarehouse(): PremiumWarehouseData {
  try {
    const data = localStorage.getItem(PREMIUM_STORAGE_KEY);
    const parsed = data ? JSON.parse(data) : {};
    return normalizePremiumWarehouse(parsed);
  } catch { return defaultPremiumProducts; }
}

function normalizePremiumWarehouse(value: Partial<PremiumWarehouseData> | null | undefined): PremiumWarehouseData {
  const merged: PremiumWarehouseData = { ...defaultPremiumProducts };
  for (const level of levels) {
    const items = Array.isArray(value?.[level]) ? value[level]! : (defaultPremiumProducts[level] ?? []);
    merged[level] = items.map(item => {
      const defaults = defaultPremiumProducts[level].find(product => product.id === item.id);
      if (!defaults) return item;

      if (item.image?.startsWith('/warehouse-products/') || item.image2?.startsWith('/warehouse-products/')) {
        return defaults;
      }

      const useDefaultImage = !item.image?.trim();
      const useDefaultImage2 = !item.image2?.trim();
      return {
        ...item,
        ...(useDefaultImage
          ? { name: defaults.name, image: defaults.image, description: defaults.description }
          : {}),
        ...(useDefaultImage2 ? { name2: defaults.name2, image2: defaults.image2 } : {}),
      };
    });
  }
  return merged;
}

async function savePremiumWarehouse(data: PremiumWarehouseData): Promise<void> {
  await savePlatformSetting(PREMIUM_SETTING_KEY, data);
  try {
    localStorage.setItem(PREMIUM_STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Unable to cache premium hotel stay settings:', error);
  }
}

export function getPremiumProductsForLevel(level: MembershipLevel): PremiumProduct[] {
  return getPremiumWarehouse()[level] || [];
}

export async function fetchPremiumWarehouseFromCloud(): Promise<PremiumWarehouseData> {
  const value = await fetchPlatformSetting<Partial<PremiumWarehouseData>>(PREMIUM_SETTING_KEY, getPremiumWarehouse());
  const normalized = normalizePremiumWarehouse(value);
  try {
    localStorage.setItem(PREMIUM_STORAGE_KEY, JSON.stringify(normalized));
  } catch (error) {
    console.error('Unable to cache premium hotel stay settings:', error);
  }
  return normalized;
}

export function subscribePremiumWarehouse(cb: (data: PremiumWarehouseData) => void): () => void {
  return subscribePlatformSetting<Partial<PremiumWarehouseData>>(PREMIUM_SETTING_KEY, value => {
    if (!value) return;
    const normalized = normalizePremiumWarehouse(value);
    try {
      localStorage.setItem(PREMIUM_STORAGE_KEY, JSON.stringify(normalized));
    } catch (error) {
      console.error('Unable to cache premium hotel stay settings:', error);
    }
    cb(normalized);
  });
}

export default function ProductWarehouse() {
  const { user } = useAuth();
  const isSuper = hasSuperAdminAccess(user?.email, user?.role);
  const [warehouse, setWarehouseState] = useState<WarehouseData>(createWarehouse);
  // Wrapper that updates in-memory cache on every change
  const setWarehouse = (updater: WarehouseData | ((prev: WarehouseData) => WarehouseData)) => {
    setWarehouseState(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      _warehouseCache = next;
      return next;
    });
  };
  const [activeLevel, setActiveLevel] = useState<MembershipLevel>('normal');
  const [openDay, setOpenDay] = useState<number | null>(null);
  const [openGroup, setOpenGroup] = useState<'a' | 'b' | null>(null);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [editForm, setEditForm] = useState({ name: '', image: '', price: '', description: '', commission: '' });
  const [addDialog, setAddDialog] = useState(false);
  const [newProduct, setNewProduct] = useState({ name: '', image: '', price: '', description: '', commission: '0.5' });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileRef = useRef<HTMLInputElement>(null);

  // Premium products state
  const [premiumProducts, setPremiumProducts] = useState<PremiumWarehouseData>(getPremiumWarehouse);
  useEffect(() => {
    let active = true;
    fetchPremiumWarehouseFromCloud()
      .then(value => { if (active) setPremiumProducts(value); })
      .catch(error => {
        console.error('Unable to load premium hotel stay settings:', error);
        toast.error('Failed to load premium hotel stay settings');
      });
    const unsubscribe = subscribePremiumWarehouse(value => {
      if (active) setPremiumProducts(value);
    });
    return () => { active = false; unsubscribe(); };
  }, []);
  // Premium combo bulk-upload state: tap image slots in order, then upload N files
  const [premiumBulkMode, setPremiumBulkMode] = useState(false);
  const [premiumBulkSelection, setPremiumBulkSelection] = useState<{ id: string; slot: 'image' | 'image2' }[]>([]);
  const premiumBulkFileRef = useRef<HTMLInputElement>(null);
  const togglePremiumBulkSelect = (id: string, slot: 'image' | 'image2') => {
    setPremiumBulkSelection(prev => {
      const idx = prev.findIndex(s => s.id === id && s.slot === slot);
      return idx >= 0 ? prev.filter((_, i) => i !== idx) : [...prev, { id, slot }];
    });
  };
  const exitPremiumBulkMode = () => { setPremiumBulkMode(false); setPremiumBulkSelection([]); };
  const [editPremium, setEditPremium] = useState<PremiumProduct | null>(null);
  const [editPremiumForm, setEditPremiumForm] = useState({ name: '', image: '', price: '', commission: '', description: '', name2: '', image2: '', price2: '' });
  const [addPremiumOpen, setAddPremiumOpen] = useState(false);
  const [newPremium, setNewPremium] = useState({ name: '', image: '', price: '', commission: '', description: '', name2: '', image2: '', price2: '' });
  const premiumFileRef = useRef<HTMLInputElement>(null);
  const premiumFile2Ref = useRef<HTMLInputElement>(null);
  const editPremiumFileRef = useRef<HTMLInputElement>(null);
  const editPremiumFile2Ref = useRef<HTMLInputElement>(null);

  // For add/edit context
  const [addDay, setAddDay] = useState(1);
  const [addGroup, setAddGroup] = useState<'a' | 'b'>('a');
  const [editsLoaded, setEditsLoaded] = useState(false);
  // Bulk image upload state (per open group session)
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkSelection, setBulkSelection] = useState<string[]>([]);
  const bulkFileRef = useRef<HTMLInputElement>(null);

  // Load saved edits from DB on mount
  useEffect(() => {
    loadWarehouseEdits().then(edits => {
      if (edits.length > 0) {
        setWarehouseState(prev => {
          const applied = applyEditsToWarehouse(prev, edits);
          _warehouseCache = applied;
          return applied;
        });
      }
      setEditsLoaded(true);
    });
    // Realtime: when any admin edits a product, refresh so changes propagate
    // across sessions and never appear to "restore to default".
    const channel = supabase
      .channel('warehouse_edits_admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'warehouse_edits' }, async () => {
        invalidateWarehouseEditsCache();
        const fresh = await loadWarehouseEdits(true);
        // Rebuild from base + fresh edits so removed edits also revert cleanly.
        const base: WarehouseData = {} as WarehouseData;
        for (const level of levels) base[level] = buildWarehouseLevel(level);
        const applied = applyEditsToWarehouse(base, fresh);
        _warehouseCache = applied;
        setWarehouseState(applied);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const currentProducts = openDay && openGroup ? warehouse[activeLevel][openDay][openGroup] : [];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: 'add' | 'edit') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isSuper) { toast.error('Only Super Admin can upload hotel listing photos'); return; }
    const url = await uploadProductImage(file);
    if (!url) return;
    if (target === 'add') {
      setNewProduct(p => ({ ...p, image: url }));
      toast.success('Photo uploaded');
      return;
    }
    if (editProduct && openDay && openGroup) {
      const nextName = editForm.name.trim() || editProduct.name;
      const nextPrice = parseFloat(editForm.price);
      const nextCommission = parseFloat(editForm.commission);
      const price = isNaN(nextPrice) ? editProduct.price : nextPrice;
      const commission = isNaN(nextCommission) ? editProduct.commission : nextCommission;
      const description = editForm.description ?? editProduct.description;
      const saved = await saveWarehouseEdit({
        id: editProduct.id,
        level: activeLevel,
        day: openDay,
        grp: openGroup,
        name: nextName,
        image: url,
        price,
        description,
        commission,
        is_deleted: false,
        is_added: false,
      });
      if (!saved) { toast.error('Photo could not be saved to the server'); return; }
      setEditForm(p => ({ ...p, image: url }));
      setWarehouse(prev => {
        const updated: WarehouseData = JSON.parse(JSON.stringify(prev));
        updated[activeLevel][openDay][openGroup] = updated[activeLevel][openDay][openGroup].map(p =>
          p.id === editProduct.id ? { ...p, image: url } : p
        );
        return updated;
      });
      invalidateWarehouseEditsCache();
      toast.success('Photo saved');
    } else {
      setEditForm(p => ({ ...p, image: url }));
      toast.success('Photo uploaded');
    }
  };

  const openEdit = (product: Product) => {
    setEditProduct(product);
    setEditForm({
      name: product.name,
      image: product.image,
      price: product.price.toString(),
      description: product.description,
      commission: product.commission.toString(),
    });
  };

  const handleEditSave = async () => {
    if (!editProduct || !openDay || !openGroup) return;
    const price = parseFloat(editForm.price);
    const commission = parseFloat(editForm.commission);
    if (isNaN(price) || price < 0) { toast.error('Invalid nightly rate'); return; }
    if (isNaN(commission) || commission < 0) { toast.error('Invalid commission'); return; }
    const nextName = editForm.name.trim() || editProduct.name;
    const nextImage = editForm.image.trim() || uniqueProductPhoto(`manual-edit-${editProduct.id}`);
    const duplicateError = getLevelDuplicateError(warehouse[activeLevel], { id: editProduct.id, name: nextName, image: nextImage });
    if (duplicateError) { toast.error(duplicateError); return; }

    const saved = await saveWarehouseEdit({
      id: editProduct.id,
      level: activeLevel,
      day: openDay,
      grp: openGroup,
      name: nextName,
      image: nextImage,
      price,
      description: editForm.description,
      commission,
      is_deleted: false,
      is_added: false,
    });
    if (!saved) { toast.error('Hotel listing changes could not be saved to the server'); return; }
    setWarehouse(prev => {
      const updated: WarehouseData = JSON.parse(JSON.stringify(prev));
      updated[activeLevel][openDay][openGroup] = updated[activeLevel][openDay][openGroup].map(p =>
        p.id === editProduct.id
          ? { ...p, name: nextName, image: nextImage, price, description: editForm.description, commission }
          : p
      );
      return updated;
    });
    toast.success('Hotel listing updated');
    setEditProduct(null);
  };

  const handleDelete = async (id: string, day: number, group: 'a' | 'b') => {
    // Find the listing to include its details in the database record.
    const product = warehouse[activeLevel][day][group].find(p => p.id === id);
    const saved = await saveWarehouseEdit({
      id,
      level: activeLevel,
      day,
      grp: group,
      name: product?.name || '',
      image: product?.image || '',
      price: product?.price || 0,
      description: product?.description || '',
      commission: product?.commission || 0,
      is_deleted: true,
      is_added: false,
    });
    if (!saved) { toast.error('Hotel listing could not be removed from the server'); return; }
    setWarehouse(prev => {
      const updated: WarehouseData = JSON.parse(JSON.stringify(prev));
      updated[activeLevel][day][group] = updated[activeLevel][day][group].filter(p => p.id !== id);
      return updated;
    });
    toast.success('Hotel listing removed');
  };

  const handleAdd = async () => {
    const price = parseFloat(newProduct.price);
    const commission = parseFloat(newProduct.commission);
    if (!newProduct.name.trim()) { toast.error('Name required'); return; }
    if (isNaN(price) || price < 0) { toast.error('Invalid nightly rate'); return; }
    const name = newProduct.name.trim();
    const image = newProduct.image.trim() || uniqueProductPhoto(`manual-add-${Date.now()}`);
    const duplicateError = getLevelDuplicateError(warehouse[activeLevel], { name, image });
    if (duplicateError) { toast.error(duplicateError); return; }

    const product: Product = {
      id: `added-${Date.now()}`,
      name,
      image,
      price,
      description: newProduct.description,
      commission: isNaN(commission) ? 0.5 : commission,
      assigned: 0,
      total: 0,
    };

    const saved = await saveWarehouseEdit({
      id: product.id,
      level: activeLevel,
      day: addDay,
      grp: addGroup,
      name: product.name,
      image: product.image,
      price: product.price,
      description: product.description,
      commission: product.commission,
      is_deleted: false,
      is_added: true,
    });
    if (!saved) { toast.error('Hotel listing could not be added to the server'); return; }
    setWarehouse(prev => {
      const updated: WarehouseData = JSON.parse(JSON.stringify(prev));
      updated[activeLevel][addDay][addGroup] = [...updated[activeLevel][addDay][addGroup], product];
      return updated;
    });
    toast.success('Hotel listing added');
    setNewProduct({ name: '', image: '', price: '', description: '', commission: '0.5' });
    setAddDialog(false);
  };

  const profit = (price: number, comm: number) => ((price * comm) / 100).toFixed(2);

  // Bulk image upload replaces listing photos in selection order.
  const toggleBulkSelect = (id: string) => {
    setBulkSelection(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };
  const exitBulkMode = () => { setBulkMode(false); setBulkSelection([]); };

  const handleBulkFiles = async (e: React.ChangeEvent<HTMLInputElement>, day: number, group: 'a' | 'b') => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    if (!isSuper) { toast.error('Only Super Admin can upload hotel listing photos'); return; }
    if (bulkSelection.length === 0) { toast.error('Select hotel listings first (in selection order)'); return; }
    const count = Math.min(files.length, bulkSelection.length);
    toast.message(`Uploading ${count} image${count === 1 ? '' : 's'}...`);
    const uploadedUrls = await Promise.all(files.slice(0, count).map(uploadProductImage));
    const dataUrls = uploadedUrls.filter((u): u is string => !!u);
    if (dataUrls.length === 0) { toast.error('All uploads failed'); return; }
    const products = warehouse[activeLevel][day][group];
    const replacements: { id: string; image: string; product: Product }[] = [];
    for (let i = 0; i < dataUrls.length; i++) {
      const id = bulkSelection[i];
      const product = products.find(p => p.id === id);
      if (!product) continue;
      replacements.push({ id, image: dataUrls[i], product });
    }
    const saved = await saveWarehouseEdits(replacements.map(r => ({
        id: r.id,
        level: activeLevel,
        day,
        grp: group,
        name: r.product.name,
        image: r.image,
        price: r.product.price,
        description: r.product.description,
        commission: r.product.commission,
        is_deleted: false,
        is_added: false,
      })));
    if (!saved) { toast.error('Hotel listing photos could not be saved to the server'); return; }
    setWarehouse(prev => {
      const updated: WarehouseData = JSON.parse(JSON.stringify(prev));
      updated[activeLevel][day][group] = updated[activeLevel][day][group].map(p => {
        const r = replacements.find(x => x.id === p.id);
        return r ? { ...p, image: r.image } : p;
      });
      return updated;
    });
    toast.success(`Replaced ${replacements.length} image${replacements.length === 1 ? '' : 's'}`);
    invalidateWarehouseEditsCache();
    exitBulkMode();
  };

  // Premium hotel stay handlers
  const persistPremium = async (items: PremiumProduct[]): Promise<boolean> => {
    const previous = premiumProducts;
    const updated = { ...premiumProducts, [activeLevel]: items };
    setPremiumProducts(updated);
    try {
      await savePremiumWarehouse(updated);
      return true;
    } catch (error) {
      console.error('Unable to save premium hotel stay settings:', error);
      setPremiumProducts(previous);
      toast.error('Premium hotel listing changes could not be saved to the server.');
      return false;
    }
  };

  const handlePremiumFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: 'add' | 'edit' | 'add2' | 'edit2') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isSuper) { toast.error('Only Super Admin can upload hotel listing photos'); return; }
    const url = await uploadProductImage(file);
    if (!url) return;
    if (target === 'add') setNewPremium(p => ({ ...p, image: url }));
    else if (target === 'add2') setNewPremium(p => ({ ...p, image2: url }));
    else if (target === 'edit' || target === 'edit2') {
      const key = target === 'edit' ? 'image' : 'image2';
      if (editPremium) {
        const saved = await persistPremium(premiumProducts[activeLevel].map(p =>
          p.id === editPremium.id ? { ...p, [key]: url } : p
        ));
        if (!saved) return;
      }
      setEditPremiumForm(p => ({ ...p, [key]: url }));
    }
    toast.success('Photo uploaded');
  };

  const openPremiumEdit = (p: PremiumProduct) => {
    setEditPremium(p);
    setEditPremiumForm({ name: p.name, image: p.image, price: p.price.toString(), commission: p.commission.toString(), description: p.description, name2: p.name2 || '', image2: p.image2 || '', price2: (p.price2 || 0).toString() });
  };

  const handlePremiumEditSave = async () => {
    if (!editPremium) return;
    const price = parseFloat(editPremiumForm.price);
    const price2 = parseFloat(editPremiumForm.price2);
    const commission = parseFloat(editPremiumForm.commission);
    if (isNaN(price) || price < 0) { toast.error('Invalid nightly rate for Hotel Stay 1'); return; }
    if (isNaN(price2) || price2 < 0) { toast.error('Invalid nightly rate for Hotel Stay 2'); return; }
    if (isNaN(commission) || commission < 0) { toast.error('Invalid commission'); return; }
    const saved = await persistPremium(premiumProducts[activeLevel].map(p =>
      p.id === editPremium.id ? { ...p, name: editPremiumForm.name.trim() || p.name, image: editPremiumForm.image, price, commission, description: editPremiumForm.description, name2: editPremiumForm.name2.trim() || p.name2, image2: editPremiumForm.image2, price2 } : p
    ));
    if (!saved) return;
    toast.success('Premium hotel stay updated');
    setEditPremium(null);
  };

  const handlePremiumDelete = async (id: string) => {
    if (await persistPremium(premiumProducts[activeLevel].filter(p => p.id !== id))) {
      toast.success('Premium hotel stay removed');
    }
  };

  const handlePremiumAdd = async () => {
    if (!newPremium.name.trim()) { toast.error('Hotel Stay 1 name required'); return; }
    if (!newPremium.name2.trim()) { toast.error('Hotel Stay 2 name required'); return; }
    const price = parseFloat(newPremium.price);
    const price2 = parseFloat(newPremium.price2);
    const commission = parseFloat(newPremium.commission);
    if (isNaN(price) || price < 0) { toast.error('Invalid nightly rate for Hotel Stay 1'); return; }
    if (isNaN(price2) || price2 < 0) { toast.error('Invalid nightly rate for Hotel Stay 2'); return; }
    const saved = await persistPremium([...premiumProducts[activeLevel], {
      id: `premium-${Date.now()}`, name: newPremium.name.trim(), image: newPremium.image,
      price, commission: isNaN(commission) ? 5 : commission, description: newPremium.description,
      name2: newPremium.name2.trim(), image2: newPremium.image2, price2,
    }]);
    if (!saved) return;
    toast.success('Premium hotel stay added');
    setNewPremium({ name: '', image: '', price: '', commission: '', description: '', name2: '', image2: '', price2: '' });
    setAddPremiumOpen(false);
  };

  // Bulk photo replacement for premium stay bundles.
  const handlePremiumBulkFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    if (!isSuper) { toast.error('Only Super Admin can upload hotel listing photos'); return; }
    if (premiumBulkSelection.length === 0) { toast.error('Select hotel stay photo slots first (in order)'); return; }
    const count = Math.min(files.length, premiumBulkSelection.length);
    toast.message(`Uploading ${count} image${count === 1 ? '' : 's'}...`);
    const uploadedUrls = await Promise.all(files.slice(0, count).map(uploadProductImage));
    const dataUrls = uploadedUrls.map((u, i) => ({ url: u, sel: premiumBulkSelection[i] })).filter(x => !!x.url) as { url: string; sel: { id: string; slot: 'image' | 'image2' } }[];
    if (dataUrls.length === 0) { toast.error('All uploads failed'); return; }
    const updated = premiumProducts[activeLevel].map(p => {
      const matches = dataUrls.filter(x => x.sel.id === p.id);
      if (matches.length === 0) return p;
      const next = { ...p };
      for (const m of matches) next[m.sel.slot] = m.url;
      return next;
    });
    if (!(await persistPremium(updated))) return;
    toast.success(`Replaced ${dataUrls.length} combo image${dataUrls.length === 1 ? '' : 's'}`);
    exitPremiumBulkMode();
  };

  const renderProductGrid = (products: Product[], day: number, group: 'a' | 'b') => (
    <>
      <div className="flex flex-wrap justify-end gap-2 mb-2 items-center">
        {bulkMode ? (
          <>
            <span className="text-xs text-muted-foreground mr-auto">
              {bulkSelection.length} selected · tap hotel listings in order, then upload
            </span>
            <input
              ref={bulkFileRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={e => handleBulkFiles(e, day, group)}
            />
            <Button
              size="sm"
              variant="outline"
              className="text-xs"
              disabled={bulkSelection.length === 0}
              onClick={() => bulkFileRef.current?.click()}
            >
              <Upload className="h-3 w-3 mr-1" /> Upload {bulkSelection.length || ''} Image{bulkSelection.length === 1 ? '' : 's'}
            </Button>
            <Button size="sm" variant="ghost" className="text-xs" onClick={exitBulkMode}>
              <X className="h-3 w-3 mr-1" /> Cancel
            </Button>
          </>
        ) : (
          <>
            <Button size="sm" variant="outline" onClick={() => { setBulkMode(true); setBulkSelection([]); }} className="text-xs">
              <Upload className="h-3 w-3 mr-1" /> Bulk Replace Photos
            </Button>
            <Button size="sm" onClick={() => { setAddDay(day); setAddGroup(group); setAddDialog(true); }} className="text-xs">
              <Plus className="h-3 w-3 mr-1" /> Add Hotel Listing
            </Button>
          </>
        )}
      </div>
      {products.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground text-sm">No hotel listings in this group yet.</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {products.map(p => {
            const selIdx = bulkSelection.indexOf(p.id);
            const isSelected = selIdx >= 0;
            return (
            <div
              key={p.id}
              className={`rounded-xl border bg-card shadow-sm flex flex-col overflow-hidden relative transition-all ${bulkMode ? 'cursor-pointer hover:ring-2 hover:ring-primary/40' : ''} ${isSelected ? 'ring-2 ring-primary' : ''}`}
              onClick={bulkMode ? () => toggleBulkSelect(p.id) : undefined}
            >
              {bulkMode && (
                <div className={`absolute top-2 left-2 z-10 h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-bold shadow ${isSelected ? 'bg-primary text-primary-foreground' : 'bg-background/90 border border-border text-muted-foreground'}`}>
                  {isSelected ? selIdx + 1 : ''}
                </div>
              )}
              <div className="aspect-[4/3] bg-muted flex items-center justify-center overflow-hidden">
                {p.image ? (
                  <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="h-10 w-10 text-muted-foreground/40" />
                )}
              </div>
              <div className="p-3 space-y-1 flex-1">
                <p
                  className="text-sm font-semibold truncate cursor-pointer hover:text-primary select-none"
                  title="Double-click to search on Google"
                  onDoubleClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(p.name)}`, '_blank', 'noopener,noreferrer')}
                >{p.name}</p>
                <p className="text-sm font-bold text-primary">${p.price} / night</p>
                <p className="text-xs text-accent">{p.commission}% comm</p>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Users className="h-3 w-3" /> {p.assigned}/{p.total}
                </div>
              </div>
              {!bulkMode && (
              <div className="border-t flex">
                <button className="flex-1 py-2 text-xs text-muted-foreground hover:bg-muted/50 transition-colors" />
                <button onClick={() => openEdit(p)} className="flex-1 py-2 flex items-center justify-center text-xs text-muted-foreground hover:bg-muted/50 border-x transition-colors">
                  <Edit className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => handleDelete(p.id, day, group)} className="flex-1 py-2 flex items-center justify-center text-xs text-destructive hover:bg-destructive/10 transition-colors">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              )}
            </div>
            );
          })}
        </div>
      )}
    </>
  );

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">Hotel Listings</h1>
      </div>

      {/* Level tabs */}
      <Tabs value={activeLevel} onValueChange={v => { setActiveLevel(v as MembershipLevel); setOpenDay(null); setOpenGroup(null); }}>
        <TabsList className="w-full grid grid-cols-6">
          {levels.map(l => (
            <TabsTrigger key={l} value={l} className="text-xs">{MEMBERSHIP_LABELS[l]}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Collapsible days -> groups -> hotel listings */}
      <div className="space-y-2">
        {Array.from({ length: levelConfig[activeLevel].dayCount }, (_, i) => i + 1).map(day => {
          const dayData = warehouse[activeLevel]?.[day] ?? { a: [], b: [] };
          return (
          <Collapsible
            key={day}
            open={openDay === day}
            onOpenChange={(isOpen) => { setOpenDay(isOpen ? day : null); setOpenGroup(null); }}
          >
            <CollapsibleTrigger asChild>
              <Button
                variant={openDay === day ? 'default' : 'outline'}
                className="w-full justify-between text-sm font-semibold"
              >
                <span>Day {day}</span>
                <span className="text-xs opacity-70">
                  {dayData.a.length + dayData.b.length} hotel stays
                </span>
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pl-4 pt-2 space-y-2">
              {(['a', 'b'] as const).map(group => (
                <Collapsible
                  key={group}
                  open={openDay === day && openGroup === group}
                  onOpenChange={(isOpen) => setOpenGroup(isOpen ? group : null)}
                >
                  <CollapsibleTrigger asChild>
                    <Button
                      variant={openGroup === group ? 'secondary' : 'ghost'}
                      className="w-full justify-between text-sm"
                      size="sm"
                    >
                      <span>Group {group.toUpperCase()}</span>
                      <Badge variant="outline" className="text-[10px]">
                        {(dayData[group] ?? []).length} listings
                      </Badge>
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="pt-3 pb-2">
                    {renderProductGrid(dayData[group] ?? [], day, group)}
                  </CollapsibleContent>
                </Collapsible>
              ))}
            </CollapsibleContent>
          </Collapsible>
          );
        })}
      </div>

      {/* Premium Hotel Stays */}
      <Collapsible>
        <CollapsibleTrigger asChild>
          <Button variant="outline" className="w-full justify-between text-sm font-semibold">
            <span>⭐ Premium Hotel Stays — {MEMBERSHIP_LABELS[activeLevel]}</span>
            <span className="text-xs opacity-70">{(premiumProducts[activeLevel] ?? []).length} stays</span>
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-3 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              {premiumBulkMode
                ? `${premiumBulkSelection.length} slot${premiumBulkSelection.length === 1 ? '' : 's'} selected · tap combo photos in order, then upload`
                : 'Premium hotel stays assigned during review activity creation'}
            </p>
            <div className="flex items-center gap-2">
              {premiumBulkMode ? (
                <>
                  <input
                    ref={premiumBulkFileRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handlePremiumBulkFiles}
                  />
                  <Button
                    size="sm"
                    disabled={premiumBulkSelection.length === 0 || !isSuper}
                    onClick={() => premiumBulkFileRef.current?.click()}
                    className="gap-1"
                  >
                    <Upload className="h-3 w-3" /> Upload {premiumBulkSelection.length || ''} Image{premiumBulkSelection.length === 1 ? '' : 's'}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={exitPremiumBulkMode}>Cancel</Button>
                </>
              ) : (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (!isSuper) { toast.error('Only Super Admin can bulk upload'); return; }
                      if (premiumProducts[activeLevel].length === 0) { toast.error('Add a premium hotel stay bundle first'); return; }
                      setPremiumBulkMode(true);
                    }}
                    className="gap-1"
                    title="Select hotel stay photos to replace, then upload images in the same order"
                  >
                    <Upload className="h-3 w-3" /> Bulk Upload
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setAddPremiumOpen(true)}
                    className="gap-1"
                  >
                    <Plus className="h-3 w-3" /> Add Premium
                  </Button>
                </>
              )}
            </div>
          </div>
          {premiumProducts[activeLevel].length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm border rounded-xl">No premium hotel stays for {MEMBERSHIP_LABELS[activeLevel]} level.</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {premiumProducts[activeLevel].map(p => {
                const sel1 = premiumBulkSelection.findIndex(s => s.id === p.id && s.slot === 'image');
                const sel2 = premiumBulkSelection.findIndex(s => s.id === p.id && s.slot === 'image2');
                return (
                <div key={p.id} className="rounded-xl border-2 border-amber-400/30 bg-gradient-to-b from-amber-50/50 to-card dark:from-amber-950/20 shadow-sm flex flex-col overflow-hidden">
                  <Badge className="mx-3 mt-3 w-fit bg-amber-500 text-white text-[9px]">PREMIUM STAY BUNDLE</Badge>
                  {/* First hotel stay */}
                  <div className="flex items-start gap-3 px-3 pt-2 pb-2 border-b border-amber-400/15">
                    <button
                      type="button"
                      onClick={premiumBulkMode ? () => togglePremiumBulkSelect(p.id, 'image') : undefined}
                      className={`w-20 h-20 rounded-lg bg-muted flex items-center justify-center overflow-hidden flex-shrink-0 relative ${premiumBulkMode ? 'cursor-pointer hover:ring-2 hover:ring-primary/40' : 'cursor-default'} ${sel1 >= 0 ? 'ring-2 ring-primary' : ''}`}
                    >
                      {p.image ? <img src={p.image} alt={p.name} className="w-full h-full object-cover" /> : <ImageIcon className="h-8 w-8 text-muted-foreground/40" />}
                      {sel1 >= 0 && (
                        <span className="absolute top-1 left-1 bg-primary text-primary-foreground text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">{sel1 + 1}</span>
                      )}
                    </button>
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <p
                        className="text-sm font-semibold truncate cursor-pointer hover:text-primary select-none"
                        title="Double-click to search on Google"
                        onDoubleClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(p.name)}`, '_blank', 'noopener,noreferrer')}
                      >{p.name}</p>
                      <p className="text-sm font-bold text-primary">${p.price.toLocaleString()} / night</p>
                      <p className="text-xs text-muted-foreground">Profit: ${profit(p.price, p.commission)}</p>
                    </div>
                  </div>
                  {/* Second hotel stay */}
                  <div className="flex items-start gap-3 px-3 pt-2 pb-2">
                    <button
                      type="button"
                      onClick={premiumBulkMode ? () => togglePremiumBulkSelect(p.id, 'image2') : undefined}
                      className={`w-20 h-20 rounded-lg bg-muted flex items-center justify-center overflow-hidden flex-shrink-0 relative ${premiumBulkMode ? 'cursor-pointer hover:ring-2 hover:ring-primary/40' : 'cursor-default'} ${sel2 >= 0 ? 'ring-2 ring-primary' : ''}`}
                    >
                      {p.image2 ? <img src={p.image2} alt={p.name2} className="w-full h-full object-cover" /> : <ImageIcon className="h-8 w-8 text-muted-foreground/40" />}
                      {sel2 >= 0 && (
                        <span className="absolute top-1 left-1 bg-primary text-primary-foreground text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">{sel2 + 1}</span>
                      )}
                    </button>
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <p
                        className="text-sm font-semibold truncate cursor-pointer hover:text-primary select-none"
                        title="Double-click to search on Google"
                        onDoubleClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(p.name2 || '')}`, '_blank', 'noopener,noreferrer')}
                      >{p.name2 || 'Hotel stay 2'}</p>
                      <p className="text-sm font-bold text-primary">${(p.price2 || 0).toLocaleString()} / night</p>
                      <p className="text-xs text-muted-foreground">Profit: ${profit(p.price2 || 0, p.commission)}</p>
                    </div>
                  </div>
                  {/* Shared info */}
                  <div className="px-3 pb-2">
                    <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">{p.commission}% commission (shared)</p>
                    <p className="text-xs text-muted-foreground font-semibold">Combined stay cost: ${(p.price + (p.price2 || 0)).toLocaleString()} · Total reward: ${profit(p.price + (p.price2 || 0), p.commission)}</p>
                  </div>
                  <div className="border-t flex">
                    <button onClick={() => openPremiumEdit(p)} className="flex-1 py-2 flex items-center justify-center text-xs text-muted-foreground hover:bg-muted/50 transition-colors"><Edit className="h-3.5 w-3.5 mr-1" />Edit</button>
                    <button onClick={() => handlePremiumDelete(p.id)} className="flex-1 py-2 flex items-center justify-center text-xs text-destructive hover:bg-destructive/10 border-l transition-colors"><Trash2 className="h-3.5 w-3.5 mr-1" />Delete</button>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>

      {/* Edit Dialog */}
      <Dialog open={!!editProduct} onOpenChange={() => setEditProduct(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Edit Hotel Listing</DialogTitle>
            <DialogDescription>Update property and room details</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Hotel Name</Label>
              <Input value={editForm.name} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} placeholder="Hotel or property name" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Property Photo URL</Label>
              <Input value={editForm.image} onChange={e => setEditForm(p => ({ ...p, image: e.target.value }))} placeholder="https://..." />
              <input ref={editFileRef} type="file" accept="image/*" className="hidden" onChange={e => handleFileUpload(e, 'edit')} />
              <Button size="sm" variant="outline" disabled={!isSuper} className="text-xs w-full" onClick={() => editFileRef.current?.click()}>
                {isSuper ? 'Upload Image (saves instantly)' : 'Only Super Admin can replace photo'}
              </Button>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Property and Room Details</Label>
              <Textarea value={editForm.description} onChange={e => setEditForm(p => ({ ...p, description: e.target.value }))} rows={3} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Nightly Rate ($)</Label>
                <Input type="number" min="0" step="0.01" value={editForm.price} onChange={e => setEditForm(p => ({ ...p, price: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Commission (%)</Label>
                <Input type="number" min="0" step="0.1" value={editForm.commission} onChange={e => setEditForm(p => ({ ...p, commission: e.target.value }))} />
              </div>
            </div>
            <p className="text-xs text-accent font-medium">
              Profit: ${profit(parseFloat(editForm.price) || 0, parseFloat(editForm.commission) || 0)}
            </p>
          </div>
          <DialogFooter>
            <Button className="w-full" onClick={handleEditSave}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Dialog */}
      <Dialog open={addDialog} onOpenChange={setAddDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Hotel Listing</DialogTitle>
            <DialogDescription>Day {addDay}, Group {addGroup.toUpperCase()} — {MEMBERSHIP_LABELS[activeLevel]}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Hotel Name</Label>
              <Input value={newProduct.name} onChange={e => setNewProduct(p => ({ ...p, name: e.target.value }))} placeholder="Hotel or property name" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Image URL</Label>
              <Input value={newProduct.image} onChange={e => setNewProduct(p => ({ ...p, image: e.target.value }))} placeholder="https://..." />
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={e => handleFileUpload(e, 'add')} />
              <Button size="sm" variant="outline" disabled={!isSuper} className="text-xs w-full" onClick={() => fileInputRef.current?.click()}>
                {isSuper ? 'Upload Image' : 'Only Super Admin can upload photo'}
              </Button>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Property and Room Details</Label>
              <Textarea value={newProduct.description} onChange={e => setNewProduct(p => ({ ...p, description: e.target.value }))} rows={3} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Nightly Rate ($)</Label>
                <Input type="number" min="0" step="0.01" value={newProduct.price} onChange={e => setNewProduct(p => ({ ...p, price: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Commission (%)</Label>
                <Input type="number" min="0" step="0.1" value={newProduct.commission} onChange={e => setNewProduct(p => ({ ...p, commission: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setAddDialog(false)}>Cancel</Button>
            <Button size="sm" onClick={handleAdd}>Add Hotel Listing</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Premium Edit Dialog */}
      <Dialog open={!!editPremium} onOpenChange={() => setEditPremium(null)}>
        <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit Premium Stay Bundle</DialogTitle><DialogDescription>Update both hotel stays in this bundle</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <p className="text-xs font-bold text-amber-600 uppercase">Hotel Stay 1</p>
            <div className="space-y-1"><Label className="text-xs">Name</Label><Input value={editPremiumForm.name} onChange={e => setEditPremiumForm(p => ({ ...p, name: e.target.value }))} /></div>
            <div className="space-y-1">
              <Label className="text-xs">Image</Label>
              <Input value={editPremiumForm.image} onChange={e => setEditPremiumForm(p => ({ ...p, image: e.target.value }))} placeholder="https://..." />
              <input ref={editPremiumFileRef} type="file" accept="image/*" className="hidden" onChange={e => handlePremiumFileUpload(e, 'edit')} />
              <Button size="sm" variant="outline" disabled={!isSuper} className="text-xs w-full" onClick={() => editPremiumFileRef.current?.click()}>{isSuper ? 'Upload Image' : 'Super Admin only'}</Button>
            </div>
            <div className="space-y-1"><Label className="text-xs">Nightly Rate ($)</Label><Input type="number" min="0" step="0.01" value={editPremiumForm.price} onChange={e => setEditPremiumForm(p => ({ ...p, price: e.target.value }))} /></div>
            <p className="text-xs text-muted-foreground">Profit: ${profit(parseFloat(editPremiumForm.price) || 0, parseFloat(editPremiumForm.commission) || 0)}</p>

            <div className="border-t pt-3" />
            <p className="text-xs font-bold text-amber-600 uppercase">Hotel Stay 2</p>
            <div className="space-y-1"><Label className="text-xs">Name</Label><Input value={editPremiumForm.name2} onChange={e => setEditPremiumForm(p => ({ ...p, name2: e.target.value }))} /></div>
            <div className="space-y-1">
              <Label className="text-xs">Image</Label>
              <Input value={editPremiumForm.image2} onChange={e => setEditPremiumForm(p => ({ ...p, image2: e.target.value }))} placeholder="https://..." />
              <input ref={editPremiumFile2Ref} type="file" accept="image/*" className="hidden" onChange={e => handlePremiumFileUpload(e, 'edit2')} />
              <Button size="sm" variant="outline" disabled={!isSuper} className="text-xs w-full" onClick={() => editPremiumFile2Ref.current?.click()}>{isSuper ? 'Upload Image' : 'Super Admin only'}</Button>
            </div>
            <div className="space-y-1"><Label className="text-xs">Nightly Rate ($)</Label><Input type="number" min="0" step="0.01" value={editPremiumForm.price2} onChange={e => setEditPremiumForm(p => ({ ...p, price2: e.target.value }))} /></div>
            <p className="text-xs text-muted-foreground">Profit: ${profit(parseFloat(editPremiumForm.price2) || 0, parseFloat(editPremiumForm.commission) || 0)}</p>

            <div className="border-t pt-3" />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label className="text-xs">Commission % (shared)</Label><Input type="number" min="0" step="0.1" value={editPremiumForm.commission} onChange={e => setEditPremiumForm(p => ({ ...p, commission: e.target.value }))} /></div>
              <div className="space-y-1"><Label className="text-xs">Description</Label><Input value={editPremiumForm.description} onChange={e => setEditPremiumForm(p => ({ ...p, description: e.target.value }))} /></div>
            </div>
          </div>
          <DialogFooter><Button className="w-full" onClick={handlePremiumEditSave}>Save Changes</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Premium Add Dialog */}
      <Dialog open={addPremiumOpen} onOpenChange={setAddPremiumOpen}>
        <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Add Premium Stay Bundle</DialogTitle><DialogDescription>{MEMBERSHIP_LABELS[activeLevel]} — Two hotel stay reviews assigned as one activity</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <p className="text-xs font-bold text-amber-600 uppercase">Hotel Stay 1</p>
            <div className="space-y-1"><Label className="text-xs">Hotel Name</Label><Input value={newPremium.name} onChange={e => setNewPremium(p => ({ ...p, name: e.target.value }))} placeholder="Hotel or property name" /></div>
            <div className="space-y-1">
              <Label className="text-xs">Image</Label>
              <Input value={newPremium.image} onChange={e => setNewPremium(p => ({ ...p, image: e.target.value }))} placeholder="https://..." />
              <input ref={premiumFileRef} type="file" accept="image/*" className="hidden" onChange={e => handlePremiumFileUpload(e, 'add')} />
              <Button size="sm" variant="outline" disabled={!isSuper} className="text-xs w-full" onClick={() => premiumFileRef.current?.click()}>{isSuper ? 'Upload Image' : 'Super Admin only'}</Button>
            </div>
            <div className="space-y-1"><Label className="text-xs">Nightly Rate ($)</Label><Input type="number" min="0" step="0.01" value={newPremium.price} onChange={e => setNewPremium(p => ({ ...p, price: e.target.value }))} /></div>

            <div className="border-t pt-3" />
            <p className="text-xs font-bold text-amber-600 uppercase">Hotel Stay 2</p>
            <div className="space-y-1"><Label className="text-xs">Hotel Name</Label><Input value={newPremium.name2} onChange={e => setNewPremium(p => ({ ...p, name2: e.target.value }))} placeholder="Hotel or property name" /></div>
            <div className="space-y-1">
              <Label className="text-xs">Image</Label>
              <Input value={newPremium.image2} onChange={e => setNewPremium(p => ({ ...p, image2: e.target.value }))} placeholder="https://..." />
              <input ref={premiumFile2Ref} type="file" accept="image/*" className="hidden" onChange={e => handlePremiumFileUpload(e, 'add2')} />
              <Button size="sm" variant="outline" disabled={!isSuper} className="text-xs w-full" onClick={() => premiumFile2Ref.current?.click()}>{isSuper ? 'Upload Image' : 'Super Admin only'}</Button>
            </div>
            <div className="space-y-1"><Label className="text-xs">Nightly Rate ($)</Label><Input type="number" min="0" step="0.01" value={newPremium.price2} onChange={e => setNewPremium(p => ({ ...p, price2: e.target.value }))} /></div>

            <div className="border-t pt-3" />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label className="text-xs">Commission % (shared)</Label><Input type="number" min="0" step="0.1" value={newPremium.commission} onChange={e => setNewPremium(p => ({ ...p, commission: e.target.value }))} /></div>
              <div className="space-y-1"><Label className="text-xs">Description</Label><Input value={newPremium.description} onChange={e => setNewPremium(p => ({ ...p, description: e.target.value }))} /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setAddPremiumOpen(false)}>Cancel</Button>
            <Button size="sm" onClick={handlePremiumAdd}>Add Stay Bundle</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
