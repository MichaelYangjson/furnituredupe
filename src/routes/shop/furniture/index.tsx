import { createFileRoute } from '@tanstack/react-router';

import { validateCatalogSearch } from '@/lib/furniture-catalog-browse';
import { loadFurnitureCatalog } from '@/lib/furniture-catalog-loader';
import { getLocale } from '@/paraglide/runtime.js';
import { CatalogBrowse, catalogHead } from '@/blocks/furniture-catalog-browse';

export const Route = createFileRoute('/shop/furniture/')({
  validateSearch: validateCatalogSearch,
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => ({
    locale: getLocale(),
    catalog: await loadFurnitureCatalog({ data: { search: deps } }),
  }),
  head: ({ loaderData, match }) =>
    loaderData
      ? catalogHead(
          loaderData.locale,
          undefined,
          match.loaderDeps,
          loaderData.catalog.page
        )
      : {},
  component: FurnitureCatalogPage,
});

function FurnitureCatalogPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { locale, catalog } = Route.useLoaderData();
  return (
    <CatalogBrowse
      locale={locale}
      catalog={catalog}
      search={search}
      onSearch={(next) => void navigate({ search: next, resetScroll: false })}
    />
  );
}
