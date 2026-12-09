import { createFileRoute, notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { envConfigs } from '@/config';
import { furnitureProductSchema } from '@/lib/furniture-product-schema';
import { m } from '@/paraglide/messages.js';
import { getLocale, locales, localizeUrl } from '@/paraglide/runtime.js';
import {
  furnitureProductCategory,
  FurnitureProductDetail,
  FurnitureProductMissing,
} from '@/blocks/furniture-product-detail';

import '@/styles/furniture-product-detail.css';

const loadProduct = createServerFn()
  .validator(z.string().regex(/^[a-z0-9-]{1,100}$/i))
  .handler(async ({ data }) => {
    const { getFurnitureProduct } =
      await import('@/lib/furniture-product.server');
    return getFurnitureProduct(data);
  });

function ProductPage() {
  return <FurnitureProductDetail data={Route.useLoaderData()} />;
}

export const Route = createFileRoute('/product/$id')({
  loader: async ({ params }) => {
    if (!/^[a-z0-9-]{1,100}$/i.test(params.id)) throw notFound();
    const data = await loadProduct({ data: params.id });
    if (!data) throw notFound();
    return { ...data, locale: getLocale() };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ name: 'robots', content: 'noindex' }] };
    const { product, locale } = loaderData;
    const path = `/product/${encodeURIComponent(product.id)}`;
    const urlFor = (language: typeof locale) =>
      localizeUrl(new URL(path, envConfigs.app_url), { locale: language }).href;
    const canonical = urlFor(locale);
    const image = new URL(product.image, envConfigs.app_url).href;
    const title = `${product.title} | Furniture Dupe`;
    const description = m['furniture.product_meta_description'](
      { name: product.title, store: product.retailer },
      { locale }
    );
    const productSchema = furnitureProductSchema({
      product,
      canonical,
      image,
      category: furnitureProductCategory(product.category, locale),
    });

    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:type', content: 'website' },
        { property: 'og:url', content: canonical },
        { property: 'og:image', content: image },
      ],
      links: [
        { rel: 'canonical', href: canonical },
        ...locales.map((language) => ({
          rel: 'alternate',
          hrefLang: language,
          href: urlFor(language),
        })),
        { rel: 'alternate', hrefLang: 'x-default', href: urlFor('en') },
      ],
      scripts: productSchema
        ? [
            {
              type: 'application/ld+json',
              children: JSON.stringify(productSchema).replace(/</g, '\\u003c'),
            },
          ]
        : [],
    };
  },
  component: ProductPage,
  notFoundComponent: FurnitureProductMissing,
});
