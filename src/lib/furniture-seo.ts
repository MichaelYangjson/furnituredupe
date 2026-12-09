import { envConfigs } from '@/config';
import { baseLocale, locales, localizeUrl } from '@/paraglide/runtime.js';

type Locale = (typeof locales)[number];
const defaultImage = '/imgs/editorial/furniture-hero.webp';

export function furniturePageHead({
  path,
  locale,
  languages = locales,
  title,
  description,
  image = defaultImage,
  type = 'website',
}: {
  path: string;
  locale: Locale;
  languages?: readonly Locale[];
  title: string;
  description: string;
  image?: string;
  type?: 'article' | 'website';
}) {
  const urlFor = (language: Locale) =>
    localizeUrl(new URL(path, envConfigs.app_url), { locale: language }).href;
  const canonical = urlFor(languages.includes(locale) ? locale : baseLocale);
  const imageUrl = URL.canParse(image, envConfigs.app_url)
    ? new URL(image, envConfigs.app_url)
    : null;
  const shareImage =
    imageUrl && ['http:', 'https:'].includes(imageUrl.protocol)
      ? imageUrl.href
      : new URL(defaultImage, envConfigs.app_url).href;

  return {
    meta: [
      { title },
      { name: 'description', content: description },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:type', content: type },
      { property: 'og:url', content: canonical },
      { property: 'og:image', content: shareImage },
      { property: 'og:site_name', content: 'Furniture Dupe' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    links: [
      { rel: 'canonical', href: canonical },
      ...(languages.length > 1
        ? [
            ...languages.map((language) => ({
              rel: 'alternate',
              hrefLang: language,
              href: urlFor(language),
            })),
            {
              rel: 'alternate',
              hrefLang: 'x-default',
              href: urlFor(baseLocale),
            },
          ]
        : []),
    ],
  };
}
