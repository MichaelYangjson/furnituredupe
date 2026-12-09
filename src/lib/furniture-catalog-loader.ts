import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import type { FurnitureCategory } from '@/lib/furniture-catalog';
import {
  catalogSorts,
  isCatalogCategory,
} from '@/lib/furniture-catalog-browse';

export const loadFurnitureCatalog = createServerFn()
  .validator(
    z.object({
      category: z
        .custom<FurnitureCategory>(
          (value) => typeof value === 'string' && isCatalogCategory(value)
        )
        .optional(),
      search: z.object({
        q: z.string().max(180).optional(),
        store: z
          .string()
          .regex(/^[a-z0-9-]{1,40}$/)
          .optional(),
        max: z.number().positive().max(100_000).optional(),
        sort: z.enum(catalogSorts).optional(),
        page: z.number().int().positive().optional(),
      }),
    })
  )
  .handler(async ({ data }) => {
    const { browseFurnitureCatalog } =
      await import('@/lib/furniture-catalog-browse.server');
    return browseFurnitureCatalog(data.category, data.search);
  });
