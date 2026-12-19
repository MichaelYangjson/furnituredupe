import type {
  FurnitureCategory,
  FurnitureProduct,
} from '@/lib/furniture-catalog';

export const catalogCategories = {
  sofas: { en: 'Sofas', zh: '沙发' },
  chairs: { en: 'Chairs', zh: '座椅' },
  beds: { en: 'Beds', zh: '床' },
  storage: { en: 'Storage', zh: '储物家具' },
  'coffee-tables': { en: 'Coffee tables', zh: '茶几' },
  'dining-tables': { en: 'Dining tables', zh: '餐桌' },
  'side-tables': { en: 'Side tables', zh: '边桌' },
  lighting: { en: 'Lighting', zh: '灯具' },
  nightstands: { en: 'Nightstands', zh: '床头柜' },
  desks: { en: 'Desks', zh: '书桌' },
  rugs: { en: 'Rugs', zh: '地毯' },
} satisfies Record<FurnitureCategory, { en: string; zh: string }>;

export const catalogCategoryKeys = Object.keys(
  catalogCategories
) as FurnitureCategory[];

export const catalogSorts = ['price-low', 'price-high'] as const;
export type CatalogSort = (typeof catalogSorts)[number];
export type CatalogLocale = keyof (typeof catalogCategories)['sofas'];

export type CatalogSearch = {
  q?: string;
  store?: string;
  max?: number;
  sort?: CatalogSort;
  page?: number;
};

export type CatalogPage = {
  items: FurnitureProduct[];
  counts: Record<FurnitureCategory, number>;
  stores: { value: string; label: string }[];
  filteredCount: number;
  page: number;
  pageCount: number;
  pageSize: number;
};

export function isCatalogCategory(value: string): value is FurnitureCategory {
  return Object.hasOwn(catalogCategories, value);
}

export function validateCatalogSearch(
  input: Record<string, unknown>
): CatalogSearch {
  const result: CatalogSearch = {};
  if (typeof input.q === 'string' && input.q.trim()) {
    result.q = input.q.trim().slice(0, 180);
  }
  if (
    typeof input.store === 'string' &&
    /^[a-z0-9-]{1,40}$/.test(input.store)
  ) {
    result.store = input.store;
  }
  const price =
    typeof input.max === 'number' || typeof input.max === 'string'
      ? Number(input.max)
      : NaN;
  if (Number.isFinite(price) && price > 0 && price <= 100_000) {
    result.max = Math.round(price * 100) / 100;
  }
  if (input.sort === 'price-low' || input.sort === 'price-high') {
    result.sort = input.sort;
  }
  const page =
    typeof input.page === 'number' || typeof input.page === 'string'
      ? Number(input.page)
      : NaN;
  if (Number.isSafeInteger(page) && page > 1) result.page = page;
  return result;
}

export const catalogCopy = {
  en: {
    home: 'Home',
    title: 'Shop furniture',
    overviewTitle: 'Furniture Dupes by Style and Budget',
    description:
      'Find furniture dupes across U.S. stores. Search by finish or fabric, set a price limit, then compare the dimensions of similar sofas, chairs and tables before you buy.',
    categoryDescription: (category: string) =>
      `Explore ${category.toLocaleLowerCase('en-US')} from US retailers and find alternatives that fit your space.`,
    categories: 'Shop by category',
    all: 'All furniture',
    nextCategories: 'Scroll categories right',
    previousCategories: 'Scroll categories left',
    products: 'Browse all furniture',
    categoryResults: 'Furniture results',
    results: (start: number, end: number, total: number) =>
      `Showing ${start}–${end} of ${total} items`,
    itemCount: (count: number) => `${count} ${count === 1 ? 'item' : 'items'}`,
    filter: 'Filter furniture',
    search: 'Search items',
    searchPlaceholder: 'Walnut, bouclé, modular…',
    store: 'Retailer',
    allStores: 'All retailers',
    budget: 'Max price (USD)',
    budgetPlaceholder: 'Any price',
    sort: 'Sort by',
    featured: 'Featured',
    low: 'Price: low to high',
    high: 'Price: high to low',
    apply: 'Apply filters',
    reset: 'Clear filters',
    emptyTitle: 'No furniture found',
    empty:
      'Try a shorter search, a different retailer, or a higher price limit.',
    previous: 'Previous page',
    next: 'Next page',
    pageNumber: (page: number, total: number) => `Page ${page} of ${total}`,
    pagination: 'Catalog pages',
  },
  zh: {
    home: '首页',
    title: '选购家具',
    overviewTitle: '按风格和预算找家具平替',
    description:
      '在美国商家中找家具平替。先搜木色或面料，设定预算上限，再比较相似沙发、椅子和桌子的尺寸。',
    categoryDescription: (category: string) =>
      `浏览美国商家的${category}，找到适合你家空间的相似款。`,
    categories: '按家具类型浏览',
    all: '全部家具',
    nextCategories: '向右浏览家具类型',
    previousCategories: '向左浏览家具类型',
    products: '浏览全部家具',
    categoryResults: '商品结果',
    results: (start: number, end: number, total: number) =>
      `显示第 ${start}–${end} 件，共 ${total} 件`,
    itemCount: (count: number) => `${count} 件商品`,
    filter: '筛选家具',
    search: '搜索商品',
    searchPlaceholder: '胡桃木、羊羔绒、组合式…',
    store: '商家',
    allStores: '全部商家',
    budget: '最高价格（美元）',
    budgetPlaceholder: '不限价格',
    sort: '排序',
    featured: '推荐',
    low: '价格从低到高',
    high: '价格从高到低',
    apply: '应用筛选',
    reset: '清除筛选',
    emptyTitle: '没有找到符合条件的家具',
    empty: '试试缩短关键词、更换商家，或提高价格上限。',
    previous: '上一页',
    next: '下一页',
    pageNumber: (page: number, total: number) =>
      `第 ${page} 页，共 ${total} 页`,
    pagination: '家具目录分页',
  },
} as const;
