import { describe, expect, it } from 'vitest';
import { generateWarehouseForLevel } from '@/pages/admin/ProductWarehouse';
import { getWarehouseProductPhoto } from '@/lib/warehouseProductPhotos';

describe('warehouse product photos', () => {
  it.each([
    ['normal', 30],
    ['silver', 35],
    ['gold', 40],
  ] as const)('uses matching bundled photos without exceeding %s group limits', (level, limit) => {
    const days = generateWarehouseForLevel(level);
    const products = Object.values(days).flatMap(({ a, b }) => [...a, ...b]);

    expect(Object.keys(days)).toHaveLength(5);
    for (const { a, b } of Object.values(days)) {
      expect(a).toHaveLength(limit);
      expect(b).toHaveLength(limit);
      expect([...a, ...b].every(product => product.image.startsWith(`/warehouse-products/${level}/`))).toBe(true);
    }

    if (level === 'normal') {
      const baseProduct = products.find(product => product.name === 'Phone Silicone Case');
      const variant = products.find(product => product.name === 'Premium Phone Silicone Case');

      expect(baseProduct?.image).toBe(getWarehouseProductPhoto(level, 'Phone Silicone Case'));
      expect(variant?.image).toBe(baseProduct?.image);
    }
  });
});
