import type { FurnitureProduct } from './furniture-catalog';
import { furnitureUsPrice } from './furniture-prices';
import type { FurnitureMatch, SearchIntent } from './furniture-search';

export type FurnitureResultSort = 'match' | 'low' | 'design';

export const initialFurnitureFilters = {
  maxPrice: '',
  color: '',
  maxSize: '',
  category: '',
  sort: 'match' as FurnitureResultSort,
};

export const furnitureColors = [
  'black',
  'blue',
  'brown',
  'cream',
  'gray',
  'green',
  'orange',
  'red',
  'white',
  'yellow',
] as const;

export function furnitureListingSize(product: FurnitureProduct) {
  const dimensions = product.offer?.dimensionsMm;
  if (dimensions) {
    const inches = [dimensions.width, dimensions.depth, dimensions.height].map(
      (mm) => mm / 25.4
    );
    return {
      label: inches.map((value) => Number(value.toFixed(1))).join(' × ') + '″',
      maxInches: Math.max(...inches),
    };
  }
  // Only use dimensions explicitly printed in the listing title.
  const title = product.title;
  const expression =
    /\b(\d+(?:\.\d+)?(?: \d+\/\d+)?(?:\s*[x×]\s*\d+(?:\.\d+)?(?: \d+\/\d+)?)*)\s*["″]/;
  const match = title.match(expression);
  if (!match) return;
  const inches = match[1].split(/[x×]/).map((value) => {
    const [whole, fraction] = value.trim().split(' ');
    if (!fraction) return Number(whole);
    const [numerator, denominator] = fraction.split('/').map(Number);
    return Number(whole) + numerator / denominator;
  });
  return { label: match[0], maxInches: Math.max(...inches) };
}

export function furnitureProductColors(product: FurnitureProduct) {
  const variant = product.title.split(' · ')[1] ?? '';
  const attributes = new Set([
    ...product.tags,
    ...variant.toLowerCase().split(/[^a-z]+/),
  ]);
  return furnitureColors.filter((color) => attributes.has(color));
}

export function filterFurnitureResults(
  products: FurnitureMatch[],
  filters: typeof initialFurnitureFilters,
  now = Date.now(),
  intent?: Pick<SearchIntent, 'max_price_usd' | 'price_exclusive'>,
  matchOrder?: readonly string[]
) {
  const maxPrice =
    filters.maxPrice === '' ? Infinity : Number(filters.maxPrice);
  const maxSize = filters.maxSize === '' ? Infinity : Number(filters.maxSize);
  const filtered = products.filter((product) => {
    const price = furnitureUsPrice(product, now);
    return (
      (maxPrice === Infinity || (price !== null && price <= maxPrice)) &&
      (intent?.max_price_usd === undefined ||
        (price !== null &&
          (intent.price_exclusive
            ? price < intent.max_price_usd
            : price <= intent.max_price_usd))) &&
      (!filters.color ||
        furnitureProductColors(product).some(
          (color) => color === filters.color
        )) &&
      (!filters.category || product.category === filters.category) &&
      (maxSize === Infinity ||
        (furnitureListingSize(product)?.maxInches ?? Infinity) <= maxSize)
    );
  });
  if (filters.sort === 'design')
    return filtered.sort((a, b) => b.matched.length - a.matched.length);
  if (filters.sort === 'low') {
    return filtered.sort(
      (a, b) =>
        (furnitureUsPrice(a, now) ?? Infinity) -
        (furnitureUsPrice(b, now) ?? Infinity)
    );
  }
  if (!matchOrder) return filtered;
  const position = new Map(matchOrder.map((id, index) => [id, index]));
  return filtered.sort(
    (a, b) =>
      (position.get(a.id) ?? Infinity) - (position.get(b.id) ?? Infinity)
  );
}
