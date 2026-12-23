import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generateWarehouseForLevel, getPremiumProductsForLevel } from '@/pages/admin/ProductWarehouse';
import { getCarouselProducts } from '@/lib/contentStore';

const hospitalityName = /hotel|room|suite|resort|villa|lodge|retreat|house|stay/i;

describe('hospitality listings', () => {
  beforeEach(() => {
    const storedValues = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storedValues.get(key) ?? null,
      setItem: (key: string, value: string) => storedValues.set(key, String(value)),
      removeItem: (key: string) => storedValues.delete(key),
      clear: () => storedValues.clear(),
      key: (index: number) => Array.from(storedValues.keys())[index] ?? null,
      get length() {
        return storedValues.size;
      },
    });
  });

  it.each([
    ['normal', 45],
    ['silver', 50],
    ['gold', 55],
    ['platinum', 60],
    ['diamond', 65],
  ] as const)('generates hotel stay listings within %s group limits', (level, limit) => {
    const days = generateWarehouseForLevel(level);
    const stays = Object.values(days).flatMap(({ a, b }) => [...a, ...b]);

    expect(Object.keys(days)).toHaveLength(5);
    for (const { a, b } of Object.values(days)) {
      expect(a).toHaveLength(limit);
      expect(b).toHaveLength(limit);
      for (const stay of [...a, ...b]) {
        expect(stay.name).toMatch(hospitalityName);
        expect(stay.description).toMatch(/room|hotel|resort|suite|stay/i);
        expect(stay.image).toMatch(/^https:\/\/images\.unsplash\.com\/photo-/);
      }
    }
    expect(new Set(stays.map(stay => stay.name)).size).toBe(stays.length);
  });

  it.each(['normal', 'silver', 'gold', 'platinum', 'diamond'] as const)(
    'uses hotel stays in %s premium assignments',
    level => {
      const combos = getPremiumProductsForLevel(level);
      expect(combos).toHaveLength(5);
      for (const combo of combos) {
        expect(combo.name).toMatch(hospitalityName);
        expect(combo.name2).toMatch(hospitalityName);
        expect(combo.description).toMatch(/room|hotel|resort|suite|stay/i);
      }
    }
  );

  it.each(['normal', 'silver', 'gold', 'platinum', 'diamond'] as const)(
    'provides hotel stay content for the %s carousel',
    level => {
      const stays = getCarouselProducts(level);

      expect(stays).toHaveLength(16);
      for (const stay of stays) {
        expect(stay.title).toMatch(hospitalityName);
        expect(stay.image).toMatch(/^https:\/\/images\.unsplash\.com\/photo-/);
        expect(stay.price).toBeGreaterThan(0);
      }
    }
  );

  it('preserves custom hotel listing images and titles', () => {
    const customizedProduct = {
      ...getCarouselProducts('platinum')[0],
      title: 'Custom Boutique Stay',
      image: 'data:image/png;base64,custom-upload',
    };
    localStorage.setItem('dm_carousel_products_platinum', JSON.stringify([customizedProduct]));

    expect(getCarouselProducts('platinum')[0]).toEqual(customizedProduct);
  });

  it('replaces legacy non-hotel carousel content with hotel stays', () => {
    const [defaultStay] = getCarouselProducts('normal');
    const legacyProduct = {
      ...defaultStay,
      title: 'Premium Wireless Headphones',
      brand: 'Amazon',
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200&h=200&fit=crop',
    };
    localStorage.setItem('dm_carousel_products_normal', JSON.stringify([legacyProduct]));

    expect(getCarouselProducts('normal')[0]).toEqual(defaultStay);
  });
});
