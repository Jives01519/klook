import { supabase } from '@/integrations/supabase/client';
import type { MembershipLevel as RootMembershipLevel } from '@/types/membership';
import { getShuffledBundledWarehouseProductPhotos } from '@/lib/warehouseProductPhotos';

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

const carouselPhotoDeck = getShuffledBundledWarehouseProductPhotos(2026121710);

function assignCarouselPhotos(products: CarouselProduct[], offset: number): CarouselProduct[] {
  return products.map((product, index) => {
    const photo = carouselPhotoDeck[offset + index];
    if (!photo) throw new Error('Insufficient bundled photos for carousel products.');
    return { ...product, title: photo.name, image: photo.image };
  });
}

const defaultCarouselProductSeeds: CarouselProduct[] = [
  { id: 1, title: 'Premium Wireless Headphones', price: 39.99, image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200&h=200&fit=crop', brand: 'Amazon', tag: 'BOGO50', rating: 4.8, reviews: 12453, likes: 8921, sold: 45200 },
  { id: 2, title: 'Organic Skincare Night Cream', price: 29.99, image: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=200&h=200&fit=crop', brand: 'SHEIN', tag: 'NEW', rating: 4.6, reviews: 8734, likes: 6540, sold: 32100 },
  { id: 3, title: 'Running Performance Sneakers', price: 49.99, image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200&h=200&fit=crop', brand: 'Nike', tag: 'HOT', rating: 4.9, reviews: 21500, likes: 15800, sold: 67800 },
  { id: 4, title: 'Smart Home Speaker System', price: 34.99, image: 'https://images.unsplash.com/photo-1558089687-f282ffcbc126?w=200&h=200&fit=crop', brand: 'Walmart', tag: 'SALE', rating: 4.5, reviews: 6320, likes: 4210, sold: 28900 },
  { id: 5, title: 'Luxury Scented Candle Set', price: 24.99, image: 'https://images.unsplash.com/photo-1602607753832-2a04e93591ea?w=200&h=200&fit=crop', brand: 'Target', tag: 'BOGO50', rating: 4.7, reviews: 9870, likes: 7650, sold: 38400 },
  { id: 6, title: 'Minimalist Leather Jacket', price: 59.99, image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=200&h=200&fit=crop', brand: 'Zara', tag: 'NEW', rating: 4.8, reviews: 15200, likes: 11300, sold: 52100 },
  { id: 7, title: 'Vintage Wristwatch Collection', price: 44.99, image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&h=200&fit=crop', brand: 'Alibaba', tag: 'HOT', rating: 4.4, reviews: 7450, likes: 5120, sold: 19800 },
  { id: 8, title: 'Designer Sunglasses Pack', price: 19.99, image: 'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?w=200&h=200&fit=crop', brand: 'eBay', tag: 'SALE', rating: 4.6, reviews: 11200, likes: 8900, sold: 41500 },
  { id: 9, title: 'Stainless Steel Water Bottle', price: 14.99, image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=200&h=200&fit=crop', brand: 'Amazon', tag: 'HOT', rating: 4.7, reviews: 8300, likes: 6100, sold: 29800 },
  { id: 10, title: 'Compact Travel Backpack', price: 27.99, image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=200&h=200&fit=crop', brand: 'SHEIN', tag: 'NEW', rating: 4.5, reviews: 5400, likes: 4100, sold: 18700 },
  { id: 11, title: 'Wireless Phone Charger', price: 17.99, image: 'https://images.unsplash.com/photo-1591290619762-d5cffac81064?w=200&h=200&fit=crop', brand: 'Walmart', tag: 'SALE', rating: 4.4, reviews: 6900, likes: 4500, sold: 22300 },
  { id: 12, title: 'Cotton Crewneck Sweatshirt', price: 22.99, image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=200&h=200&fit=crop', brand: 'Zara', tag: 'NEW', rating: 4.6, reviews: 7800, likes: 5400, sold: 24500 },
  { id: 13, title: 'Ceramic Coffee Mug Set', price: 18.99, image: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=200&h=200&fit=crop', brand: 'Target', tag: 'BOGO50', rating: 4.7, reviews: 5600, likes: 4300, sold: 19200 },
  { id: 14, title: 'Bluetooth Fitness Tracker', price: 32.99, image: 'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=200&h=200&fit=crop', brand: 'Alibaba', tag: 'HOT', rating: 4.5, reviews: 9400, likes: 6700, sold: 31200 },
  { id: 15, title: 'Yoga Mat Premium Grip', price: 24.99, image: 'https://images.unsplash.com/photo-1591291621164-2c6367723315?w=200&h=200&fit=crop', brand: 'Nike', tag: 'SALE', rating: 4.8, reviews: 10800, likes: 7900, sold: 35400 },
  { id: 16, title: 'LED Desk Lamp Foldable', price: 21.99, image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=200&h=200&fit=crop', brand: 'eBay', tag: 'NEW', rating: 4.6, reviews: 4900, likes: 3700, sold: 16800 },
];

const silverProductSeeds: CarouselProduct[] = [
  { id: 101, title: 'Bose QuietComfort Headphones', price: 329.00, image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200&h=200&fit=crop', brand: 'Amazon', tag: 'HOT', rating: 4.8, reviews: 14200, likes: 9800, sold: 38500 },
  { id: 102, title: 'Premium Skincare Gift Set', price: 189.00, image: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=200&h=200&fit=crop', brand: 'SHEIN', tag: 'NEW', rating: 4.7, reviews: 9300, likes: 7100, sold: 24800 },
  { id: 103, title: 'Nike Air Max Premium', price: 249.00, image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200&h=200&fit=crop', brand: 'Nike', tag: 'HOT', rating: 4.9, reviews: 18700, likes: 13400, sold: 41200 },
  { id: 104, title: 'Sonos One Smart Speaker', price: 219.00, image: 'https://images.unsplash.com/photo-1558089687-f282ffcbc126?w=200&h=200&fit=crop', brand: 'Walmart', tag: 'SALE', rating: 4.6, reviews: 8400, likes: 5900, sold: 22300 },
  { id: 105, title: 'Diptyque Candle Collection', price: 145.00, image: 'https://images.unsplash.com/photo-1602607753832-2a04e93591ea?w=200&h=200&fit=crop', brand: 'Target', tag: 'BOGO50', rating: 4.8, reviews: 6700, likes: 5300, sold: 18900 },
  { id: 106, title: 'Zara Premium Leather Jacket', price: 299.00, image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=200&h=200&fit=crop', brand: 'Zara', tag: 'NEW', rating: 4.7, reviews: 11200, likes: 8700, sold: 27400 },
  { id: 107, title: 'Fossil Automatic Watch', price: 219.00, image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&h=200&fit=crop', brand: 'Alibaba', tag: 'HOT', rating: 4.5, reviews: 6800, likes: 4900, sold: 15600 },
  { id: 108, title: 'Ray-Ban Aviator Set', price: 179.00, image: 'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?w=200&h=200&fit=crop', brand: 'eBay', tag: 'SALE', rating: 4.7, reviews: 9500, likes: 7200, sold: 28100 },
  { id: 109, title: 'Hydro Flask Insulated Tumbler', price: 89.00, image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=200&h=200&fit=crop', brand: 'Amazon', tag: 'HOT', rating: 4.8, reviews: 7200, likes: 5400, sold: 21800 },
  { id: 110, title: 'Herschel Travel Backpack', price: 139.00, image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=200&h=200&fit=crop', brand: 'SHEIN', tag: 'NEW', rating: 4.6, reviews: 5100, likes: 3900, sold: 16400 },
  { id: 111, title: 'Anker Wireless Charging Dock', price: 99.00, image: 'https://images.unsplash.com/photo-1591290619762-d5cffac81064?w=200&h=200&fit=crop', brand: 'Walmart', tag: 'SALE', rating: 4.5, reviews: 6400, likes: 4200, sold: 19800 },
  { id: 112, title: 'Zara Premium Knit Sweater', price: 159.00, image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=200&h=200&fit=crop', brand: 'Zara', tag: 'NEW', rating: 4.7, reviews: 6900, likes: 5100, sold: 18700 },
  { id: 113, title: 'Le Creuset Ceramic Mug Set', price: 119.00, image: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=200&h=200&fit=crop', brand: 'Target', tag: 'BOGO50', rating: 4.8, reviews: 4700, likes: 3600, sold: 14200 },
  { id: 114, title: 'Fitbit Charge Advanced', price: 199.00, image: 'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=200&h=200&fit=crop', brand: 'Alibaba', tag: 'HOT', rating: 4.6, reviews: 8200, likes: 5900, sold: 24300 },
  { id: 115, title: 'Nike Pro Yoga Mat', price: 129.00, image: 'https://images.unsplash.com/photo-1591291621164-2c6367723315?w=200&h=200&fit=crop', brand: 'Nike', tag: 'SALE', rating: 4.8, reviews: 9100, likes: 6800, sold: 27400 },
  { id: 116, title: 'Philips Hue Desk Lamp', price: 149.00, image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=200&h=200&fit=crop', brand: 'eBay', tag: 'NEW', rating: 4.7, reviews: 4200, likes: 3200, sold: 12800 },
];

const goldProductSeeds: CarouselProduct[] = [
  { id: 201, title: 'Apple AirPods Max', price: 549.00, image: 'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?w=200&h=200&fit=crop', brand: 'Amazon', tag: 'HOT', rating: 4.9, reviews: 22100, likes: 17800, sold: 45200 },
  { id: 202, title: 'La Mer Moisturizing Set', price: 695.00, image: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=200&h=200&fit=crop', brand: 'SHEIN', tag: 'NEW', rating: 4.8, reviews: 7400, likes: 6100, sold: 12800 },
  { id: 203, title: 'Nike Limited Edition Jordans', price: 749.00, image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200&h=200&fit=crop', brand: 'Nike', tag: 'HOT', rating: 4.9, reviews: 19800, likes: 16200, sold: 23400 },
  { id: 204, title: 'Sonos Era 300 Speaker', price: 599.00, image: 'https://images.unsplash.com/photo-1558089687-f282ffcbc126?w=200&h=200&fit=crop', brand: 'Walmart', tag: 'SALE', rating: 4.7, reviews: 7200, likes: 5400, sold: 14300 },
  { id: 205, title: 'Jo Malone Luxury Set', price: 425.00, image: 'https://images.unsplash.com/photo-1602607753832-2a04e93591ea?w=200&h=200&fit=crop', brand: 'Target', tag: 'BOGO50', rating: 4.8, reviews: 5800, likes: 4700, sold: 11200 },
  { id: 206, title: 'Designer Leather Trench Coat', price: 899.00, image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=200&h=200&fit=crop', brand: 'Zara', tag: 'NEW', rating: 4.7, reviews: 8900, likes: 7300, sold: 13800 },
  { id: 207, title: 'Tissot Swiss Watch', price: 675.00, image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&h=200&fit=crop', brand: 'Alibaba', tag: 'HOT', rating: 4.6, reviews: 5400, likes: 4200, sold: 9800 },
  { id: 208, title: 'Persol Vintage Sunglasses', price: 489.00, image: 'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?w=200&h=200&fit=crop', brand: 'eBay', tag: 'SALE', rating: 4.8, reviews: 6700, likes: 5500, sold: 14200 },
  { id: 209, title: 'Yeti Rambler Premium Tumbler', price: 289.00, image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=200&h=200&fit=crop', brand: 'Amazon', tag: 'HOT', rating: 4.8, reviews: 5400, likes: 4300, sold: 14800 },
  { id: 210, title: 'Tumi Alpha Backpack', price: 495.00, image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=200&h=200&fit=crop', brand: 'SHEIN', tag: 'NEW', rating: 4.7, reviews: 3800, likes: 3100, sold: 9800 },
  { id: 211, title: 'Mophie Premium Charging Pad', price: 219.00, image: 'https://images.unsplash.com/photo-1591290619762-d5cffac81064?w=200&h=200&fit=crop', brand: 'Walmart', tag: 'SALE', rating: 4.6, reviews: 4900, likes: 3700, sold: 12300 },
  { id: 212, title: 'Designer Cashmere Pullover', price: 549.00, image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=200&h=200&fit=crop', brand: 'Zara', tag: 'NEW', rating: 4.8, reviews: 5200, likes: 4100, sold: 11200 },
  { id: 213, title: 'Royal Doulton Mug Collection', price: 329.00, image: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=200&h=200&fit=crop', brand: 'Target', tag: 'BOGO50', rating: 4.8, reviews: 3400, likes: 2800, sold: 9100 },
  { id: 214, title: 'Garmin Fenix Smart Watch', price: 599.00, image: 'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=200&h=200&fit=crop', brand: 'Alibaba', tag: 'HOT', rating: 4.7, reviews: 6100, likes: 4900, sold: 14300 },
  { id: 215, title: 'Lululemon Reversible Mat', price: 269.00, image: 'https://images.unsplash.com/photo-1591291621164-2c6367723315?w=200&h=200&fit=crop', brand: 'Nike', tag: 'SALE', rating: 4.8, reviews: 7400, likes: 5800, sold: 18200 },
  { id: 216, title: 'Artemide Designer Lamp', price: 449.00, image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=200&h=200&fit=crop', brand: 'eBay', tag: 'NEW', rating: 4.7, reviews: 3100, likes: 2500, sold: 8400 },
];

const platinumProductSeeds: CarouselProduct[] = [
  { id: 301, title: 'Bang & Olufsen Beoplay H95', price: 1299.00, image: 'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?w=200&h=200&fit=crop', brand: 'Amazon', tag: 'HOT', rating: 4.9, reviews: 8400, likes: 7100, sold: 12300 },
  { id: 302, title: 'SK-II Pitera Luxury Collection', price: 1850.00, image: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=200&h=200&fit=crop', brand: 'SHEIN', tag: 'NEW', rating: 4.8, reviews: 3200, likes: 2700, sold: 5400 },
  { id: 303, title: 'Nike x Dior Air Jordan 1', price: 2499.00, image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200&h=200&fit=crop', brand: 'Nike', tag: 'HOT', rating: 4.9, reviews: 12300, likes: 10800, sold: 8700 },
  { id: 304, title: 'Devialet Phantom Speaker', price: 2790.00, image: 'https://images.unsplash.com/photo-1558089687-f282ffcbc126?w=200&h=200&fit=crop', brand: 'Walmart', tag: 'SALE', rating: 4.8, reviews: 2900, likes: 2400, sold: 4100 },
  { id: 305, title: 'Cire Trudon Heritage Set', price: 1450.00, image: 'https://images.unsplash.com/photo-1602607753832-2a04e93591ea?w=200&h=200&fit=crop', brand: 'Target', tag: 'BOGO50', rating: 4.8, reviews: 2100, likes: 1800, sold: 3700 },
  { id: 306, title: 'Burberry Heritage Trench', price: 2390.00, image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=200&h=200&fit=crop', brand: 'Zara', tag: 'NEW', rating: 4.9, reviews: 4500, likes: 3900, sold: 6200 },
  { id: 307, title: 'TAG Heuer Carrera Chronograph', price: 3290.00, image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&h=200&fit=crop', brand: 'Alibaba', tag: 'HOT', rating: 4.8, reviews: 3100, likes: 2600, sold: 4800 },
  { id: 308, title: 'Cartier Panthère Sunglasses', price: 1890.00, image: 'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?w=200&h=200&fit=crop', brand: 'eBay', tag: 'SALE', rating: 4.9, reviews: 2700, likes: 2300, sold: 4400 },
  { id: 309, title: 'S.T. Dupont Crystal Tumbler', price: 1290.00, image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=200&h=200&fit=crop', brand: 'Amazon', tag: 'HOT', rating: 4.9, reviews: 1800, likes: 1500, sold: 3200 },
  { id: 310, title: 'Louis Vuitton Voyager Backpack', price: 2890.00, image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=200&h=200&fit=crop', brand: 'SHEIN', tag: 'NEW', rating: 4.9, reviews: 1400, likes: 1200, sold: 2700 },
  { id: 311, title: 'Bang & Olufsen Charging Plate', price: 1490.00, image: 'https://images.unsplash.com/photo-1591290619762-d5cffac81064?w=200&h=200&fit=crop', brand: 'Walmart', tag: 'SALE', rating: 4.8, reviews: 1700, likes: 1400, sold: 3100 },
  { id: 312, title: 'Brunello Cucinelli Cashmere', price: 2790.00, image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=200&h=200&fit=crop', brand: 'Zara', tag: 'NEW', rating: 4.9, reviews: 2100, likes: 1800, sold: 3600 },
  { id: 313, title: 'Hermès Porcelain Mug Set', price: 1890.00, image: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=200&h=200&fit=crop', brand: 'Target', tag: 'BOGO50', rating: 4.9, reviews: 1300, likes: 1100, sold: 2400 },
  { id: 314, title: 'Hublot Big Bang Smart', price: 3490.00, image: 'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=200&h=200&fit=crop', brand: 'Alibaba', tag: 'HOT', rating: 4.9, reviews: 2400, likes: 2000, sold: 3900 },
  { id: 315, title: 'Manduka PRO Limited Mat', price: 1190.00, image: 'https://images.unsplash.com/photo-1591291621164-2c6367723315?w=200&h=200&fit=crop', brand: 'Nike', tag: 'SALE', rating: 4.9, reviews: 2700, likes: 2300, sold: 4500 },
  { id: 316, title: 'Flos Designer Heritage Lamp', price: 1690.00, image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=200&h=200&fit=crop', brand: 'eBay', tag: 'NEW', rating: 4.9, reviews: 1500, likes: 1300, sold: 2800 },
];

const diamondProductSeeds: CarouselProduct[] = [
  { id: 401, title: 'Focal Utopia Reference Headphones', price: 4990.00, image: 'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?w=200&h=200&fit=crop', brand: 'Amazon', tag: 'HOT', rating: 5.0, reviews: 1800, likes: 1600, sold: 2400 },
  { id: 402, title: 'La Prairie Platinum Rare Collection', price: 6850.00, image: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=200&h=200&fit=crop', brand: 'SHEIN', tag: 'NEW', rating: 4.9, reviews: 980, likes: 820, sold: 1450 },
  { id: 403, title: 'Louis Vuitton x Nike Air Force 1', price: 5990.00, image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200&h=200&fit=crop', brand: 'Nike', tag: 'HOT', rating: 5.0, reviews: 2400, likes: 2100, sold: 1800 },
  { id: 404, title: 'Bang & Olufsen Beolab 50', price: 6990.00, image: 'https://images.unsplash.com/photo-1558089687-f282ffcbc126?w=200&h=200&fit=crop', brand: 'Walmart', tag: 'SALE', rating: 5.0, reviews: 720, likes: 640, sold: 980 },
  { id: 405, title: 'Baccarat Crystal Candle Edition', price: 4290.00, image: 'https://images.unsplash.com/photo-1602607753832-2a04e93591ea?w=200&h=200&fit=crop', brand: 'Target', tag: 'BOGO50', rating: 4.9, reviews: 540, likes: 470, sold: 820 },
  { id: 406, title: 'Hermès Birkin Leather Jacket', price: 6990.00, image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=200&h=200&fit=crop', brand: 'Zara', tag: 'NEW', rating: 5.0, reviews: 1200, likes: 1080, sold: 1450 },
  { id: 407, title: 'Rolex Datejust 41', price: 6990.00, image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&h=200&fit=crop', brand: 'Alibaba', tag: 'HOT', rating: 5.0, reviews: 2900, likes: 2500, sold: 2100 },
  { id: 408, title: 'Cartier Diamond Sunglasses', price: 5490.00, image: 'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?w=200&h=200&fit=crop', brand: 'eBay', tag: 'SALE', rating: 5.0, reviews: 890, likes: 780, sold: 1320 },
  { id: 409, title: 'Baccarat Harcourt Crystal Set', price: 4290.00, image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=200&h=200&fit=crop', brand: 'Amazon', tag: 'HOT', rating: 5.0, reviews: 620, likes: 540, sold: 980 },
  { id: 410, title: 'Hermès Birkin Travel Pack', price: 8990.00, image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=200&h=200&fit=crop', brand: 'SHEIN', tag: 'NEW', rating: 5.0, reviews: 480, likes: 420, sold: 720 },
  { id: 411, title: 'Goldmund Wireless Charging Suite', price: 5490.00, image: 'https://images.unsplash.com/photo-1591290619762-d5cffac81064?w=200&h=200&fit=crop', brand: 'Walmart', tag: 'SALE', rating: 5.0, reviews: 540, likes: 470, sold: 860 },
  { id: 412, title: 'Loro Piana Vicuña Pullover', price: 6990.00, image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=200&h=200&fit=crop', brand: 'Zara', tag: 'NEW', rating: 5.0, reviews: 720, likes: 640, sold: 1140 },
  { id: 413, title: 'Royal Crown Derby Heritage Mug', price: 4990.00, image: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=200&h=200&fit=crop', brand: 'Target', tag: 'BOGO50', rating: 5.0, reviews: 410, likes: 360, sold: 680 },
  { id: 414, title: 'Patek Philippe Calatrava', price: 6990.00, image: 'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=200&h=200&fit=crop', brand: 'Alibaba', tag: 'HOT', rating: 5.0, reviews: 980, likes: 870, sold: 1450 },
  { id: 415, title: 'Liforme Diamond Edition Mat', price: 4790.00, image: 'https://images.unsplash.com/photo-1591291621164-2c6367723315?w=200&h=200&fit=crop', brand: 'Nike', tag: 'SALE', rating: 5.0, reviews: 1100, likes: 970, sold: 1620 },
  { id: 416, title: 'Lalique Crystal Sculpture Lamp', price: 6490.00, image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=200&h=200&fit=crop', brand: 'eBay', tag: 'NEW', rating: 5.0, reviews: 580, likes: 510, sold: 920 },
];

const defaultCarouselProducts = assignCarouselPhotos(defaultCarouselProductSeeds, 0);
const silverProducts = assignCarouselPhotos(silverProductSeeds, 16);
const goldProducts = assignCarouselPhotos(goldProductSeeds, 32);
const platinumProducts = assignCarouselPhotos(platinumProductSeeds, 48);
const diamondProducts = assignCarouselPhotos(diamondProductSeeds, 64);

const trialProducts: CarouselProduct[] = [];
type _Lvl = 'trial' | 'normal' | 'silver' | 'gold' | 'platinum' | 'diamond';
const legacyLevelDefaults: Record<_Lvl, CarouselProduct[]> = {
  trial: trialProducts,
  normal: defaultCarouselProductSeeds,
  silver: silverProductSeeds,
  gold: goldProductSeeds,
  platinum: platinumProductSeeds,
  diamond: diamondProductSeeds,
};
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
  const legacyPhotos = new Map((legacyLevelDefaults[level] ?? []).map(product => [product.id, product]));
  return products.map(product => {
    const defaultPhoto = defaultPhotos.get(product.id);
    const legacyPhoto = legacyPhotos.get(product.id);
    if (!product || typeof product.image !== 'string' || !defaultPhoto || !legacyPhoto || product.image !== legacyPhoto.image) {
      return product;
    }
    return { ...product, title: defaultPhoto.title, image: defaultPhoto.image };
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
