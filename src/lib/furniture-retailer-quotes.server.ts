import type { FurniturePriceEvidence } from './furniture-prices';
import quotes from './furniture-retailer-quotes.json';

const snapshotLifetime = 48 * 60 * 60 * 1000;

export function retailerFurnitureQuote(
  id: string,
  url: string
): FurniturePriceEvidence | undefined {
  if (!Object.hasOwn(quotes, id)) return;
  const quote = quotes[id as keyof typeof quotes];
  if (quote.url !== url) return;

  const availability = quote.availability;
  if (availability !== 'check-zip' && availability !== 'retailer-in-stock')
    return;
  const { width, depth, height } = quote.dimensionsInches;
  return {
    amountMinor: quote.amountMinor,
    currency: 'USD',
    market: 'US',
    sourceUrl: quote.url,
    sourceType: 'storefront',
    verifiedAt: quote.verifiedAt,
    expiresAt: Date.parse(quote.verifiedAt) + snapshotLifetime,
    configuration: 'single-item',
    availability,
    dimensionsMm: {
      width: width * 25.4,
      depth: depth * 25.4,
      height: height * 25.4,
    },
  };
}
