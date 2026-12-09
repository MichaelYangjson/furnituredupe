import type { FurnitureCategory, FurnitureProduct } from './furniture-catalog';
import { fetchPublicRetailer } from './furniture-retailer-network.server';
import { keepProductOptions } from './furniture-search';

type Retailer = {
  name: string;
  domains: string[];
  productPath: RegExp;
};

const shopifyProductPath =
  /^\/(?:collections\/[\w-]+\/)?products\/[\w%-]+\/?$/i;

const shopifyStores: (Retailer & { categories: FurnitureCategory[] })[] = [
  {
    name: 'Albany Park',
    domains: ['www.albanypark.com', 'albanypark.com'],
    categories: ['sofas', 'chairs'],
    productPath: shopifyProductPath,
  },
  {
    name: 'Sabai',
    domains: ['sabai.design', 'www.sabai.design'],
    categories: ['sofas', 'chairs', 'coffee-tables', 'side-tables', 'storage'],
    productPath: shopifyProductPath,
  },
  {
    name: 'Nathan James',
    domains: ['nathanjames.com', 'www.nathanjames.com'],
    categories: [
      'chairs',
      'coffee-tables',
      'side-tables',
      'lighting',
      'nightstands',
      'dining-tables',
      'desks',
      'storage',
    ],
    productPath: shopifyProductPath,
  },
];

const retailers: Retailer[] = [
  ...shopifyStores,
  {
    name: 'Walker Edison',
    domains: ['walkeredison.com', 'www.walkeredison.com'],
    productPath: shopifyProductPath,
  },
  {
    name: 'Lulu and Georgia',
    domains: ['luluandgeorgia.com', 'www.luluandgeorgia.com'],
    productPath: shopifyProductPath,
  },
  {
    name: 'Arhaus',
    domains: ['arhaus.com', 'www.arhaus.com'],
    productPath: shopifyProductPath,
  },
  {
    name: 'DWR',
    domains: ['dwr.com', 'www.dwr.com'],
    productPath: /^\/[\w%-]+\/[\w%-]+\/\d+\.html$/i,
  },
  {
    name: 'IKEA',
    domains: ['www.ikea.com', 'ikea.com'],
    productPath: /^\/[a-z]{2}\/[a-z]{2}\/p\/[\w%-]+\/?$/i,
  },
  {
    name: 'Article',
    domains: ['www.article.com', 'article.com'],
    productPath: /^\/product\/\d+\/[\w%-]+\/?$/i,
  },
  {
    name: 'Wayfair',
    domains: [
      'www.wayfair.com',
      'wayfair.com',
      'www.allmodern.com',
      'www.jossandmain.com',
    ],
    productPath: /\/pdp\/[\w%-]+\.html$/i,
  },
  {
    name: 'West Elm',
    domains: ['www.westelm.com', 'westelm.com'],
    productPath: /^\/products\/[\w%-]+\/?$/i,
  },
  {
    name: 'Pottery Barn',
    domains: ['www.potterybarn.com', 'potterybarn.com'],
    productPath: /^\/products\/[\w%-]+\/?$/i,
  },
  {
    name: 'Crate & Barrel',
    domains: ['www.crateandbarrel.com', 'crateandbarrel.com'],
    productPath: /^\/[\w%.\-]+\/s\d+\/?$/i,
  },
  {
    name: 'CB2',
    domains: ['www.cb2.com', 'cb2.com'],
    productPath: /^\/[\w%.\-]+\/s\d+\/?$/i,
  },
  {
    name: 'Target',
    domains: ['www.target.com', 'target.com'],
    productPath: /^\/p\/(?:[\w%-]+\/)?-\/A-\d+\/?$/i,
  },
  {
    name: 'Walmart',
    domains: ['www.walmart.com', 'walmart.com'],
    productPath: /^\/ip\/(?:[\w%-]+\/)?\d+\/?$/i,
  },
  {
    name: 'Amazon',
    domains: ['www.amazon.com', 'amazon.com'],
    productPath: /^\/(?:[\w%-]+\/)?(?:dp|gp\/product)\/[A-Z0-9]{10}\/?$/i,
  },
  {
    name: 'World Market',
    domains: ['www.worldmarket.com', 'worldmarket.com'],
    productPath: /^\/p\/[\w%-]+\.html$/i,
  },
  {
    name: 'Edloe Finch',
    domains: ['www.edloefinch.com', 'edloefinch.com'],
    productPath: shopifyProductPath,
  },
  {
    name: 'Modway',
    domains: ['modway.com', 'www.modway.com'],
    productPath: shopifyProductPath,
  },
  {
    name: 'Castlery',
    domains: ['www.castlery.com', 'castlery.com'],
    productPath: /^\/us\/products\/[\w%-]+\/?$/i,
  },
  {
    name: 'Burrow',
    domains: ['burrow.com', 'www.burrow.com'],
    productPath:
      /\/(?:products?|sofas|sectionals|armchairs|coffee-tables|beds)\/[\w%-]+\/?$/i,
  },
  {
    name: 'Sundays',
    domains: ['www.sundays-company.com', 'us.sundays-company.com'],
    productPath: shopifyProductPath,
  },
  {
    name: 'Poly & Bark',
    domains: ['www.polyandbark.com', 'polyandbark.com'],
    productPath: shopifyProductPath,
  },
  {
    name: 'Room & Board',
    domains: ['www.roomandboard.com', 'roomandboard.com'],
    productPath: /^\/catalog\/[\w%-]+\/[\w%-]+\/[\w%-]+(?:\/\d+)?\/?$/i,
  },
  {
    name: 'RH',
    domains: ['rh.com', 'www.rh.com', 'www.restorationhardware.com'],
    productPath:
      /^\/(?:us\/en\/)?(?:catalog\/product\/product\.jsp|catalog\/product\/product\.jsp\/[^/]+)\/?$/i,
  },
];

const ikeaCategories: Record<FurnitureCategory, string> = {
  sofas: 'sofas-sectionals-fu003',
  chairs: 'armchairs-chaise-lounges-fu006',
  'coffee-tables': 'coffee-tables-10716',
  'side-tables': 'side-tables-10717',
  lighting: 'table-lamps-10732',
  nightstands: 'nightstands-20656',
  beds: 'beds-bm003',
  'dining-tables': 'dining-tables-21825',
  desks: 'desks-computer-desks-20649',
  storage: 'dressers-chests-of-drawers-st004',
  rugs: 'rugs-10653',
};

const categoryPatterns: readonly [FurnitureCategory, RegExp][] = [
  ['coffee-tables', /\b(?:coffee|cocktail)[ -]tables?\b|茶几|咖啡桌/i],
  ['side-tables', /\b(?:side|end|accent|tray)[ -]tables?\b|边几|边桌/i],
  ['nightstands', /\b(?:nightstands?|night stands?|bedside tables?)\b|床头柜/i],
  ['dining-tables', /\b(?:dining|kitchen)[ -]tables?\b|餐桌/i],
  ['lighting', /\b(?:lamps?|pendants?|chandeliers?|sconces?|lighting)\b|灯/i],
  ['rugs', /\b(?:rugs?|carpets?|kilim)\b|地毯/i],
  ['desks', /\b(?:desks?|workstations?|writing tables?)\b|书桌|办公桌/i],
  ['beds', /\b(?:beds?|bedframes?|headboards?)\b|床架|床/i],
  [
    'storage',
    /\b(?:dressers?|bookcases?|booksh?elves?|cabinets?|sideboards?|shelving|wardrobes?|credenzas?|consoles?)\b|储物|书柜|衣柜|斗柜|餐边柜/i,
  ],
  [
    'sofas',
    /\b(?:sofas?|couches|couch|sectionals?|loveseats?|settees?|chaise lounge)\b|沙发/i,
  ],
  [
    'chairs',
    /\b(?:chairs?|armchairs?|recliners?|stools?|ottomans?|benches?)\b|椅|凳/i,
  ],
];

function categoryOf(text: string): FurnitureCategory | undefined {
  return categoryPatterns.find(([, pattern]) => pattern.test(text))?.[0];
}

type FurnitureSource = {
  title: string;
  url: string;
  image?: string;
  price?: number;
  availability?: 'in_stock' | 'out_of_stock';
};

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function items(value: unknown): unknown[] {
  return Array.isArray(value) ? value : value == null ? [] : [value];
}

function plainText(value: unknown): string {
  if (typeof value !== 'string') return '';
  const common: Record<string, string> = {
    amp: '&',
    quot: '"',
    apos: "'",
    lt: '<',
    gt: '>',
    nbsp: ' ',
  };
  return value
    .replace(
      /&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi,
      (entity, encoded: string) => {
        if (!encoded.startsWith('#'))
          return common[encoded.toLowerCase()] ?? entity;
        const hex = encoded[1].toLowerCase() === 'x';
        const code = Number.parseInt(encoded.slice(hex ? 2 : 1), hex ? 16 : 10);
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
      }
    )
    .replace(/\s+/g, ' ')
    .trim();
}

function numericPrice(value: unknown): number | undefined {
  if (typeof value !== 'number' && typeof value !== 'string') return undefined;
  const normalized = String(value).trim().replace(/,/g, '');
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return undefined;
  const price = Number(normalized);
  return price > 0 && price <= 1_000_000 ? price : undefined;
}

function offerPrice(value: unknown): number | undefined {
  const prices = items(value).flatMap((offerValue) => {
    const offer = record(offerValue);
    return [offer, ...items(offer.priceSpecification).map(record)]
      .filter(
        (price) => price.priceCurrency === 'USD' && !price.validForMemberTier
      )
      .map((price) => numericPrice(price.price ?? price.lowPrice))
      .filter((price): price is number => price !== undefined);
  });
  return prices.length ? Math.min(...prices) : undefined;
}

function httpsUrl(value: string, base?: URL): URL | undefined {
  try {
    const url = new URL(value, base);
    if (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.port
    ) {
      url.hash = '';
      return url;
    }
  } catch {
    return undefined;
  }
}

function imageUrl(value: unknown, base: URL): string | undefined {
  for (const item of items(value)) {
    const object = record(item);
    const raw = plainText(
      typeof item === 'string'
        ? item
        : (object.contentUrl ?? object.url ?? object.src ?? object['@id'])
    );
    if (!raw) continue;
    const url = httpsUrl(raw, base);
    if (!url || !retailerImageHost(url.hostname)) continue;
    if (url.hostname === 'www.ikea.com' && !url.search)
      url.searchParams.set('f', 's');
    return url.href;
  }
}

const imageDomains = [
  'shopify.com',
  'shopifycdn.com',
  'media-amazon.com',
  'ssl-images-amazon.com',
  'walmartimages.com',
  'scene7.com',
  'wfcdn.com',
  'article.com',
  'weimgs.com',
  'pbimgs.com',
  'ctfassets.net',
  'castlery.com',
];

function retailerImageHost(hostname: string): boolean {
  return (
    retailers.some((retailer) => retailer.domains.includes(hostname)) ||
    imageDomains.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
    )
  );
}

function retailerOf(url: URL): Retailer | undefined {
  if (/%(?:2f|5c|0[0-9a-f]|1[0-9a-f]|7f)/i.test(url.pathname)) return;
  return retailers.find(
    (retailer) =>
      retailer.domains.includes(url.hostname) &&
      retailer.productPath.test(url.pathname)
  );
}

function productUrl(value: string, base?: URL): URL | undefined {
  const url = httpsUrl(value, base);
  if (!url || !retailerOf(url)) return;
  keepProductOptions(url);
  return url;
}

export function normalizeFurnitureListing(value: string) {
  const url = productUrl(value);
  const retailer = url && retailerOf(url);
  if (url && retailer) return { url: url.href, retailer: retailer.name };
}

function offerAvailability(value: unknown): FurnitureSource['availability'] {
  const statuses = items(value).map((entry) => {
    const status = record(entry).availability;
    return typeof status === 'string' ? status.split('/').at(-1) : undefined;
  });
  if (
    statuses.length &&
    statuses.every((status) =>
      ['InStock', 'LimitedAvailability', 'OnlineOnly'].includes(status ?? '')
    )
  )
    return 'in_stock';
  if (
    statuses.some((status) =>
      ['OutOfStock', 'SoldOut', 'Discontinued'].includes(status ?? '')
    )
  )
    return 'out_of_stock';
}

const maxHtmlBytes = 2_500_000;
const maxJsonBytes = 220_000;
const maxCategoryHtmlBytes = 220_000;
const retailerTimeoutMs = 3_500;

async function fetchRetailer(
  initial: URL,
  validate: (url: URL) => boolean,
  maxBytes: number,
  accept: string
): Promise<{ url: URL; content: string } | undefined> {
  const signal = AbortSignal.timeout(retailerTimeoutMs);
  let url = initial;
  try {
    for (let step = 0; step < 3 && validate(url); step++) {
      const response = await fetchPublicRetailer(url, accept, signal);
      if (!response) return;
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        void response.body?.cancel().catch(() => {});
        const target = httpsUrl(response.headers.get('location') ?? '', url);
        if (!target) return;
        url = target;
        continue;
      }
      if (
        !response.ok ||
        !response.body ||
        Number(response.headers.get('content-length')) > maxBytes
      ) {
        void response.body?.cancel().catch(() => {});
        return;
      }
      const responseType =
        response.headers.get('content-type')?.toLowerCase() ?? '';
      if (!responseType.includes(accept)) {
        void response.body.cancel().catch(() => {});
        return;
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      const chunks: string[] = [];
      let remaining = maxBytes;
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          remaining -= value.length;
          if (remaining < 0) return;
          chunks.push(decoder.decode(value, { stream: true }));
        }
        chunks.push(decoder.decode());
      } finally {
        void reader.cancel().catch(() => {});
        reader.releaseLock();
      }
      return { url, content: chunks.join('') };
    }
  } catch {
    return undefined;
  }
}

function structuredProducts(html: string): Record<string, unknown>[] {
  const products: Record<string, unknown>[] = [];
  function walk(value: unknown, depth: number) {
    if (depth > 8 || products.length >= 50) return;
    for (const entry of items(value)) {
      const object = record(entry);
      if (
        items(object['@type']).some((type) =>
          ['Product', 'ProductGroup', 'https://schema.org/Product'].includes(
            String(type)
          )
        )
      ) {
        products.push(object);
      }
      for (const key of [
        '@graph',
        'mainEntity',
        'itemListElement',
        'item',
        'hasVariant',
      ]) {
        if (object[key]) walk(object[key], depth + 1);
      }
    }
  }
  for (const script of html.matchAll(
    /<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi
  )) {
    try {
      walk(JSON.parse(script[1]), 0);
    } catch {
      // Retailers can include malformed third-party JSON-LD blocks.
    }
  }
  return products;
}

function openGraph(html: string): Map<string, string> {
  const values = new Map<string, string>();
  const head = html.split(/<\/head\s*>/i, 1)[0];
  for (const meta of head.matchAll(/<meta\b[^>]*>/gi)) {
    const attributes = new Map(
      Array.from(
        meta[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g),
        (pair) => [pair[1].toLowerCase(), plainText(pair[2] ?? pair[3])]
      )
    );
    const key = attributes.get('property') ?? attributes.get('name');
    const content = attributes.get('content');
    if (key && content && !values.has(key)) values.set(key, content);
  }
  return values;
}

async function readStoreProduct(
  initial: URL,
  retailer: Retailer
): Promise<FurnitureSource | undefined> {
  const handle = initial.pathname.split('/').filter(Boolean).at(-1);
  const resource = new URL(
    `https://${retailer.domains[0]}/products/${handle}.js`
  );
  const page = await fetchRetailer(
    resource,
    (url) => url.href === resource.href,
    maxJsonBytes,
    'application/json'
  );
  if (!page) return;
  try {
    const product = record(JSON.parse(page.content));
    const name = plainText(product.title);
    if (!name) return;
    const selectedId = initial.searchParams.get('variant');
    const selected = items(product.variants)
      .map(record)
      .find((variant) => String(variant.id) === selectedId);
    const variantTitle = plainText(selected?.title);
    const title =
      variantTitle && variantTitle !== 'Default Title'
        ? `${name} · ${variantTitle}`
        : name;
    const image = imageUrl(
      selected?.featured_image ?? product.featured_image,
      initial
    );
    if (selectedId && !selected) return;
    const variants = items(product.variants).map(record);
    const exactVariant =
      selected ?? (variants.length === 1 ? variants[0] : undefined);
    const cents = exactVariant?.price ?? product.price;
    const available =
      exactVariant?.available ??
      (product.available === false ? false : undefined);
    return {
      title: title.slice(0, 200),
      url: initial.href,
      image,
      price: numericPrice(Number(cents) / 100),
      availability:
        available === true
          ? 'in_stock'
          : available === false
            ? 'out_of_stock'
            : undefined,
    };
  } catch {
    return undefined;
  }
}

export async function readFurnitureSource(
  input: string,
  options: { storefrontOnly?: boolean } = {}
): Promise<FurnitureSource | null> {
  const initial = productUrl(input);
  if (!initial) return null;
  const store = retailerOf(initial);
  if (!options.storefrontOnly && store?.productPath === shopifyProductPath) {
    const product = await readStoreProduct(initial, store);
    if (product) return product;
  }
  const retailer = retailerOf(initial);
  const page = await fetchRetailer(
    initial,
    (url) => retailerOf(url)?.name === retailer?.name,
    maxHtmlBytes,
    'text/html'
  );
  if (!page) return null;
  const url = productUrl(page.url.href);
  if (!url) return null;

  const products = structuredProducts(page.content);
  const product =
    products.find((item) => {
      const itemUrl = item.url ?? item['@id'] ?? record(item.offers).url;
      return (
        typeof itemUrl === 'string' &&
        productUrl(itemUrl, url)?.href === url.href
      );
    }) ?? products[0];
  const metadata = openGraph(page.content);
  if (!product && metadata.get('og:type') !== 'product') return null;

  const title = plainText(product?.name ?? metadata.get('og:title')).slice(
    0,
    200
  );
  if (!title) return null;
  const fallbackPrice =
    (metadata.get('product:price:currency') ??
      metadata.get('og:price:currency')) === 'USD'
      ? numericPrice(
          metadata.get('product:price:amount') ??
            metadata.get('og:price:amount')
        )
      : undefined;
  return {
    title,
    url: url.href,
    image:
      imageUrl(product?.image, url) ??
      imageUrl(metadata.get('og:image:secure_url'), url) ??
      imageUrl(metadata.get('og:image'), url),
    price: offerPrice(product?.offers) ?? fallbackPrice,
    availability: offerAvailability(product?.offers),
  };
}

function liveProduct(
  source: FurnitureSource,
  category: FurnitureCategory,
  retailer: string,
  tags: string[] = []
): FurnitureProduct | undefined {
  if (!source.image) return;
  const url = new URL(source.url);
  const sku =
    retailer === 'IKEA'
      ? url.pathname.match(/-(s?\d{8})\/?$/i)?.[1]
      : undefined;
  return {
    id: sku
      ? `ikea-${sku}`
      : `live-${url.hostname}${url.pathname}${url.search}`,
    title: source.title,
    retailer,
    category,
    price: source.price ?? null,
    image: source.image,
    url: source.url,
    tags,
  };
}

const ikeaCache = new Map<
  string,
  { expires: number; products: FurnitureProduct[] }
>();

async function ikeaCategoryProducts(
  category: FurnitureCategory,
  query: string
): Promise<FurnitureProduct[]> {
  let slug = ikeaCategories[category];
  if (category === 'lighting') {
    if (/\bfloor\b/i.test(query)) slug = 'floor-lamps-10731';
    else if (/\b(?:pendant|chandelier)\b/i.test(query))
      slug = 'pendant-lights-18751';
  }
  const cached = ikeaCache.get(slug);
  if (cached && Date.now() < cached.expires) return cached.products;

  const url = new URL(`https://www.ikea.com/us/en/cat/${slug}/`);
  const page = await fetchRetailer(
    url,
    (candidate) => candidate.href === url.href,
    maxCategoryHtmlBytes,
    'text/html'
  );
  if (!page) return [];
  const products = structuredProducts(page.content).flatMap((product) => {
    const title = plainText(product.name).slice(0, 200);
    const listing = productUrl(plainText(product.url), url);
    if (!title || !listing || retailerOf(listing)?.name !== 'IKEA') return [];
    return (
      liveProduct(
        {
          title,
          url: listing.href,
          image: imageUrl(product.image, listing),
          price: offerPrice(product.offers),
        },
        category,
        'IKEA'
      ) ?? []
    );
  });
  if (products.length)
    ikeaCache.set(slug, { products, expires: Date.now() + 10 * 60_000 });
  return products;
}

async function storeProducts(
  store: (typeof shopifyStores)[number],
  query: string,
  category?: FurnitureCategory
): Promise<FurnitureProduct[]> {
  const url = new URL(`https://${store.domains[0]}/search/suggest.json`);
  url.searchParams.set('q', query);
  url.searchParams.set('resources[type]', 'product');
  url.searchParams.set('resources[limit]', '6');
  url.searchParams.set('resources[options][unavailable_products]', 'hide');
  const response = await fetchRetailer(
    url,
    (candidate) => candidate.href === url.href,
    maxJsonBytes,
    'application/json'
  );
  if (!response) return [];
  try {
    const resources = record(record(JSON.parse(response.content)).resources);
    return items(record(resources.results).products)
      .slice(0, 6)
      .flatMap((value) => {
        const item = record(value);
        const title = plainText(item.title).slice(0, 200);
        const kind = categoryOf(`${title} ${plainText(item.type)}`);
        const listing = productUrl(plainText(item.url), url);
        if (
          !title ||
          !kind ||
          (category && kind !== category) ||
          !listing ||
          retailerOf(listing)?.name !== store.name ||
          item.available === false
        )
          return [];
        const image = imageUrl(item.image ?? item.featured_image, listing);
        const imageName = image
          ? (new URL(image).pathname.split('/').at(-1) ?? '')
          : '';
        // Search results can show a matched variant even when the base name omits its fabric.
        const imageTraits =
          imageName
            .replace(/[^a-z]+/gi, ' ')
            .match(
              /\b(?:almond|beige|black|blue|boucle|brown|chenille|cream|green|jute|leather|linen|natural|oak|olive|orange|pink|rattan|red|tan|velvet|walnut|white|yellow)\b/gi
            ) ?? [];
        const selectedVariant = listing.searchParams.get('variant');
        const variant = items(item.variants)
          .map(record)
          .find((item) => String(item.id) === selectedVariant);
        const tags = [
          ...new Set(
            [
              plainText(variant?.title),
              ...imageTraits,
              ...items(item.tags).map(plainText),
            ].filter((tag) => /^[a-z][a-z\d &/-]{2,55}$/i.test(tag))
          ),
        ].slice(0, 14);
        return (
          liveProduct(
            {
              title,
              url: listing.href,
              image,
              price: numericPrice(item.price),
            },
            kind,
            store.name,
            tags
          ) ?? []
        );
      });
  } catch {
    return [];
  }
}

type WebSearchBinding = {
  websearch(options: {
    gatewayId: string;
    query: string;
    limit: number;
  }): Promise<Response>;
};

async function webProducts(
  query: string,
  category?: FurnitureCategory
): Promise<FurnitureProduct[]> {
  const env = (
    globalThis as {
      __CF_ENV__?: { AI?: WebSearchBinding; FURNITURE_WEB_SEARCH?: string };
    }
  ).__CF_ENV__;
  if (env?.FURNITURE_WEB_SEARCH !== '1' || !env.AI?.websearch) return [];
  try {
    const response = await env.AI.websearch({
      gatewayId: 'default',
      query: `${query} furniture buy online USA product price`,
      limit: 8,
    });
    if (!response.ok) return [];
    const urls = items(record(await response.json()).items).flatMap((entry) => {
      const value = record(entry).url;
      return typeof value === 'string' ? (productUrl(value)?.href ?? []) : [];
    });
    const listings = await Promise.all(
      [...new Set(urls)].slice(0, 4).map((url) => readFurnitureSource(url))
    );
    return listings.flatMap((source) => {
      if (!source) return [];
      const retailer = retailerOf(new URL(source.url));
      const kind = categoryOf(source.title);
      if (!retailer || !kind || (category && kind !== category)) return [];
      return liveProduct(source, kind, retailer.name) ?? [];
    });
  } catch {
    return [];
  }
}

export async function discoverFurniture(
  description: string,
  category?: FurnitureCategory
): Promise<FurnitureProduct[]> {
  const query = description.trim().slice(0, 140);
  if (!query) return [];
  const kind = category ?? categoryOf(query);
  const stores = shopifyStores.filter(
    (store) => !kind || store.categories.includes(kind)
  );
  const results = await Promise.all([
    ...(kind ? [ikeaCategoryProducts(kind, query)] : []),
    ...stores.map((store) => storeProducts(store, query, kind)),
    webProducts(query, kind),
  ]);
  const byUrl = new Map<string, FurnitureProduct>();
  for (const product of results.flat()) byUrl.set(product.url, product);
  return [...byUrl.values()];
}
