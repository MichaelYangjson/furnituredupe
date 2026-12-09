import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

import { envConfigs } from '@/config';
import { furnitureCategories } from '@/lib/furniture-catalog';
import { furnitureDealStores } from '@/lib/furniture-deals';
import { m } from '@/paraglide/messages.js';
import { getLocale, locales, localizeUrl } from '@/paraglide/runtime.js';
import { FurnitureDeals } from '@/blocks/furniture-deals';

import '@/styles/furniture.css';
import '@/styles/furniture-deals.css';

const sorts = ['store', 'discount', 'savings', 'low', 'high'] as const;

const loadDeals = createServerFn().handler(async () => {
  const { listPublishedDeals } =
    await import('@/modules/furniture-catalog/service');
  return listPublishedDeals();
});

function DealsPage() {
  const filters = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <FurnitureDeals
      deals={Route.useLoaderData().deals}
      filters={filters}
      onFilters={(next) => {
        void navigate({
          search: (previous) => ({ ...previous, ...next }),
          replace: true,
          resetScroll: false,
        });
      }}
    />
  );
}

export const Route = createFileRoute('/deals')({
  validateSearch: (search: Record<string, unknown>) => ({
    store: furnitureDealStores.find(([slug]) => slug === search.store)?.[0],
    category: furnitureCategories.find(
      (category) => category === search.category
    ),
    sort: sorts.find((sort) => sort === search.sort),
  }),
  loader: async () => ({ locale: getLocale(), deals: await loadDeals() }),
  head: ({ loaderData }) => {
    const locale = loaderData?.locale ?? 'en';
    const urlFor = (loc: typeof locale) =>
      localizeUrl(new URL('/deals', envConfigs.app_url), { locale: loc }).href;
    const title = m['deals.meta_title']({}, { locale });
    const description = m['deals.meta_description']({}, { locale });
    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
      ],
      links: [
        { rel: 'canonical', href: urlFor(locale) },
        ...locales.map((loc) => ({
          rel: 'alternate',
          hrefLang: loc,
          href: urlFor(loc),
        })),
        { rel: 'alternate', hrefLang: 'x-default', href: urlFor('en') },
      ],
    };
  },
  component: DealsPage,
});
