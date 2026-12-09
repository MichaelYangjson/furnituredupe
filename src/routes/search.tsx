import { createFileRoute } from '@tanstack/react-router';

import { m } from '@/paraglide/messages.js';
import { FurnitureHome } from '@/blocks/furniture-home';

export const Route = createFileRoute('/search')({
  validateSearch: (search: Record<string, unknown>) => ({
    q:
      typeof search.q === 'string'
        ? search.q.trim().slice(0, 700) || undefined
        : undefined,
  }),
  head: () => ({
    meta: [
      { title: `${m['furniture.results']()} | Furniture Dupe` },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  return <FurnitureHome key={q} searchPage initialQuery={q} />;
}
