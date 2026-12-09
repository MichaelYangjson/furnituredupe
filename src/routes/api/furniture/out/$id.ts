import { createFileRoute } from '@tanstack/react-router';

import { furnitureHttpsUrl } from '@/lib/furniture-listing';
import { findPublishedFurniture } from '@/modules/furniture-catalog/service';

export const Route = createFileRoute('/api/furniture/out/$id')({
  server: { handlers: {
    GET: async ({ params }) => {
      const headers = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' };
      const listing = await findPublishedFurniture(params.id);
      const url = listing && furnitureHttpsUrl(listing.url);
      return url
        ? new Response(null, { status: 302, headers: { ...headers, Location: url.href } })
        : new Response(null, { status: 404, headers });
    },
  } },
});
