import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { ArrowUpRight } from 'lucide-react';

import { furnitureOutbound } from '@/lib/furniture-listing';
import {
  compareFurniturePrices,
  currentFurnitureOffer,
} from '@/lib/furniture-prices';
import { furniturePageHead } from '@/lib/furniture-seo';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { useFurniturePriceExpiry } from '@/hooks/use-furniture-price-expiry';
import {
  FurnitureOfferDetails,
  furniturePrice,
  FurniturePriceGap,
  FurniturePurchaseDisclosure,
  FurnitureShipping,
  FurnitureSpecifications,
} from '@/blocks/furniture-products';
import { FurnitureSite } from '@/blocks/furniture-site';

const coffeeTableSlug = 'west-elm-volume-coffee-table';

const loadQuotes = createServerFn().handler(async () => {
  const { findPublishedFurniture } =
    await import('@/modules/furniture-catalog/service');
  const [reference, alternative] = await Promise.all([
    findPublishedFurniture('REF-001'),
    findPublishedFurniture('modway-eei-7144'),
  ]);
  return reference && alternative ? { reference, alternative } : null;
});

export const Route = createFileRoute('/alternatives/$slug')({
  loader: async ({ params }) => {
    if (params.slug !== coffeeTableSlug) throw notFound();
    const quotes = await loadQuotes();
    if (!quotes) throw notFound();
    return { ...quotes, locale: getLocale() };
  },
  head: ({ loaderData }) =>
    loaderData
      ? furniturePageHead({
          path: `/alternatives/${coffeeTableSlug}`,
          locale: loaderData.locale,
          title: `${m['furniture.editorial_coffee_title']({}, { locale: loaderData.locale })} | Furniture Dupe`,
          description: m['furniture.editorial_coffee_intro'](
            {},
            { locale: loaderData.locale }
          ),
        })
      : { meta: [{ name: 'robots', content: 'noindex' }] },
  component: FurnitureAlternatives,
});

function FurnitureAlternatives() {
  const { reference, alternative } = Route.useLoaderData();
  const now = useFurniturePriceExpiry([reference?.offer, alternative?.offer]);
  const gap =
    reference && alternative
      ? compareFurniturePrices(reference, alternative, now)
      : undefined;
  const listings = [
    {
      label: m['pricing.reference'](),
      title: m['furniture.editorial_coffee_reference'](),
      size: m['furniture.editorial_coffee_reference_size'](),
      product: reference,
      store: 'West Elm',
      url: reference.url,
    },
    {
      label: m['pricing.alternative'](),
      title: m['furniture.editorial_coffee_candidate'](),
      size: m['furniture.editorial_coffee_candidate_size'](),
      product: alternative,
      store: 'Modway',
      url: alternative.url,
    },
  ];
  return (
    <FurnitureSite>
      <main className="fd-section fd-editorial-comparison">
        <header>
          <h1>{m['furniture.editorial_coffee_title']()}</h1>
          <p>{m['furniture.editorial_coffee_intro']()}</p>
        </header>
        <p>{m['furniture.similarity_notice']()}</p>
        <div className="fd-editorial-pair">
          {listings.map(({ label, title, size, product, store }, index) => {
            const offer = currentFurnitureOffer(product ?? {}, now);
            return (
              <article key={store}>
                <p>
                  {label} · {store}
                </p>
                <h2>{title}</h2>
                <p>{size}</p>
                <p>
                  <strong>
                    {furniturePrice(
                      offer ? offer.amountMinor / 100 : null,
                      offer?.currency
                    )}
                  </strong>
                </p>
                <p>
                  <FurnitureOfferDetails
                    offer={product?.offer}
                    now={now}
                    commercial={product.commercial}
                  />
                </p>
                {offer && (
                  <p>
                    <FurnitureShipping offer={offer} />
                  </p>
                )}
                <FurnitureSpecifications
                  offer={product?.offer}
                  reference={index === 1 ? reference?.offer : undefined}
                />
                <FurniturePurchaseDisclosure commercial={product.commercial} />
                <a
                  href={furnitureOutbound(product.id)}
                  target="_blank"
                  rel={
                    product?.commercial
                      ? 'sponsored noopener noreferrer'
                      : 'noopener noreferrer'
                  }
                >
                  {m['furniture.editorial_view_listing']()}{' '}
                  <ArrowUpRight size={15} aria-hidden />
                </a>
              </article>
            );
          })}
        </div>
        <FurniturePriceGap gap={gap} />
        <p>{m['pricing.basis']()}</p>
        <section>
          <h2>{m['furniture.editorial_compare']()}</h2>
          <p>{m['furniture.editorial_coffee_difference']()}</p>
        </section>
        <Link to="/search" search={{ q: listings[0].url }}>
          {m['furniture.product_find_similar']()}{' '}
          <ArrowUpRight size={15} aria-hidden />
        </Link>
      </main>
    </FurnitureSite>
  );
}
