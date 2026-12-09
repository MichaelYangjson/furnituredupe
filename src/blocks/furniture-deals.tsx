import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Heart,
  Search,
  X,
} from 'lucide-react';

import {
  furnitureCategories,
  type FurnitureCategory,
} from '@/lib/furniture-catalog';
import {
  furnitureDealStores,
  type FurnitureDeal,
  type FurnitureDealStore,
} from '@/lib/furniture-deals';
import { furnitureOutbound } from '@/lib/furniture-listing';
import {
  currentFurnitureOffer,
  type FurniturePriceEvidence,
} from '@/lib/furniture-prices';
import { m } from '@/paraglide/messages.js';
import { useFurniturePriceExpiry } from '@/hooks/use-furniture-price-expiry';
import {
  FurnitureImage,
  furniturePrice,
  FurnitureProductCard,
} from '@/blocks/furniture-products';
import { FurnitureSite, useFurnitureSaved } from '@/blocks/furniture-site';

import {
  FurnitureListingLabel,
  FurnitureOfferDetails,
  FurniturePurchaseDisclosure,
  FurnitureShipping,
} from './furniture-products';

type DealSort = 'store' | 'discount' | 'savings' | 'low' | 'high';

type DealFilters = {
  store?: FurnitureDealStore;
  category?: FurnitureCategory;
  sort?: DealSort;
};

const categoryNames: Record<FurnitureCategory, () => string> = {
  'side-tables': m['furniture.category_side'],
  nightstands: m['furniture.category_nightstands'],
  sofas: m['furniture.category_sofas'],
  chairs: m['furniture.category_chairs'],
  'coffee-tables': m['furniture.category_coffee'],
  lighting: m['furniture.category_lighting'],
  beds: m['furniture.category_beds'],
  storage: m['furniture.category_storage'],
  'dining-tables': m['furniture.category_dining'],
  rugs: m['furniture.category_rugs'],
  desks: m['furniture.category_desks'],
};

type DealListing = Omit<FurnitureDeal, 'price' | 'originalPrice'> & {
  price: number | null;
  originalPrice?: number;
};
type VerifiedDeal = DealListing & {
  offer: FurniturePriceEvidence & { compareAtMinor: number };
};

function moneySaved(deal: VerifiedDeal) {
  return deal.offer.compareAtMinor - deal.offer.amountMinor;
}

function discount(deal: VerifiedDeal) {
  return (moneySaved(deal) / deal.offer.compareAtMinor) * 100;
}

const dealSorts: Record<
  DealSort,
  (left: VerifiedDeal, right: VerifiedDeal) => number
> = {
  store: (left, right) => discount(right) - discount(left),
  discount: (left, right) => discount(right) - discount(left),
  savings: (left, right) => moneySaved(right) - moneySaved(left),
  low: (left, right) => left.offer.amountMinor - right.offer.amountMinor,
  high: (left, right) => right.offer.amountMinor - left.offer.amountMinor,
};

function normalizeTerms(value: string) {
  return value.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');
}

function FurnitureDealCard({
  deal,
  saved,
  onSave,
  now,
}: {
  deal: VerifiedDeal;
  now: number;
  saved: boolean;
  onSave: () => void;
}) {
  const saveLabel = saved ? m['furniture.unsave']() : m['furniture.save']();

  return (
    <article className="fd-product fd-deal-card">
      <div className="fd-product-photo">
        <Link
          className="fd-product-photo-link"
          to="/product/$id"
          params={{ id: deal.id }}
          aria-label={deal.title}
        >
          <FurnitureImage src={deal.image} alt="" />
        </Link>
        <span className="fd-deal-discount">
          {m['deals.discount']({ percent: Math.round(discount(deal)) })}
        </span>
        <div className="fd-product-actions">
          <button
            className="fd-icon-button fd-favorite"
            type="button"
            onClick={onSave}
            aria-label={`${saveLabel}: ${deal.title}`}
            title={saveLabel}
            aria-pressed={saved}
          >
            <Heart
              size={17}
              aria-hidden
              fill={saved ? 'currentColor' : 'none'}
            />
          </button>
        </div>
      </div>
      <div className="fd-product-body">
        <div className="fd-product-meta">
          <span>{deal.retailer}</span>
          <FurnitureListingLabel product={deal} />
        </div>
        <h3>
          <Link to="/product/$id" params={{ id: deal.id }}>
            {deal.title}
          </Link>
        </h3>
        <div className="fd-deal-prices">
          <span className="fd-sr-only">{m['deals.price']()}</span>
          <strong>{furniturePrice(deal.offer.amountMinor / 100)}</strong>
          <span className="fd-sr-only">{m['deals.original_price']()}</span>
          <del>{furniturePrice(deal.offer.compareAtMinor / 100)}</del>
        </div>
        <p className="fd-card-facts">
          <FurnitureOfferDetails
            offer={deal.offer}
            now={now}
            commercial={deal.commercial}
          />
        </p>
        <p className="fd-card-facts">
          <FurnitureShipping offer={deal.offer} />
        </p>
        {deal.commercial === 'sponsored' && (
          <p className="fd-card-facts">{m['furniture.sponsored_label']()}</p>
        )}
        <p className="fd-deal-saving">
          {m['deals.saving']({
            amount: furniturePrice(moneySaved(deal) / 100),
          })}
        </p>
        <FurniturePurchaseDisclosure commercial={deal.commercial} />
        <div className="fd-product-links">
          <a
            href={furnitureOutbound(deal.id)}
            target="_blank"
            rel={
              deal.commercial
                ? 'sponsored noopener noreferrer'
                : 'noopener noreferrer'
            }
          >
            {m['furniture.shop']()} <ArrowUpRight size={15} aria-hidden />
          </a>
          <Link to="/" search={{ q: deal.url }}>
            {m['furniture.similar']()}
          </Link>
        </div>
      </div>
    </article>
  );
}

export function FurnitureDeals({
  deals,
  filters,
  onFilters,
}: {
  deals: DealListing[];
  filters: DealFilters;
  onFilters: (filters: DealFilters) => void;
}) {
  const [query, setQuery] = useState('');
  const { isSaved, toggleSaved } = useFurnitureSaved();
  const { store, category, sort = 'store' } = filters;
  const activeStores = furnitureDealStores.filter(([slug]) =>
    deals.some((deal) => deal.store === slug)
  );
  const categories = furnitureCategories.filter((category) =>
    deals.some((deal) => deal.category === category)
  );
  const merchant = activeStores.find(([slug]) => slug === store);
  const terms = normalizeTerms(query).trim().split(/\s+/).filter(Boolean);
  const now = useFurniturePriceExpiry(deals.map((deal) => deal.offer));
  const verifiedDeal = (deal: DealListing): VerifiedDeal | undefined => {
    const offer = currentFurnitureOffer(deal, now);
    if (
      offer?.currency === 'USD' &&
      offer.market === 'US' &&
      offer.compareAtMinor !== undefined
    )
      return {
        ...deal,
        offer: { ...offer, compareAtMinor: offer.compareAtMinor },
      };
  };
  const matchingDeals = deals
    .filter((deal) => {
      if (
        (store && deal.store !== store) ||
        (category && deal.category !== category)
      )
        return false;
      const searchable = normalizeTerms(
        [
          deal.title,
          deal.retailer,
          deal.category.replaceAll('-', ' '),
          categoryNames[deal.category](),
          ...deal.tags,
        ].join(' ')
      );
      return terms.every((term) => searchable.includes(term));
    })
    .sort((left, right) => {
      const a = verifiedDeal(left),
        b = verifiedDeal(right);
      if (a && b) return dealSorts[sort](a, b);
      return Number(Boolean(b)) - Number(Boolean(a));
    });
  const grouped = sort === 'store' && !merchant;
  const storeCount = new Set(matchingDeals.map((deal) => deal.store)).size;
  const featured = matchingDeals[0];

  const card = (deal: DealListing) => {
    const verified = verifiedDeal(deal);
    return verified ? (
      <FurnitureDealCard
        key={deal.id}
        deal={verified}
        now={now}
        saved={isSaved(deal.id)}
        onSave={() => toggleSaved(deal)}
      />
    ) : (
      <FurnitureProductCard
        key={deal.id}
        product={deal}
        saved={isSaved(deal.id)}
        onSave={toggleSaved}
      />
    );
  };

  function clearFilters() {
    setQuery('');
    onFilters({ store: undefined, category: undefined, sort: undefined });
  }

  return (
    <FurnitureSite section="deals">
      <main className="fd-deals fd-deals-page">
        <section
          className={
            merchant ? 'fd-deals-hero fd-deals-merchant' : 'fd-deals-hero'
          }
        >
          <div className="fd-deals-hero-copy">
            {merchant && (
              <Link
                to="/deals"
                search={{ store: undefined, category, sort }}
                className="fd-deals-back"
              >
                <ArrowLeft size={17} aria-hidden /> {m['deals.back']()}
              </Link>
            )}
            <h1>{merchant?.[1] ?? m['deals.title']()}</h1>
            <p>
              {merchant
                ? m['deals.result_count']({ count: matchingDeals.length })
                : m['deals.intro']()}
            </p>
            <a className="fd-deals-hero-link" href="#markdowns">
              {m['deals.browse']()} <ArrowDown size={17} aria-hidden />
            </a>
          </div>
          {!merchant && featured && (
            <figure className="fd-deals-hero-image">
              <FurnitureImage
                src={featured.image}
                alt={featured.title}
                lazy={false}
              />
            </figure>
          )}
        </section>

        <section
          className="fd-deals-list"
          id="markdowns"
          aria-label={m['deals.title']()}
        >
          <div className="fd-deals-controls">
            <div className="fd-deals-search">
              <Search size={19} aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
                placeholder={m['deals.search_placeholder']()}
                aria-label={m['deals.search_label']()}
              />
              {query && (
                <button
                  type="button"
                  className="fd-deals-clear"
                  onClick={() => setQuery('')}
                  aria-label={m['deals.clear_query']()}
                >
                  <X size={17} aria-hidden />
                </button>
              )}
            </div>
            <label className="fd-deals-select">
              <select
                aria-label={m['deals.store_label']()}
                value={store ?? ''}
                onChange={(event) =>
                  onFilters({
                    store: (event.currentTarget.value || undefined) as
                      FurnitureDealStore | undefined,
                  })
                }
              >
                <option value="">{m['deals.all_stores']()}</option>
                {activeStores.map(([slug, name]) => (
                  <option key={slug} value={slug}>
                    {name}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} aria-hidden />
            </label>
            <label className="fd-deals-select">
              <select
                aria-label={m['deals.sort']()}
                value={sort}
                onChange={(event) =>
                  onFilters({ sort: event.currentTarget.value as DealSort })
                }
              >
                <option value="store">{m['deals.sort_store']()}</option>
                <option value="discount">{m['deals.sort_discount']()}</option>
                <option value="savings">{m['deals.sort_savings']()}</option>
                <option value="low">{m['deals.sort_low']()}</option>
                <option value="high">{m['deals.sort_high']()}</option>
              </select>
              <ChevronDown size={16} aria-hidden />
            </label>
          </div>
          <div
            className="fd-deals-categories"
            role="group"
            aria-label={m['deals.categories']()}
          >
            <button
              type="button"
              aria-pressed={!category}
              onClick={() => onFilters({ category: undefined })}
            >
              {m['deals.all_categories']()}
            </button>
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={category === item}
                onClick={() =>
                  onFilters({ category: category === item ? undefined : item })
                }
              >
                {categoryNames[item]()}
              </button>
            ))}
          </div>
          <p className="fd-deals-count" aria-live="polite">
            {m['deals.result_count']({ count: matchingDeals.length })}
            {!merchant && storeCount > 0 && (
              <> · {m['deals.store_count']({ count: storeCount })}</>
            )}
          </p>
          {matchingDeals.length === 0 ? (
            <div className="fd-deals-empty">
              <h2>{m['deals.empty']()}</h2>
              <p>{m['deals.empty_hint']()}</p>
              <button
                className="fd-deals-hero-link"
                type="button"
                onClick={clearFilters}
              >
                {m['deals.reset']()}
              </button>
            </div>
          ) : grouped ? (
            activeStores.map(([slug, name]) => {
              const storeDeals = matchingDeals.filter(
                (deal) => deal.store === slug
              );
              if (!storeDeals.length) return null;
              const maxDiscount = Math.max(
                0,
                ...storeDeals.flatMap((deal) => {
                  const verified = verifiedDeal(deal);
                  return verified ? [discount(verified)] : [];
                })
              );
              return (
                <section
                  className="fd-deals-store"
                  key={slug}
                  aria-label={name}
                >
                  <div className="fd-deals-store-head">
                    <div>
                      <h2>{name}</h2>
                      {maxDiscount > 0 && (
                        <p>
                          {m['deals.retailer_subtitle']({
                            percent: Math.round(maxDiscount),
                          })}
                        </p>
                      )}
                    </div>
                    <Link
                      to="/deals"
                      search={{ store: slug, category, sort }}
                      className="fd-deals-store-link"
                    >
                      {m['deals.view_store_deals']({ store: name })}{' '}
                      <ArrowRight size={16} aria-hidden />
                    </Link>
                  </div>
                  <div
                    className="fd-deals-rail"
                    role="group"
                    aria-label={name}
                    tabIndex={0}
                  >
                    {storeDeals.map(card)}
                  </div>
                </section>
              );
            })
          ) : (
            <div className="fd-product-grid fd-deals-grid">
              {matchingDeals.map(card)}
            </div>
          )}
          <div className="fd-deals-as-of">{m['pricing.basis']()}</div>
        </section>
      </main>
    </FurnitureSite>
  );
}
