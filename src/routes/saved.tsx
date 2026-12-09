import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { Bookmark } from 'lucide-react';

import { useRouter } from '@/core/i18n/navigation';
import { apiPost } from '@/lib/api-client';
import type { FurnitureProduct } from '@/lib/furniture-catalog';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { FurnitureProductCard } from '@/blocks/furniture-products';
import { FurnitureSite, useFurnitureSaved } from '@/blocks/furniture-site';

export const Route = createFileRoute('/saved')({
  loader: () => getLocale(),
  head: ({ loaderData: locale }) => ({
    meta: [
      {
        title: m['furniture.saved_title']({}, { locale }) + ' | Furniture Dupe',
      },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: SavedFurniture,
});

function SavedFurniture() {
  const { saved, isSaved, toggleSaved } = useFurnitureSaved();
  const ids = saved
    .map(({ id }) => id)
    .filter((id) => /^[a-z0-9-]{1,100}$/i.test(id));
  const current = useQuery({
    queryKey: ['published-saved-furniture', ids],
    enabled: ids.length > 0,
    queryFn: () => apiPost<FurnitureProduct[]>('/api/furniture/saved', ids),
    refetchInterval: 30_000,
  });
  const products = current.isError ? [] : (current.data ?? []);
  const router = useRouter();

  return (
    <FurnitureSite section="saved">
      <main className="fd-section fd-interior-content">
        <header className="fd-page-intro">
          <h1>{m['furniture.saved_title']()}</h1>
          <p>{m['furniture.saved_description']()}</p>
        </header>
        {products.length ? (
          <div className="fd-product-grid">
            {products.map((product) => (
              <FurnitureProductCard
                key={product.id}
                product={product}
                saved={isSaved(product.id)}
                onSave={toggleSaved}
                onSimilar={(item) =>
                  router.push('/?q=' + encodeURIComponent(item.url))
                }
              />
            ))}
          </div>
        ) : (
          <div className="fd-saved-empty">
            <Bookmark size={25} aria-hidden />
            <h2>{m['furniture.saved_empty_title']()}</h2>
            <p>{m['furniture.saved_empty_description']()}</p>
            <Link to="/room-edits">{m['furniture.saved_explore']()}</Link>
          </div>
        )}
      </main>
    </FurnitureSite>
  );
}
