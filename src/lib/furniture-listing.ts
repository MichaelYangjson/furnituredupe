import { z } from 'zod';

import {
  furnitureCategories,
  type FurnitureProduct,
} from './furniture-catalog';

export function furnitureHttpsUrl(value: string) {
  if (!/^https:\/\//i.test(value) || /[\\\s]/.test(value)) return;
  try {
    const url = new URL(value);
    if (
      url.username ||
      url.password ||
      url.port ||
      url.hash ||
      !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(url.hostname) ||
      /(?:^|\.)(?:localhost|local|internal|test|invalid|example|onion)$/.test(
        url.hostname
      )
    )
      return;
    return url;
  } catch {
    return;
  }
}

export const furnitureListingId = z.string().regex(/^[a-z0-9-]{1,100}$/i);
export const furnitureListingFields = z.object({
  title: z.string().trim().min(1).max(240),
  retailer: z.string().trim().min(1).max(120),
  category: z.enum(furnitureCategories),
  url: z
    .string()
    .trim()
    .max(1500)
    .refine((value) => Boolean(furnitureHttpsUrl(value))),
  image: z
    .string()
    .trim()
    .max(1800)
    .refine(
      (value) =>
        /^\/imgs\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:webp|avif|png|jpe?g)$/i.test(
          value
        ) || Boolean(furnitureHttpsUrl(value))
    ),
  price: z
    .string()
    .trim()
    .refine(
      (value) =>
        !value ||
        (/^\d{1,6}(?:\.\d{1,2})?$/.test(value) &&
          Number(value) > 0 &&
          Number(value) <= 100000)
    ),
});

export type FurnitureListingFields = z.infer<typeof furnitureListingFields>;
export type AdminFurnitureListing = FurnitureProduct & { published: boolean };

export const furnitureListingAction = z.discriminatedUnion('action', [
  z.object({ action: z.literal('create'), values: furnitureListingFields }),
  z.object({
    action: z.literal('edit'),
    id: furnitureListingId,
    values: furnitureListingFields,
  }),
  z.object({
    action: z.literal('publish'),
    id: furnitureListingId,
    published: z.boolean(),
  }),
]);

export function furnitureOutbound(id: string) {
  return `/api/furniture/out/${encodeURIComponent(id)}`;
}
