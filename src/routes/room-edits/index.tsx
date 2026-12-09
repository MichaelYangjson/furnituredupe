import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { envConfigs } from '@/config';
import { roomEditCopy } from '@/lib/room-edits';
import { getLocale, locales, localizeUrl } from '@/paraglide/runtime.js';
import { RoomEditsList } from '@/blocks/furniture-room-edits';

const loadEdits = createServerFn()
  .validator(z.enum(['en', 'zh']))
  .handler(async ({ data }) => {
    const { listRoomEdits } = await import('@/lib/room-edits.server');
    return listRoomEdits(data);
  });

export const Route = createFileRoute('/room-edits/')({
  loader: async () => {
    const locale = getLocale();
    return { locale, edits: await loadEdits({ data: locale }) };
  },
  head: ({ loaderData }) => {
    const locale = loaderData?.locale ?? 'en';
    const copy = roomEditCopy[locale];
    const urlFor = (language: typeof locale) =>
      localizeUrl(new URL('/room-edits', envConfigs.app_url), {
        locale: language,
      }).href;
    return {
      meta: [
        { title: `${copy.title} | Furniture Dupe` },
        { name: 'description', content: copy.description },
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
  component: RoomEditsPage,
});

function RoomEditsPage() {
  const { edits, locale } = Route.useLoaderData();
  return <RoomEditsList edits={edits} locale={locale} />;
}
