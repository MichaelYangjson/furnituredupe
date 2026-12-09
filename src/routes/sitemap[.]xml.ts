import { createFileRoute } from '@tanstack/react-router';

import { envConfigs } from '@/config';
import { listPublishedFurniture } from '@/modules/furniture-catalog/service';
import { furnitureCategories } from '@/lib/furniture-catalog';
import { listRoomEdits } from '@/lib/room-edits.server';
import { baseLocale, locales, localizeUrl } from '@/paraglide/runtime.js';
import {
  getLocalPosts,
  hasLocalPostTranslation,
  mergePosts,
} from '@/content/posts';

const STATIC_PATHS = [
  '',
  '/shop/furniture',
  '/room-edits',
  '/deals',
  '/tools',
  '/blog',
  '/about',
  '/affiliate-disclosure',
  '/contact',
  '/privacy-policy',
  '/terms-of-service',
];

type Entry = {
  path: string;
  lastModified?: string;
  languages?: readonly (typeof locales)[number][];
  changeFrequency: string;
  priority: number;
};

function urlFor(path: string, locale: (typeof locales)[number]): string {
  return localizeUrl(new URL(path || '/', envConfigs.app_url), { locale }).href;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}

function entryXml(e: Entry, locale: (typeof locales)[number]): string {
  const languages = e.languages ?? locales;
  const alternates =
    languages.length > 1
      ? languages
          .map(
            (loc) =>
              `    <xhtml:link rel="alternate" hreflang="${loc}" href="${escapeXml(urlFor(e.path, loc))}"/>`
          )
          .join('\n')
      : '';
  return [
    '  <url>',
    `    <loc>${escapeXml(urlFor(e.path, locale))}</loc>`,
    alternates,
    e.lastModified ? `    <lastmod>${e.lastModified}</lastmod>` : null,
    `    <changefreq>${e.changeFrequency}</changefreq>`,
    `    <priority>${e.priority}</priority>`,
    '  </url>',
  ]
    .filter(Boolean)
    .join('\n');
}

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: async () => {
        const entries: Entry[] = STATIC_PATHS.map((path) => ({
          path,
          changeFrequency: path === '/blog' ? 'daily' : 'weekly',
          priority: path === '' ? 1 : 0.8,
        }));
        for (const { slug } of await listRoomEdits(baseLocale)) {
          entries.push({
            path: `/room-edits/${slug}`,
            changeFrequency: 'weekly',
            priority: 0.7,
          });
        }
        for (const category of furnitureCategories) {
          entries.push({
            path: `/shop/furniture/${category}`,
            changeFrequency: 'weekly',
            priority: 0.8,
          });
        }
        const products = await listPublishedFurniture();
        const ids = new Set(products.map(({ id }) => id));
        if (ids.has('REF-001') && ids.has('modway-eei-7144')) {
          entries.push({
            path: '/alternatives/west-elm-volume-coffee-table',
            changeFrequency: 'weekly',
            priority: 0.7,
          });
        }
        for (const { id } of products) {
          entries.push({
            path: `/product/${encodeURIComponent(id)}`,
            changeFrequency: 'weekly',
            priority: 0.6,
          });
        }

        // Blog posts: db posts merged with local MDX posts.
        try {
          const { listPublishedArticles } =
            await import('@/modules/posts/service');
          const rows = await listPublishedArticles().catch(() => []);
          const dbPosts = rows.map((row) => ({
            slug: row.slug,
            title: row.title || row.slug,
            description: row.description || '',
            createdAt: new Date(row.createdAt).toISOString(),
            source: 'db' as const,
          }));
          const posts = mergePosts(dbPosts, getLocalPosts(baseLocale));
          for (const post of posts) {
            entries.push({
              path: `/blog/${post.slug}`,
              lastModified: post.createdAt,
              languages:
                post.source === 'db'
                  ? [baseLocale]
                  : locales.filter((locale) =>
                      hasLocalPostTranslation(post.slug, locale)
                    ),
              changeFrequency: 'monthly',
              priority: 0.6,
            });
          }
        } catch {
          // Database unreachable — static paths + local posts still listed.
          for (const post of getLocalPosts(baseLocale)) {
            entries.push({
              path: `/blog/${post.slug}`,
              lastModified: post.createdAt,
              languages: locales.filter((locale) =>
                hasLocalPostTranslation(post.slug, locale)
              ),
              changeFrequency: 'monthly',
              priority: 0.6,
            });
          }
        }

        const xml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
          ...entries.flatMap((entry) =>
            (entry.languages ?? locales).map((locale) =>
              entryXml(entry, locale)
            )
          ),
          '</urlset>',
          '',
        ].join('\n');

        return new Response(xml, {
          headers: {
            'Content-Type': 'application/xml',
            'Cache-Control': 'no-store',
          },
        });
      },
    },
  },
});
