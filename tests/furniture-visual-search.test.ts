import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { searchFurniture } from '@/modules/furniture/service';
import {
  furnitureCatalog,
  type FurnitureCategory,
  type FurnitureProduct,
} from '@/lib/furniture-catalog';
import {
  filterFurnitureResults,
  initialFurnitureFilters,
} from '@/lib/furniture-comparison';
import { readFurnitureSource } from '@/lib/furniture-discovery.server';
import { isFurniturePhoto } from '@/lib/furniture-photo.server';
import { compareFurniturePrices } from '@/lib/furniture-prices';
import references from '@/lib/furniture-references.json';
import { isPublicRetailerAddress } from '@/lib/furniture-retailer-network.server';
import retailerQuotes from '@/lib/furniture-retailer-quotes.json';
import { retailerFurnitureQuote } from '@/lib/furniture-retailer-quotes.server';
import {
  furnitureSearchSchema,
  type FurnitureObject,
} from '@/lib/furniture-search';

const textSamples = [
  [
    'Find a cream curved sofa similar to a designer sofa, under $800, with a width below 90 inches.',
    'sofas',
  ],
  ['green velvet couch', 'sofas'],
  ['modular sectional', 'sofas'],
  ['奶油色弧形沙发，宽度不超过200厘米', 'sofas'],
  ['round oak coffee table', 'coffee-tables'],
  ['oval marble coffee table', 'coffee-tables'],
  ['圆形胡桃木茶几', 'coffee-tables'],
  ['black leather accent chair', 'chairs'],
  ['white boucle armchair', 'chairs'],
  ['北欧藤编椅', 'chairs'],
  ['small rattan side table', 'side-tables'],
  ['wood end table', 'side-tables'],
  ['极简洞石边桌', 'side-tables'],
  ['brass table lamp', 'lighting'],
  ['white pendant light', 'lighting'],
  ['玻璃吊灯', 'lighting'],
  ['modern walnut nightstand', 'nightstands'],
  ['白色床头柜', 'nightstands'],
  ['bedside table below $150', 'nightstands'],
  ['king bed frame with a wooden headboard', 'beds'],
  ['现代橡木床架', 'beds'],
  ['queen upholstered bed', 'beds'],
  ['rectangular dining table', 'dining-tables'],
  ['round oak dining table under $500', 'dining-tables'],
  ['胡桃木餐桌', 'dining-tables'],
  ['small writing desk without glass', 'desks'],
  ['办公桌 预算500美元', 'desks'],
  ['walnut sideboard', 'storage'],
  ['橡木书柜', 'storage'],
  ['blue wool rug', 'rugs'],
] as const;

const photoSamples: [string, FurnitureCategory][] = [
  ['catalog/sofas', 'sofas'],
  ['catalog/chairs', 'chairs'],
  ['catalog/coffee-tables', 'coffee-tables'],
  ['catalog/side-tables', 'side-tables'],
  ['catalog/lighting', 'lighting'],
  ['catalog/nightstands', 'nightstands'],
  ['catalog/beds', 'beds'],
  ['catalog/dining-tables', 'dining-tables'],
  ['catalog/desks', 'desks'],
  ['catalog/storage', 'storage'],
  ['catalog/rugs', 'rugs'],
  ['room-edits/walnut-living', 'sofas'],
  ['room-edits/bedroom', 'beds'],
  ['room-edits/reading', 'chairs'],
  ['room-edits/dining', 'dining-tables'],
  ['furniture/daxton-rust-velvet-sofa', 'sofas'],
  ['furniture/seren-glass-table-lamp', 'lighting'],
  ['furniture/nora-boucle-dining-chair', 'chairs'],
  ['furniture/anish-pedestal-coffee-table', 'coffee-tables'],
  ['furniture-deals/walker-46063478210626', 'sofas'],
  ['furniture-deals/walker-46043718385730', 'sofas'],
  ['furniture-deals/walker-44143701950530', 'chairs'],
  ['furniture-deals/walker-43938581184578', 'nightstands'],
  ['furniture-deals/walker-45352763588674', 'storage'],
  ['furniture-deals/nathan-50869772091478', 'storage'],
  ['furniture-deals/nathan-44643395895382', 'storage'],
  ['furniture-deals/nathan-42969657278550', 'dining-tables'],
  ['furniture-deals/albany-44933200248883', 'sofas'],
  ['furniture-deals/albany-44933191008307', 'sofas'],
  ['furniture-deals/edloe-39339353178230', 'beds'],
];

const bindings = globalThis as typeof globalThis & {
  __CF_ENV__?: { AI?: { run: () => Promise<{ response: unknown }> } };
};

const objects = (category: FurnitureCategory): FurnitureObject => ({
  category,
  label: category,
  color: [],
  material: [],
  shape: [],
  style: [],
});

function approved(
  product: FurnitureProduct,
  expiresAt = Date.now() + 60_000
): FurnitureProduct {
  return {
    ...product,
    offer: {
      amountMinor: 39900,
      currency: 'USD',
      market: 'US',
      sourceUrl: product.url,
      verifiedAt: new Date().toISOString(),
      expiresAt,
      configuration: 'standard',
      productFamilyId: product.id,
    },
  };
}

test('30 text intents and conversational refinement use real catalog records', async () => {
  assert.equal(textSamples.length, 30);
  const catalog = furnitureCatalog.map((item) => approved(item));
  for (const [message, category] of textSamples) {
    const result = await searchFurniture({ message }, catalog);
    assert.equal(result.intent.category, category, message);
    assert.ok(
      result.products.every(
        (item) => item.category === category && !('score' in item)
      ),
      message
    );
  }

  const first = await searchFurniture({ message: textSamples[0][0] }, catalog);
  assert.deepEqual(first.intent.color, ['cream']);
  assert.deepEqual(first.intent.shape, ['curved']);
  assert.equal(first.intent.max_price_usd, 800);
  assert.equal(first.intent.max_width_inches, 90);
  assert.equal(first.intent.width_exclusive, true);
  for (const [message, category, tag] of [
    ['green velvet sofa', 'sofas', 'velvet'],
    ['round oak coffee table', 'coffee-tables', 'round'],
    ['boucle accent chair', 'chairs', 'boucle'],
  ]) {
    const result = await searchFurniture({ message }, catalog);
    assert.ok(
      result.products
        .slice(0, 5)
        .filter(
          (item) => item.category === category && item.matched.includes(tag)
        ).length >= 3,
      message
    );
  }
  const follow = await searchFurniture(
    { message: 'Only width below 85 inches', context: first.context },
    catalog
  );
  assert.equal(follow.intent.category, 'sofas');
  assert.equal(follow.intent.max_price_usd, 800);
  assert.equal(follow.intent.max_width_inches, 85);
  const fresh = await searchFurniture(
    { message: 'round coffee table', context: follow.context },
    catalog
  );
  assert.equal(fresh.intent.max_width_inches, undefined);
  assert.equal(fresh.intent.max_price_usd, undefined);
});

test('30 fixed photos exercise validated inputs and category isolation using a mocked recognizer', async (t) => {
  assert.equal(photoSamples.length, 30);
  let detected: FurnitureObject[] = [];
  const environment = bindings.__CF_ENV__;
  bindings.__CF_ENV__ = {
    AI: { run: async () => ({ response: { objects: detected } }) },
  };
  t.after(() => {
    bindings.__CF_ENV__ = environment;
  });
  const catalog = furnitureCatalog.map((item) => approved(item));

  for (const [file, expected] of photoSamples) {
    const bytes = await readFile(
      new URL(`../private-assets/furniture/${file}.webp`, import.meta.url)
    );
    const image = `data:image/webp;base64,${bytes.toString('base64')}`;
    assert.ok(isFurniturePhoto(image), file);
    detected = file.startsWith('room-edits/')
      ? [objects(expected), objects('lighting'), objects('rugs')]
      : [objects(expected)];
    const input = furnitureSearchSchema.parse({
      message: '',
      image,
      photoConsent: true,
    });
    const result = await searchFurniture(input, catalog);
    const chosen =
      detected.length > 1
        ? await searchFurniture(
            furnitureSearchSchema.parse({
              message: '',
              selectedObject: result.objects?.[0],
            }),
            catalog
          )
        : result;
    if (detected.length > 1) {
      assert.equal(result.status, 'choose_object');
      assert.equal(result.products.length, 0);
    }
    assert.equal(chosen.intent.category, expected, file);
    assert.ok(
      chosen.products.length >= 3 &&
        chosen.products.every((item) => item.category === expected),
      file
    );
  }

  const image = `data:image/webp;base64,${(await readFile(new URL('../private-assets/furniture/catalog/sofas.webp', import.meta.url))).toString('base64')}`;
  assert.equal(
    furnitureSearchSchema.safeParse({ message: '', image }).success,
    false
  );
  detected = [];
  assert.equal(
    (await searchFurniture({ message: '', image, photoConsent: true }, catalog))
      .status,
    'no_furniture'
  );
  assert.equal(
    (
      await searchFurniture(
        {
          message: '',
          image: 'data:image/png;base64,AAAA',
          photoConsent: true,
        },
        catalog
      )
    ).status,
    'invalid_image'
  );
  bindings.__CF_ENV__ = {};
  assert.equal(
    (await searchFurniture({ message: '', image, photoConsent: true }, catalog))
      .status,
    'vision_unavailable'
  );
});

test('30 original product links classify privately until approved', async (t) => {
  const samples = references
    .filter(({ url }) =>
      /^https:\/\/www\.(?:cb2|crateandbarrel)\.com\/[^/]+\/s\d+/i.test(url)
    )
    .slice(0, 30);
  assert.equal(samples.length, 30);
  const fetch = t.mock.method(globalThis, 'fetch', () => {
    assert.fail(
      'Unapproved retailer links may not trigger an upstream request'
    );
  });
  const catalog = furnitureCatalog.map((item) => approved(item));
  for (const sample of samples) {
    const result = await searchFurniture({ message: sample.url }, catalog);
    assert.equal(result.context.source, undefined);
    assert.equal(result.intent.category, sample.category);
    assert.ok(
      result.products.every((item) => item.category === sample.category)
    );
  }

  assert.equal(
    (
      await searchFurniture(
        { message: 'https://www.cb2.com/no-public-item/s0000' },
        catalog
      )
    ).status,
    'link_unresolved'
  );
  assert.equal(fetch.mock.callCount(), 0);
});

test('expired listings, width limits and exact budget boundaries', async () => {
  const base = furnitureCatalog.find(
    ({ category, widthInches }) => category === 'sofas' && !!widthInches
  )!;
  const catalog = [
    approved({ ...base, widthInches: 70 }),
    approved(
      { ...base, id: 'expired', url: base.url + '?sku=expired' },
      Date.now() - 1
    ),
    approved({
      ...base,
      id: 'too-wide',
      url: base.url + '?sku=wide',
      widthInches: 90,
    }),
    approved({
      ...base,
      id: 'unknown-width',
      url: base.url + '?sku=unknown',
      widthInches: undefined,
    }),
  ];
  const result = await searchFurniture(
    { message: 'sofa under $400 with width below 90 inches' },
    catalog
  );
  assert.equal(result.status, 'limited_results');
  assert.deepEqual(
    result.products.map(({ id }) => id),
    [base.id]
  );
  assert.equal(
    (await searchFurniture({ message: 'sofa under $399' }, catalog)).status,
    'no_results'
  );
});

test('published listings without a price appear only outside budget-limited searches', async () => {
  const base = furnitureCatalog.find(
    ({ category }) => category === 'coffee-tables'
  )!;
  const unknownPrice = { ...base, price: null, offer: undefined };

  const result = await searchFurniture({ message: 'coffee table' }, [
    unknownPrice,
  ]);
  assert.equal(result.status, 'limited_results');
  assert.equal(result.products[0].id, base.id);
  assert.equal(result.products[0].price, null);
  assert.equal(result.context.baselinePrice, undefined);

  const budget = await searchFurniture({ message: 'coffee table under $500' }, [
    unknownPrice,
  ]);
  assert.equal(budget.status, 'no_results');
});

test('retailer quotes match the exact listing and expire out of budget results', async ({
  mock,
}) => {
  const id = 'ikea-50515167';
  const { url } = retailerQuotes[id];
  const offer = retailerFurnitureQuote(id, url);
  assert.ok(offer);
  assert.equal(
    retailerFurnitureQuote(id, url + '?variant=different'),
    undefined
  );
  mock.timers.enable({ apis: ['Date'], now: Date.parse(offer.verifiedAt) + 1 });
  const product: FurnitureProduct = {
    id,
    url,
    offer,
    price: null,
    retailer: 'IKEA',
    category: 'coffee-tables',
    title: 'JAKOBSFORS round coffee table',
    tags: ['round'],
    image: '',
  };
  const search = (message: string) => searchFurniture({ message }, [product]);
  const matching = await search(
    'round coffee table under $100 and under 32 inches wide'
  );
  assert.deepEqual(
    matching.products.map(({ price }) => price),
    [99.99]
  );
  assert.equal(
    (await search('round coffee table under 31 inches wide')).status,
    'no_results'
  );
  mock.timers.setTime(offer.expiresAt);
  assert.equal(
    (await search('round coffee table under $100')).status,
    'no_results'
  );
  assert.equal((await search('round coffee table')).products[0].price, null);
});

test('approved reference keeps its exact variant through refinement', async () => {
  const original = references[1];
  const base = furnitureCatalog.find(({ category }) => category === 'chairs')!;
  const reference = approved({ ...base, ...original, category: 'chairs' });
  reference.offer!.amountMinor = 70000;
  const catalog = [approved({ ...base, title: 'Ivory Boucle Swivel Chair' })];
  const result = await searchFurniture(
    { message: original.url },
    catalog,
    new Map(),
    [reference]
  );
  assert.equal(result.context.source?.id, original.id);
  assert.equal(result.context.source?.offer?.amountMinor, 70000);
  assert.deepEqual(
    result.products.map(({ id }) => id),
    [base.id]
  );
  const gap = compareFurniturePrices(
    result.context.source!,
    result.products[0]
  );
  assert.ok('differenceMinor' in gap);
  assert.equal(gap.differenceMinor, 30100);
  const follow = await searchFurniture(
    { message: 'chair under 400', context: result.context },
    catalog,
    new Map(),
    [reference]
  );
  assert.equal(follow.context.source?.id, original.id);
  assert.equal(follow.intent.price_exclusive, true);
  const boundary = await searchFurniture(
    { message: 'chair under 399' },
    catalog
  );
  assert.equal(boundary.status, 'no_results');
  const fallback = await searchFurniture(
    { message: 'https://example.com/item swivel chair under $400' },
    catalog
  );
  assert.equal(fallback.intent.category, 'chairs');
  assert.notEqual(fallback.status, 'link_unresolved');
});

test('expired result stays explorable unless a price limit applies', () => {
  const product = { ...approved(furnitureCatalog[0]), matched: [] };
  const expiredAt = product.offer!.expiresAt;
  assert.equal(
    filterFurnitureResults([product], initialFurnitureFilters, expiredAt)
      .length,
    1
  );
  assert.equal(
    filterFurnitureResults(
      [product],
      { ...initialFurnitureFilters, maxPrice: '500' },
      expiredAt
    ).length,
    0
  );
  assert.equal(
    filterFurnitureResults([product], initialFurnitureFilters, expiredAt, {
      max_price_usd: 500,
    }).length,
    0
  );
});

test('URL reader checks DNS on each hop and rejects non-public destinations', async (t) => {
  for (const address of [
    '127.0.0.1',
    '10.0.0.1',
    '169.254.169.254',
    '100.100.100.200',
    '168.63.129.16',
    '::1',
    '::ffff:127.0.0.1',
    'fc00::1',
    'fe80::1',
  ]) {
    assert.equal(isPublicRetailerAddress(address), false);
  }
  const environment = bindings.__CF_ENV__;
  bindings.__CF_ENV__ = {};
  t.after(() => {
    bindings.__CF_ENV__ = environment;
  });
  const destinations: string[] = [];
  t.mock.method(globalThis, 'fetch', async (input: URL) => {
    const url = new URL(input);
    if (url.hostname === 'cloudflare-dns.com') {
      const address =
        url.searchParams.get('name') === 'www.westelm.com'
          ? '104.18.24.1'
          : '10.0.0.1';
      return Response.json({ Status: 0, Answer: [{ type: 1, data: address }] });
    }
    destinations.push(url.hostname);
    return new Response(null, {
      status: 302,
      headers: { location: 'https://westelm.com/products/table/' },
    });
  });
  assert.equal(
    await readFurnitureSource('https://www.westelm.com/products/table/'),
    null
  );
  assert.deepEqual(destinations, ['www.westelm.com']);
});

test('public product metadata stays private until the exact listing is approved', async (t) => {
  const environment = bindings.__CF_ENV__;
  bindings.__CF_ENV__ = {};
  t.after(() => {
    bindings.__CF_ENV__ = environment;
  });
  const url = 'https://www.westelm.com/products/test-sample-opaque-handle/';
  const image = 'https://www.westelm.com/images/test-sample.jpg';
  t.mock.method(globalThis, 'fetch', async (input: URL) => {
    const target = new URL(input);
    if (target.hostname === 'cloudflare-dns.com') {
      return Response.json({
        Status: 0,
        Answer: [{ type: 1, data: '104.18.24.1' }],
      });
    }
    assert.equal(target.href, url);
    return new Response(
      `<script type="application/ld+json">${JSON.stringify({
        '@type': 'Product',
        name: 'Round Oak Coffee Table',
        image,
        offers: {
          priceCurrency: 'USD',
          price: 415,
          availability: 'https://schema.org/InStock',
        },
      })}</script>`,
      { headers: { 'content-type': 'text/html' } }
    );
  });
  assert.deepEqual(await readFurnitureSource(url), {
    title: 'Round Oak Coffee Table',
    url,
    image,
    price: 415,
    availability: 'in_stock',
  });
  const catalog = furnitureCatalog.map((item) => approved(item));
  const result = await searchFurniture({ message: url }, catalog);
  assert.equal(result.context.source, undefined);
  assert.equal(result.intent.category, 'coffee-tables');
  assert.ok(result.products.length);
  assert.ok(
    result.products.every((product) => product.category === 'coffee-tables')
  );
});
