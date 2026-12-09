import { createFileRoute, notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { envConfigs } from '@/config';
import { getLocale, locales, localizeUrl } from '@/paraglide/runtime.js';
import { RoomEditDetail } from '@/blocks/furniture-room-edits';

const loadEdit = createServerFn()
  .validator(
    z.object({ slug: z.string().max(100), locale: z.enum(['en', 'zh']) })
  )
  .handler(async ({ data }) => {
    const { getRoomEdit } = await import('@/lib/room-edits.server');
    return getRoomEdit(data.slug, data.locale);
  });

export const Route = createFileRoute('/room-edits/$slug')({
  loader: async ({ params }) => {
    if (params.slug.length > 100) throw notFound();
    const locale = getLocale();
    const result = await loadEdit({ data: { slug: params.slug, locale } });
    if (!result) throw notFound();
    return { ...result, locale };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { edit, locale } = loaderData;
    const urlFor = (language: typeof locale) =>
      localizeUrl(new URL(`/room-edits/${edit.slug}`, envConfigs.app_url), {
        locale: language,
      }).href;
    const cover = edit.cover ?? edit.products[0]?.image;
    return {
      meta: [
        { title: `${edit.title} | Furniture Dupe` },
        { name: 'description', content: edit.description },
        { property: 'og:title', content: edit.title },
        { property: 'og:description', content: edit.description },
        ...(cover
          ? [
              {
                property: 'og:image',
                content: new URL(cover, envConfigs.app_url).href,
              },
            ]
          : []),
      ],
      links: [
        { rel: 'canonical', href: urlFor(locale) },
        ...locales.map((language) => ({
          rel: 'alternate',
          hrefLang: language,
          href: urlFor(language),
        })),
      ],
    };
  },
  component: RoomEditPage,
});

function RoomEditPage() {
  const { edit, related, locale } = Route.useLoaderData();
  return <RoomEditDetail edit={edit} related={related} locale={locale} />;
}
