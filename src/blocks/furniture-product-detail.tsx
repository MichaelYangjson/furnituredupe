import { Link as RouterLink } from '@tanstack/react-router';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Heart,
  Search,
} from 'lucide-react';

import { Link, useRouter } from '@/core/i18n/navigation';
import type { FurnitureCategory } from '@/lib/furniture-catalog';
import { furnitureListingSize } from '@/lib/furniture-comparison';
import { furnitureOutbound } from '@/lib/furniture-listing';
import {
  currentFurnitureOffer,
  furnitureUsPrice,
} from '@/lib/furniture-prices';
import type { FurnitureProductPageData } from '@/lib/furniture-product.server';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { useFurniturePriceExpiry } from '@/hooks/use-furniture-price-expiry';
import {
  FurnitureImage,
  FurnitureOfferDetails,
  furniturePrice,
  FurnitureProductCard,
  FurnitureShipping,
  FurnitureSpecifications,
} from '@/blocks/furniture-products';
import { FurnitureSite, useFurnitureSaved } from '@/blocks/furniture-site';

import {
  FurnitureListingLabel,
  FurniturePurchaseDisclosure,
} from './furniture-products';

const names = {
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

export function furnitureProductCategory(
  category: FurnitureCategory,
  locale: ReturnType<typeof getLocale>
) {
  return names[category]({}, { locale });
}

export function FurnitureProductDetail({
  data,
}: {
  data: FurnitureProductPageData & { locale: ReturnType<typeof getLocale> };
}) {
  const { product, related, locale } = data;
  const now = useFurniturePriceExpiry([product.offer]);
  const offer = currentFurnitureOffer(product, now);
  const { isSaved, toggleSaved } = useFurnitureSaved();
  const router = useRouter();
  const saved = isSaved(product.id);
  const category = furnitureProductCategory(product.category, locale);
  const categoryHref = `/shop/furniture/${product.category}`;
  const size = furnitureListingSize(product);

  return (
    <FurnitureSite section="catalog">
      <main className="fd-product-page fd-section">
        <nav
          aria-label={m['furniture.product_breadcrumb_label']()}
          className="fd-product-breadcrumb"
        >
          <ol>
            <li>
              <Link href="/shop/furniture">
                {m['furniture.product_catalog_link']()}
              </Link>
            </li>
            <li>
              <ChevronRight size={14} aria-hidden />
              <Link href={categoryHref}>{category}</Link>
            </li>
          </ol>
        </nav>

        <article className="fd-detail-product">
          <figure className="fd-detail-image">
            <FurnitureImage
              src={product.image}
              alt={product.title}
              lazy={false}
            />
          </figure>
          <div className="fd-detail-info">
            <p className="fd-detail-retailer">{product.retailer}</p>
            <h1>{product.title}</h1>
            <div className="fd-detail-pricing">
              <p className="fd-detail-price-label">
                {m['furniture.product_price_label']()}
              </p>
              <div className="fd-detail-prices">
                <strong>
                  {furniturePrice(
                    offer
                      ? offer.amountMinor / 100
                      : furnitureUsPrice(product, now),
                    offer?.currency
                  )}
                </strong>
                {offer?.compareAtMinor !== undefined && (
                  <del>
                    <span className="fd-sr-only">
                      {m['furniture.product_previous_price']()}{' '}
                    </span>
                    {furniturePrice(offer.compareAtMinor / 100, offer.currency)}
                  </del>
                )}
              </div>
              <p className="fd-detail-price-note">
                {!product.offer && product.price !== null ? (
                  m['furniture_listing.price_note']()
                ) : (
                  <FurnitureOfferDetails
                    offer={product.offer}
                    now={now}
                    commercial={product.commercial}
                  />
                )}
              </p>
              {offer && (
                <p className="fd-detail-price-note">
                  <FurnitureShipping offer={offer} />
                </p>
              )}
              <FurnitureSpecifications offer={product.offer} />
            </div>

            <p>
              <FurnitureListingLabel product={product} />
            </p>
            <FurniturePurchaseDisclosure commercial={product.commercial} />
            <div className="fd-detail-actions">
              <RouterLink
                className="fd-detail-primary"
                to="/search"
                search={{ q: product.url }}
              >
                <Search size={18} aria-hidden />
                {m['furniture.product_find_similar']()}
              </RouterLink>
              <a
                className="fd-detail-shop"
                href={furnitureOutbound(product.id)}
                target="_blank"
                rel={
                  product.commercial
                    ? 'sponsored noopener noreferrer'
                    : 'noopener noreferrer'
                }
              >
                {m['furniture.product_retailer_link']({
                  store: product.retailer,
                })}
                <ArrowUpRight size={17} aria-hidden />
              </a>
              <button
                className="fd-detail-save"
                type="button"
                aria-pressed={saved}
                onClick={() => toggleSaved(product)}
                aria-label={
                  saved ? m['furniture.unsave']() : m['furniture.save']()
                }
                title={saved ? m['furniture.unsave']() : m['furniture.save']()}
              >
                <Heart
                  size={19}
                  fill={saved ? 'currentColor' : 'none'}
                  aria-hidden
                />
              </button>
            </div>

            <p className="fd-detail-price-note">
              <Link href="/contact">{m['furniture_listing.contact']()}</Link>
            </p>

            <p>
              {size
                ? m['furniture.listed_size']({ size: size.label })
                : m['furniture.verify_specs']()}
            </p>
            {product.tags.length > 0 && (
              <section
                className="fd-detail-tags"
                aria-labelledby="product-traits"
              >
                <h2 id="product-traits">{m['furniture.product_traits']()}</h2>
                <ul className="fd-product-tags">
                  {product.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </article>

        {related.length > 0 && (
          <section
            className="fd-detail-related"
            aria-labelledby="product-related"
          >
            <header>
              <div>
                <h2 id="product-related">{m['furniture.product_related']()}</h2>
                <p>{m['furniture.similarity_notice']()}</p>
              </div>
              <Link href={categoryHref}>
                {m['furniture.product_more_in_category']({ category })}
                <ArrowRight size={17} aria-hidden />
              </Link>
            </header>
            <div className="fd-product-grid">
              {related.map((item) => (
                <FurnitureProductCard
                  key={item.id}
                  product={item}
                  comparison
                  detailHref={`/product/${encodeURIComponent(item.id)}`}
                  saved={isSaved(item.id)}
                  onSave={toggleSaved}
                  onSimilar={(candidate) =>
                    router.push(
                      '/search?q=' + encodeURIComponent(candidate.url)
                    )
                  }
                />
              ))}
            </div>
          </section>
        )}
      </main>
    </FurnitureSite>
  );
}

export function FurnitureProductMissing() {
  return (
    <FurnitureSite section="catalog">
      <main className="fd-product-page fd-section">
        <div className="fd-detail-missing">
          <h1>{m['furniture.product_missing_title']()}</h1>
          <p>{m['furniture.product_missing_description']()}</p>
          <Link className="fd-detail-primary" href="/shop/furniture">
            {m['furniture.product_catalog_link']()}
          </Link>
        </div>
      </main>
    </FurnitureSite>
  );
}
