export type FurniturePriceEvidence = {
  amountMinor: number;
  currency: string;
  market: string;
  sourceUrl?: string;
  sourceType?: 'storefront' | 'api' | 'feed';
  verifiedAt: string;
  expiresAt: number;
  configuration: string;
  productFamilyId?: string;
  category?: string;
  material?: string;
  dimensionsMm?: { width: number; depth: number; height: number };
  availability?: 'retailer-in-stock' | 'check-zip';
  shippingMinor?: number;
  compareAtMinor?: number;
};

export type FurniturePricedListing = {
  id?: string;
  url?: string;
  price?: number | null;
  offer?: FurniturePriceEvidence;
};

export type FurniturePriceStatus = 'valid' | 'stale' | 'unavailable';

export function furniturePriceStatus(
  offer: FurniturePriceEvidence | undefined,
  now = Date.now()
): FurniturePriceStatus {
  if (
    !offer ||
    !Number.isSafeInteger(offer.amountMinor) ||
    offer.amountMinor <= 0 ||
    !Number.isFinite(offer.expiresAt) ||
    !(Date.parse(offer.verifiedAt) <= now)
  )
    return 'unavailable';
  return now < offer.expiresAt ? 'valid' : 'stale';
}

export function currentFurnitureOffer(
  listing: FurniturePricedListing,
  now = Date.now()
) {
  return furniturePriceStatus(listing.offer, now) === 'valid'
    ? listing.offer
    : undefined;
}

export function furnitureListingKey(value: string) {
  const url = new URL(value);
  url.hash = '';
  url.hostname = url.hostname.replace(/^www\./, '');
  url.pathname = url.pathname.replace(/\/$/, '') || '/';
  for (const name of [...url.searchParams.keys()]) {
    if (/^utm_/i.test(name)) url.searchParams.delete(name);
  }
  url.searchParams.sort();
  return url.href;
}

export type FurniturePriceComparison =
  | {
      issue:
        | 'price_unavailable'
        | 'missing_listing'
        | 'same_product'
        | 'currency_mismatch'
        | 'market_mismatch'
        | 'missing_product_identity'
        | 'configuration_mismatch';
    }
  | { differenceMinor: number; percentage: number; currency: string };

export function compareFurniturePrices(
  reference: FurniturePricedListing,
  alternative: FurniturePricedListing,
  now = Date.now()
): FurniturePriceComparison {
  const original = currentFurnitureOffer(reference, now);
  const substitute = currentFurnitureOffer(alternative, now);
  if (!original || !substitute) return { issue: 'price_unavailable' } as const;
  if (!reference.url || !alternative.url)
    return { issue: 'missing_listing' } as const;
  if (
    (reference.id && reference.id === alternative.id) ||
    (original.productFamilyId &&
      original.productFamilyId === substitute.productFamilyId) ||
    furnitureListingKey(reference.url) === furnitureListingKey(alternative.url)
  )
    return { issue: 'same_product' } as const;
  if (original.currency !== substitute.currency)
    return { issue: 'currency_mismatch' } as const;
  if (original.market !== substitute.market)
    return { issue: 'market_mismatch' } as const;
  if (!original.productFamilyId || !substitute.productFamilyId)
    return { issue: 'missing_product_identity' } as const;
  if (
    original.category !== substitute.category ||
    original.configuration !== substitute.configuration
  )
    return { issue: 'configuration_mismatch' } as const;
  const differenceMinor = original.amountMinor - substitute.amountMinor;
  return {
    differenceMinor,
    percentage: (differenceMinor * 100) / original.amountMinor,
    currency: original.currency,
  } as const;
}

export function furnitureUsPrice(
  listing: FurniturePricedListing,
  now = Date.now()
) {
  if (!listing.offer) return listing.price ?? null;
  const offer = currentFurnitureOffer(listing, now);
  return offer?.currency === 'USD' && offer.market === 'US'
    ? offer.amountMinor / 100
    : null;
}
