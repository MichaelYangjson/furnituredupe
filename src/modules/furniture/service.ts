import type {
  FurnitureCategory,
  FurnitureProduct,
} from '@/lib/furniture-catalog';
import {
  normalizeFurnitureListing,
  readFurnitureSource,
} from '@/lib/furniture-discovery.server';
import {
  describeFurniturePhoto,
  interpretFurnitureText,
} from '@/lib/furniture-intelligence.server';
import { searchFurnitureByImage } from '@/lib/furniture-lens.server';
import { isFurniturePhoto } from '@/lib/furniture-photo.server';
import { furnitureListingKey, furnitureUsPrice } from '@/lib/furniture-prices';
import referenceRows from '@/lib/furniture-references.json';
import {
  furnitureCategorySchema,
  keepProductOptions,
  type FurnitureContext,
  type FurnitureMatch,
  type FurnitureObject,
  type FurnitureSearchInput,
  type FurnitureSearchResult,
  type FurnitureSearchStatus,
  type SearchIntent,
} from '@/lib/furniture-search';

const categories: Record<FurnitureCategory, string[]> = {
  'coffee-tables': ['coffee table', 'cocktail table', '茶几', '咖啡桌'],
  'side-tables': ['side table', 'end table', 'accent table', '边桌', '边几'],
  'dining-tables': ['dining table', 'kitchen table', '餐桌'],
  nightstands: ['nightstand', 'bedside table', '床头柜'],
  desks: ['desk', 'writing table', '书桌', '办公桌'],
  sofas: ['sofa', 'couch', 'loveseat', 'sectional', 'sleeper sofa', '沙发'],
  chairs: [
    'chair',
    'armchair',
    'recliner',
    'stool',
    'accent chair',
    '扶手椅',
    '椅',
    '凳',
  ],
  lighting: ['lamp', 'lighting', 'pendant', 'chandelier', 'sconce', '灯'],
  beds: ['bed frame', 'bed', 'headboard', '床架', '床'],
  storage: [
    'dresser',
    'sideboard',
    'console',
    'bookcase',
    'cabinet',
    'shelving',
    'storage',
    '书柜',
    '储物',
    '斗柜',
    '餐边柜',
  ],
  rugs: ['rug', 'carpet', 'runner', '地毯'],
};

const traitGroups: Record<string, string[]> = {
  color: [
    'olive',
    'green',
    'cream',
    'beige',
    'white',
    'black',
    'brown',
    'grey',
    'blue',
    'pink',
    'orange',
    'yellow',
    'red',
    'tan',
    'natural',
  ],
  material: [
    'velvet',
    'boucle',
    'linen',
    'leather',
    'travertine',
    'marble',
    'walnut',
    'oak',
    'wood',
    'glass',
    'metal',
    'rattan',
    'jute',
    'wool',
    'cotton',
  ],
  shape: [
    'round',
    'oval',
    'rectangular',
    'square',
    'curved',
    'modular',
    'sectional',
    'arched',
    'low profile',
  ],
  style: [
    'mid century',
    'designer inspired',
    'scandinavian',
    'modern',
    'traditional',
    'minimalist',
    'industrial',
    'coastal',
    'rustic',
    'japandi',
    'farmhouse',
  ],
  size: ['compact', 'large', 'tall', 'narrow', 'queen', 'king', 'full', 'twin'],
};

const synonyms: Record<string, string> = {
  gray: 'grey',
  grayish: 'grey',
  boucle: 'boucle',
  upholstered: 'upholstered',
  ivory: 'cream',
  offwhite: 'cream',
  'off white': 'cream',
  sherpa: 'boucle',
  'olive green': 'olive',
  'dark green': 'green',
  'moss green': 'olive',
  'mid century modern': 'mid century',
  mcm: 'mid century',
  small: 'compact',
  tiny: 'compact',
  mini: 'compact',
  circular: 'round',
  rounded: 'curved',
  wooden: 'wood',
  'solid wood': 'wood',
  'faux leather': 'leather',
  橄榄绿: 'olive',
  绿色: 'green',
  深绿: 'green',
  白色: 'white',
  米色: 'beige',
  奶油色: 'cream',
  灰色: 'grey',
  黑色: 'black',
  蓝色: 'blue',
  黄色: 'yellow',
  红色: 'red',
  棕色: 'brown',
  天鹅绒: 'velvet',
  丝绒: 'velvet',
  羊羔绒: 'boucle',
  亚麻: 'linen',
  皮革: 'leather',
  真皮: 'leather',
  胡桃木: 'walnut',
  橡木: 'oak',
  实木: 'wood',
  藤编: 'rattan',
  大理石: 'marble',
  洞石: 'travertine',
  圆形: 'round',
  椭圆: 'oval',
  弧形: 'curved',
  小户型: 'compact',
  中古: 'mid century',
  北欧: 'scandinavian',
  现代: 'modern',
  极简: 'minimalist',
};

const stopWords = new Set(
  'find looking for look want need show search browse me a an the and with same similar dupe dupes alternative ones one please more options slightly cheaper under below than dollars usd around budget furniture product item photos photo image lookalike less but only make instead in my room feel something style that this from like is its just can you without not no include other different matches new also width wide inch inches designer inspired'.split(
    ' '
  )
);
const singularForms: Record<string, string> = {
  sofas: 'sofa',
  chairs: 'chair',
  tables: 'table',
  beds: 'bed',
  desks: 'desk',
  rugs: 'rug',
  lamps: 'lamp',
  nightstands: 'nightstand',
  couches: 'couch',
  armchairs: 'armchair',
  loveseats: 'loveseat',
  sectionals: 'sectional',
  bookcases: 'bookcase',
};

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function includes(value: string, phrase: string) {
  return /\p{Script=Han}/u.test(phrase)
    ? value.includes(phrase)
    : ` ${value} `.includes(` ${phrase} `);
}

function describe(value: string) {
  const normalized = normalize(value)
    .split(' ')
    .map((word) => singularForms[word] ?? word)
    .join(' ');
  const translated = Object.entries(synonyms)
    .sort(([left], [right]) => right.length - left.length)
    .reduce(
      (result, [from, to]) =>
        includes(result, from)
          ? result
              .replaceAll(
                new RegExp(`(?<![a-z])${from}(?![a-z])`, 'g'),
                ` ${to} `
              )
              .replace(/\s+/g, ' ')
              .trim()
          : result,
      normalized
    );
  const category = (
    Object.entries(categories) as [FurnitureCategory, string[]][]
  )
    .flatMap(([kind, aliases]) =>
      aliases
        .filter((term) => includes(translated, term))
        .map((term) => ({
          kind,
          position: translated.indexOf(term),
          length: term.length,
        }))
    )
    .sort((a, b) => a.position - b.position || b.length - a.length)[0]?.kind;
  const traits = Object.values(traitGroups)
    .flat()
    .filter((term) => includes(translated, term));
  const words = translated.match(/[a-z][a-z0-9]{2,}/g) ?? [];
  const terms = [
    ...new Set([...traits, ...words.filter((term) => !stopWords.has(term))]),
  ];
  return { category, terms };
}

function extractBudget(message: string) {
  const match =
    message.match(
      /(?:under|below|up to|max(?:imum)?|at most|less than|budget(?: of)?|within|around|不超过|以内|低于|预算|少于)\s*[:：为]?\s*(?:USD\s*)?\$?\s*([1-9][\d,]*(?:\.\d{1,2})?)\s*(k\b)?/i
    ) ??
    message.match(/\$\s*([1-9][\d,]*(?:\.\d{1,2})?)\s*(k\b)?/i) ??
    message.match(
      /([1-9][\d,]*(?:\.\d{1,2})?)\s*(?:美元|美金)?\s*(?:以内|以下)/
    );
  if (!match) return undefined;
  const amount = Number(match[1].replaceAll(',', '')) * (match[2] ? 1000 : 1);
  if (amount > 100000) return;
  return {
    amount,
    exclusive: /^(?:under|below|less than|低于|少于)\s*/i.test(match[0]),
  };
}

function itemUrl(message: string) {
  const candidate = message
    .match(/(?:https?:\/\/|www\.)[^\s<>"，。]+/i)?.[0]
    ?.replace(/[),.;!?]+$/, '');
  if (!candidate) return undefined;
  try {
    const parsed = new URL(
      /^www\./i.test(candidate) ? `https://${candidate}` : candidate
    );
    if (
      !['http:', 'https:'].includes(parsed.protocol) ||
      parsed.username ||
      parsed.password ||
      parsed.port ||
      !parsed.hostname.includes('.')
    )
      return undefined;
    parsed.protocol = 'https:';
    parsed.hash = '';
    return { raw: candidate, url: parsed.href };
  } catch {
    return undefined;
  }
}

function productKey(value: string) {
  const url = new URL(value);
  keepProductOptions(url);
  const host = url.hostname.replace(/^www\./, '');
  const asin =
    host === 'amazon.com'
      ? url.pathname.match(/\/(?:dp|gp\/product)\/([a-z0-9]{10})\/?$/i)?.[1]
      : undefined;
  if (asin) return `${host}/dp/${asin.toUpperCase()}`;
  return host + url.pathname.replace(/\/$/, '') + url.search;
}

const originalReferences = new Map(
  referenceRows.map((row) => {
    const url = new URL(row.url);
    url.search = '';
    return [productKey(url.href), row];
  })
);

const widthUnit =
  '(inches|inch|in\\b|["″]|cm\\b|mm\\b|ft\\b|feet|英寸|厘米|毫米)';
const widthNumber = '(\\d+(?:\\.\\d+)?)';
const widthLimit =
  '(under|below|less than|up to|at most|no more than|max(?:imum)?|<|不超过|低于|小于|至多)';

function slugTerms(value: string) {
  return new URL(value).pathname.split('/').slice(-3).join(' ').slice(0, 180);
}

function widthFromText(text: string) {
  const match = [
    new RegExp(
      `(?:width|wide|宽度|宽)\\D{0,10}?${widthLimit}\\s*${widthNumber}\\s*${widthUnit}`,
      'i'
    ),
    new RegExp(
      `${widthLimit}\\s*${widthNumber}\\s*${widthUnit}\\s*(?:wide|width|宽)`,
      'i'
    ),
    new RegExp(
      `(?:width|wide|宽度|宽)\\s*(?:[:：]|(?:is\\s+))?\\s*${widthNumber}\\s*${widthUnit}`,
      'i'
    ),
  ]
    .map((pattern) => text.match(pattern))
    .find(Boolean);
  if (!match) return;
  const [, comparison, amount, unit] =
    match.length === 4 ? match : ['', '', match[1], match[2]];
  const multiplier = /^(?:cm|厘米)$/i.test(unit)
    ? 1 / 2.54
    : /^(?:mm|毫米)$/i.test(unit)
      ? 1 / 25.4
      : /^(?:ft|feet)$/i.test(unit)
        ? 12
        : 1;
  const value = Number(amount) * multiplier;
  if (value > 0 && value <= 1000)
    return {
      value,
      exclusive: /^(?:under|below|less than|<|低于|小于)$/i.test(comparison),
    };
}

function budgetFromText(text: string) {
  // Width constraints must not be read as dollar amounts, including in follow-ups.
  return extractBudget(
    text.replace(
      new RegExp(`(?:${widthLimit}\\s*)?${widthNumber}\\s*${widthUnit}`, 'gi'),
      ' '
    )
  );
}

function distinct(terms: string[], max = 10) {
  return [
    ...new Set(
      terms.map(normalize).filter((term) => term && term.length <= 40)
    ),
  ].slice(0, max);
}

function traitsFromText(
  terms: string[],
  key: 'color' | 'material' | 'shape' | 'style'
) {
  return terms.filter((term) => traitGroups[key].includes(term));
}

const emptyIntent: SearchIntent = {
  color: [],
  material: [],
  shape: [],
  style: [],
  market: 'US',
  sort: 'best_match',
};

const copy = {
  en: {
    choose_object: 'Which piece would you like to search for?',
    invalid_image: 'Upload a valid JPG, PNG, or WebP photo under 500 KB.',
    no_furniture:
      'I couldn’t identify any furniture in that photo. Try a closer crop or describe the piece.',
    vision_unavailable:
      'Photo recognition is temporarily unavailable. Try again or describe the piece.',
    link_unresolved:
      'I couldn’t read that product link. Enter its name or upload a screenshot to continue.',
    needs_details:
      'Describe the furniture you want, for example a round oak coffee table.',
    no_results: 'No listings match your current search.',
    results: (count: number) =>
      `Found ${count} matching ${count === 1 ? 'listing' : 'listings'}. Check current stock and prices with the retailer.`,
  },
  zh: {
    choose_object: '你想搜索照片中的哪一件家具？',
    invalid_image: '请上传有效的 JPG、PNG 或 WebP 图片，大小不超过 500 KB。',
    no_furniture: '这张照片里没有识别到家具。请裁剪后重试，或描述想找的家具。',
    vision_unavailable: '暂时无法识别照片。请重试，或描述想找的家具。',
    link_unresolved:
      '暂时无法读取此商品链接。请输入商品名，或上传商品截图继续。',
    needs_details: '请描述你想找的家具，例如圆形橡木茶几。',
    no_results: '当前条件下没有找到匹配的商品。',
    results: (count: number) =>
      `找到 ${count} 件匹配商品。请在商家页面确认当前价格和库存。`,
  },
};

function productFeatures(product: FurnitureProduct) {
  return describe(`${product.title} ${product.tags.join(' ')}`).terms;
}

function matchesTrait(features: string[], term: string) {
  return (
    features.includes(term) ||
    (term === 'green' && features.includes('olive')) ||
    (term === 'wood' &&
      ['oak', 'walnut'].some((material) => features.includes(material)))
  );
}

function matchRatio(terms: string[], features: string[]) {
  return terms.length
    ? terms.filter((term) => matchesTrait(features, term)).length / terms.length
    : 0;
}

function rankProduct(
  product: FurnitureProduct,
  context: FurnitureContext,
  visual: Map<string, number>
) {
  const intent = context.intent ?? emptyIntent;
  const key = productKey(product.url);
  if (intent.category && product.category !== intent.category) return;
  if (context.source?.url && productKey(context.source.url) === key) return;
  const dimension = product.offer?.dimensionsMm?.width;
  const width =
    dimension === undefined ? product.widthInches : dimension / 25.4;
  const maxWidth = intent.max_width_inches;
  if (
    maxWidth !== undefined &&
    (width === undefined ||
      (intent.width_exclusive ? width >= maxWidth : width > maxWidth))
  )
    return;
  const features = productFeatures(product);
  if (context.exclude?.some((term) => matchesTrait(features, term))) return;
  const attributes = distinct(
    [...intent.color, ...intent.material, ...intent.style],
    30
  );
  const matched = [...new Set([...attributes, ...intent.shape])].filter(
    (term) => matchesTrait(features, term)
  );
  const visualMatch = visual.get(key) ?? 0;
  const keywordMatch = matchRatio(context.keywords, features);
  if (!intent.category && !matched.length && !keywordMatch && !visualMatch)
    return;
  if (
    (attributes.length || intent.shape.length) &&
    !matched.length &&
    !visualMatch
  )
    return;

  const score =
    35 * Math.max(visualMatch, matchRatio(intent.shape, features)) +
    (intent.category ? 20 : 0) +
    20 * Math.max(matchRatio(attributes, features), keywordMatch / 2) +
    (maxWidth !== undefined ? 15 : 0);
  return { product, matched, score };
}

function withinBudget(price: number, intent: SearchIntent) {
  return (
    intent.max_price_usd === undefined ||
    (intent.price_exclusive
      ? price < intent.max_price_usd
      : price <= intent.max_price_usd)
  );
}

function publicReference(url: string) {
  const canonical = new URL(url);
  canonical.search = '';
  return originalReferences.get(productKey(canonical.href));
}

export async function searchFurniture(
  input: FurnitureSearchInput,
  published: readonly FurnitureProduct[] = [],
  visualImages: ReadonlyMap<string, string> = new Map(),
  pricedReferences: readonly FurnitureProduct[] = []
): Promise<FurnitureSearchResult> {
  const knownListings = new Map(
    published.map((product) => [productKey(product.url), product])
  );
  const quotesByListing = new Map(
    [...published, ...pricedReferences].map((product) => [
      furnitureListingKey(product.url),
      product,
    ])
  );
  const findApprovedListing = (url: string) =>
    quotesByListing.get(furnitureListingKey(url));
  const locale = input.locale ?? 'en';
  const language = copy[locale];
  const noMatches = (
    status: Exclude<FurnitureSearchStatus, 'results' | 'limited_results'>,
    context: FurnitureContext = {
      query: '',
      keywords: [],
      intent: emptyIntent,
    },
    objects?: FurnitureObject[]
  ): FurnitureSearchResult => ({
    status,
    intent: context.intent ?? emptyIntent,
    context,
    objects,
    products: [],
    message: language[status],
  });

  if (input.image && !isFurniturePhoto(input.image))
    return noMatches('invalid_image');
  let object = input.selectedObject;
  if (input.image) {
    const objects = await describeFurniturePhoto(input.image, locale);
    if (!objects) return noMatches('vision_unavailable');
    if (!objects.length) return noMatches('no_furniture');
    if (objects.length > 1)
      return noMatches('choose_object', undefined, objects);
    object = objects[0];
  }

  const link = !object ? itemUrl(input.message) : undefined;
  const looksLikeLink = /(?:[a-z][a-z0-9+.-]*:\/\/|\bwww\.)/i.test(
    input.message
  );
  const allowedLink = link && normalizeFurnitureListing(link.url);
  const approvedSource = link ? findApprovedListing(link.url) : undefined;
  // Public metadata is an intent signal. Only reviewed listings supply display
  // titles, media, links or quotes for the reference product.
  const metadata =
    allowedLink && !approvedSource && !publicReference(allowedLink.url)
      ? await readFurnitureSource(allowedLink.url, { storefrontOnly: true })
      : null;
  const known =
    approvedSource ??
    (metadata ? findApprovedListing(metadata.url) : undefined);
  const original = allowedLink
    ? (publicReference(allowedLink.url) ??
      (metadata ? publicReference(metadata.url) : undefined))
    : undefined;
  const written = link
    ? input.message.replace(link.raw, '').trim()
    : input.message;
  const resetBudget =
    /\b(no budget|any price|remove (?:the )?budget|no price limit)\b|不设预算|不限价格/i.test(
      written
    );
  const resetWidth =
    /\b(any width|no width limit|remove (?:the )?width limit)\b|不限宽度/i.test(
      written
    );
  const positive = written.replace(
    /\b(?:no budget|any width|no (?:price|width) limit)\b/gi,
    ''
  );
  const negative = positive.match(
    /(?:\b(?:without|not|no)\s+|不要|排除)([\p{L}\s-]{1,44})(?=[,，。!?]|$)/iu
  );
  const description = negative ? positive.replace(negative[0], '') : positive;
  const current = describe(description);
  const ai =
    !object && description && !link
      ? await interpretFurnitureText(description)
      : undefined;
  const requestedCategory = current.category ?? ai?.category;
  const changedCategory =
    requestedCategory &&
    input.context?.category &&
    requestedCategory !== input.context.category;
  const previous =
    object || link || changedCategory ? undefined : input.context;
  const previousUrl = previous?.source?.url;
  const sourceProduct =
    known ?? (previousUrl ? findApprovedListing(previousUrl) : undefined);
  const source = sourceProduct
    ? {
        id: sourceProduct.id,
        title: sourceProduct.title,
        url: sourceProduct.url,
        image: sourceProduct.image,
        offer: sourceProduct.offer,
        price: sourceProduct.price,
        commercial: sourceProduct.commercial,
        listingType: sourceProduct.listingType,
        referenceId: original?.id ?? publicReference(sourceProduct.url)?.id,
      }
    : undefined;
  const reference = describe(
    source?.title ?? original?.title ?? metadata?.title ?? ''
  );
  const referenceTerms = source
    ? reference.terms
    : reference.terms.filter((term) =>
        Object.values(traitGroups).some((group) => group.includes(term))
      );
  const category =
    object?.category ??
    original?.category ??
    known?.category ??
    requestedCategory ??
    reference.category ??
    previous?.category;
  const exclude = distinct(
    [
      ...(previous?.exclude ?? []).filter(
        (term) => !current.terms.includes(term)
      ),
      ...(negative ? describe(negative[1]).terms : []),
    ],
    20
  );

  const mergeTraits = (key: 'color' | 'material' | 'shape' | 'style') => {
    const requested = distinct([
      ...traitsFromText(current.terms, key),
      ...(ai?.[key] ?? []),
    ]);
    const seen = object?.[key] ?? traitsFromText(reference.terms, key);
    return distinct(
      requested.length
        ? requested
        : [...seen, ...(previous?.intent?.[key] ?? [])]
    ).filter((term) => !exclude.includes(term));
  };
  const width = widthFromText(written);
  const budget = budgetFromText(written);
  const cheapest =
    /\b(cheaper|less expensive|lower price|lowest price|most affordable)\b|更便宜|便宜一点/i.test(
      written
    );
  const baseline =
    previous?.budget ??
    furnitureUsPrice(source ?? {}) ??
    previous?.baselinePrice;
  const requestedBudget = budget?.amount ?? ai?.max_price_usd;
  const explicitPriceBoundary =
    /(?:under|below|less than|低于|少于)\s*(?:USD\s*)?\$/i.test(written);
  const usesPriorBudget =
    requestedBudget === undefined && !(cheapest && baseline);
  const intent: SearchIntent = {
    category: furnitureCategorySchema.safeParse(category).data,
    color: mergeTraits('color'),
    material: mergeTraits('material'),
    shape: mergeTraits('shape'),
    style: mergeTraits('style'),
    max_price_usd: resetBudget
      ? undefined
      : (requestedBudget ??
        (cheapest && baseline
          ? Math.max(0.01, Math.floor(baseline * 80) / 100)
          : previous?.budget)),
    price_exclusive: resetBudget
      ? undefined
      : usesPriorBudget
        ? previous?.intent?.price_exclusive
        : (budget?.exclusive ?? explicitPriceBoundary),
    max_width_inches: resetWidth
      ? undefined
      : (width?.value ??
        ai?.max_width_inches ??
        previous?.intent?.max_width_inches),
    width_exclusive: resetWidth
      ? undefined
      : (width?.exclusive ??
        (ai?.max_width_inches
          ? /\b(?:under|below|less than)\b|低于|小于/i.test(written)
          : previous?.intent?.width_exclusive)),
    market: 'US',
    sort: cheapest ? 'lowest_price' : (previous?.intent?.sort ?? 'best_match'),
  };
  const traits = [
    ...intent.color,
    ...intent.material,
    ...intent.shape,
    ...intent.style,
  ];
  const replaced = Object.values(traitGroups).filter((group) =>
    traits.some((term) => group.includes(term))
  );
  const keywords = distinct(
    [
      ...traits,
      ...current.terms,
      ...referenceTerms,
      ...(previous?.keywords ?? []).filter(
        (term) => !replaced.some((group) => group.includes(term))
      ),
    ],
    30
  ).filter((term) => !exclude.includes(term));
  const query = [
    source?.url,
    intent.category && categories[intent.category][0],
    ...traits,
    ...keywords,
    intent.max_price_usd !== undefined &&
      `${intent.price_exclusive ? 'under' : 'up to'} $${intent.max_price_usd}`,
    intent.max_width_inches !== undefined &&
      `width ${intent.width_exclusive ? 'under' : 'up to'} ${intent.max_width_inches} inches`,
  ].filter(Boolean);
  const context: FurnitureSearchResult['context'] = {
    query: [...new Set(query)].join(' ').slice(0, 500),
    category: intent.category,
    keywords,
    budget: intent.max_price_usd,
    intent,
    source,
    exclude,
  };
  if (!object && looksLikeLink && !intent.category)
    return noMatches('link_unresolved');
  if (!intent.category && !traits.length && !keywords.length)
    return noMatches('needs_details', context);

  // External visual signals rank records already in the catalog. A room with
  // several pieces uses only the traits of the piece the user picked.
  const approvedImage = link && known ? visualImages.get(known.id) : undefined;
  const visuals = input.image
    ? await searchFurnitureByImage({ photo: input.image })
    : approvedImage
      ? await searchFurnitureByImage({ productImage: approvedImage })
      : [];
  const visual = new Map(
    visuals.map(({ url }, index) => [
      productKey(url),
      1 - index / visuals.length,
    ])
  );
  const now = Date.now();
  const matched = [...knownListings.values()].flatMap((product) => {
    const price = furnitureUsPrice(product, now);
    if (price === null) {
      if (
        intent.max_price_usd !== undefined ||
        (product.offer && !product.offer.availability)
      )
        return [];
    } else if (!withinBudget(price, intent)) {
      return [];
    }
    const ranked = rankProduct(product, context, visual);
    if (!ranked) return [];
    const budgetScore =
      intent.max_price_usd && price !== null
        ? 10 * (1 - price / intent.max_price_usd)
        : 0;
    return [
      {
        product: { ...product, matched: ranked.matched, price },
        price,
        score: ranked.score + budgetScore,
      },
    ];
  });
  const byPrice = (a: (typeof matched)[number], b: (typeof matched)[number]) =>
    (a.price ?? Number.MAX_VALUE) - (b.price ?? Number.MAX_VALUE);
  matched.sort(
    (a, b) =>
      (intent.sort === 'lowest_price' ? byPrice(a, b) : 0) ||
      b.score - a.score ||
      byPrice(a, b)
  );
  const organic = matched
    .filter(({ product }) => product.commercial !== 'sponsored')
    .slice(0, 36);
  const sponsored = matched
    .filter(({ product }) => product.commercial === 'sponsored')
    .slice(0, 6);
  const matchOrder = [...organic, ...sponsored]
    .sort((a, b) => b.score - a.score || byPrice(a, b))
    .map(({ product }) => product.id);
  const products: FurnitureMatch[] = [...organic, ...sponsored].map(
    ({ product }) => product
  );
  if (!products.length) return noMatches('no_results', context);
  const topPrices = organic
    .map(({ price }) => price)
    .filter((price) => price !== null)
    .slice(0, 5)
    .sort((a, b) => a - b);
  return {
    status: products.length < 5 ? 'limited_results' : 'results',
    intent,
    context: {
      ...context,
      baselinePrice: topPrices[Math.floor(topPrices.length / 2)],
    },
    products,
    matchOrder,
    message: language.results(products.length),
  };
}
