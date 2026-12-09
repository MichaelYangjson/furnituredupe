import { and, asc, count, desc, eq, inArray, sql } from 'drizzle-orm';

import { db, hasDatabaseConfigured } from '@/core/db';
import { furnitureProduct } from '@/config/db/schema';
import {
  furnitureCategories,
  type FurnitureProduct,
} from '@/lib/furniture-catalog';
import {
  furnitureDealStores,
  type FurnitureDealStore,
} from '@/lib/furniture-deals';
import {
  type AdminFurnitureListing,
  type FurnitureListingFields,
} from '@/lib/furniture-listing';
import { retailerFurnitureQuote } from '@/lib/furniture-retailer-quotes.server';
import { getUuid } from '@/lib/hash';

type Listing = typeof furnitureProduct.$inferSelect;
export type ListedDeal = FurnitureProduct & {
  store: FurnitureDealStore;
  originalPrice?: number;
};

const categories = new Map<string, FurnitureProduct['category']>(
  furnitureCategories.map((category) => [category, category])
);
const dealStores = new Map<string, FurnitureDealStore>(
  furnitureDealStores.map(([slug]) => [slug, slug])
);

function toProduct(row: Listing): FurnitureProduct {
  const tags: unknown = JSON.parse(row.tags);
  return {
    id: row.id,
    detailId: row.id,
    title: row.title,
    retailer: row.retailer,
    category: categories.get(row.category) ?? 'storage',
    url: row.url,
    image: row.image,
    price: row.priceCents === null ? null : row.priceCents / 100,
    offer:
      row.priceCents === null
        ? retailerFurnitureQuote(row.id, row.url)
        : undefined,
    tags: Array.isArray(tags)
      ? tags.filter((tag): tag is string => typeof tag === 'string')
      : [],
    listingType: 'similar',
    commercial:
      row.commercial === 'affiliate' || row.commercial === 'sponsored'
        ? row.commercial
        : undefined,
  };
}

export async function listPublishedFurniture(): Promise<FurnitureProduct[]> {
  if (!hasDatabaseConfigured()) return [];
  const rows: Listing[] = await db()
    .select()
    .from(furnitureProduct)
    .where(eq(furnitureProduct.published, true))
    .orderBy(asc(furnitureProduct.id));
  return rows.map(toProduct);
}

export async function listPublishedDeals(): Promise<ListedDeal[]> {
  if (!hasDatabaseConfigured()) return [];
  const rows: Listing[] = await db()
    .select()
    .from(furnitureProduct)
    .where(
      and(
        eq(furnitureProduct.published, true),
        inArray(furnitureProduct.dealStore, [...dealStores.keys()])
      )
    )
    .orderBy(asc(furnitureProduct.id));
  return rows.flatMap((row) => {
    const store = row.dealStore && dealStores.get(row.dealStore);
    return store ? [{ ...toProduct(row), store }] : [];
  });
}

export async function findPublishedFurniture(id: string) {
  if (!hasDatabaseConfigured()) return undefined;
  const [row]: Listing[] = await db()
    .select()
    .from(furnitureProduct)
    .where(
      and(eq(furnitureProduct.id, id), eq(furnitureProduct.published, true))
    )
    .limit(1);
  return row && toProduct(row);
}

export async function listFurnitureForAdmin({
  page,
  pageSize,
  search,
}: {
  page: number;
  pageSize: number;
  search: string;
}) {
  const query = search.trim().toLowerCase();
  const where = query
    ? sql`(
    lower(${furnitureProduct.title}) LIKE ${'%' + query + '%'} OR
    lower(${furnitureProduct.retailer}) LIKE ${'%' + query + '%'} OR
    lower(${furnitureProduct.id}) LIKE ${'%' + query + '%'}
  )`
    : undefined;
  const [rows, totals]: [Listing[], { total: number }[]] = await Promise.all([
    db()
      .select()
      .from(furnitureProduct)
      .where(where)
      .orderBy(desc(furnitureProduct.updatedAt), asc(furnitureProduct.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db().select({ total: count() }).from(furnitureProduct).where(where),
  ]);
  const items: AdminFurnitureListing[] = rows.map((row) => ({
    ...toProduct(row),
    published: row.published,
  }));
  return { items, total: Number(totals[0]?.total ?? 0) };
}

function listingColumns(values: FurnitureListingFields) {
  const { price, ...columns } = values;
  return {
    ...columns,
    priceCents: price ? Math.round(Number(price) * 100) : null,
    updatedAt: new Date(),
  };
}

export async function createFurnitureListing(values: FurnitureListingFields) {
  const id = getUuid();
  await db()
    .insert(furnitureProduct)
    .values({ ...listingColumns(values), id, tags: '[]', published: false });
  return id;
}

async function hasFurnitureListing(id: string) {
  const [row] = await db()
    .select({ id: furnitureProduct.id })
    .from(furnitureProduct)
    .where(eq(furnitureProduct.id, id))
    .limit(1);
  return Boolean(row);
}

export async function editFurnitureListing(
  id: string,
  values: FurnitureListingFields
) {
  if (!(await hasFurnitureListing(id))) return false;
  await db()
    .update(furnitureProduct)
    .set(listingColumns(values))
    .where(eq(furnitureProduct.id, id));
  return true;
}

export async function setFurnitureListingPublished(
  id: string,
  published: boolean
) {
  if (!(await hasFurnitureListing(id))) return false;
  await db()
    .update(furnitureProduct)
    .set({ published, updatedAt: new Date() })
    .where(eq(furnitureProduct.id, id));
  return true;
}
