import { createFileRoute, notFound, redirect } from '@tanstack/react-router';

import {
  isCatalogCategory,
  validateCatalogSearch,
} from '@/lib/furniture-catalog-browse';

export const Route = createFileRoute('/categories/$slug')({
  validateSearch: validateCatalogSearch,
  beforeLoad: ({ params, search }) => {
    if (!isCatalogCategory(params.slug)) throw notFound();
    throw redirect({
      to: '/shop/furniture/$category',
      params: { category: params.slug },
      search,
      statusCode: 308,
    });
  },
});
