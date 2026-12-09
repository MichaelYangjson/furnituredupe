import { createFileRoute, redirect } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

import { envConfigs } from '@/config';
import { furniturePageHead } from '@/lib/furniture-seo';
import { m } from '@/paraglide/messages.js';
import { baseLocale, getLocale } from '@/paraglide/runtime.js';
import { FurnitureHome } from '@/blocks/furniture-home';

import '@/styles/furniture.css';

const getFeaturedFurniture = createServerFn().handler(async () => {
  const { listPublishedFurniture } =
    await import('@/modules/furniture-catalog/service');
  const furnitureCatalog = await listPublishedFurniture();
  const { listRoomEdits } = await import('@/lib/room-edits.server');
  const featured = ['chairs', 'coffee-tables', 'lighting', 'sofas'].flatMap(
    (category) =>
      furnitureCatalog.find((product) => product.category === category) ?? []
  );
  return {
    featured,
    edits: (await listRoomEdits(getLocale(), furnitureCatalog)).slice(0, 3),
  };
});

function HomePage() {
  const { featured, edits } = Route.useLoaderData();
  return <FurnitureHome featured={featured} edits={edits} />;
}

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>) => ({
    q:
      typeof search.q === 'string'
        ? search.q.trim().slice(0, 700) || undefined
        : undefined,
  }),
  beforeLoad: ({ search }) => {
    if (search.q)
      throw redirect({ to: '/search', search: { q: search.q }, replace: true });
  },
  loader: async () => ({
    locale: getLocale(),
    ...(await getFeaturedFurniture()),
  }),
  head: ({ loaderData }) => {
    const locale = loaderData?.locale ?? baseLocale;
    const title = m['furniture.meta_title']({}, { locale });
    const description = m['furniture.meta_description']({}, { locale });
    const { meta, links } = furniturePageHead({
      path: '/',
      locale,
      title,
      description,
    });

    return {
      meta: [
        ...meta,
        {
          name: 'partnerboostverifycode',
          content: '32dc01246faccb7f5b3cad5016dd5033',
        },
      ],
      scripts: [
        {
          type: 'application/ld+json',
          children: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: 'Furniture Dupe',
            url: new URL('/', envConfigs.app_url).href,
          }).replace(/</g, '\\u003c'),
        },
      ],
      links: [
        // Match the hero background's breakpoint in furniture.css.
        {
          rel: 'preload',
          as: 'image',
          href: '/imgs/editorial/furniture-hero-mobile.webp',
          media: '(max-width: 700px)',
          type: 'image/webp',
          fetchPriority: 'high',
        },
        {
          rel: 'preload',
          as: 'image',
          href: '/imgs/editorial/furniture-hero.webp',
          media: '(width > 700px)',
          type: 'image/webp',
          fetchPriority: 'high',
        },
        ...links,
      ],
    };
  },
  component: HomePage,
});
