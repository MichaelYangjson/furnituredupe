import { useRef, type ReactNode } from 'react';
import { useForm } from '@tanstack/react-form';
import { Link as RouterLink } from '@tanstack/react-router';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Search,
} from 'lucide-react';
import { z } from 'zod';

import { Link, useRouter } from '@/core/i18n/navigation';
import { envConfigs } from '@/config';
import type { FurnitureCategory } from '@/lib/furniture-catalog';
import {
  catalogCategories,
  catalogCategoryKeys,
  catalogCopy,
  catalogSorts,
  validateCatalogSearch,
  type CatalogLocale,
  type CatalogPage,
  type CatalogSearch,
} from '@/lib/furniture-catalog-browse';
import { m } from '@/paraglide/messages.js';
import { locales, localizeUrl } from '@/paraglide/runtime.js';
import {
  FurnitureImage,
  FurnitureProductCard,
} from '@/blocks/furniture-products';
import { FurnitureSite, useFurnitureSaved } from '@/blocks/furniture-site';

import '@/styles/furniture-catalog-browse.css';

type BrowseOptions = {
  locale: CatalogLocale;
  category?: FurnitureCategory;
  search: CatalogSearch;
  catalog: CatalogPage;
  onSearch: (search: CatalogSearch) => void;
};

const filtersSchema = z.object({
  q: z.string().max(180),
  store: z.string().max(40),
  max: z.string().max(9),
  sort: z.union([z.literal(''), z.enum(catalogSorts)]),
});

export function catalogHead(
  locale: CatalogLocale,
  category?: FurnitureCategory,
  search: CatalogSearch = {},
  currentPage = 1
) {
  const copy = catalogCopy[locale];
  const categoryTitle = category
    ? catalogCategories[category][locale]
    : undefined;
  const path = category ? `/shop/furniture/${category}` : '/shop/furniture';
  const title = categoryTitle
    ? `${categoryTitle} | ${copy.title}`
    : copy.overviewTitle;
  const filtered = Boolean(
    search.q || search.store || search.max || search.sort
  );
  const invalidPage = search.page !== undefined && search.page !== currentPage;
  const indexable = !filtered && !invalidPage;
  const pageTitle =
    indexable && currentPage > 1
      ? `${title} | ${locale === 'zh' ? `第 ${currentPage} 页` : `Page ${currentPage}`}`
      : title;
  const description = categoryTitle
    ? copy.categoryDescription(categoryTitle)
    : copy.description;
  const urlFor = (language: CatalogLocale) => {
    const url = new URL(path, envConfigs.app_url);
    if (indexable && currentPage > 1) {
      url.searchParams.set('page', String(currentPage));
    }
    return localizeUrl(url, { locale: language }).href;
  };
  return {
    meta: [
      { title: `${pageTitle} | Furniture Dupe` },
      ...(!indexable ? [{ name: 'robots', content: 'noindex' }] : []),
      { name: 'description', content: description },
      { property: 'og:title', content: pageTitle },
      { property: 'og:description', content: description },
    ],
    links: [
      { rel: 'canonical', href: urlFor(locale) },
      ...(indexable ? locales : []).map((language) => ({
        rel: 'alternate',
        hrefLang: language,
        href: urlFor(language),
      })),
      ...(indexable
        ? [{ rel: 'alternate', hrefLang: 'x-default', href: urlFor('en') }]
        : []),
    ],
  };
}

function CatalogLink({
  category,
  children,
  className,
  current,
  hash,
  search,
}: {
  category?: FurnitureCategory;
  children: ReactNode;
  className?: string;
  current?: 'page';
  hash?: string;
  search: CatalogSearch;
}) {
  return category ? (
    <RouterLink
      to="/shop/furniture/$category"
      params={{ category }}
      search={search}
      hash={hash}
      className={className}
      aria-current={current}
    >
      {children}
    </RouterLink>
  ) : (
    <RouterLink
      to="/shop/furniture"
      search={search}
      hash={hash}
      className={className}
      aria-current={current}
    >
      {children}
    </RouterLink>
  );
}

function CatalogCategoryRail({
  locale,
  category,
  search,
  counts,
}: {
  locale: CatalogLocale;
  category?: FurnitureCategory;
  search: CatalogSearch;
  counts: CatalogPage['counts'];
}) {
  const copy = catalogCopy[locale];
  const rail = useRef<HTMLDivElement>(null);
  const filters = { ...search, page: undefined };

  if (category) {
    return (
      <nav className="fdc-category-strip" aria-label={copy.categories}>
        <CatalogLink search={filters}>{copy.all}</CatalogLink>
        {catalogCategoryKeys.map((item) => (
          <CatalogLink
            key={item}
            category={item}
            search={filters}
            current={category === item ? 'page' : undefined}
          >
            {catalogCategories[item][locale]}
          </CatalogLink>
        ))}
      </nav>
    );
  }

  function scrollCategories(direction: number) {
    const element = rail.current;
    if (!element) return;
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    element.scrollBy({
      left: direction * element.clientWidth * 0.84,
      behavior: reducedMotion ? 'instant' : 'smooth',
    });
  }

  return (
    <section className="fdc-category-section" aria-labelledby="fdc-categories">
      <div className="fdc-section-top">
        <h2 id="fdc-categories">{copy.categories}</h2>
        <div className="fdc-category-controls">
          <button
            type="button"
            onClick={() => scrollCategories(-1)}
            aria-label={copy.previousCategories}
          >
            <ArrowLeft size={17} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => scrollCategories(1)}
            aria-label={copy.nextCategories}
          >
            <ArrowRight size={17} aria-hidden />
          </button>
        </div>
      </div>
      <div ref={rail} className="fdc-category-rail">
        {catalogCategoryKeys.map((item) => (
          <CatalogLink
            key={item}
            category={item}
            search={filters}
            className="fdc-category-card"
          >
            <span className="fdc-category-image">
              <FurnitureImage alt="" src={`/imgs/catalog/${item}.webp`} />
            </span>
            <span className="fdc-category-label">
              <span>
                <strong>{catalogCategories[item][locale]}</strong>
                <small>{copy.itemCount(counts[item])}</small>
              </span>
              <ArrowUpRight size={17} aria-hidden />
            </span>
          </CatalogLink>
        ))}
      </div>
    </section>
  );
}

function CatalogFilters({
  locale,
  catalog,
  search,
  onSearch,
}: Omit<BrowseOptions, 'category'>) {
  const copy = catalogCopy[locale];
  const form = useForm({
    defaultValues: {
      q: search.q ?? '',
      store: search.store ?? '',
      max: search.max?.toString() ?? '',
      sort: search.sort ?? '',
    } satisfies z.input<typeof filtersSchema>,
    validators: { onSubmit: filtersSchema },
    onSubmit: ({ value }) => onSearch(validateCatalogSearch(value)),
  });
  const applied = Boolean(
    search.q || search.store || search.max || search.sort
  );
  const knownStore = catalog.stores.some(({ value }) => value === search.store);
  return (
    <form
      className="fdc-filter"
      aria-label={copy.filter}
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="q">
        {(field) => (
          <label className="fdc-filter-keyword">
            <span>{copy.search}</span>
            <span className="fdc-input-icon">
              <Search size={17} aria-hidden />
              <input
                value={field.state.value}
                onChange={(event) =>
                  field.handleChange(event.currentTarget.value)
                }
                maxLength={180}
                type="search"
                placeholder={copy.searchPlaceholder}
              />
            </span>
          </label>
        )}
      </form.Field>
      <form.Field name="store">
        {(field) => (
          <label>
            <span>{copy.store}</span>
            <select
              aria-label={copy.store}
              value={field.state.value}
              onChange={(event) =>
                field.handleChange(event.currentTarget.value)
              }
            >
              <option value="">{copy.allStores}</option>
              {search.store && !knownStore && (
                <option value={search.store}>{search.store}</option>
              )}
              {catalog.stores.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}
      </form.Field>
      <form.Field name="max">
        {(field) => (
          <label>
            <span>{copy.budget}</span>
            <input
              value={field.state.value}
              onChange={(event) =>
                field.handleChange(event.currentTarget.value)
              }
              type="number"
              inputMode="decimal"
              min="0.01"
              max="100000"
              step="0.01"
              placeholder={copy.budgetPlaceholder}
            />
          </label>
        )}
      </form.Field>
      <form.Field name="sort">
        {(field) => (
          <label>
            <span>{copy.sort}</span>
            <select
              aria-label={copy.sort}
              value={field.state.value}
              onChange={(event) => {
                const value = event.currentTarget.value;
                if (
                  value === '' ||
                  value === 'price-low' ||
                  value === 'price-high'
                ) {
                  field.handleChange(value);
                }
              }}
            >
              <option value="">{copy.featured}</option>
              <option value="price-low">{copy.low}</option>
              <option value="price-high">{copy.high}</option>
            </select>
          </label>
        )}
      </form.Field>
      <div className="fdc-filter-actions">
        <button type="submit" className="fdc-button fdc-button-primary">
          {copy.apply}
        </button>
        {applied && (
          <button
            type="button"
            className="fdc-button"
            onClick={() => onSearch({})}
          >
            {copy.reset}
          </button>
        )}
      </div>
    </form>
  );
}

function CatalogPagination({
  catalog,
  locale,
  category,
  search,
}: Omit<BrowseOptions, 'onSearch'>) {
  if (catalog.pageCount < 2) return null;
  const copy = catalogCopy[locale];
  const previous = catalog.page > 1;
  const next = catalog.page < catalog.pageCount;
  return (
    <nav className="fdc-pagination" aria-label={copy.pagination}>
      <span>
        {previous && (
          <CatalogLink
            category={category}
            search={{
              ...search,
              page: catalog.page > 2 ? catalog.page - 1 : undefined,
            }}
            className="fdc-button"
            hash="catalog-results"
          >
            <ArrowLeft size={16} aria-hidden />
            {copy.previous}
          </CatalogLink>
        )}
      </span>
      <span>{copy.pageNumber(catalog.page, catalog.pageCount)}</span>
      <span>
        {next && (
          <CatalogLink
            category={category}
            search={{ ...search, page: catalog.page + 1 }}
            className="fdc-button"
            hash="catalog-results"
          >
            {copy.next}
            <ArrowRight size={16} aria-hidden />
          </CatalogLink>
        )}
      </span>
    </nav>
  );
}

export function CatalogBrowse({
  locale,
  category,
  search,
  catalog,
  onSearch,
}: BrowseOptions) {
  const copy = catalogCopy[locale];
  const router = useRouter();
  const { isSaved, toggleSaved } = useFurnitureSaved();
  const categoryName = category
    ? catalogCategories[category][locale]
    : undefined;
  const rangeStart = (catalog.page - 1) * catalog.pageSize + 1;
  const formKey = JSON.stringify([
    category,
    search.q,
    search.store,
    search.max,
    search.sort,
  ]);

  return (
    <FurnitureSite section="catalog">
      <main className="fdc-page">
        <section className="fdc-masthead" aria-labelledby="fdc-title">
          <div className="fdc-width">
            <nav className="fdc-breadcrumb" aria-label={copy.title}>
              <Link href="/">{copy.home}</Link>
              <ChevronRight size={14} aria-hidden />
              {categoryName ? (
                <>
                  <CatalogLink search={{}}>{copy.title}</CatalogLink>
                  <ChevronRight size={14} aria-hidden />
                  <span aria-current="page">{categoryName}</span>
                </>
              ) : (
                <span aria-current="page">{copy.title}</span>
              )}
            </nav>
            <div className="fdc-masthead-copy">
              <div>
                <h1 id="fdc-title">{categoryName ?? copy.overviewTitle}</h1>
                <p>
                  {categoryName
                    ? copy.categoryDescription(categoryName)
                    : copy.description}
                </p>
                {!category && (
                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3 text-sm font-medium">
                    <Link
                      className="underline underline-offset-4"
                      href="/blog/how-to-compare-furniture-prices"
                    >
                      {m['furniture.compare_costs']()}
                    </Link>
                    <Link
                      className="underline underline-offset-4"
                      href="/blog/sofa-delivery-doorway-measurements"
                    >
                      {m['furniture.check_sofa_fit']()}
                    </Link>
                    <Link
                      className="underline underline-offset-4"
                      href="/blog/counter-stool-seat-height"
                    >
                      {m['furniture.stool_size']()}
                    </Link>
                  </div>
                )}
                {category === 'coffee-tables' && (
                  <Link
                    className="mt-3 inline-block text-sm font-semibold underline underline-offset-4"
                    href="/blog/how-to-choose-a-coffee-table-size"
                  >
                    {m['furniture.table_size_guide']()}
                  </Link>
                )}
              </div>
              {category && (
                <div className="fdc-masthead-image">
                  <FurnitureImage
                    alt=""
                    src={`/imgs/catalog/${category}.webp`}
                    lazy={false}
                  />
                </div>
              )}
            </div>
          </div>
        </section>
        <div className="fdc-width">
          <CatalogCategoryRail
            locale={locale}
            category={category}
            search={search}
            counts={catalog.counts}
          />
          <section
            id="catalog-results"
            className="fdc-results"
            aria-labelledby="fdc-results-title"
          >
            <div className="fdc-results-heading">
              <h2 id="fdc-results-title">
                {categoryName ? copy.categoryResults : copy.products}
              </h2>
              <p aria-live="polite">
                {catalog.filteredCount
                  ? copy.results(
                      rangeStart,
                      rangeStart + catalog.items.length - 1,
                      catalog.filteredCount
                    )
                  : copy.itemCount(0)}
              </p>
            </div>
            <CatalogFilters
              key={formKey}
              locale={locale}
              catalog={catalog}
              search={search}
              onSearch={onSearch}
            />
            {catalog.items.length ? (
              <>
                <div className="fd-product-grid">
                  {catalog.items.map((product) => (
                    <FurnitureProductCard
                      key={product.id}
                      product={product}
                      detailHref={`/product/${encodeURIComponent(product.id)}`}
                      saved={isSaved(product.id)}
                      onSave={toggleSaved}
                      onSimilar={({ url }) =>
                        router.push(`/search?q=${encodeURIComponent(url)}`)
                      }
                    />
                  ))}
                </div>
                <p className="fd-price-note">{m['furniture.pricing_note']()}</p>
                <CatalogPagination
                  locale={locale}
                  search={search}
                  catalog={catalog}
                  category={category}
                />
              </>
            ) : (
              <div className="fdc-empty">
                <Search size={27} aria-hidden />
                <h3>{copy.emptyTitle}</h3>
                <p>{copy.empty}</p>
                <button
                  className="fdc-button"
                  type="button"
                  onClick={() => onSearch({})}
                >
                  {copy.reset}
                </button>
              </div>
            )}
          </section>
        </div>
      </main>
    </FurnitureSite>
  );
}
