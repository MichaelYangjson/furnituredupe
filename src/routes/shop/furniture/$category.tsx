import { createFileRoute, notFound } from '@tanstack/react-router';

import {
  isCatalogCategory,
  validateCatalogSearch,
} from '@/lib/furniture-catalog-browse';
import { loadFurnitureCatalog } from '@/lib/furniture-catalog-loader';
import { getLocale } from '@/paraglide/runtime.js';
import { CatalogBrowse, catalogHead } from '@/blocks/furniture-catalog-browse';

export const Route = createFileRoute('/shop/furniture/$category')({
  validateSearch: validateCatalogSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ params, deps }) => {
    if (!isCatalogCategory(params.category)) throw notFound();
    return {
      category: params.category,
      locale: getLocale(),
      catalog: await loadFurnitureCatalog({
        data: { category: params.category, search: deps },
      }),
    };
  },
  head: ({ loaderData, match }) =>
    loaderData
      ? catalogHead(
          loaderData.locale,
          loaderData.category,
          match.loaderDeps,
          loaderData.catalog.page
        )
      : {},
  component: FurnitureCategoryPage,
});

function FurnitureCategoryPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { category, locale, catalog } = Route.useLoaderData();
  return (
    <CatalogBrowse
      category={category}
      locale={locale}
      catalog={catalog}
      search={search}
      onSearch={(next) => void navigate({ search: next, resetScroll: false })}
    />
  );
}
