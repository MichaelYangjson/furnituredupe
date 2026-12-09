import { listPublishedFurniture } from '@/modules/furniture-catalog/service';

import type { FurnitureProduct } from './furniture-catalog';

function listingKey(url: string) {
  const parsed = new URL(url);
  return `${parsed.hostname.replace(/^www\./, '')}${parsed.pathname.replace(/\/$/, '')}`;
}

function terms(text: string) {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 2 && !/^\d+$/.test(word));
}

function relatedProducts(
  product: FurnitureProduct,
  candidates: FurnitureProduct[]
) {
  const productTags = new Set(terms(product.tags.join(' ')));
  const productTitle = new Set(terms(product.title));

  const ranked = candidates
    .filter((candidate) => candidate.category === product.category)
    .map((candidate) => {
      const sharedTraits = new Set(terms(candidate.tags.join(' ')));
      const sharedNames = new Set(terms(candidate.title));
      const score =
        [...sharedTraits].filter((tag) => productTags.has(tag)).length * 3 +
        [...sharedNames].filter((word) => productTitle.has(word)).length +
        (candidate.retailer !== product.retailer ? 1 : 0);
      return { candidate, score };
    })
    .sort((left, right) => right.score - left.score);

  const seen = new Set([listingKey(product.url)]);
  return ranked
    .filter(({ candidate }) => {
      const key = listingKey(candidate.url);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 8)
    .map(({ candidate }) => candidate);
}

export async function getFurnitureProduct(id: string) {
  const products = await listPublishedFurniture();
  const product = products.find((item) => item.id === id);
  if (!product) return null;
  return { product, related: relatedProducts(product, products) };
}

export type FurnitureProductPageData = NonNullable<
  Awaited<ReturnType<typeof getFurnitureProduct>>
>;
