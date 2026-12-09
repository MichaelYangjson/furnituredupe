import { useState } from 'react';
import { Armchair, ArrowUpRight, Check, Heart, Scale } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import type { FurnitureProduct } from '@/lib/furniture-catalog';
import {
  furnitureColors,
  furnitureListingSize,
  furnitureProductColors,
  initialFurnitureFilters,
  type FurnitureResultSort,
} from '@/lib/furniture-comparison';
import { furnitureOutbound } from '@/lib/furniture-listing';
import {
  compareFurniturePrices,
  currentFurnitureOffer,
  furniturePriceStatus,
  furnitureUsPrice,
  type FurniturePricedListing,
  type FurniturePriceEvidence,
} from '@/lib/furniture-prices';
import type { FurnitureMatch } from '@/lib/furniture-search';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { useFurniturePriceExpiry } from '@/hooks/use-furniture-price-expiry';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export function furniturePrice(price: number | null, currency = 'USD') {
  return price === null
    ? m['furniture.price_check']()
    : new Intl.NumberFormat(getLocale(), {
        style: 'currency',
        currency,
        currencyDisplay: 'code',
      }).format(price);
}

export function FurnitureImage({
  src,
  alt,
  lazy = true,
}: {
  src?: string;
  alt: string;
  lazy?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string>();
  if (!src || src === failedSrc)
    return <Armchair className="fd-image-fallback" aria-hidden />;
  return (
    <img
      src={src}
      alt={alt}
      loading={lazy ? 'lazy' : 'eager'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
    />
  );
}

export function FurnitureListingLabel({
  product,
}: {
  product: Pick<FurnitureProduct, 'listingType'>;
}) {
  return (
    <span>
      {product.listingType === 'official'
        ? m['furniture.official_label']()
        : m['furniture.alternative_label']()}
    </span>
  );
}

export function FurniturePurchaseDisclosure({
  commercial,
}: {
  commercial?: FurnitureProduct['commercial'];
}) {
  if (!commercial) return null;
  return (
    <p className="fd-card-facts">
      {commercial === 'sponsored'
        ? m['furniture.paid_placement']()
        : m['furniture.affiliate_disclosure']()}{' '}
      <Link href="/affiliate-disclosure">
        {m['furniture.disclosure_link']()}
      </Link>
    </p>
  );
}

export function FurnitureProductCard({
  product,
  detailHref,
  comparison = false,
  reference,
  saved,
  compared,
  comparisonFull,
  onSave,
  onCompare,
  onSimilar,
}: {
  product: FurnitureProduct | FurnitureMatch;
  detailHref?: string;
  comparison?: boolean;
  reference?: FurniturePricedListing;
  saved: boolean;
  compared?: boolean;
  comparisonFull?: boolean;
  onSave: (product: FurnitureProduct) => void;
  onCompare?: (product: FurnitureProduct) => void;
  onSimilar?: (product: FurnitureProduct) => void;
}) {
  const saveLabel = saved ? m['furniture.unsave']() : m['furniture.save']();
  const compareLabel = compared
    ? m['furniture.remove_compare']()
    : m['furniture.select_compare']();
  const tags =
    'matched' in product && product.matched.length
      ? product.matched
      : product.tags;
  const size = furnitureListingSize(product);
  const now = useFurniturePriceExpiry([product.offer, reference?.offer]);
  const price = currentFurnitureOffer(product, now);
  const gap = reference && compareFurniturePrices(reference, product, now);
  const affiliateRel = product.commercial
    ? 'sponsored noopener noreferrer'
    : 'noopener noreferrer';
  const productPage =
    detailHref ??
    (product.detailId
      ? `/product/${encodeURIComponent(product.detailId)}`
      : undefined);

  return (
    <article className="fd-product">
      <div className="fd-product-photo">
        {productPage ? (
          <Link
            href={productPage}
            className="fd-product-photo-link"
            aria-label={product.title}
          >
            <FurnitureImage src={product.image} alt="" />
          </Link>
        ) : (
          <div className="fd-product-photo-link">
            <FurnitureImage src={product.image} alt="" />
          </div>
        )}
        <div className="fd-product-actions">
          <button
            className="fd-icon-button fd-favorite"
            type="button"
            aria-pressed={saved}
            aria-label={`${saveLabel}: ${product.title}`}
            title={saveLabel}
            onClick={() => onSave(product)}
          >
            <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
          </button>
          {onCompare && (
            <button
              className="fd-icon-button fd-compare-button"
              type="button"
              disabled={comparisonFull && !compared}
              aria-label={`${compareLabel}: ${product.title}`}
              aria-pressed={!!compared}
              title={compareLabel}
              onClick={() => onCompare(product)}
            >
              {compared ? <Check size={18} /> : <Scale size={18} />}
            </button>
          )}
        </div>
      </div>
      <div className="fd-product-body">
        <div className="fd-product-meta">
          <span>
            {product.retailer} · <FurnitureListingLabel product={product} />
          </span>
          <strong>
            {furniturePrice(
              price ? price.amountMinor / 100 : furnitureUsPrice(product, now),
              price?.currency
            )}
          </strong>
        </div>
        <p className="fd-card-facts">
          {comparison && m['pricing.alternative']() + ' · '}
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
        {price && (
          <p className="fd-card-facts">
            <FurnitureShipping offer={price} />
          </p>
        )}
        <FurniturePriceGap gap={gap} />
        <h3>
          {productPage ? (
            <Link href={productPage}>{product.title}</Link>
          ) : (
            product.title
          )}
        </h3>
        {comparison && (
          <FurnitureSpecifications
            offer={product.offer}
            reference={reference?.offer}
          />
        )}
        {!product.offer?.dimensionsMm && (
          <p className="fd-card-facts">
            {size
              ? m['furniture.listed_size']({ size: size.label })
              : m['furniture.verify_specs']()}
          </p>
        )}
        {comparison && 'matched' in product && (
          <p className="fd-card-facts">
            {product.matched.length
              ? m['furniture.shared_design_traits']()
              : m['furniture.review_design_traits']()}
          </p>
        )}
        {tags.length > 0 && (
          <ul className="fd-product-tags">
            {tags.slice(0, 3).map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        )}
        <FurniturePurchaseDisclosure commercial={product.commercial} />
        <div className="fd-product-links">
          <a
            href={furnitureOutbound(product.id)}
            target="_blank"
            rel={affiliateRel}
          >
            {m['furniture.shop']()} <ArrowUpRight size={15} />
          </a>
          {onSimilar && (
            <button type="button" onClick={() => onSimilar(product)}>
              {m['furniture.similar']()}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function FurniturePriceGap({
  gap,
}: {
  gap?: ReturnType<typeof compareFurniturePrices>;
}) {
  if (!gap || 'issue' in gap) return null;
  if (gap.differenceMinor === 0)
    return <p className="fd-card-facts">{m['pricing.equal']()}</p>;
  const amount = furniturePrice(
    Math.abs(gap.differenceMinor) / 100,
    gap.currency
  );
  const percentage = Math.abs(gap.percentage);
  const percent = new Intl.NumberFormat(getLocale(), {
    maximumFractionDigits: 2,
  }).format(percentage);
  const key = gap.differenceMinor > 0 ? 'pricing.lower' : 'pricing.higher';
  const amountKey =
    gap.differenceMinor > 0 ? 'pricing.lower_amount' : 'pricing.higher_amount';
  return (
    <p className="fd-card-facts">
      {percentage < 0.01
        ? m[amountKey]({ amount })
        : m[key]({ amount, percent })}
    </p>
  );
}

export function FurnitureOfferDetails({
  offer,
  now,
  commercial,
}: {
  offer?: FurniturePriceEvidence;
  now: number;
  commercial?: FurnitureProduct['commercial'];
}) {
  const status = furniturePriceStatus(offer, now);
  if (!offer || status === 'unavailable') return m['pricing.unavailable']();
  const date = new Intl.DateTimeFormat(getLocale(), {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(new Date(offer.verifiedAt));
  const source =
    offer.sourceType &&
    {
      storefront: m['pricing.source_storefront'],
      api: m['pricing.source_api'],
      feed: m['pricing.source_feed'],
    }[offer.sourceType]();
  return (
    <>
      {m[status === 'stale' ? 'pricing.stale' : 'pricing.verified']({
        date,
        market: offer.market,
      })}
      {source && (
        <>
          {' '}
          ·{' '}
          {offer.sourceUrl && status === 'valid' && !commercial ? (
            <a href={offer.sourceUrl} target="_blank" rel="noopener noreferrer">
              {source}
            </a>
          ) : (
            source
          )}
        </>
      )}
      {offer.availability && (
        <>
          {' · '}
          {m[
            status === 'valid' && offer.availability === 'retailer-in-stock'
              ? 'pricing.retailer_in_stock'
              : 'pricing.check_zip_stock'
          ]()}
        </>
      )}
    </>
  );
}

export function FurnitureShipping({
  offer,
}: {
  offer: FurniturePriceEvidence;
}) {
  return offer.shippingMinor === undefined
    ? m['pricing.shipping_checkout']()
    : m['pricing.shipping_amount']({
        amount: furniturePrice(offer.shippingMinor / 100, offer.currency),
      });
}

export function FurnitureSpecifications({
  offer,
  reference,
}: {
  offer?: FurniturePriceEvidence;
  reference?: FurniturePriceEvidence;
}) {
  const formatMm = new Intl.NumberFormat(getLocale(), {
    maximumFractionDigits: 2,
  });
  const size = (
    dimensions: NonNullable<FurniturePriceEvidence['dimensionsMm']>
  ) =>
    [dimensions.width, dimensions.depth, dimensions.height]
      .map((value) => formatMm.format(value))
      .join(' × ') + ' mm';
  const material = offer?.material;
  const dimensions = offer?.dimensionsMm;
  const referenceDimensions = reference?.dimensionsMm;
  return (
    <>
      {material && (
        <p className="fd-card-facts">
          {reference?.material &&
          reference.material.toLowerCase() !== material.toLowerCase()
            ? m['pricing.material_difference']({
                original: reference.material,
                alternative: material,
              })
            : m['pricing.material']({ material })}
        </p>
      )}
      {dimensions && (
        <p className="fd-card-facts">
          {referenceDimensions && size(referenceDimensions) !== size(dimensions)
            ? m['pricing.dimension_difference']({
                original: size(referenceDimensions),
                alternative: size(dimensions),
              })
            : m['pricing.dimensions']({ size: size(dimensions) })}
        </p>
      )}
    </>
  );
}

const categoryNames = {
  'side-tables': m['furniture.category_side'],
  nightstands: m['furniture.category_nightstands'],
  sofas: m['furniture.category_sofas'],
  chairs: m['furniture.category_chairs'],
  lighting: m['furniture.category_lighting'],
  beds: m['furniture.category_beds'],
  'coffee-tables': m['furniture.category_coffee'],
  storage: m['furniture.category_storage'],
  'dining-tables': m['furniture.category_dining'],
  rugs: m['furniture.category_rugs'],
  desks: m['furniture.category_desks'],
};

const colorNames = {
  en: furnitureColors,
  zh: [
    '黑色',
    '蓝色',
    '棕色',
    '奶油色',
    '灰色',
    '绿色',
    '橙色',
    '红色',
    '白色',
    '黄色',
  ],
};

export function FurnitureResultFilters({
  filters,
  products,
  onChange,
}: {
  filters: typeof initialFurnitureFilters;
  products: FurnitureProduct[];
  onChange: (filters: typeof initialFurnitureFilters) => void;
}) {
  const categories = [...new Set(products.map(({ category }) => category))];
  const colors = new Set(products.flatMap(furnitureProductColors));
  const colorLabels = colorNames[getLocale()];
  return (
    <div className="fd-result-filters fd-comparison-filters">
      <label>
        <span>{m['furniture.sort_label']()}</span>
        <select
          value={filters.sort}
          onChange={(event) =>
            onChange({
              ...filters,
              sort: event.currentTarget.value as FurnitureResultSort,
            })
          }
        >
          <option value="match">{m['furniture.sort_match']()}</option>
          <option value="low">{m['furniture.sort_low']()}</option>
          <option value="design">{m['furniture.sort_design']()}</option>
        </select>
      </label>
      <label>
        <span>{m['furniture.max_price']()} (USD)</span>
        <input
          type="number"
          min="0"
          inputMode="decimal"
          value={filters.maxPrice}
          onChange={(event) =>
            onChange({ ...filters, maxPrice: event.currentTarget.value })
          }
        />
      </label>
      <label>
        <span>{m['furniture.color_filter']()}</span>
        <select
          value={filters.color}
          onChange={(event) =>
            onChange({ ...filters, color: event.currentTarget.value })
          }
        >
          <option value="">{m['furniture.any_filter']()}</option>
          {furnitureColors.map(
            (color, index) =>
              colors.has(color) && (
                <option key={color} value={color}>
                  {colorLabels[index]}
                </option>
              )
          )}
        </select>
      </label>
      <label>
        <span>{m['furniture.size_filter']()}</span>
        <input
          type="number"
          min="0"
          inputMode="decimal"
          value={filters.maxSize}
          onChange={(event) =>
            onChange({ ...filters, maxSize: event.currentTarget.value })
          }
        />
      </label>
      <label>
        <span>{m['furniture.category_filter']()}</span>
        <select
          value={filters.category}
          onChange={(event) =>
            onChange({ ...filters, category: event.currentTarget.value })
          }
        >
          <option value="">{m['furniture.any_filter']()}</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {categoryNames[category]()}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export function FurnitureCollectionDialog({
  mode,
  products,
  isSaved,
  onClose,
  onSave,
  onSimilar,
  onCompare,
}: {
  mode: 'saved' | 'compare' | null;
  products: FurnitureProduct[];
  isSaved: (id: string) => boolean;
  onClose: () => void;
  onSave: (product: FurnitureProduct) => void;
  onSimilar: (product: FurnitureProduct) => void;
  onCompare: (product: FurnitureProduct) => void;
}) {
  return (
    <Dialog
      open={mode !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="fd-dialog" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="fd-dialog-title">
            {mode === 'compare'
              ? m['furniture.compare']()
              : m['furniture.nav_saved']()}
          </DialogTitle>
          <DialogDescription className="fd-sr-only">
            {mode === 'compare'
              ? m['furniture.compare_tip']()
              : m['furniture.empty_saved']()}
          </DialogDescription>
        </DialogHeader>
        <DialogClose className="fd-dialog-close">
          {m['furniture.close']()}
        </DialogClose>
        {products.length === 0 ? (
          <p className="fd-empty-note">
            {mode === 'compare'
              ? m['furniture.compare_empty']()
              : m['furniture.empty_saved']()}
          </p>
        ) : (
          <div
            className={
              mode === 'compare'
                ? 'fd-collection-items fd-compare-items'
                : 'fd-collection-items'
            }
          >
            {products.map((product) => (
              <FurnitureProductCard
                key={product.id}
                product={product}
                comparison={mode === 'compare'}
                saved={isSaved(product.id)}
                compared={mode === 'compare'}
                onSave={onSave}
                onCompare={mode === 'compare' ? onCompare : undefined}
                onSimilar={mode === 'saved' ? onSimilar : undefined}
              />
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
