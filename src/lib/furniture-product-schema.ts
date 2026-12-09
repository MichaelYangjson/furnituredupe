import type { FurnitureProduct } from './furniture-catalog';
import { currentFurnitureOffer, furnitureUsPrice } from './furniture-prices';

export type FurnitureProductSchema = {
  '@context': 'https://schema.org';
  '@type': 'Product';
  name: string;
  url: string;
  image: string;
  category: string;
  keywords?: string;
  offers: {
    '@type': 'Offer';
    url: string;
    price: number;
    priceCurrency: string;
    seller: { '@type': 'Organization'; name: string };
    priceValidUntil?: string;
  };
};

/**
 * Builds the Product JSON-LD from the same price snapshot shown on the page.
 * No availability, ratings, or reviews are asserted because the catalog does
 * not collect that information.
 */
export function furnitureProductSchema({
  product,
  canonical,
  image,
  category,
  now = Date.now(),
}: {
  product: FurnitureProduct;
  canonical: string;
  image: string;
  category: string;
  now?: number;
}): FurnitureProductSchema | null {
  const currentOffer = currentFurnitureOffer(product, now);
  const price = currentOffer
    ? currentOffer.amountMinor / 100
    : furnitureUsPrice(product, now);
  if (price === null || !Number.isFinite(price) || price <= 0) return null;
  const priceCurrency = currentOffer?.currency ?? 'USD';

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    url: canonical,
    image,
    category,
    ...(product.tags.length ? { keywords: product.tags.join(', ') } : {}),
    offers: {
      '@type': 'Offer',
      url: product.url,
      price,
      priceCurrency,
      seller: {
        '@type': 'Organization',
        name: product.retailer,
      },
      ...(currentOffer?.expiresAt && Number.isFinite(currentOffer.expiresAt)
        ? {
            priceValidUntil: new Date(currentOffer.expiresAt)
              .toISOString()
              .slice(0, 10),
          }
        : {}),
    },
  };
}
