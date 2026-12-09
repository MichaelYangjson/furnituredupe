import assert from 'node:assert/strict';
import test from 'node:test';

import { searchFurniture } from '@/modules/furniture/service';
import type { FurnitureProduct } from '@/lib/furniture-catalog';
import {
  filterFurnitureResults,
  initialFurnitureFilters,
} from '@/lib/furniture-comparison';
import {
  compareFurniturePrices,
  furniturePriceStatus,
  type FurniturePriceEvidence,
} from '@/lib/furniture-prices';
import { furnitureProductSchema } from '@/lib/furniture-product-schema';

const hour = 3_600_000;
const now = Date.parse('2026-11-22T02:00:00Z');

function listing(
  id: string,
  amountMinor: number,
  update: Partial<FurniturePriceEvidence> = {}
): FurnitureProduct {
  const url = `https://www.ikea.com/us/en/p/oak-coffee-table-${id}/`;
  return {
    id,
    title: 'Round Oak Coffee Table',
    retailer: 'IKEA',
    url,
    image: '',
    category: 'coffee-tables',
    price: amountMinor / 100,
    tags: ['oak', 'round'],
    offer: {
      amountMinor,
      currency: 'USD',
      market: 'US',
      productFamilyId: id,
      category: 'coffee-tables',
      configuration: 'coffee-table-one-piece',
      sourceUrl: url,
      verifiedAt: new Date(now - hour).toISOString(),
      expiresAt: now + hour,
      ...update,
    },
  };
}

test('product snippets require a usable price', () => {
  const product = listing('original', 12000);
  const input = {
    canonical: 'https://furnituredupe.app/product/original',
    image: 'https://furnituredupe.app/table.webp',
    category: 'Coffee Tables',
    now,
  };

  assert.equal(
    furnitureProductSchema({ ...input, product })?.offers.price,
    120
  );
  assert.equal(
    furnitureProductSchema({
      ...input,
      product: { ...product, offer: undefined },
    })?.offers.price,
    120
  );
  assert.equal(
    furnitureProductSchema({ ...input, product, now: now + 2 * hour }),
    null
  );
  for (const price of [null, 0, -1, NaN, Infinity]) {
    assert.equal(
      furnitureProductSchema({
        ...input,
        product: { ...product, price, offer: undefined },
      }),
      null
    );
  }
});

test('120 seeded price comparisons agree with cent and rational-percentage arithmetic', () => {
  let seed = 0x94b44;
  function cents() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return 1 + (seed % 400_000);
  }
  for (let sample = 0; sample < 120; sample++) {
    const referenceAmount = cents();
    const alternativeAmount = cents();
    const reference = listing('reference', referenceAmount, {
      shippingMinor: cents(),
    });
    const alternative = listing('alternative', alternativeAmount, {
      shippingMinor: cents(),
    });
    const result = compareFurniturePrices(reference, alternative, now);
    assert.ok('differenceMinor' in result, `sample ${sample}`);
    const expected = BigInt(referenceAmount) - BigInt(alternativeAmount);
    assert.equal(result.differenceMinor, Number(expected), `sample ${sample}`);
    const precisePercentage =
      (expected * 100_000_000n) / BigInt(referenceAmount);
    assert.ok(
      Math.abs(result.percentage - Number(precisePercentage) / 1_000_000) <
        0.0000011
    );
    assert.equal(reference.offer?.sourceUrl, reference.url);
    assert.equal(alternative.offer?.sourceUrl, alternative.url);
  }
});

test('blocks unavailable, expired, mismatched and identical products', () => {
  const reference = listing('original', 10000);
  assert.deepEqual(
    compareFurniturePrices(reference, listing('substitute', 2200), now),
    {
      differenceMinor: 7800,
      percentage: 78,
      currency: 'USD',
    }
  );
  assert.deepEqual(
    compareFurniturePrices(reference, listing('substitute', 10000), now),
    { differenceMinor: 0, percentage: 0, currency: 'USD' }
  );
  assert.equal(furniturePriceStatus(undefined, now), 'unavailable');
  assert.equal(
    furniturePriceStatus(listing('bad', 0).offer, now),
    'unavailable'
  );
  assert.equal(
    furniturePriceStatus(listing('stale', 1, { expiresAt: now }).offer, now),
    'stale'
  );
  assert.deepEqual(compareFurniturePrices(reference, {}, now), {
    issue: 'price_unavailable',
  });
  for (const [change, issue] of [
    [{ expiresAt: now }, 'price_unavailable'],
    [{ currency: 'CAD' }, 'currency_mismatch'],
    [{ market: 'CA' }, 'market_mismatch'],
    [{ configuration: 'coffee-table-set-of-two' }, 'configuration_mismatch'],
    [{ category: 'side-tables' }, 'configuration_mismatch'],
    [{ productFamilyId: 'original' }, 'same_product'],
    [{ productFamilyId: undefined }, 'missing_product_identity'],
  ] as const) {
    assert.deepEqual(
      compareFurniturePrices(
        reference,
        listing('alternative', 100, change),
        now
      ),
      { issue }
    );
  }
  assert.deepEqual(
    compareFurniturePrices(
      reference,
      { ...listing('other', 100), url: reference.url + '?utm_source=example' },
      now
    ),
    { issue: 'same_product' }
  );
});

test('search keeps sponsored placements outside the organic limit and price sorting puts stale quotes last', async () => {
  const actualNow = Date.now();
  const fresh = {
    verifiedAt: new Date(actualNow - hour).toISOString(),
    expiresAt: actualNow + hour,
  };
  const reference = listing('80559997', 20000, fresh);
  const products = Array.from({ length: 38 }, (_, index) =>
    listing(String(80560000 + index), 12000 + index, fresh)
  );
  const sponsor = {
    ...listing('80570000', 1000, fresh),
    commercial: 'sponsored' as const,
  };
  const stale = listing('80570001', 10, { ...fresh, expiresAt: actualNow });
  const result = await searchFurniture(
    { message: reference.url },
    [...products, sponsor, stale],
    new Map(),
    [reference]
  );
  assert.equal(result.context.source?.id, reference.id);
  assert.equal(result.context.source?.offer?.amountMinor, 20000);
  assert.equal(
    result.products.filter((product) => product.commercial !== 'sponsored')
      .length,
    36
  );
  assert.equal(result.products.at(-1)?.id, sponsor.id);
  assert.equal(
    result.products.find(({ id }) => id === stale.id)?.price ?? null,
    null
  );
  const filtered = filterFurnitureResults(
    [...result.products, { ...stale, matched: [] }],
    { ...initialFurnitureFilters, sort: 'low' },
    actualNow
  );
  assert.equal(filtered[0]?.id, sponsor.id);
  assert.equal(filtered.at(-1)?.id, stale.id);
  const resorted = filterFurnitureResults(
    [
      { ...products[0], matched: [] },
      { ...products[1], matched: [] },
    ],
    initialFurnitureFilters,
    actualNow,
    undefined,
    [products[1].id, products[0].id]
  );
  assert.equal(resorted[0]?.id, products[1].id);
});
