import { z } from 'zod';

import {
  furnitureCategories,
  type FurnitureProduct,
} from './furniture-catalog';
import type { FurniturePricedListing } from './furniture-prices';

export const furnitureLensMaxImageBytes = 500_000;

export function keepProductOptions(url: URL) {
  const query = new URLSearchParams();
  for (const key of ['variant', 'productId', 'sku', 'piid', 'oc']) {
    const value = url.searchParams.get(key);
    if (value && /^[\w.,-]{1,80}$/.test(value)) query.set(key, value);
  }
  url.search = query.toString();
}

const publicLink = z
  .string()
  .url()
  .max(2048)
  .refine((value) => {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  });

const traits = z.array(z.string().trim().min(1).max(40)).max(10);
export const furnitureCategorySchema = z.enum(furnitureCategories);

export const furnitureObjectSchema = z.object({
  category: furnitureCategorySchema,
  label: z.string().trim().min(1).max(80),
  color: traits,
  material: traits,
  shape: traits,
  style: traits,
});

export const searchIntentSchema = z.object({
  category: furnitureCategorySchema.optional(),
  color: traits,
  material: traits,
  shape: traits,
  style: traits,
  max_price_usd: z.number().finite().positive().max(100000).optional(),
  max_width_inches: z.number().finite().positive().max(1000).optional(),
  width_exclusive: z.boolean().optional(),
  price_exclusive: z.boolean().optional(),
  market: z.literal('US'),
  sort: z.enum(['best_match', 'lowest_price']),
});

const contextSchema = z.object({
  query: z.string().max(500),
  category: furnitureCategorySchema.optional(),
  intent: searchIntentSchema.optional(),
  keywords: z.array(z.string().max(40)).max(30),
  budget: z.number().finite().positive().max(100000).optional(),
  baselinePrice: z.number().finite().positive().max(100000).optional(),
  source: z
    .object({
      title: z.string().max(250),
      referenceId: z.string().max(40).optional(),
      url: publicLink.optional(),
      image: z.string().max(2048).optional(),
    })
    .optional(),
  exclude: z.array(z.string().max(40)).max(20).optional(),
});

export const furnitureSearchSchema = z
  .object({
    message: z.string().trim().max(700),
    image: z
      .string()
      .max(Math.ceil(furnitureLensMaxImageBytes / 3) * 4 + 32)
      .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/)
      .optional(),
    context: contextSchema.optional(),
    photoConsent: z.literal(true).optional(),
    selectedObject: furnitureObjectSchema.optional(),
    locale: z.enum(['en', 'zh']).optional(),
  })
  .refine(
    ({ message, image, photoConsent, selectedObject }) =>
      Boolean(message || image || selectedObject) &&
      (!image || photoConsent === true)
  );

export type SearchIntent = z.infer<typeof searchIntentSchema>;
export type FurnitureObject = z.infer<typeof furnitureObjectSchema>;
export type FurnitureSearchStatus =
  | 'results'
  | 'limited_results'
  | 'choose_object'
  | 'invalid_image'
  | 'no_furniture'
  | 'vision_unavailable'
  | 'link_unresolved'
  | 'needs_details'
  | 'no_results';

export type FurnitureContext = z.infer<typeof contextSchema>;
export type FurnitureSearchInput = z.input<typeof furnitureSearchSchema>;
export type FurnitureMatch = FurnitureProduct & {
  matched: string[];
};
export type FurnitureSearchResult = {
  status: FurnitureSearchStatus;
  intent: SearchIntent;
  objects?: FurnitureObject[];
  context: FurnitureContext & {
    source?: NonNullable<FurnitureContext['source']> &
      FurniturePricedListing &
      Pick<FurnitureProduct, 'commercial' | 'listingType'>;
  };
  products: FurnitureMatch[];
  matchOrder?: string[];
  message: string;
};
