import { listPublishedFurniture } from '@/modules/furniture-catalog/service';
import {
  type FurnitureCategory,
  type FurnitureProduct,
} from '@/lib/furniture-catalog';
import {
  catalogCategories,
  catalogCategoryKeys,
  type CatalogPage,
  type CatalogSearch,
} from '@/lib/furniture-catalog-browse';
import { furnitureUsPrice } from '@/lib/furniture-prices';

const pageSize = 24;
const featuredIds = [
  'world-market-650370',
  'edloe-40002107736182',
  'edloe-39339353178230',
  'world-market-667141',
  'world-market-638907',
  'ikea-40416498',
  'world-market-640472',
  'world-market-654619',
  'ikea-80593597',
  'ikea-50609750',
  'ikea-00602001',
];

const translatedTerms: Record<string, string> = {
  储物家具: 'storage',
  床头柜: 'nightstand',
  橄榄绿: 'olive green',
  羊羔绒: 'boucle',
  天鹅绒: 'velvet',
  胡桃木: 'walnut',
  大理石: 'marble',
  亚麻: 'linen',
  藤编: 'rattan',
  橡木: 'oak',
  白蜡木: 'ash',
  实木: 'wood',
  绿色: 'green',
  米色: 'beige',
  白色: 'white',
  黑色: 'black',
  灰色: 'gray',
  椅子: 'chair',
  扶手椅: 'armchair',
  落地灯: 'floor lamp',
  台灯: 'table lamp',
  小户型: 'small space',
  组合式: 'modular',
  圆形: 'round',
  北欧: 'scandinavian',
  现代: 'modern',
  沙发: 'sofa',
  茶几: 'coffee table',
  餐桌: 'dining table',
  边桌: 'side table',
  灯具: 'lighting',
  书桌: 'desk',
  地毯: 'rug',
  储物: 'storage',
  床: 'bed',
};

const translationPattern = new RegExp(
  Object.keys(translatedTerms)
    .sort((a, b) => b.length - a.length)
    .join('|'),
  'gu'
);

function normalize(text: string) {
  return text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');
}

function tokens(text: string) {
  return (normalize(text).match(/[\p{L}\p{N}]+/gu) ?? []).map((token) => {
    return token.length > 3 && /[a-z]s$/.test(token) && !/(ss|us)$/.test(token)
      ? token.slice(0, -1)
      : token;
  });
}

function storeValue(retailer: string) {
  return normalize(retailer)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function browseFurnitureCatalog(
  category: FurnitureCategory | undefined,
  search: CatalogSearch
): Promise<CatalogPage> {
  const furnitureCatalog = await listPublishedFurniture();
  const productsById = new Map(
    furnitureCatalog.map((product) => [product.id, product])
  );
  const featured = featuredIds.flatMap((id) => productsById.get(id) ?? []);
  const indexed = new Set(featured.map((product) => product.id));

  const categoryProducts = Object.fromEntries(
    catalogCategoryKeys.map((category) => [
      category,
      furnitureCatalog.filter((product) => product.category === category),
    ])
  ) as Record<FurnitureCategory, FurnitureProduct[]>;

  const categoryQueues = catalogCategoryKeys.map((category) =>
    categoryProducts[category].filter(({ id }) => !indexed.has(id))
  );
  const remaining = Array.from({
    length: Math.max(...categoryQueues.map((items) => items.length)),
  }).flatMap((_, rank) =>
    categoryQueues.flatMap((items) => (items[rank] ? [items[rank]] : []))
  );
  const catalogByRank = [...featured, ...remaining];

  const stores = [
    ...new Set(furnitureCatalog.map((product) => product.retailer)),
  ]
    .sort((a, b) => a.localeCompare(b, 'en'))
    .map((label) => ({ label, value: storeValue(label) }));

  const counts = Object.fromEntries(
    catalogCategoryKeys.map((category) => [
      category,
      categoryProducts[category].length,
    ])
  ) as CatalogPage['counts'];

  const searchIndex = new Map(
    furnitureCatalog.map((product) => [
      product.id,
      new Set(
        tokens(
          [
            product.title,
            product.retailer,
            catalogCategories[product.category].en,
            catalogCategories[product.category].zh,
            ...product.tags,
          ].join(' ')
        )
      ),
    ])
  );

  const source = category
    ? catalogByRank.filter((product) => product.category === category)
    : catalogByRank;
  const query = (search.q ?? '').replace(/\bcouche?s?\b/gi, 'sofa');
  const keywords = tokens(
    query.replace(translationPattern, (term) => ` ${translatedTerms[term]} `)
  );
  const now = Date.now();
  const prices = new Map(
    source.map((product) => [product.id, furnitureUsPrice(product, now)])
  );
  const filtered = source.filter((product) => {
    if (search.store && storeValue(product.retailer) !== search.store)
      return false;
    if (
      search.max !== undefined &&
      (prices.get(product.id) ?? Infinity) > search.max
    )
      return false;
    const words = searchIndex.get(product.id);
    return keywords.every((word) => words?.has(word));
  });

  if (search.sort) {
    const direction = search.sort === 'price-low' ? 1 : -1;
    filtered.sort((left, right) => {
      const leftPrice = prices.get(left.id);
      const rightPrice = prices.get(right.id);
      if (leftPrice == null) return rightPrice == null ? 0 : 1;
      if (rightPrice == null) return -1;
      return (leftPrice - rightPrice) * direction;
    });
  }
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(search.page ?? 1, pageCount);
  const offset = (page - 1) * pageSize;

  return {
    items: filtered.slice(offset, offset + pageSize),
    counts,
    stores,
    filteredCount: filtered.length,
    page,
    pageCount,
    pageSize,
  };
}
